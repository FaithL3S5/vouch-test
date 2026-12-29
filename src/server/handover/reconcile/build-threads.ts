import type { GroundedFact } from '../grounding/grounded-fact.js';

export interface IssueThread {
  issue: string;
  room: string | null;
  facts: GroundedFact[];
}

export function buildThreads(facts: GroundedFact[]): IssueThread[] {
  return [...Map.groupBy(facts, ({ issue }) => issue)].flatMap(([issue, issueFacts]) =>
    splitByRoom(issue, issueFacts),
  );
}

function splitByRoom(issue: string, facts: GroundedFact[]): IssueThread[] {
  const rooms = [...new Set(facts.flatMap((fact) => fact.rooms))];
  const roomThreads = rooms.map((room) => ({
    issue,
    room,
    facts: facts
      .filter((fact) => fact.rooms.includes(room) || isRoomlessUpdate(fact, facts))
      .map((fact) => (fact.rooms.length === 0 ? withoutUnplacedResolution(fact) : fact)),
  }));
  const unplaced = facts.filter(
    (fact) => fact.rooms.length === 0 && (rooms.length === 0 || !isRoomlessUpdate(fact, facts)),
  );
  const unplacedThreads = [...Map.groupBy(unplaced, ({ topic }) => topic).values()].map(
    (topicFacts) => ({ issue, room: null, facts: topicFacts }),
  );
  return [...roomThreads, ...unplacedThreads];
}

function isRoomlessUpdate(fact: GroundedFact, facts: GroundedFact[]): boolean {
  return (
    fact.rooms.length === 0 &&
    facts.some((other) => other.rooms.length > 0 && other.topic === fact.topic)
  );
}

function withoutUnplacedResolution(fact: GroundedFact): GroundedFact {
  if (fact.status !== 'resolved') return fact;
  return { ...fact, status: 'open', flags: [...fact.flags, 'resolution_place_unclear'] };
}
