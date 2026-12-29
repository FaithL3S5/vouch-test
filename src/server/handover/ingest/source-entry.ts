export interface SourceEntry {
  id: string;
  kind: 'event' | 'prose';
  occurredAt: number;
  isDated: boolean;
  text: string;
  type: string | null;
  room: string | null;
  guest: string | null;
  recordedStatus: string | null;
}
