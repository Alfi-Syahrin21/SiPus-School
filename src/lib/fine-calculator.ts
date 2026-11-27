const MS_PER_DAY = 1000 * 60 * 60 * 24;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Menghitung tanggal jatuh tempo tepat di akhir hari (23:59:59 WIB)
 * setelah menambahkan sejumlah hari kalender.
 */
export function calculateDueDate(fromDate: Date, durationDays: number): Date {
  const wibTime = new Date(fromDate.getTime() + WIB_OFFSET_MS);
  wibTime.setUTCDate(wibTime.getUTCDate() + durationDays);
  wibTime.setUTCHours(23, 59, 59, 999);
  return new Date(wibTime.getTime() - WIB_OFFSET_MS);
}

/**
 * Menambahkan hari perpanjangan terhadap dueDate yang sudah ada.
 */
export function extendDueDate(currentDueDate: Date, extensionDays: number): Date {
  return new Date(currentDueDate.getTime() + extensionDays * MS_PER_DAY);
}

export interface FineCalculationResult {
  isOverdue: boolean;
  overdueDays: number;
  fineAmount: number;
}

/**
 * Menghitung jumlah hari terlambat & nominal denda:
 * Total Denda = min(hari_terlambat * finePerDay, maxFineAmount)
 * Jika dueDate === null (Buku Paket Belajar), selalu bebas denda.
 */
export function calculateFine(
  dueDate: Date | null | undefined,
  referenceDate: Date = new Date(),
  options: { finePerDay?: number; maxFineAmount?: number } = {}
): FineCalculationResult {
  if (!dueDate) {
    return { isOverdue: false, overdueDays: 0, fineAmount: 0 };
  }

  const finePerDay = options.finePerDay ?? 500;
  const maxFineAmount = options.maxFineAmount ?? 100000;

  const diffMs = referenceDate.getTime() - dueDate.getTime();
  if (diffMs <= 0) {
    return { isOverdue: false, overdueDays: 0, fineAmount: 0 };
  }

  const overdueDays = Math.max(1, Math.ceil(diffMs / MS_PER_DAY));
  const fineAmount = Math.min(overdueDays * finePerDay, maxFineAmount);

  return {
    isOverdue: true,
    overdueDays,
    fineAmount,
  };
}
