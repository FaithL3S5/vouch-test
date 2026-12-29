import { describe, expect, it } from 'vitest';
import { findHighlights } from '../../../src/client/lib/find-highlights';

const highlighted = (text: string, kind: 'fact' | 'alert') =>
  findHighlights(text)
    .filter(({ highlight }) => highlight === kind)
    .map((segment) => segment.text);

describe('findHighlights', () => {
  it('marks amounts, times, dates, and rooms', () => {
    const text = 'Rooms 204, 207 owe SGD 1,000.50 by 21:00 or 6am on 30 May, a 48-hour limit.';
    expect(highlighted(text, 'fact')).toEqual([
      'Rooms 204, 207',
      'SGD 1,000.50',
      '21:00',
      '6am',
      '30 May',
      '48-hour',
    ]);
  });

  it('marks what a guest asked for and when they leave', () => {
    const text =
      'Guest leaving 05:30, requested deposit refund (SGD 100) and an invoice. 4 passports left.';
    expect(highlighted(text, 'fact')).toEqual([
      'leaving 05:30',
      'refund',
      'SGD 100',
      'invoice',
      '4 passports',
    ]);
  });

  it('marks wording that signals a problem', () => {
    const text =
      'Card declined, never got recorded, never collected. Room is OUT OF ORDER, no photos.';
    expect(highlighted(text, 'alert')).toEqual([
      'declined',
      'never got recorded',
      'never collected',
      'OUT OF ORDER',
      'no photos',
    ]);
  });

  it.each(['', 'All fine.', 'SGD 5 due tomorrow, 客人 <b>locked</b> out at 2am'])(
    'never changes the wording of %j',
    (text) => {
      expect(
        findHighlights(text)
          .map((segment) => segment.text)
          .join(''),
      ).toBe(text);
    },
  );
});
