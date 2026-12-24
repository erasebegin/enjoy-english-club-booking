/** Class lengths offered by the booking page (the API also accepts 90). */
export const LESSON_DURATIONS = [30, 60] as const;
export type LessonDuration = (typeof LESSON_DURATIONS)[number];
export const DEFAULT_LESSON_MINUTES: LessonDuration = 60;

/** The calendar offers the current month plus the next two months. */
export const BOOKING_MONTHS = 3;

export interface BookingWindow {
  today: Date;
  lastAvailableDate: Date;
}

/** Minimal shape needed from an API slot to build the local timetable. */
export interface SlotLike {
  scheduleId: string;
  slotStart: string;
  slotEnd: string;
  durationMinutes: number;
  taken?: boolean;
}

/** A bookable time, ready for display in the visitor's local timezone. */
export interface SlotOption {
  scheduleId: string;
  /** UTC ISO string exactly as returned by the API. Sent back when booking. */
  slotStart: string;
  slotEnd: string;
  start: Date;
  end: Date;
  timeLabel: string;
  endTimeLabel: string;
  /** Local start–end range, e.g. "08:00–08:30". */
  timeRangeLabel: string;
  durationMinutes: number;
}

/** Local calendar date key ("YYYY-MM-DD") → bookable times on that day. */
export type SlotSchedule = ReadonlyMap<string, readonly SlotOption[]>;

const DAY_MS = 86_400_000;

const WEEKDAY_NAMES = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
] as const;

const WEEKDAY_SHORT = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;

/** Monday-first labels for the calendar header. */
export const WEEKDAY_LABELS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"] as const;

/* -------------------------------------------------------------------------- */
/* Calendar helpers                                                            */
/* -------------------------------------------------------------------------- */

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function createBookingWindow(now: Date = new Date()): BookingWindow {
  const today = startOfLocalDay(now);
  const lastAvailableDate = new Date(today.getFullYear(), today.getMonth() + BOOKING_MONTHS, 0);
  return { today, lastAvailableDate };
}

export function monthStart(today: Date, offset: number): Date {
  return new Date(today.getFullYear(), today.getMonth() + offset, 1);
}

export function daysInMonth(month: Date): number {
  return new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
}

/** Number of empty cells before the 1st when the week starts on Monday. */
export function mondayFirstBlankCount(month: Date): number {
  return (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
}

export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dateKeyForDay(month: Date, day: number): string {
  return localDateKey(new Date(month.getFullYear(), month.getMonth(), day));
}

/** Parses a local "YYYY-MM-DD" key, returning null for anything invalid. */
export function parseLocalDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Whole calendar days between two local dates, inclusive of both ends. */
export function countCalendarDaysInclusive(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.max(1, Math.round((end - start) / DAY_MS) + 1);
}

/* -------------------------------------------------------------------------- */
/* API slots → local timetable                                                 */
/* -------------------------------------------------------------------------- */

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatLocalTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Converts the API's UTC slots into grouped local dates/times.
 *
 * - Past/today's slots are dropped (the first bookable day is tomorrow).
 * - Taken slots are ignored, and duplicate local times from overlapping
 *   schedules collapse to the first free one.
 * - Only dates inside the current + next-two-months window are kept.
 */
export function buildSlotSchedule(
  slots: readonly SlotLike[],
  range: BookingWindow,
  now: Date = new Date(),
): SlotSchedule {
  const byDate = new Map<string, SlotOption[]>();
  const nowMs = now.getTime();
  const todayMs = range.today.getTime();
  const lastMs = range.lastAvailableDate.getTime();

  for (const slot of slots) {
    if (slot.taken) continue;

    const start = new Date(slot.slotStart);
    const end = new Date(slot.slotEnd);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    if (start.getTime() <= nowMs) continue;

    const day = startOfLocalDay(start);
    if (day.getTime() <= todayMs || day.getTime() > lastMs) continue;

    const key = localDateKey(day);
    const timeLabel = formatLocalTime(start);
    const endTimeLabel = formatLocalTime(end);
    const existing = byDate.get(key);
    const option: SlotOption = {
      scheduleId: slot.scheduleId,
      slotStart: slot.slotStart,
      slotEnd: slot.slotEnd,
      start,
      end,
      timeLabel,
      endTimeLabel,
      timeRangeLabel: `${timeLabel}–${endTimeLabel}`,
      durationMinutes: slot.durationMinutes,
    };

    if (!existing) {
      byDate.set(key, [option]);
    } else if (!existing.some((item) => item.timeLabel === timeLabel)) {
      existing.push(option);
    }
  }

  for (const options of byDate.values()) {
    options.sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  return byDate;
}

/* -------------------------------------------------------------------------- */
/* Formatting                                                                  */
/* -------------------------------------------------------------------------- */

export function formatMonthLabel(month: Date): string {
  return `${month.getFullYear()}年${month.getMonth() + 1}月`;
}

/** e.g. "12月26日 星期六" */
export function formatDateHeading(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAY_NAMES[date.getDay()]}`;
}

/** e.g. "12月26日（周六）" */
export function formatDateWithWeekday(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日（${WEEKDAY_SHORT[date.getDay()]}）`;
}

/** e.g. "2026年12月26日 星期六" */
export function formatFullDateLabel(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAY_NAMES[date.getDay()]}`;
}

export function localTimeZoneLabel(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone?.replaceAll("_", " ") || "本地时间";
  } catch {
    return "本地时间";
  }
}
