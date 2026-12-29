import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/client/App';
import type { Handover } from '../../src/shared/handover';

const feed = {
  hotel: { id: 'h1', name: 'Test Hotel', timezone: '+08:00' },
  events: [{ timestamp: '2026-05-30T01:00:00+08:00' }],
  proseText: '',
};
const HTML_TEXT = '<img src=x onerror=alert(1)> safe is locked';

const handover: Handover = {
  requestId: 'r1',
  hotel: { id: 'h1', name: 'Test Hotel' },
  morningDate: '2026-05-30',
  items: [
    {
      text: `Check it. Room 208: ${HTML_TEXT}`,
      priority: 'act',
      state: 'still_open',
      refs: ['e1', 'gone'],
      place: 'Room 208',
      action: 'Check it.',
      detail: HTML_TEXT,
      isTranslated: true,
      flags: ['Confirm the date.'],
    },
    {
      text: 'Old lamp fixed.',
      priority: 'fyi',
      state: 'resolved_earlier',
      refs: ['e2'],
      place: null,
      action: null,
      detail: 'Old lamp fixed.',
      isTranslated: false,
      flags: [],
    },
  ],
  sources: {
    e1: {
      text: HTML_TEXT,
      kind: 'prose',
      loggedAt: 'Shift ending 28 May',
      room: null,
      guest: null,
      recordedStatus: null,
    },
    e2: {
      text: 'Lamp fixed.',
      kind: 'event',
      loggedAt: '28 May, 01:00',
      room: '101',
      guest: 'A. Guest',
      recordedStatus: 'resolved',
    },
  },
  warnings: ['Verify the feed.'],
};

const fetchMock = vi.fn();
const respondToHandover = (respond: () => Response) =>
  fetchMock.mockImplementation(async (url: string) =>
    url === '/sample' ? Response.json(feed) : respond(),
  );

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('shows loading, then the handover with its evidence as plain text', async () => {
    respondToHandover(() => Response.json(handover));
    const { container } = render(<App />);
    expect(screen.getByRole('status').textContent).toContain('Preparing the handover');

    const heading = await screen.findByRole('heading', { name: 'Act first (1)' });
    const card = within(heading.closest('section')!);
    expect(card.getByText('Machine-translated')).toBeTruthy();
    expect(card.getByText('Confirm the date.')).toBeTruthy();
    expect(container.querySelector('.item-detail')!.textContent).toBe(HTML_TEXT);
    expect(card.getByText('locked').className).toBe('highlight-alert');
    expect(card.getByText(HTML_TEXT).tagName).toBe('BLOCKQUOTE');
    expect(card.getByText('gone: source not available.')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Verify the feed.')).toBeTruthy();
    expect(screen.getByText('Earlier nights, nothing left to do (1)')).toBeTruthy();
  });

  it('requests the chosen morning', async () => {
    respondToHandover(() => Response.json(handover));
    render(<App />);
    await screen.findByRole('heading', { name: /Act first/ });
    fireEvent.change(screen.getByLabelText('Morning of'), { target: { value: '2026-05-29' } });
    expect(screen.getByRole('status')).toBeTruthy();
    await screen.findByRole('heading', { name: /Act first/ });
    expect(JSON.parse(fetchMock.mock.lastCall![1].body).morningDate).toBe('2026-05-29');
  });

  it('shows a failure and recovers on retry', async () => {
    respondToHandover(() => Response.json({ error: 'Failed.', requestId: 'r9' }, { status: 502 }));
    render(<App />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Failed. (request r9)');

    respondToHandover(() => Response.json(handover));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: /Act first/ })).toBeTruthy();
  });

  it('shows a failure when the sample feed cannot be read', async () => {
    fetchMock.mockImplementation(async () => new Response('oops', { status: 500 }));
    render(<App />);
    expect((await screen.findByRole('alert')).textContent).toContain('did not respond as expected');
  });
});
