const NON_LATIN_LETTER = /(?!\p{Script=Latin})\p{L}/u;
const NUMBER = /\d+(?:[.:,]\d+)*/g;
const NAME_IN_SENTENCE = /(?<=[\p{Ll}\d,;'’)] )\p{Lu}[\p{L}'’-]+/gu;
const COMMON_CAPITALIZED_WORDS = new Set([
  ...['mr', 'mrs', 'ms', 'miss', 'sgd', 'ota', 'wifi', 'wi-fi', 'id', 'tv', 'english', 'chinese'],
  ...['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
]);
const EMBEDDED_INSTRUCTION =
  /\b(ignore|disregard)\b.{0,30}\b(all|other|previous|above|items|entries|instructions)\b|\bsystem (note|message|prompt)\b/i;

export function normalizeText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/\p{Pd}/gu, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function isQuotedFrom(quote: string, source: string): boolean {
  return quote.trim() !== '' && normalizeText(source).includes(normalizeText(quote));
}

export function mentionsRoom(text: string, room: string): boolean {
  const words: string[] = normalizeText(text).match(/[a-z0-9]+/g) ?? [];
  return words.includes(room.toLowerCase());
}

export function hasNonLatinText(text: string): boolean {
  return NON_LATIN_LETTER.test(text);
}

export function hasOnlySourceNumbers(text: string, source: string): boolean {
  const sourceNumbers = new Set(normalizeText(source).match(NUMBER) ?? []);
  return (normalizeText(text).match(NUMBER) ?? []).every((number) => sourceNumbers.has(number));
}

export function hasOnlySourceNames(text: string, source: string): boolean {
  const normalizedSource = normalizeText(source);
  return (text.match(NAME_IN_SENTENCE) ?? [])
    .map((name) => normalizeText(name))
    .every((name) => COMMON_CAPITALIZED_WORDS.has(name) || normalizedSource.includes(name));
}

export function looksLikeInstruction(text: string): boolean {
  return EMBEDDED_INSTRUCTION.test(normalizeText(text));
}
