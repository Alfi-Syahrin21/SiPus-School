'use server';

import { CopyStatus, ExtensionStatus, ReservationStatus, Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { extendDueDate } from '@/lib/fine-calculator';
import { expireStaleReservations } from '@/lib/reservations';
import { getLibraryConfig } from '@/lib/system-config';
import type { ActionResult } from './users';

function revalidatePortalPaths(bookId?: string) {
  revalidatePath('/siswa/katalog');
  if (bookId) {
    revalidatePath(`/siswa/katalog/${bookId}`);
  }
  revalidatePath('/siswa/pinjaman-saya');
  revalidatePath('/siswa/booking-saya');
  revalidatePath('/petugas/sirkulasi');
  revalidatePath('/petugas/dashboard');
  revalidatePath('/petugas/katalog');
  revalidatePath('/admin/dashboard');
}

export async function createReservationAction(
  bookId: string
): Promise<ActionResult<{ copyCode: string; expiresAt: string }>> {
  const actor = await requireRole([Role.SISWA]);
  await expireStaleReservations();

  const config = await getLibraryConfig();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.bookingExpiryHours * 60 * 60 * 1000);

  try {
    const res = await prisma.$transaction(async (tx) => {
      const book = await tx.book.findUnique({ where: { id: bookId } });
      if (!book) {
        throw new Error('Buku tidak ditemukan.');
      }

      if (book.isTextbook) {
        throw new Error(
          'Buku Paket Belajar tidak perlu di-booking. Silakan langsung meminjam di meja petugas perpustakaan.'
        );
      }

      // Cek batas maksimal booking aktif bersamaan per siswa
      const activeBookingCount = await tx.reservation.count({
        where: {
          studentId: actor.id,
          status: ReservationStatus.ACTIVE,
        },
      });
      if (activeBookingCount >= config.maxActiveBookings) {
        throw new Error(
          `Batas maksimal ${config.maxActiveBookings} booking aktif bersamaan telah tercapai. Ambil atau batalkan booking yang ada terlebih dahulu.`
        );
      }

      // Cek apakah siswa sudah punya booking aktif untuk judul yang sama
      const duplicateBooking = await tx.reservation.findFirst({
        where: {
          studentId: actor.id,
          bookId,
          status: ReservationStatus.ACTIVE,
        },
        select: { id: true },
      });
      if (duplicateBooking) {
        throw new Error('Anda sudah memiliki booking aktif untuk buku ini.');
      }

      // Cek apakah siswa sedang meminjam judul yang sama
      const currentlyBorrowed = await tx.loanItem.findFirst({
        where: {
          returnedAt: null,
          loan: { studentId: actor.id },
          copy: { bookId },
        },
        select: { id: true },
      });
      if (currentlyBorrowed) {
        throw new Error('Anda sedang meminjam eksemplar dari buku ini.');
      }

      // Aturan blokir denda / keterlambatan / tanggungan buku hilang
      const blockingPenalty = await tx.loanItem.findFirst({
        where: {
          loan: { studentId: actor.id },
          OR: [
            { returnedAt: null, dueDate: { lt: now } },
            { returnedAt: { not: null }, fineAmount: { gt: 0 }, isFinePaid: false },
            { isLostUnresolved: true },
          ],
        },
        select: { id: true },
      });
      if (blockingPenalty) {
        throw new Error(
          'Booking ditolak: Anda masih memiliki denda tertunggak, pinjaman terlambat, atau tanggungan buku hilang.'
        );
      }

      const availableCopies = await tx.bookCopy.findMany({
        where: {
          bookId,
          status: CopyStatus.AVAILABLE,
          condition: { not: 'HILANG' },
        },
        orderBy: [{ condition: 'asc' }, { copyCode: 'asc' }],
        take: 5,
      });

      let lockedCopy: { id: string; copyCode: string } | null = null;
      for (const candidate of availableCopies) {
        const claim = await tx.bookCopy.updateMany({
          where: { id: candidate.id, status: CopyStatus.AVAILABLE },
          data: { status: CopyStatus.RESERVED },
        });
        if (claim.count === 1) {
          lockedCopy = { id: candidate.id, copyCode: candidate.copyCode };
          break;
        }
      }

      if (!lockedCopy) {
        throw new Error('Maaf, stok buku ini baru saja habis dipinjam atau di-booking.');
      }

      const created = await tx.reservation.create({
        data: {
          studentId: actor.id,
          bookId,
          copyId: lockedCopy.id,
          status: ReservationStatus.ACTIVE,
          reservedAt: now,
          expiresAt,
        },
      });

      return {
        reservationId: created.id,
        copyCode: lockedCopy.copyCode,
        bookTitle: book.title,
      };
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'CREATE_RESERVATION',
      entityType: 'RESERVATION',
      entityId: res.reservationId,
      details: { bookId, bookTitle: res.bookTitle, copyCode: res.copyCode },
    });

    revalidatePortalPaths(bookId);
    return {
      ok: true,
      data: { copyCode: res.copyCode, expiresAt: expiresAt.toISOString() },
      message: `Booking berhasil! Unit ${res.copyCode} dikunci selama ${config.bookingExpiryHours} jam.`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal melakukan booking buku.',
    };
  }
}

export async function cancelOwnReservationAction(
  reservationId: string
): Promise<ActionResult> {
  const actor = await requireRole([Role.SISWA]);

  try {
    const res = await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        include: { copy: true, book: true },
      });

      if (
        !reservation ||
        reservation.studentId !== actor.id ||
        reservation.status !== ReservationStatus.ACTIVE
      ) {
        throw new Error('Booking aktif tidak ditemukan.');
      }

      await tx.reservation.update({
        where: { id: reservation.id },
        data: { status: ReservationStatus.CANCELLED },
      });

      await tx.bookCopy.updateMany({
        where: { id: reservation.copyId, status: CopyStatus.RESERVED },
        data: { status: CopyStatus.AVAILABLE },
      });

      return reservation;
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'CANCEL_RESERVATION',
      entityType: 'RESERVATION',
      entityId: res.id,
      details: { bookTitle: res.book.title, copyCode: res.copy.copyCode },
    });

    revalidatePortalPaths(res.bookId);
    return {
      ok: true,
      message: `Booking untuk "${res.book.title}" (${res.copy.copyCode}) telah dibatalkan.`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal membatalkan booking.',
    };
  }
}

export async function extendOwnLoanAction(
  loanItemId: string
): Promise<ActionResult<{ newDueDate: string }>> {
  const actor = await requireRole([Role.SISWA]);
  await expireStaleReservations();

  const config = await getLibraryConfig();
  const now = new Date();

  try {
    const res = await prisma.$transaction(async (tx) => {
      const item = await tx.loanItem.findUnique({
        where: { id: loanItemId },
        include: {
          loan: true,
          copy: { include: { book: true } },
        },
      });

      if (!item || item.loan.studentId !== actor.id) {
        throw new Error('Data pinjaman tidak ditemukan.');
      }

      if (item.returnedAt !== null) {
        throw new Error('Buku ini sudah dikembalikan.');
      }

      if (item.copy.book.isTextbook || !item.dueDate) {
        throw new Error(
          'Buku Paket Belajar tidak memiliki batas jatuh tempo sehingga tidak perlu diperpanjang.'
        );
      }

      if (item.extendedCount >= 1) {
        throw new Error('Pinjaman ini sudah pernah diperpanjang 1 kali (batas maksimal).');
      }

      if (item.dueDate < now) {
        throw new Error('Buku sudah melewati jatuh tempo dan tidak dapat diperpanjang.');
      }

      const otherBooking = await tx.reservation.findFirst({
        where: {
          bookId: item.copy.bookId,
          status: ReservationStatus.ACTIVE,
          studentId: { not: actor.id },
        },
        select: { id: true },
      });

      if (otherBooking) {
        throw new Error(
          'Perpanjangan tidak dapat dilakukan karena buku ini sedang di-booking oleh siswa lain.'
        );
      }

      const newDueDate = extendDueDate(item.dueDate, config.extensionDays);

      await tx.loanItem.update({
        where: { id: item.id },
        data: {
          dueDate: newDueDate,
          extendedCount: 1,
          extensionStatus: ExtensionStatus.APPROVED,
        },
      });

      return {
        itemId: item.id,
        copyCode: item.copy.copyCode,
        bookId: item.copy.bookId,
        bookTitle: item.copy.book.title,
        previousDueDate: item.dueDate,
        newDueDate,
      };
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'AUTO_EXTEND_LOAN',
      entityType: 'LOAN_ITEM',
      entityId: res.itemId,
      details: {
        copyCode: res.copyCode,
        bookTitle: res.bookTitle,
        extensionDays: config.extensionDays,
        previousDueDate: res.previousDueDate.toISOString(),
        newDueDate: res.newDueDate.toISOString(),
      },
    });

    revalidatePortalPaths(res.bookId);
    return {
      ok: true,
      data: { newDueDate: res.newDueDate.toISOString() },
      message: `Perpanjangan disetujui otomatis (+${config.extensionDays} hari) untuk "${res.bookTitle}".`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal memperpanjang pinjaman.',
    };
  }
}
