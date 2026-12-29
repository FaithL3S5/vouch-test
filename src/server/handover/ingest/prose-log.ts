import { findMorningDate } from './prose-dates.js';

export interface ProseNight {
  morningDate: string | null;
  excerpts: string[];
}

const MARKDOWN_HEADING = /^#{1,6}\s/;
const PLAIN_NIGHT_HEADING = /^\W*(night|shift|malam|(\d{4}年)?\d{1,2}月\d{1,2}[日号])/i;
const MAX_PLAIN_HEADING_LENGTH = 100;
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;
const DIVIDER = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const TITLE_OR_BLOCKQUOTE = /^(?:#{1,6}\s|>)/;

export function parseProseLog(proseText: string, referenceDate: string): ProseNight[] {
  const nights: { morningDate: string | null; lines: string[] }[] = [
    { morningDate: null, lines: [] },
  ];
  for (const line of proseText.split('\n')) {
    const morningDate = isHeading(line) ? findMorningDate(line, referenceDate) : null;
    if (morningDate) nights.push({ morningDate, lines: [] });
    else nights.at(-1)!.lines.push(line);
  }
  const hasDatedNight = nights.length > 1;
  return nights
    .map(({ morningDate, lines }) => ({ morningDate, excerpts: splitExcerpts(lines) }))
    .map((night) => (hasDatedNight && !night.morningDate ? withoutIntroduction(night) : night))
    .filter(({ excerpts }) => excerpts.length > 0);
}

function isHeading(line: string): boolean {
  if (MARKDOWN_HEADING.test(line)) return true;
  return line.length <= MAX_PLAIN_HEADING_LENGTH && PLAIN_NIGHT_HEADING.test(line);
}

function splitExcerpts(lines: string[]): string[] {
  const blocks: string[][] = [[]];
  for (const line of lines) {
    if (line.trim() === '' || DIVIDER.test(line)) blocks.push([]);
    else if (BULLET.test(line)) blocks.push([line.replace(BULLET, '')]);
    else blocks.at(-1)!.push(line);
  }
  return blocks.map((block) => block.join('\n').trim()).filter((excerpt) => excerpt !== '');
}

function withoutIntroduction(night: ProseNight): ProseNight {
  return { ...night, excerpts: night.excerpts.filter((text) => !TITLE_OR_BLOCKQUOTE.test(text)) };
}
