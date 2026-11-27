import { prisma } from './prisma';

export interface LibraryConfigValues {
  loanDurationDays: number;
  extensionDays: number;
  finePerDay: number;
  maxFineAmount: number;
  bookingExpiryHours: number;
  maxActiveBookings: number;
  studentMajors: string[];
  studentClassGroups: string[];
}

export const DEFAULT_LIBRARY_CONFIG: LibraryConfigValues = {
  loanDurationDays: 7,
  extensionDays: 3,
  finePerDay: 500,
  maxFineAmount: 100000,
  bookingExpiryHours: 24,
  maxActiveBookings: 2,
  studentMajors: ['MIPA', 'IPS'],
  studentClassGroups: ['1', '2', '3', '4', '5', '6', '7', '8'],
};

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) || parsed < 0 ? fallback : parsed;
}

function parseList(raw: string | undefined, fallback: string[]): string[] {
  if (!raw) return fallback;
  const items = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : fallback;
}

export async function getLibraryConfig(): Promise<LibraryConfigValues> {
  const rows = await prisma.systemConfig.findMany({
    select: { key: true, value: true },
  });

  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    loanDurationDays: parsePositiveInt(
      map.get('loan_duration_days'),
      DEFAULT_LIBRARY_CONFIG.loanDurationDays
    ),
    extensionDays: parsePositiveInt(
      map.get('extension_days'),
      DEFAULT_LIBRARY_CONFIG.extensionDays
    ),
    finePerDay: parsePositiveInt(
      map.get('fine_per_day'),
      DEFAULT_LIBRARY_CONFIG.finePerDay
    ),
    maxFineAmount: parsePositiveInt(
      map.get('max_fine_amount'),
      DEFAULT_LIBRARY_CONFIG.maxFineAmount
    ),
    bookingExpiryHours: parsePositiveInt(
      map.get('booking_expiry_hours'),
      DEFAULT_LIBRARY_CONFIG.bookingExpiryHours
    ),
    maxActiveBookings: parsePositiveInt(
      map.get('max_active_bookings'),
      DEFAULT_LIBRARY_CONFIG.maxActiveBookings
    ),
    studentMajors: parseList(
      map.get('student_majors'),
      DEFAULT_LIBRARY_CONFIG.studentMajors
    ),
    studentClassGroups: parseList(
      map.get('student_class_groups'),
      DEFAULT_LIBRARY_CONFIG.studentClassGroups
    ),
  };
}
