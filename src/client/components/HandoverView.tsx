import type { Handover, HandoverItem, HandoverPriority } from '../../shared/handover';
import { HandoverItemCard } from './HandoverItemCard';

const SECTIONS: { priority: HandoverPriority; title: string }[] = [
  { priority: 'act', title: 'Act first' },
  { priority: 'pending', title: 'Pending' },
  { priority: 'fyi', title: 'For your information' },
];

export function HandoverView({ handover }: { handover: Handover }) {
  const { items, sources, warnings } = handover;
  const current = items.filter(({ state }) => state !== 'resolved_earlier');
  const earlier = items.filter(({ state }) => state === 'resolved_earlier');
  const renderItems = (shown: HandoverItem[]) => (
    <ul className="item-list">
      {shown.map((item, index) => (
        <HandoverItemCard key={`${index}-${item.refs.join()}`} item={item} sources={sources} />
      ))}
    </ul>
  );

  return (
    <>
      {warnings.length > 0 && (
        <ul className="notice notice-warning" aria-label="Warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {SECTIONS.map(({ priority, title }) => {
        const shown = current.filter((item) => item.priority === priority);
        return (
          <section key={priority} className={`section section-${priority}`}>
            <h2>
              {title} ({shown.length})
            </h2>
            {shown.length > 0 ? renderItems(shown) : <p className="muted">No items recorded.</p>}
          </section>
        );
      })}
      {earlier.length > 0 && (
        <details className="section">
          <summary>Earlier nights, nothing left to do ({earlier.length})</summary>
          {renderItems(earlier)}
        </details>
      )}
    </>
  );
}
