import { addDays } from './hotel-time.js';

const MONTHS: Record<string, number> = Object.fromEntries(
  [
    'jan january januari',
    'feb february februari',
    'mar march maret',
    'apr april',
    'may mei',
    'jun june juni',
    'jul july juli',
    'aug august agu agustus',
    'sep sept september',
    'oct october okt oktober',
    'nov november',
    'dec december des desember',
  ].flatMap((names, index) => names.split(' ').map((name) => [name, index + 1])),
);

const DATE_PATTERNS = [
  /(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})/g,
  /(?:(?<year>\d{4})年)?(?<month>\d{1,2})月(?<day>\d{1,2})[日号]/g,
  /\b(?<day>\d{1,2})(?:st|nd|rd|th)?\s+(?<month>[a-z]{3,9})\b\.?(?:,?\s+(?<year>\d{4}))?/gi,
  /\b(?<month>[a-z]{3,9})\.?\s+(?<day>\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(?<year>\d{4}))?/gi,
];

export function findMorningDate(heading: string, referenceDate: string): string | null {
  const dates = findDates(heading, referenceDate);
  if (dates.length === 0) return null;
  if (dates.length > 1) return dates.at(-1)!;
  const namesOnlyMorning =
    /morning|pagi|早/i.test(heading) && !/night|malam|晚|夜/i.test(heading);
  return namesOnlyMorning ? dates[0]! : addDays(dates[0]!, 1);
}

function findDates(text: string, referenceDate: string): string[] {
  for (const pattern of DATE_PATTERNS) {
    const dates = [...text.matchAll(pattern)]
      .map(({ groups }) => toDate(groups!, referenceDate))
      .filter((date) => date !== null);
    if (dates.length > 0) return dates;
  }
  return [];
}

function toDate(groups: Record<string, string>, referenceDate: string): string | null {
  const month = Number(groups.month) || MONTHS[groups.month!.toLowerCase()];
  if (!month) return null;
  if (groups.year) return toValidDate(Number(groups.year), month, Number(groups.day));
  return closestYearDate(month, Number(groups.day), referenceDate);
}

function closestYearDate(month: number, day: number, referenceDate: string): string | null {
  const referenceYear = Number(referenceDate.slice(0, 4));
  const distance = (date: string) => Math.abs(Date.parse(date) - Date.parse(referenceDate));
  const candidates = [referenceYear - 1, referenceYear, referenceYear + 1]
    .map((year) => toValidDate(year, month, day))
    .filter((date) => date !== null);
  return candidates.sort((a, b) => distance(a) - distance(b))[0] ?? null;
}

function toValidDate(year: number, month: number, day: number): string | null {
  const date = [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
  const time = Date.parse(`${date}T00:00:00Z`);
  const isRealDate = !Number.isNaN(time) && new Date(time).toISOString().startsWith(date);
  return isRealDate ? date : null;
}
