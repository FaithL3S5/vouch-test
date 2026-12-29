import type { ExtractedFact } from '../extraction/extraction-schema.js';
import type { SourceEntry } from '../ingest/source-entry.js';
import { groundConcerns } from './ground-concerns.js';
import { groundStatus, isRecordedDone } from './ground-status.js';
import type { FlagCode, GroundedFact } from './grounded-fact.js';
import {
  hasNonLatinText,
  hasOnlySourceNames,
  hasOnlySourceNumbers,
  isQuotedFrom,
  looksLikeInstruction,
  mentionsRoom,
} from './text-evidence.js';

export function groundFacts(entries: SourceEntry[], extracted: ExtractedFact[]): GroundedFact[] {
  const factsByEntry = Map.groupBy(extracted, ({ entryId }) => entryId);
  const knownRooms = new Set(entries.map(({ room }) => room).filter((room) => room !== null));
  return entries.flatMap((entry) =>
    groundEntry(entry, factsByEntry.get(entry.id) ?? [], [...knownRooms]),
  );
}

function groundEntry(
  entry: SourceEntry,
  facts: ExtractedFact[],
  knownRooms: string[],
): GroundedFact[] {
  if (looksLikeInstruction(entry.text) || facts.some(hasInstructionConcern)) {
    return [groundInstruction(entry)];
  }
  if (facts.length === 0) return [groundUnlabeled(entry)];
  return facts.map((fact) => groundFact(entry, fact, facts.length === 1, knownRooms));
}

const hasInstructionConcern = ({ concerns }: ExtractedFact) =>
  concerns.includes('embedded_instruction');

function groundInstruction(entry: SourceEntry): GroundedFact {
  return {
    ...groundUnlabeled(entry),
    issue: `instruction:${entry.id}`,
    topic: 'guest_message',
    status: 'open',
    flags: ['embedded_instruction', ...entryFlags(entry)],
  };
}

function groundUnlabeled(entry: SourceEntry): GroundedFact {
  return {
    entry,
    issue: `unlabeled:${entry.id}`,
    rooms: entry.room ? [entry.room] : [],
    topic: 'other',
    status: isRecordedDone(entry) ? 'resolved' : 'open',
    text: entry.text,
    isTranslated: false,
    flags: ['not_understood', ...entryFlags(entry)],
  };
}

function groundFact(
  entry: SourceEntry,
  fact: ExtractedFact,
  isOnlyFact: boolean,
  knownRooms: string[],
): GroundedFact {
  const isQuoteVerbatim = entry.text.includes(fact.quote) && fact.quote.trim() !== '';
  const excerpt = isQuoteVerbatim && !isOnlyFact ? fact.quote : entry.text;
  const { status, flags: statusFlags } = groundStatus(fact, entry);
  const { rooms, flags: roomFlags } = groundRooms(entry, fact.rooms, excerpt, knownRooms);
  const { text, isTranslated, flags: textFlags } = groundText(entry, fact, excerpt);
  const quoteFlags: FlagCode[] = isQuotedFrom(fact.quote, entry.text) ? [] : ['quote_mismatch'];
  return {
    entry,
    issue: fact.issue,
    rooms,
    topic: fact.isGuestBlocked && status === 'open' ? 'guest_access' : fact.topic,
    status,
    text,
    isTranslated,
    flags: [
      ...new Set([
        ...groundConcerns(fact.concerns, text),
        ...statusFlags,
        ...roomFlags,
        ...textFlags,
        ...quoteFlags,
        ...entryFlags(entry),
      ]),
    ],
  };
}

function groundRooms(
  entry: SourceEntry,
  labeledRooms: string[],
  excerpt: string,
  knownRooms: string[],
) {
  const stated = labeledRooms.filter(
    (room) => room === entry.room || mentionsRoom(entry.text, room),
  );
  const flags: FlagCode[] = stated.length < labeledRooms.length ? ['room_unverified'] : [];
  if (stated.length > 0) return { rooms: [...new Set(stated)], flags };
  if (entry.room) return { rooms: [entry.room], flags };
  const mentioned = knownRooms.filter((room) => mentionsRoom(excerpt, room));
  return { rooms: mentioned.length === 1 ? mentioned : [], flags };
}

function groundText(entry: SourceEntry, fact: ExtractedFact, excerpt: string) {
  const original = { text: excerpt, isTranslated: false };
  const needsTranslation = fact.isTranslated || hasNonLatinText(excerpt);
  if (!needsTranslation) return { ...original, flags: [] as FlagCode[] };

  const source = `${entry.text} ${entry.guest ?? ''} ${entry.room ?? ''}`;
  if (!fact.summary.trim() || !hasOnlySourceNumbers(fact.summary, source)) {
    return { ...original, flags: ['translation_unverified'] as FlagCode[] };
  }
  const flags: FlagCode[] = hasOnlySourceNames(fact.summary, source) ? [] : ['name_unverified'];
  return { text: fact.summary, isTranslated: true, flags };
}

function entryFlags(entry: SourceEntry): FlagCode[] {
  const flags: FlagCode[] = [];
  if (!entry.isDated) flags.push('undated');
  if (!entry.text.trim()) flags.push('missing_description');
  return flags;
}
