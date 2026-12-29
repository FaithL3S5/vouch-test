export type HandoverPriority = 'act' | 'pending' | 'fyi';
export type HandoverState = 'still_open' | 'newly_resolved' | 'new_tonight' | 'resolved_earlier';

export interface HandoverItem {
  text: string;
  priority: HandoverPriority;
  state: HandoverState;
  refs: string[];
  place: string | null;
  action: string | null;
  detail: string;
  isTranslated: boolean;
  flags: string[];
}

export interface HandoverSource {
  text: string;
  kind: 'event' | 'prose';
  loggedAt: string;
  room: string | null;
  guest: string | null;
  recordedStatus: string | null;
}

export interface Handover {
  requestId: string;
  hotel: { id: string; name: string };
  morningDate: string;
  items: HandoverItem[];
  sources: Record<string, HandoverSource>;
  warnings: string[];
}
