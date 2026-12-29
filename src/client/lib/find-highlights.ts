export interface TextSegment {
  text: string;
  highlight: 'fact' | 'alert' | null;
}

const MONTH = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*';

const CLOCK_TIME = '(?:\\d{1,2}:\\d{2}(?:\\s?[ap]m)?|\\d{1,2}\\s?[ap]m)';
const TOMORROW = '(?:early\\s)?tomorrow(?:\\smorning)?';

const FACT_PATTERNS = [
  `(?:leaving|leaves|checks?\\sout|checking\\sout)\\s(?:at\\s)?(?:${CLOCK_TIME}|${TOMORROW})`,
  '(?:SGD|IDR|USD|MYR|Rp|\\$)\\s?\\d[\\d,.]*\\d|(?:SGD|IDR|USD|MYR|Rp|\\$)\\s?\\d',
  CLOCK_TIME,
  '\\d+[-\\s]hours?',
  `\\d{1,2}\\s${MONTH}`,
  '(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day(?:\\s(?:morning|night))?',
  TOMORROW,
  'rooms?\\s\\d+(?:(?:,\\s|\\sand\\s)\\d+)*',
  '(?:\\d+\\s)?passports?',
  '(?:late|early)\\scheck-?out',
  'refund',
  'invoice',
];

const ALERT_PATTERNS = [
  'out of order',
  'offline',
  'declined',
  'disputes?',
  'locked(?:\\sinside)?',
  'never\\s(?:(?:got|been|was|were)\\s)?[a-z-]+',
  '(?:still\\s)?not\\s(?:yet\\s)?(?:been\\s)?(?:charged|collected|settled|fixed|taken|scanned|paid|slept in|open)',
  'could not\\s(?:be\\s)?[a-z]+',
  'no\\s(?:manager\\sapproval|photos|deposit|luggage)',
  'unwell',
  'cracked',
];

const HIGHLIGHT = new RegExp(
  `(?<alert>\\b(?:${ALERT_PATTERNS.join('|')})\\b)|(?<fact>(?<!\\w)(?:${FACT_PATTERNS.join('|')})\\b)`,
  'gi',
);

export function findHighlights(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let position = 0;
  for (const match of text.matchAll(HIGHLIGHT)) {
    segments.push({ text: text.slice(position, match.index), highlight: null });
    segments.push({ text: match[0], highlight: match.groups!.alert ? 'alert' : 'fact' });
    position = match.index + match[0].length;
  }
  segments.push({ text: text.slice(position), highlight: null });
  return segments.filter((segment) => segment.text !== '');
}
