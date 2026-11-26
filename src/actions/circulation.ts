'use server';

import { CopyStatus, ReservationStatus, Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { getLibraryConfig } from '@/lib/system-config';
import { calculateDueDate, calculateFine } from '@/lib/fine-calculator';
import { expireStaleReservations } from '@/lib/reservations';
import type { ActionResult } from './users';

export interface StudentActiveLoanInfo {
  loanItemId: string;
  copyCode: string;
  bookTitle: string;
  isTextbook: boolean;
  borrowedAt: string;
  dueDate: string;
  isOverdue: boolean;
  overdueDays: number;
  estimatedFine: number;
}

export interface StudentUnpaidFineInfo {
  loanItemId: string;
  copyCode: string;
  bookTitle: string;
  returnedAt: string;
  fineAmount: number;
}

export interface StudentReservationInfo {
  id: string;
  copyId: string;
  copyCode: string;
  bookTitle: string;
  coverUrl: string | null;
  effectiveLocation: string;
  isTextbook: boolean;
  expiresAt: string;
}

export interface LookedUpStudent {
  id: string;
  username: string;
  fullName: string;
  className: string | null;
  activeLoans: StudentActiveLoanInfo[];
  unpaidFines: StudentUnpaidFineInfo[];
  activeReservations: StudentReservationInfo[];
  hasBlockingPenalty: boolean;
  loanDurationDays: number;
}

export interface BorrowCartItem {
  copyId: string;
  copyCode: string;
  bookId: string;
  title: string;
  author: string;
  coverUrl: string | null;
  effectiveLocation: string;
  isCustomLocation: boolean;
  isTextbook: boolean;
  dueDateIso: string;
  fromReservationId: string | null;
}

export interface SwapCandidateInfo {
  reservationId: string;
  bookedByName: string;
  bookedByUsername: string;
  bookTitle: string;
  targetCopyId: string;
  targetCopyCode: string;
  replacementCopyId: string;
  replacementCopyCode: string;
}

export interface BorrowLookupResult {
  ok: boolean;
  error?: string;
  data?: BorrowCartItem;
  swapCandidate?: SwapCandidateInfo;
}

export interface ReturnLookupInfo {
  loanItemId: string;
  loanCode: string;
  copyId: string;
  copyCode: string;
  bookTitle: string;
  author: string;
  coverUrl: string | null;
  effectiveLocation: string;
  studentName: string;
  studentUsername: string;
  studentClassName: string | null;
  borrowedAt: string;
  dueDate: string;
  isOverdue: boolean;
  overdueDays: number;
  fineAmount: number;
  finePerDay: number;
  maxFineAmount: number;
}

export interface ExemplarTraceResult {
  queryTimeMs: number;
  copy: {
    id: string;
    copyCode: string;
    status: CopyStatus;
    condition: string;
    effectiveLocation: string;
    isCustomLocation: boolean;
  };
  book: {
    id: string;
    title: string;
    author: string;
    coverUrl: string | null;
    shelfLocation: string;
    isTextbook: boolean;
  };
  activeBorrower: {
    loanCode: string;
    studentName: string;
    studentUsername: string;
    studentClassName: string | null;
    borrowedAt: string;
    dueDate: string;
    isOverdue: boolean;
    overdueDays: number;
    estimatedFine: number;
  } | null;
  activeReservation: {
    studentName: string;
    studentUsername: string;
    studentClassName: string | null;
    reservedAt: string;
    expiresAt: string;
  } | null;
  history: {
    loanItemId: string;
    loanCode: string;
    studentName: string;
    studentUsername: string;
    studentClassName: string | null;
    borrowedAt: string;
    dueDate: string;
    returnedAt: string | null;
    fineAmount: number;
    isFinePaid: boolean;
  }[];
}

function revalidateCirculationPaths() {
  revalidatePath('/petugas/sirkulasi');
  revalidatePath('/petugas/dashboard');
  revalidatePath('/petugas/tracing');
  revalidatePath('/petugas/katalog');
  revalidatePath('/petugas/anggota');
  revalidatePath('/admin/dashboard');
  revalidatePath('/siswa/katalog');
  revalidatePath('/siswa/pinjaman-saya');
  revalidatePath('/siswa/booking-saya');
}

export async function searchStudentsAction(query: string): Promise<
  ActionResult<
    {
      id: string;
      username: string;
      fullName: string;
      className: string | null;
    }[]
  >
> {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  const q = query.trim();
  if (!q) return { ok: true, data: [] };

  const users = await prisma.user.findMany({
    where: {
      role: Role.SISWA,
      isActive: true,
      OR: [
        { fullName: { contains: q, mode: 'insensitive' } },
        { username: { contains: q, mode: 'insensitive' } },
      ],
    },
    take: 8,
    orderBy: { fullName: 'asc' },
    select: {
      id: true,
      username: true,
      fullName: true,
      className: true,
    },
  });

  return { ok: true, data: users };
}

export async function lookupStudentAction(
  nimInput: string
): Promise<ActionResult<LookedUpStudent>> {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  await expireStaleReservations();

  const username = nimInput.trim();
  if (!username) {
    return { ok: false, error: 'Masukkan atau scan NIM siswa terlebih dahulu.' };
  }

  const [student, config] = await Promise.all([
    prisma.user.findUnique({
      where: { username },
      include: {
        studentLoans: {
          include: {
            items: {
              include: {
                copy: {
                  include: { book: true },
                },
              },
            },
          },
        },
        reservations: {
          where: { status: ReservationStatus.ACTIVE },
          include: {
            copy: true,
            book: true,
          },
          orderBy: { reservedAt: 'asc' },
        },
      },
    }),
    getLibraryConfig(),
  ]);

  if (!student || student.role !== Role.SISWA) {
    return { ok: false, error: `Siswa dengan NIM "${username}" tidak ditemukan.` };
  }

  if (!student.isActive) {
    return { ok: false, error: `Akun siswa ${student.fullName} sedang nonaktif.` };
  }

  const now = new Date();
  const activeLoans: StudentActiveLoanInfo[] = [];
  const unpaidFines: StudentUnpaidFineInfo[] = [];

  for (const header of student.studentLoans) {
    for (const item of header.items) {
      if (!item.returnedAt) {
        const fine = calculateFine(item.dueDate, now, config);
        activeLoans.push({
          loanItemId: item.id,
          copyCode: item.copy.copyCode,
          bookTitle: item.copy.book.title,
          isTextbook: item.copy.book.isTextbook,
          borrowedAt: item.borrowedAt.toISOString(),
          dueDate: item.dueDate.toISOString(),
          isOverdue: fine.isOverdue,
          overdueDays: fine.overdueDays,
          estimatedFine: fine.fineAmount,
        });
      } else if (item.fineAmount > 0 && !item.isFinePaid) {
        unpaidFines.push({
          loanItemId: item.id,
          copyCode: item.copy.copyCode,
          bookTitle: item.copy.book.title,
          returnedAt: item.returnedAt.toISOString(),
          fineAmount: item.fineAmount,
        });
      }
    }
  }

  const activeReservations: StudentReservationInfo[] = student.reservations.map((r) => ({
    id: r.id,
    copyId: r.copyId,
    copyCode: r.copy.copyCode,
    bookTitle: r.book.title,
    coverUrl: r.book.coverUrl,
    effectiveLocation: r.copy.customLocation || r.book.shelfLocation,
    isTextbook: r.book.isTextbook,
    expiresAt: r.expiresAt.toISOString(),
  }));

  const hasBlockingPenalty =
    unpaidFines.length > 0 || activeLoans.some((loan) => loan.isOverdue);

  return {
    ok: true,
    data: {
      id: student.id,
      username: student.username,
      fullName: student.fullName,
      className: student.className,
      activeLoans,
      unpaidFines,
      activeReservations,
      hasBlockingPenalty,
      loanDurationDays: config.loanDurationDays,
    },
  };
}

export async function lookupCopyForBorrowAction(
  copyCodeInput: string,
  studentId?: string
): Promise<BorrowLookupResult> {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  await expireStaleReservations();

  const copyCode = copyCodeInput.trim().toUpperCase();
  if (!copyCode) {
    return { ok: false, error: 'Masukkan atau scan kode eksemplar buku.' };
  }

  const [copy, config] = await Promise.all([
    prisma.bookCopy.findUnique({
      where: { copyCode },
      include: {
        book: true,
        loanItems: {
          where: { returnedAt: null },
          take: 1,
          include: { loan: { include: { student: true } } },
        },
        reservations: {
          where: { status: ReservationStatus.ACTIVE },
          take: 1,
          include: { student: true },
        },
      },
    }),
    getLibraryConfig(),
  ]);

  if (!copy) {
    return { ok: false, error: `Kode eksemplar "${copyCode}" tidak terdaftar.` };
  }

  if (copy.condition === 'HILANG') {
    return { ok: false, error: `Unit ${copy.copyCode} berstatus HILANG dan tidak dapat dipinjam.` };
  }

  if (copy.status === CopyStatus.BORROWED) {
    const holder = copy.loanItems[0]?.loan.student;
    return {
      ok: false,
      error: holder
        ? `Unit ${copy.copyCode} sedang dipinjam oleh ${holder.fullName} (${holder.username}).`
        : `Unit ${copy.copyCode} sedang dipinjam.`,
    };
  }

  const activeRes = copy.reservations[0];
  let fromReservationId: string | null = null;

  if (copy.status === CopyStatus.RESERVED) {
    if (!activeRes || !studentId || activeRes.studentId !== studentId) {
      if (activeRes) {
        // Cek apakah ada unit lain dari judul yang sama yang masih AVAILABLE untuk Smart Swap
        const replacement = await prisma.bookCopy.findFirst({
          where: {
            bookId: copy.bookId,
            id: { not: copy.id },
            status: CopyStatus.AVAILABLE,
            condition: { not: 'HILANG' },
          },
          orderBy: [{ condition: 'asc' }, { copyCode: 'asc' }],
          select: { id: true, copyCode: true },
        });

        if (replacement) {
          return {
            ok: false,
            error: `Unit ${copy.copyCode} sedang di-booking oleh ${activeRes.student.fullName} (${activeRes.student.username}), tetapi unit ${replacement.copyCode} masih tersedia.`,
            swapCandidate: {
              reservationId: activeRes.id,
              bookedByName: activeRes.student.fullName,
              bookedByUsername: activeRes.student.username,
              bookTitle: copy.book.title,
              targetCopyId: copy.id,
              targetCopyCode: copy.copyCode,
              replacementCopyId: replacement.id,
              replacementCopyCode: replacement.copyCode,
            },
          };
        }
      }

      return {
        ok: false,
        error: activeRes
          ? `Unit ${copy.copyCode} sedang di-booking oleh ${activeRes.student.fullName} (${activeRes.student.username}) dan tidak ada unit lain yang tersedia.`
          : `Unit ${copy.copyCode} sedang berstatus RESERVED.`,
      };
    }
    fromReservationId = activeRes.id;
  }

  if (studentId && !copy.book.isTextbook) {
    const now = new Date();
    const blockingItem = await prisma.loanItem.findFirst({
      where: {
        loan: { studentId },
        OR: [
          { returnedAt: null, dueDate: { lt: now } },
          { returnedAt: { not: null }, fineAmount: { gt: 0 }, isFinePaid: false },
        ],
      },
      select: { id: true },
    });

    if (blockingItem) {
      return {
        ok: false,
        error: `Diblokir: Siswa masih memiliki denda belum lunas atau pinjaman terlambat. Buku non-paket ("${copy.book.title}") tidak dapat dipinjam.`,
      };
    }
  }

  const dueDate = calculateDueDate(new Date(), config.loanDurationDays);

  return {
    ok: true,
    data: {
      copyId: copy.id,
      copyCode: copy.copyCode,
      bookId: copy.book.id,
      title: copy.book.title,
      author: copy.book.author,
      coverUrl: copy.book.coverUrl,
      effectiveLocation: copy.customLocation || copy.book.shelfLocation,
      isCustomLocation: Boolean(copy.customLocation),
      isTextbook: copy.book.isTextbook,
      dueDateIso: dueDate.toISOString(),
      fromReservationId,
    },
  };
}

/**
 * Smart Swap: Memindahkan reservasi aktif ke unit lain yang masih AVAILABLE
 * agar unit yang sudah dibawa siswa peminjam dapat langsung masuk keranjang.
 */
export async function swapReservationAndLookupAction(payload: {
  reservationId: string;
  targetCopyId: string;
  replacementCopyId: string;
  studentId: string;
}): Promise<BorrowLookupResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);
  await expireStaleReservations();

  try {
    const swapRes = await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: payload.reservationId },
        include: { copy: true, student: true, book: true },
      });

      if (
        !reservation ||
        reservation.status !== ReservationStatus.ACTIVE ||
        reservation.copyId !== payload.targetCopyId
      ) {
        throw new Error('Data booking tidak lagi aktif atau sudah berubah.');
      }

      const claimedReplacement = await tx.bookCopy.updateMany({
        where: {
          id: payload.replacementCopyId,
          bookId: reservation.bookId,
          status: CopyStatus.AVAILABLE,
          condition: { not: 'HILANG' },
        },
        data: { status: CopyStatus.RESERVED },
      });

      if (claimedReplacement.count !== 1) {
        throw new Error('Unit pengganti baru saja dipinjam atau di-booking orang lain.');
      }

      const replacementCopy = await tx.bookCopy.findUnique({
        where: { id: payload.replacementCopyId },
        select: { copyCode: true },
      });

      await tx.reservation.update({
        where: { id: reservation.id },
        data: { copyId: payload.replacementCopyId },
      });

      await tx.bookCopy.updateMany({
        where: { id: payload.targetCopyId, status: CopyStatus.RESERVED },
        data: { status: CopyStatus.AVAILABLE },
      });

      return {
        reservationId: reservation.id,
        bookTitle: reservation.book.title,
        bookedByUsername: reservation.student.username,
        oldCopyCode: reservation.copy.copyCode,
        newCopyCode: replacementCopy?.copyCode ?? '',
      };
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'SWAP_RESERVATION_COPY',
      entityType: 'RESERVATION',
      entityId: swapRes.reservationId,
      details: {
        bookTitle: swapRes.bookTitle,
        bookedByUsername: swapRes.bookedByUsername,
        fromCopyCode: swapRes.oldCopyCode,
        toCopyCode: swapRes.newCopyCode,
      },
    });

    revalidateCirculationPaths();
    return lookupCopyForBorrowAction(swapRes.oldCopyCode, payload.studentId);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal menukar unit booking.',
    };
  }
}

export async function createLoanTransactionAction(payload: {
  studentId: string;
  copyIds: string[];
}): Promise<ActionResult<{ loanCode: string; count: number }>> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);
  await expireStaleReservations();

  const uniqueCopyIds = Array.from(new Set(payload.copyIds)).filter(Boolean);
  if (!payload.studentId || uniqueCopyIds.length === 0) {
    return { ok: false, error: 'Pilih siswa dan minimal 1 eksemplar buku.' };
  }

  const config = await getLibraryConfig();
  const now = new Date();
  const dueDate = calculateDueDate(now, config.loanDurationDays);

  // Format kode transaksi: TRX-YYYYMMDD-XXX (WIB)
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const datePart = wibNow.toISOString().slice(0, 10).replace(/-/g, '');

  try {
    const result = await prisma.$transaction(async (tx) => {
      const student = await tx.user.findUnique({ where: { id: payload.studentId } });
      if (!student || student.role !== Role.SISWA || !student.isActive) {
        throw new Error('Akun siswa tidak ditemukan atau tidak aktif.');
      }

      const blockingPenalty = await tx.loanItem.findFirst({
        where: {
          loan: { studentId: student.id },
          OR: [
            { returnedAt: null, dueDate: { lt: now } },
            { returnedAt: { not: null }, fineAmount: { gt: 0 }, isFinePaid: false },
          ],
        },
        select: { id: true },
      });

      const copies = await tx.bookCopy.findMany({
        where: { id: { in: uniqueCopyIds } },
        include: {
          book: true,
          reservations: { where: { status: ReservationStatus.ACTIVE } },
        },
      });

      if (copies.length !== uniqueCopyIds.length) {
        throw new Error('Sebagian unit eksemplar tidak ditemukan di database.');
      }

      const reservationIdsToFulfill: string[] = [];

      for (const copy of copies) {
        if (copy.condition === 'HILANG') {
          throw new Error(`Unit ${copy.copyCode} berstatus HILANG.`);
        }
        if (copy.status === CopyStatus.BORROWED) {
          throw new Error(`Unit ${copy.copyCode} sudah sedang dipinjam.`);
        }
        if (copy.status === CopyStatus.RESERVED) {
          const ownRes = copy.reservations.find((r) => r.studentId === student.id);
          if (!ownRes) {
            throw new Error(`Unit ${copy.copyCode} sedang di-booking siswa lain.`);
          }
          reservationIdsToFulfill.push(ownRes.id);
        }
        if (blockingPenalty && !copy.book.isTextbook) {
          throw new Error(
            `Siswa memiliki denda/keterlambatan sehingga tidak diizinkan meminjam "${copy.book.title}" (kecuali Buku Paket Belajar).`
          );
        }
      }

      const todayCount = await tx.loanHeader.count({
        where: { loanCode: { startsWith: `TRX-${datePart}-` } },
      });
      const randomSuffix = Math.random().toString(36).slice(2, 4).toUpperCase();
      const loanCode = `TRX-${datePart}-${String(todayCount + 1).padStart(3, '0')}-${randomSuffix}`;

      const header = await tx.loanHeader.create({
        data: {
          loanCode,
          studentId: student.id,
          officerId: actor.id,
          items: {
            create: copies.map((c) => ({
              copyId: c.id,
              borrowedAt: now,
              dueDate,
            })),
          },
        },
      });

      await tx.bookCopy.updateMany({
        where: { id: { in: uniqueCopyIds } },
        data: { status: CopyStatus.BORROWED },
      });

      if (reservationIdsToFulfill.length > 0) {
        await tx.reservation.updateMany({
          where: { id: { in: reservationIdsToFulfill } },
          data: { status: ReservationStatus.FULFILLED },
        });
      }

      return {
        headerId: header.id,
        loanCode: header.loanCode,
        studentUsername: student.username,
        copyCodes: copies.map((c) => c.copyCode),
      };
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'CREATE_LOAN',
      entityType: 'LOAN',
      entityId: result.headerId,
      details: {
        loanCode: result.loanCode,
        studentUsername: result.studentUsername,
        copyCodes: result.copyCodes,
      },
    });

    revalidateCirculationPaths();
    return {
      ok: true,
      data: { loanCode: result.loanCode, count: result.copyCodes.length },
      message: `Transaksi ${result.loanCode} berhasil (${result.copyCodes.length} buku).`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal menyimpan transaksi peminjaman.',
    };
  }
}

export async function lookupLoanForReturnAction(
  copyCodeInput: string
): Promise<ActionResult<ReturnLookupInfo>> {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  const copyCode = copyCodeInput.trim().toUpperCase();
  if (!copyCode) {
    return { ok: false, error: 'Masukkan atau scan kode eksemplar buku.' };
  }

  const [copy, config] = await Promise.all([
    prisma.bookCopy.findUnique({
      where: { copyCode },
      include: {
        book: true,
        loanItems: {
          where: { returnedAt: null },
          orderBy: { borrowedAt: 'desc' },
          take: 1,
          include: {
            loan: {
              include: {
                student: true,
              },
            },
          },
        },
      },
    }),
    getLibraryConfig(),
  ]);

  if (!copy) {
    return { ok: false, error: `Kode eksemplar "${copyCode}" tidak ditemukan.` };
  }

  const activeItem = copy.loanItems[0];
  if (!activeItem) {
    return {
      ok: false,
      error: `Unit ${copy.copyCode} ("${copy.book.title}") tidak sedang berstatus dipinjam.`,
    };
  }

  const fine = calculateFine(activeItem.dueDate, new Date(), config);

  return {
    ok: true,
    data: {
      loanItemId: activeItem.id,
      loanCode: activeItem.loan.loanCode,
      copyId: copy.id,
      copyCode: copy.copyCode,
      bookTitle: copy.book.title,
      author: copy.book.author,
      coverUrl: copy.book.coverUrl,
      effectiveLocation: copy.customLocation || copy.book.shelfLocation,
      studentName: activeItem.loan.student.fullName,
      studentUsername: activeItem.loan.student.username,
      studentClassName: activeItem.loan.student.className,
      borrowedAt: activeItem.borrowedAt.toISOString(),
      dueDate: activeItem.dueDate.toISOString(),
      isOverdue: fine.isOverdue,
      overdueDays: fine.overdueDays,
      fineAmount: fine.fineAmount,
      finePerDay: config.finePerDay,
      maxFineAmount: config.maxFineAmount,
    },
  };
}

export async function confirmReturnAction(payload: {
  loanItemId: string;
  payFineNow: boolean;
}): Promise<ActionResult<{ fineAmount: number; isFinePaid: boolean }>> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);
  const config = await getLibraryConfig();
  const now = new Date();

  try {
    const res = await prisma.$transaction(async (tx) => {
      const item = await tx.loanItem.findUnique({
        where: { id: payload.loanItemId },
        include: {
          copy: { include: { book: true } },
          loan: { include: { student: true } },
        },
      });

      if (!item || item.returnedAt !== null) {
        throw new Error('Item peminjaman tidak ditemukan atau sudah dikembalikan.');
      }

      const fine = calculateFine(item.dueDate, now, config);
      const isFinePaid = fine.fineAmount > 0 ? payload.payFineNow : false;

      await tx.loanItem.update({
        where: { id: item.id },
        data: {
          returnedAt: now,
          fineAmount: fine.fineAmount,
          isFinePaid,
        },
      });

      await tx.bookCopy.update({
        where: { id: item.copyId },
        data: { status: CopyStatus.AVAILABLE },
      });

      return {
        loanItemId: item.id,
        loanCode: item.loan.loanCode,
        copyCode: item.copy.copyCode,
        studentUsername: item.loan.student.username,
        fineAmount: fine.fineAmount,
        isFinePaid,
      };
    });

    await createAuditLog({
      actorId: actor.id,
      action: res.fineAmount > 0 && res.isFinePaid ? 'RETURN_BOOK_AND_PAY_FINE' : 'RETURN_BOOK',
      entityType: 'LOAN_ITEM',
      entityId: res.loanItemId,
      details: {
        loanCode: res.loanCode,
        copyCode: res.copyCode,
        studentUsername: res.studentUsername,
        fineAmount: res.fineAmount,
        isFinePaid: res.isFinePaid,
      },
    });

    revalidateCirculationPaths();
    return {
      ok: true,
      data: { fineAmount: res.fineAmount, isFinePaid: res.isFinePaid },
      message:
        res.fineAmount > 0
          ? res.isFinePaid
            ? `Pengembalian ${res.copyCode} & pelunasan denda Rp${res.fineAmount.toLocaleString('id-ID')} berhasil.`
            : `Pengembalian ${res.copyCode} berhasil dicatat dengan tunggakan denda Rp${res.fineAmount.toLocaleString('id-ID')}.`
          : `Pengembalian ${res.copyCode} berhasil dikonfirmasi.`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal memproses pengembalian.',
    };
  }
}

export async function settleUnpaidFineAction(loanItemId: string): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const item = await prisma.loanItem.findUnique({
    where: { id: loanItemId },
    include: {
      copy: true,
      loan: { include: { student: true } },
    },
  });

  if (!item || item.fineAmount <= 0 || item.isFinePaid) {
    return { ok: false, error: 'Data denda tertunggak tidak ditemukan atau sudah lunas.' };
  }

  await prisma.loanItem.update({
    where: { id: loanItemId },
    data: { isFinePaid: true },
  });

  await createAuditLog({
    actorId: actor.id,
    action: 'PAY_FINE',
    entityType: 'LOAN_ITEM',
    entityId: item.id,
    details: {
      copyCode: item.copy.copyCode,
      studentUsername: item.loan.student.username,
      fineAmount: item.fineAmount,
    },
  });

  revalidateCirculationPaths();
  return {
    ok: true,
    message: `Denda ${item.copy.copyCode} sebesar Rp${item.fineAmount.toLocaleString('id-ID')} ditandai lunas.`,
  };
}

export async function cancelReservationByStaffAction(
  reservationId: string
): Promise<ActionResult> {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  try {
    const res = await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        include: { copy: true, student: true },
      });

      if (!reservation || reservation.status !== ReservationStatus.ACTIVE) {
        throw new Error('Reservasi aktif tidak ditemukan.');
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
      details: {
        copyCode: res.copy.copyCode,
        studentUsername: res.student.username,
      },
    });

    revalidateCirculationPaths();
    return { ok: true, message: `Booking unit ${res.copy.copyCode} dibatalkan.` };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Gagal membatalkan booking.',
    };
  }
}

export async function traceExemplarData(
  copyCodeInput: string
): Promise<ActionResult<ExemplarTraceResult>> {
  const startedAt = Date.now();
  await expireStaleReservations();

  const copyCode = copyCodeInput.trim().toUpperCase();
  if (!copyCode) {
    return { ok: false, error: 'Masukkan atau scan kode eksemplar.' };
  }

  const [copy, config] = await Promise.all([
    prisma.bookCopy.findUnique({
      where: { copyCode },
      include: {
        book: true,
        reservations: {
          where: { status: ReservationStatus.ACTIVE },
          take: 1,
          include: { student: true },
        },
        loanItems: {
          orderBy: { borrowedAt: 'desc' },
          take: 5,
          include: {
            loan: {
              include: { student: true },
            },
          },
        },
      },
    }),
    getLibraryConfig(),
  ]);

  if (!copy) {
    return { ok: false, error: `Eksemplar dengan kode "${copyCode}" tidak ditemukan.` };
  }

  const now = new Date();
  const activeItem = copy.loanItems.find((item) => item.returnedAt === null);
  const activeFine = activeItem ? calculateFine(activeItem.dueDate, now, config) : null;
  const activeRes = copy.reservations[0] ?? null;

  return {
    ok: true,
    data: {
      queryTimeMs: Date.now() - startedAt,
      copy: {
        id: copy.id,
        copyCode: copy.copyCode,
        status: copy.status,
        condition: copy.condition,
        effectiveLocation: copy.customLocation || copy.book.shelfLocation,
        isCustomLocation: Boolean(copy.customLocation),
      },
      book: {
        id: copy.book.id,
        title: copy.book.title,
        author: copy.book.author,
        coverUrl: copy.book.coverUrl,
        shelfLocation: copy.book.shelfLocation,
        isTextbook: copy.book.isTextbook,
      },
      activeBorrower: activeItem
        ? {
            loanCode: activeItem.loan.loanCode,
            studentName: activeItem.loan.student.fullName,
            studentUsername: activeItem.loan.student.username,
            studentClassName: activeItem.loan.student.className,
            borrowedAt: activeItem.borrowedAt.toISOString(),
            dueDate: activeItem.dueDate.toISOString(),
            isOverdue: activeFine?.isOverdue ?? false,
            overdueDays: activeFine?.overdueDays ?? 0,
            estimatedFine: activeFine?.fineAmount ?? 0,
          }
        : null,
      activeReservation: activeRes
        ? {
            studentName: activeRes.student.fullName,
            studentUsername: activeRes.student.username,
            studentClassName: activeRes.student.className,
            reservedAt: activeRes.reservedAt.toISOString(),
            expiresAt: activeRes.expiresAt.toISOString(),
          }
        : null,
      history: copy.loanItems.map((item) => ({
        loanItemId: item.id,
        loanCode: item.loan.loanCode,
        studentName: item.loan.student.fullName,
        studentUsername: item.loan.student.username,
        studentClassName: item.loan.student.className,
        borrowedAt: item.borrowedAt.toISOString(),
        dueDate: item.dueDate.toISOString(),
        returnedAt: item.returnedAt ? item.returnedAt.toISOString() : null,
        fineAmount: item.fineAmount,
        isFinePaid: item.isFinePaid,
      })),
    },
  };
}

export async function traceExemplarAction(
  copyCodeInput: string
): Promise<ActionResult<ExemplarTraceResult>> {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  return traceExemplarData(copyCodeInput);
}

