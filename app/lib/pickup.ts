// Store time helpers.
// Pickup times are "store wall-clock" times: a calendar day plus minutes after
// midnight in Naperville. Every conversion between that and a JavaScript Date
// goes through this file, which always passes the store's time zone, so the
// app gives the same answers on a laptop and on a server set to UTC.

export const STORE_TIME_ZONE = 'America/Chicago';

// Students pick a 30-minute slot inside a pickup window.
export const SLOT_MINUTES = 30;

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

// A day in the store's calendar, as "YYYY-MM-DD", plus minutes after midnight.
export type StoreParts = { ymd: string; minutes: number };

export type TimeRange = { start: Date; end: Date };

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: STORE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Where a moment falls on the store's calendar and clock.
export function dateToStoreParts(date: Date): StoreParts {
  const parts: Record<string, string> = {};
  for (const part of partsFormatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }
  return {
    ymd: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function parseYmd(ymd: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) {
    throw new Error(`Expected a date like 2027-01-12, got "${ymd}"`);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

// The store's offset from UTC, in minutes, at a given moment
// (-360 in winter, -300 during daylight saving time).
function storeUtcOffsetMinutes(date: Date) {
  const { ymd, minutes } = dateToStoreParts(date);
  const { year, month, day } = parseYmd(ymd);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, 0, minutes);
  const wholeMinute = Math.floor(date.getTime() / MINUTE_MS) * MINUTE_MS;
  return Math.round((wallClockAsUtc - wholeMinute) / MINUTE_MS);
}

// The moment when the store's clock reads `minutes` after midnight on `ymd`.
// storeDateTimeToDate('2027-01-12', 9 * 60 + 30) is 9:30 AM in Naperville.
export function storeDateTimeToDate(ymd: string, minutes: number): Date {
  const { year, month, day } = parseYmd(ymd);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, 0, minutes);
  // Guess with the offset at the wall-clock time read as UTC, then correct it
  // once more in case daylight saving time starts or ends in between.
  let guess = wallClockAsUtc;
  for (let i = 0; i < 2; i++) {
    guess = wallClockAsUtc - storeUtcOffsetMinutes(new Date(guess)) * MINUTE_MS;
  }
  return new Date(guess);
}

// Today's date on the store's calendar, as "YYYY-MM-DD".
export function storeToday(now: Date = new Date()): string {
  return dateToStoreParts(now).ymd;
}

// The calendar day `days` after `ymd` (negative goes back).
export function addDays(ymd: string, days: number): string {
  const { year, month, day } = parseYmd(ymd);
  return new Date(Date.UTC(year, month - 1, day) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

// 570 -> "09:30", the format of <input type="time">.
export function minutesToTimeString(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

// "09:30" -> 570. Returns null for anything that isn't a 24-hour HH:MM time.
export function timeStringToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

// The 30-minute pickup slots inside a window, as the legacy checkout page
// generated them: one starting every 30 minutes, with the last one cut short
// if the window doesn't divide evenly.
export function slotsForWindow(window: TimeRange): TimeRange[] {
  const slots: TimeRange[] = [];
  const endMs = window.end.getTime();
  for (let startMs = window.start.getTime(); startMs < endMs; startMs += SLOT_MINUTES * MINUTE_MS) {
    slots.push({
      start: new Date(startMs),
      end: new Date(Math.min(startMs + SLOT_MINUTES * MINUTE_MS, endMs)),
    });
  }
  return slots;
}

const dayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: STORE_TIME_ZONE,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: STORE_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
});

// "1:00 PM – 1:30 PM". Accepts Dates or ISO strings.
export function formatTimeRange(start: Date | string, end: Date | string): string {
  return `${timeFormatter.format(new Date(start))} – ${timeFormatter.format(new Date(end))}`;
}

// "Wed, May 13". Accepts a Date, an ISO string or a "YYYY-MM-DD" store day.
export function formatDay(day: Date | string): string {
  const date = typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? storeDateTimeToDate(day, 12 * 60)
    : new Date(day);
  return dayFormatter.format(date);
}

// "Wed, May 13, 1:00 PM – 1:30 PM". Accepts Dates or ISO strings.
export function formatPickup(start: Date | string, end: Date | string): string {
  return `${formatDay(start)}, ${formatTimeRange(start, end)}`;
}

// 0 for Sunday through 6 for Saturday.
export function weekdayOf(ymd: string): number {
  const { year, month, day } = parseYmd(ymd);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

// The 14 store days a pickup calendar shows: this week's Sunday, moved by
// `offset` two-week steps (the pages' ?offset=).
export function calendarDays(offset: number, now: Date = new Date()): string[] {
  const today = storeToday(now);
  const firstDay = addDays(today, -weekdayOf(today) + offset * 14);
  return Array.from({ length: 14 }, (_, i) => addDays(firstDay, i));
}

// Students can pick up from tomorrow through this many days from today.
export const ORDER_DAYS_AHEAD = 14;

// The first and last store days a new order (or a changed pickup) can use.
export function orderablePickupDays(now: Date = new Date()) {
  const today = storeToday(now);
  return { from: addDays(today, 1), to: addDays(today, ORDER_DAYS_AHEAD) };
}
