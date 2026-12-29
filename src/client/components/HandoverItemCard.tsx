import type { HandoverItem, HandoverSource, HandoverState } from '../../shared/handover';
import { HighlightedText } from './HighlightedText';
import { SourceEvidence } from './SourceEvidence';

const STATE_LABELS: Record<HandoverState, string> = {
  still_open: 'Still open',
  newly_resolved: 'Newly resolved',
  new_tonight: 'New tonight',
  resolved_earlier: 'Earlier night',
};

interface HandoverItemCardProps {
  item: HandoverItem;
  sources: Record<string, HandoverSource>;
}

export function HandoverItemCard({ item, sources }: HandoverItemCardProps) {
  const { action, place, detail, state, flags, refs, isTranslated } = item;
  return (
    <li className="item">
      <p className="item-meta">
        {place && <strong>{place}</strong>}
        <span className={`badge badge-${state}`}>{STATE_LABELS[state]}</span>
        {isTranslated && <span className="badge badge-translated">Machine-translated</span>}
      </p>
      {action && <p className="item-action">{action}</p>}
      <p className="item-detail">
        <HighlightedText text={detail} />
      </p>
      {flags.length > 0 && (
        <ul className="item-flags" aria-label="Check before acting">
          {flags.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ul>
      )}
      <details>
        <summary>
          View {refs.length === 1 ? 'original entry' : `${refs.length} original entries`}
        </summary>
        <SourceEvidence refs={refs} sources={sources} />
      </details>
    </li>
  );
}
