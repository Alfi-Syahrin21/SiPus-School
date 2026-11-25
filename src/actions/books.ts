'use server';

import { CopyCondition, CopyStatus, Prisma, Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { deleteBookCoverByUrl, uploadBookCover } from '@/lib/supabase';
import type { ActionResult } from './users';

function revalidateCatalogPaths(bookId?: string) {
  revalidatePath('/petugas/katalog');
  revalidatePath('/petugas/dashboard');
  revalidatePath('/admin/dashboard');
  revalidatePath('/siswa/katalog');
  if (bookId) {
    revalidatePath(`/petugas/katalog/${bookId}`);
    revalidatePath(`/siswa/katalog/${bookId}`);
  }
}

function parseBookFields(formData: FormData) {
  const title = String(formData.get('title') ?? '').trim();
  const author = String(formData.get('author') ?? '').trim();
  const publisher = String(formData.get('publisher') ?? '').trim() || null;
  const publishYearRaw = String(formData.get('publishYear') ?? '').trim();
  const publishYear = publishYearRaw ? Number.parseInt(publishYearRaw, 10) : null;
  const isbn = String(formData.get('isbn') ?? '').trim() || null;
  const category = String(formData.get('category') ?? '').trim();
  const shelfLocation = String(formData.get('shelfLocation') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim() || null;
  const isTextbook = formData.get('isTextbook') === 'true' || formData.get('isTextbook') === 'on';
  const removeCover = formData.get('removeCover') === 'true';
  const coverFile = formData.get('coverFile');

  return {
    title,
    author,
    publisher,
    publishYear: Number.isNaN(publishYear) ? null : publishYear,
    isbn,
    category,
    shelfLocation,
    description,
    isTextbook,
    removeCover,
    coverFile: coverFile instanceof File && coverFile.size > 0 ? coverFile : null,
  };
}

export async function createBookAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);
  const fields = parseBookFields(formData);

  if (!fields.title || !fields.author || !fields.category || !fields.shelfLocation) {
    return {
      ok: false,
      error: 'Judul, Penulis, Kategori, dan Lokasi Rak Utama wajib diisi.',
    };
  }

  let coverUrl: string | null = null;
  let coverWarning: string | undefined;

  if (fields.coverFile) {
    const uploadRes = await uploadBookCover(fields.coverFile);
    if (uploadRes.url) {
      coverUrl = uploadRes.url;
    } else if (uploadRes.error) {
      // Jika Storage belum dikonfigurasi, tetap izinkan simpan buku dengan placeholder
      if (uploadRes.error.includes('belum dikonfigurasi')) {
        coverWarning = uploadRes.error;
      } else {
        return { ok: false, error: uploadRes.error };
      }
    }
  }

  const book = await prisma.book.create({
    data: {
      title: fields.title,
      author: fields.author,
      publisher: fields.publisher,
      publishYear: fields.publishYear,
      isbn: fields.isbn,
      category: fields.category,
      shelfLocation: fields.shelfLocation,
      description: fields.description,
      isTextbook: fields.isTextbook,
      coverUrl,
    },
  });

  await createAuditLog({
    actorId: actor.id,
    action: 'CREATE_BOOK',
    entityType: 'BOOK',
    entityId: book.id,
    details: { title: book.title, shelfLocation: book.shelfLocation, isTextbook: book.isTextbook },
  });

  revalidateCatalogPaths(book.id);
  return {
    ok: true,
    data: { id: book.id },
    message: coverWarning
      ? `Buku "${book.title}" ditambahkan. Catatan: ${coverWarning}`
      : `Master buku "${book.title}" berhasil ditambahkan.`,
  };
}

export async function updateBookAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);
  const bookId = String(formData.get('id') ?? '').trim();
  const fields = parseBookFields(formData);

  if (!bookId) {
    return { ok: false, error: 'ID buku tidak valid.' };
  }

  const existing = await prisma.book.findUnique({ where: { id: bookId } });
  if (!existing) {
    return { ok: false, error: 'Data buku tidak ditemukan.' };
  }

  if (!fields.title || !fields.author || !fields.category || !fields.shelfLocation) {
    return {
      ok: false,
      error: 'Judul, Penulis, Kategori, dan Lokasi Rak Utama wajib diisi.',
    };
  }

  let nextCoverUrl = existing.coverUrl;
  let coverWarning: string | undefined;

  if (fields.removeCover) {
    await deleteBookCoverByUrl(existing.coverUrl);
    nextCoverUrl = null;
  } else if (fields.coverFile) {
    const uploadRes = await uploadBookCover(fields.coverFile);
    if (uploadRes.url) {
      await deleteBookCoverByUrl(existing.coverUrl);
      nextCoverUrl = uploadRes.url;
    } else if (uploadRes.error) {
      if (uploadRes.error.includes('belum dikonfigurasi')) {
        coverWarning = uploadRes.error;
      } else {
        return { ok: false, error: uploadRes.error };
      }
    }
  }

  const updated = await prisma.book.update({
    where: { id: bookId },
    data: {
      title: fields.title,
      author: fields.author,
      publisher: fields.publisher,
      publishYear: fields.publishYear,
      isbn: fields.isbn,
      category: fields.category,
      shelfLocation: fields.shelfLocation,
      description: fields.description,
      isTextbook: fields.isTextbook,
      coverUrl: nextCoverUrl,
    },
  });

  await createAuditLog({
    actorId: actor.id,
    action: 'UPDATE_BOOK',
    entityType: 'BOOK',
    entityId: updated.id,
    details: { title: updated.title, isTextbook: updated.isTextbook },
  });

  revalidateCatalogPaths(updated.id);
  return {
    ok: true,
    message: coverWarning
      ? `Buku "${updated.title}" diperbarui. Catatan: ${coverWarning}`
      : `Data buku "${updated.title}" berhasil diperbarui.`,
  };
}

export async function deleteBookAction(bookId: string): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: {
      copies: {
        include: {
          _count: { select: { loanItems: true, reservations: true } },
        },
      },
    },
  });

  if (!book) {
    return { ok: false, error: 'Buku tidak ditemukan.' };
  }

  const hasBlockedCopy = book.copies.some(
    (c) => c.status !== 'AVAILABLE' || c._count.loanItems > 0 || c._count.reservations > 0
  );

  if (hasBlockedCopy) {
    return {
      ok: false,
      error:
        'Buku tidak dapat dihapus karena masih ada eksemplar yang sedang dipinjam, di-booking, atau memiliki riwayat transaksi.',
    };
  }

  await deleteBookCoverByUrl(book.coverUrl);
  await prisma.book.delete({ where: { id: bookId } });

  await createAuditLog({
    actorId: actor.id,
    action: 'DELETE_BOOK',
    entityType: 'BOOK',
    entityId: bookId,
    details: { title: book.title },
  });

  revalidateCatalogPaths();
  return { ok: true, message: `Buku "${book.title}" berhasil dihapus.` };
}

/**
 * Menghasilkan kode eksemplar berurutan format 3 huruf - 4 angka, misal BKA-0001.
 */
async function computeSequentialCopyCodes(prefixRaw: string, count: number): Promise<string[]> {
  const cleanPrefix = prefixRaw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'A');
  const existing = await prisma.bookCopy.findMany({
    where: { copyCode: { startsWith: `${cleanPrefix}-` } },
    select: { copyCode: true },
  });

  let maxNum = 0;
  const pattern = new RegExp(`^${cleanPrefix}-(\\d+)$`);
  for (const row of existing) {
    const match = row.copyCode.match(pattern);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  const codes: string[] = [];
  for (let i = 1; i <= count; i++) {
    const nextNum = maxNum + i;
    codes.push(`${cleanPrefix}-${String(nextNum).padStart(4, '0')}`);
  }
  return codes;
}

export async function generateNextCopyCodeAction(
  prefix = 'BKA'
): Promise<ActionResult<{ code: string }>> {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  const [nextCode] = await computeSequentialCopyCodes(prefix, 1);
  return { ok: true, data: { code: nextCode } };
}

export async function createBookCopiesAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const bookId = String(formData.get('bookId') ?? '').trim();
  const mode = String(formData.get('mode') ?? 'single'); // 'single' | 'batch'
  const copyCode = String(formData.get('copyCode') ?? '').trim().toUpperCase();
  const prefix = String(formData.get('prefix') ?? 'BKA').trim().toUpperCase();
  const quantityRaw = Number.parseInt(String(formData.get('quantity') ?? '1'), 10);
  const customLocation = String(formData.get('customLocation') ?? '').trim() || null;
  const condition = (String(formData.get('condition') ?? 'BAIK').trim() ||
    'BAIK') as CopyCondition;

  if (!bookId) {
    return { ok: false, error: 'ID buku tidak ditemukan.' };
  }

  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book) {
    return { ok: false, error: 'Master buku tidak ditemukan.' };
  }

  let codesToCreate: string[] = [];

  if (mode === 'batch') {
    const qty = Number.isNaN(quantityRaw) ? 1 : Math.min(Math.max(quantityRaw, 1), 30);
    if (!/^[A-Z]{3}$/.test(prefix)) {
      return { ok: false, error: 'Prefix kode otomatis harus terdiri dari tepat 3 huruf (misal BKA).' };
    }
    codesToCreate = await computeSequentialCopyCodes(prefix, qty);
  } else {
    if (!/^[A-Z]{3}-\d{4}$/.test(copyCode)) {
      return {
        ok: false,
        error: 'Kode eksemplar harus berformat 3 huruf-4 angka (contoh: BKA-0001).',
      };
    }
    codesToCreate = [copyCode];
  }

  try {
    await prisma.$transaction(
      codesToCreate.map((code) =>
        prisma.bookCopy.create({
          data: {
            bookId,
            copyCode: code,
            customLocation,
            condition,
            status: CopyStatus.AVAILABLE,
          },
        })
      )
    );

    await createAuditLog({
      actorId: actor.id,
      action: 'CREATE_BOOK_COPY',
      entityType: 'BOOK_COPY',
      entityId: bookId,
      details: { bookTitle: book.title, codes: codesToCreate, customLocation, condition },
    });

    revalidateCatalogPaths(bookId);
    return {
      ok: true,
      message:
        codesToCreate.length === 1
          ? `Eksemplar ${codesToCreate[0]} berhasil ditambahkan.`
          : `${codesToCreate.length} eksemplar (${codesToCreate[0]} s/d ${codesToCreate[codesToCreate.length - 1]}) berhasil ditambahkan.`,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return {
        ok: false,
        error: `Kode eksemplar "${codesToCreate[0]}" sudah terdaftar di database.`,
      };
    }
    return { ok: false, error: 'Gagal menambahkan unit eksemplar.' };
  }
}

export async function updateBookCopyAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const copyId = String(formData.get('id') ?? '').trim();
  const copyCode = String(formData.get('copyCode') ?? '').trim().toUpperCase();
  const customLocation = String(formData.get('customLocation') ?? '').trim() || null;
  const condition = String(formData.get('condition') ?? 'BAIK') as CopyCondition;

  if (!copyId) {
    return { ok: false, error: 'ID eksemplar tidak valid.' };
  }

  if (!/^[A-Z]{3}-\d{4}$/.test(copyCode)) {
    return {
      ok: false,
      error: 'Kode eksemplar harus berformat 3 huruf-4 angka (contoh: BKA-0001).',
    };
  }

  const existing = await prisma.bookCopy.findUnique({ where: { id: copyId } });
  if (!existing) {
    return { ok: false, error: 'Unit eksemplar tidak ditemukan.' };
  }

  try {
    const updated = await prisma.bookCopy.update({
      where: { id: copyId },
      data: {
        copyCode,
        customLocation,
        condition,
      },
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'UPDATE_BOOK_COPY',
      entityType: 'BOOK_COPY',
      entityId: updated.id,
      details: {
        before: { copyCode: existing.copyCode, customLocation: existing.customLocation, condition: existing.condition },
        after: { copyCode: updated.copyCode, customLocation: updated.customLocation, condition: updated.condition },
      },
    });

    revalidateCatalogPaths(updated.bookId);
    return { ok: true, message: `Unit ${updated.copyCode} berhasil diperbarui.` };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, error: `Kode "${copyCode}" sudah digunakan eksemplar lain.` };
    }
    return { ok: false, error: 'Gagal memperbarui unit eksemplar.' };
  }
}

export async function deleteBookCopyAction(copyId: string): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const existing = await prisma.bookCopy.findUnique({
    where: { id: copyId },
    include: {
      _count: { select: { loanItems: true, reservations: true } },
    },
  });

  if (!existing) {
    return { ok: false, error: 'Unit eksemplar tidak ditemukan.' };
  }

  if (existing.status !== CopyStatus.AVAILABLE || existing._count.loanItems > 0 || existing._count.reservations > 0) {
    return {
      ok: false,
      error:
        'Eksemplar ini sedang dipinjam/di-booking atau sudah memiliki riwayat transaksi. Ubah kondisinya menjadi HILANG jika unit tidak lagi tersedia.',
    };
  }

  await prisma.bookCopy.delete({ where: { id: copyId } });

  await createAuditLog({
    actorId: actor.id,
    action: 'DELETE_BOOK_COPY',
    entityType: 'BOOK_COPY',
    entityId: copyId,
    details: { copyCode: existing.copyCode, bookId: existing.bookId },
  });

  revalidateCatalogPaths(existing.bookId);
  return { ok: true, message: `Eksemplar ${existing.copyCode} berhasil dihapus.` };
}

