import type { GroundedFact } from '../grounding/grounded-fact.js';
import { addDays, formatDate, formatHotelTime, hotelDate, shiftMorningOf } from '../ingest/hotel-time.js';
import type { SourceEntry } from '../ingest/source-entry.js';
import type { IssueThread } from '../reconcile/build-threads.js';

const HOUR_MS = 3_600_000;
const TOMORROW = /\btomorrow\b|\bbesok\b|明天|明早|明日/i;
const CHECK_IN_DEADLINE = /(\d+)[\s-]*hours?\s+(?:from|of|after)\s+check-?\s?in/i;

export function tomorrowFlag({ entry }: GroundedFact, timezone: string): string | null {
  if (!entry.isDated || !TOMORROW.test(entry.text)) return null;
  const morning = shiftMorningOf(entry.occurredAt, timezone);
  const isLoggedBeforeMidnight = hotelDate(entry.occurredAt, timezone) !== morning;
  if (isLoggedBeforeMidnight) return `"Tomorrow" in this entry means ${formatDate(morning)}.`;
  const followingDay = formatDate(addDays(morning, 1));
  return `"Tomorrow" was written during the shift ending ${formatDate(morning)}, so it could mean ${formatDate(morning)} or ${followingDay}. Confirm the date.`;
}

export function staleFlag(
  { entry }: GroundedFact,
  shiftStart: number,
  timezone: string,
): string | null {
  if (!entry.isDated || entry.occurredAt > shiftStart) return null;
  return `No update since the shift ending ${formatDate(shiftMorningOf(entry.occurredAt, timezone))}.`;
}

export interface EvidenceFlag {
  text: string;
  refs: string[];
}

export function occupancyFlag(
  { room, facts }: IssueThread,
  entries: SourceEntry[],
  timezone: string,
): EvidenceFlag | null {
  const latest = facts.at(-1)!;
  if (!room || latest.topic !== 'occupancy_discrepancy') return null;
  const checkIn = findCheckIn(entries, room, latest.entry.occurredAt);
  if (!checkIn) return null;
  const time = formatHotelTime(checkIn.occurredAt, timezone);
  return { text: `Conflicts with the check-in recorded ${time}.`, refs: [checkIn.id] };
}

function findCheckIn(entries: SourceEntry[], room: string, before: number) {
  return entries.findLast(
    (entry) => entry.type === 'check_in' && entry.room === room && entry.occurredAt <= before,
  );
}

export function deadlineFlag(
  { room, facts }: IssueThread,
  entries: SourceEntry[],
  cutoff: number,
  timezone: string,
): EvidenceFlag | null {
  const hours = facts
    .map(({ entry }) => CHECK_IN_DEADLINE.exec(entry.text)?.[1])
    .find((match) => match !== undefined);
  const firstMention = facts.find(({ entry }) => entry.isDated)?.entry;
  if (!room || !hours || !firstMention) return null;

  const checkIn = findCheckIn(entries, room, firstMention.occurredAt);
  const latestCheckInTime = (checkIn ?? firstMention).occurredAt;
  if (latestCheckInTime + Number(hours) * HOUR_MS >= cutoff) return null;

  const time = formatHotelTime(latestCheckInTime, timezone);
  const basis = checkIn ? `checked in ${time}` : `was already in the log by ${time}`;
  return {
    text: `Room ${room} ${basis}, so the ${hours}-hour deadline has passed.`,
    refs: checkIn ? [checkIn.id] : [],
  };
}
