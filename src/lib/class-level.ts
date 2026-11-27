const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface StudentClassInput {
  entryYear?: number | null;
  major?: string | null;
  classGroup?: string | null;
  className?: string | null;
}

/**
 * Menghitung tingkat kelas siswa secara otomatis berdasarkan Tahun Masuk (naik tingkat setiap 1 Juli WIB).
 * Contoh: pada Nov 2026 -> Tahun Ajaran mulai Jul 2026:
 * - Masuk 2026 -> X
 * - Masuk 2025 -> XI
 * - Masuk 2024 -> XII
 * - Masuk <= 2023 -> Alumni
 */
export function getGradeLevelFromEntryYear(entryYear: number, referenceDate = new Date()): string {
  const wib = new Date(referenceDate.getTime() + WIB_OFFSET_MS);
  const year = wib.getUTCFullYear();
  const month = wib.getUTCMonth() + 1; // 1..12

  const academicStartYear = month >= 7 ? year : year - 1;
  const diff = academicStartYear - entryYear;

  if (diff < 0) return 'Calon Siswa';
  if (diff === 0) return 'X';
  if (diff === 1) return 'XI';
  if (diff === 2) return 'XII';
  return 'Alumni';
}

export function computeStudentClassLabel(
  input: StudentClassInput,
  referenceDate = new Date()
): string | null {
  if (input.entryYear) {
    const grade = getGradeLevelFromEntryYear(input.entryYear, referenceDate);
    if (grade === 'Alumni' || grade === 'Calon Siswa') {
      const suffix = [input.major, input.classGroup].filter(Boolean).join(' ');
      return suffix ? `${grade} (${input.entryYear} • ${suffix})` : `${grade} (${input.entryYear})`;
    }
    const parts = [grade, input.major, input.classGroup].filter(Boolean);
    return parts.join(' ');
  }

  return input.className || null;
}

export function getDefaultEntryYearOptions(referenceDate = new Date()): number[] {
  const wib = new Date(referenceDate.getTime() + WIB_OFFSET_MS);
  const currentYear = wib.getUTCFullYear();
  return [currentYear + 1, currentYear, currentYear - 1, currentYear - 2, currentYear - 3];
}

