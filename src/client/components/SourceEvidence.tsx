import type { HandoverSource } from '../../shared/handover';

interface SourceEvidenceProps {
  refs: string[];
  sources: Record<string, HandoverSource>;
}

export function SourceEvidence({ refs, sources }: SourceEvidenceProps) {
  return (
    <ol className="source-list">
      {refs.map((ref) => {
        const source = sources[ref];
        if (!source) return <li key={ref}>{ref}: source not available.</li>;
        const context = [
          source.loggedAt,
          source.kind === 'prose' ? 'Written log' : 'Front-desk system',
          source.room && `Room ${source.room}`,
          source.guest,
          source.recordedStatus && `Recorded as ${source.recordedStatus}`,
        ];
        return (
          <li key={ref}>
            <p className="muted">
              {context.filter(Boolean).join(' · ')} <code>{ref}</code>
            </p>
            <blockquote>{source.text}</blockquote>
          </li>
        );
      })}
    </ol>
  );
}
