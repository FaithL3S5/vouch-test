import { findHighlights } from '../lib/find-highlights';

export function HighlightedText({ text }: { text: string }) {
  return findHighlights(text).map((segment, index) => {
    if (segment.highlight === null) return segment.text;
    const Tag = segment.highlight === 'alert' ? 'em' : 'strong';
    return (
      <Tag key={index} className={`highlight-${segment.highlight}`}>
        {segment.text}
      </Tag>
    );
  });
}
