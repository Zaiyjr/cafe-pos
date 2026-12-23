// ເວລາທຸລະກິດຂອງຮ້ານ — ລາວ/ວຽງຈັນ ເປັນ UTC+7 ຄົງທີ່ (ບໍ່ມີ DST)
// ໃຊ້ helper ເຫຼົ່ານີ້ແທນ startOfDay/startOfWeek ຂອງ date-fns ເພື່ອບໍ່ໃຫ້ຂຶ້ນກັບ timezone ຂອງ server.
export const APP_TIMEZONE = 'Asia/Vientiane';
export const APP_TIMEZONE_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface ZonedParts {
  year: number;
  month: number; // 0-based
  day: number;
  weekday: number; // 0 = Sunday
  hour: number;
  minute: number;
}

export function zonedParts(date: Date): ZonedParts {
  const shifted = new Date(date.getTime() + APP_TIMEZONE_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** ສ້າງ Date ຈາກ ປີ/ເດືອນ/ວັນ ຕາມເວລາລາວ (month 0-based) */
export function laoDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day) - APP_TIMEZONE_OFFSET_MS);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function startOfLaoDay(date: Date = new Date()): Date {
  const p = zonedParts(date);
  return laoDate(p.year, p.month, p.day);
}

export function startOfLaoWeek(date: Date = new Date()): Date {
  const dayStart = startOfLaoDay(date);
  const weekday = zonedParts(dayStart).weekday;
  return addDays(dayStart, -((weekday + 6) % 7)); // ອາທິດເລີ່ມວັນຈັນ
}

export function startOfLaoMonth(date: Date = new Date()): Date {
  const p = zonedParts(date);
  return laoDate(p.year, p.month, 1);
}

export function startOfLaoMonthOffset(date: Date, offset: number): Date {
  const p = zonedParts(date);
  return laoDate(p.year, p.month + offset, 1);
}

export function endOfLaoMonthExclusive(date: Date = new Date()): Date {
  return startOfLaoMonthOffset(date, 1);
}

export function startOfLaoYear(date: Date = new Date()): Date {
  const p = zonedParts(date);
  return laoDate(p.year, 0, 1);
}

export function startOfLaoYearOffset(date: Date, offset: number): Date {
  const p = zonedParts(date);
  return laoDate(p.year + offset, 0, 1);
}

export function endOfLaoYearExclusive(date: Date = new Date()): Date {
  const p = zonedParts(date);
  return laoDate(p.year + 1, 0, 1);
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** ວັນທີ່ແບບ YYYY-MM-DD ຕາມເວລາລາວ — ໃຊ້ group ຍອດຂາຍ */
export function laoDateKey(date: Date): string {
  const p = zonedParts(date);
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}`;
}

/** ເດືອນແບບ YYYY-MM ຕາມເວລາລາວ */
export function laoMonthKey(date: Date): string {
  const p = zonedParts(date);
  return `${p.year}-${pad(p.month + 1)}`;
}

export function laoDayOfMonth(date: Date): number {
  return zonedParts(date).day;
}

export function laoWeekday(date: Date): number {
  return zonedParts(date).weekday;
}

/** ອ່ານ YYYY-MM-DD ເປັນເວລາເລີ່ມຕົ້ນຂອງວັນນັ້ນ (ລາວ) */
export function startOfLaoDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = laoDate(year, month, day);
  const check = zonedParts(date);
  if (check.year !== year || check.month !== month || check.day !== day) return null;
  return date;
}

/** ອ່ານ YYYY-MM ເປັນໄລຍະ [start, end) ຕາມເວລາລາວ */
export function laoMonthRange(key: string): { start: Date; end: Date } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { start: laoDate(year, month, 1), end: laoDate(year, month + 1, 1) };
}

/**
 * ອ່ານຂອບເຂດຈາກ query string.
 * - date-only (YYYY-MM-DD): ຕາມເວລາລາວ, ຂອບເທິງ +1 ວັນ (end exclusive)
 * - ISO timestamp: ໃຊ້ຕາມນັ້ນ
 */
export function parseRangeBoundary(value: string, endExclusive: boolean): Date | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const start = startOfLaoDateKey(value);
    return start ? (endExclusive ? addDays(start, 1) : start) : null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
