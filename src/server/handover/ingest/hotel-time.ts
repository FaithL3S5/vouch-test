const DAY_MS = 86_400_000;
const SHIFT_END_HOUR = '07:00:00';
const MONTH_LABELS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

export function morningCutoff(morningDate: string, timezone: string): number {
  return Date.parse(`${morningDate}T${SHIFT_END_HOUR}${timezone}`);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function hotelDate(time: number, timezone: string): string {
  return toHotelIso(time, timezone).slice(0, 10);
}

export function shiftMorningOf(time: number, timezone: string): string {
  const date = hotelDate(time, timezone);
  return time <= morningCutoff(date, timezone) ? date : addDays(date, 1);
}

export function formatDate(date: string): string {
  const [, month, day] = date.split('-').map(Number) as [number, number, number];
  return `${day} ${MONTH_LABELS[month - 1]}`;
}

export function formatHotelTime(time: number, timezone: string): string {
  const iso = toHotelIso(time, timezone);
  return `${formatDate(iso.slice(0, 10))}, ${iso.slice(11, 16)}`;
}

function toHotelIso(time: number, timezone: string): string {
  return new Date(time + offsetMs(timezone)).toISOString();
}

function offsetMs(timezone: string): number {
  return Date.parse('2000-01-01T00:00:00Z') - Date.parse(`2000-01-01T00:00:00${timezone}`);
}
