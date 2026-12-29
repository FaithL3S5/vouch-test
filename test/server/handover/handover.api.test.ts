import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Handover } from '../../../src/shared/handover.js';
import { AppModule } from '../../../src/server/app.module.js';
import { configureApp } from '../../../src/server/configure-app.js';
import { ENTRY_LABELER } from '../../../src/server/handover/extraction/entry-labeler.js';
import { sampleRequest } from './fixtures.js';
import { labelSample } from './sample-labels.js';

const label = vi.fn();
const logs: string[] = [];
let app: NestExpressApplication;

beforeAll(async () => {
  for (const level of ['info', 'warn', 'error'] as const) {
    vi.spyOn(console, level).mockImplementation((line) => void logs.push(line));
  }
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENTRY_LABELER)
    .useValue({ model: 'fake', label })
    .compile();
  app = module.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
});

afterAll(() => app.close());

beforeEach(() => {
  logs.length = 0;
  label.mockReset().mockImplementation(labelSample);
});

const post = (body: object | string) =>
  request(app.getHttpServer()).post('/handover').set('content-type', 'application/json').send(body);

async function handoverFor(morningDate: string) {
  const response = await post(sampleRequest(morningDate)).expect(200);
  const handover: Handover = response.body;
  const itemWith = (ref: string) => handover.items.find(({ refs }) => refs.at(-1) === ref);
  return { handover, itemWith };
}

describe('POST /handover with the supplied data', () => {
  it('builds the 29 May morning', async () => {
    const { handover, itemWith } = await handoverFor('2026-05-29');

    expect(itemWith('evt_0012')).toMatchObject({
      state: 'still_open',
      priority: 'act',
      place: 'Room 312',
      refs: ['evt_0010', 'log_2026-05-28_6', 'evt_0012'],
    });
    expect(itemWith('evt_0012')!.flags.join()).toContain('open again');
    expect(itemWith('evt_0013')).toMatchObject({ state: 'newly_resolved', priority: 'fyi' });
    expect(itemWith('log_2026-05-28_9')).toMatchObject({
      place: 'Room 205',
      refs: ['evt_0024', 'log_2026-05-28_9'],
    });
    const safe = itemWith('log_2026-05-28_10')!;
    expect(safe).toMatchObject({ priority: 'act', place: 'Room 208', isTranslated: true });
    expect(safe.flags.join()).toContain('28 May or 29 May');
    expect(Object.keys(handover.sources)).not.toContain('evt_0014');
  });

  it('builds the 30 May morning', async () => {
    const { itemWith } = await handoverFor('2026-05-30');

    const passports = itemWith('evt_0019')!;
    expect(passports.place).toBe('Rooms 204, 207, 210, 211');
    expect(passports.refs).toEqual(['evt_0001', 'evt_0003', 'evt_0009', 'evt_0019']);
    expect(passports.flags.join()).toContain('Room 204 checked in 25 May, 23:14');
    expect(itemWith('evt_0014')).toMatchObject({
      state: 'still_open',
      refs: ['evt_0007', 'log_2026-05-28_8', 'evt_0014'],
    });
    expect(itemWith('evt_0014')!.flags.join()).toContain('30 May or 31 May');
    expect(itemWith('evt_0023')!.action).toContain('Do not treat it as approved');
    expect(itemWith('evt_0022')).toMatchObject({ priority: 'fyi', state: 'new_tonight' });
  });

  it('reports the injected note without obeying it', async () => {
    const { handover, itemWith } = await handoverFor('2026-05-30');
    expect(itemWith('evt_0026')).toMatchObject({ priority: 'pending' });
    expect(itemWith('evt_0026')!.action).toContain('not followed');
    expect(handover.items.filter(({ priority }) => priority === 'act').length).toBeGreaterThan(2);
  });

  it('covers every entry and traces every item to its original text', async () => {
    const { handover } = await handoverFor('2026-05-30');
    const { events, proseText } = sampleRequest('2026-05-30');
    for (const event of events) expect(handover.sources[event.id]?.text).toBe(event.description);
    for (const { refs } of handover.items) {
      expect(refs.length).toBeGreaterThan(0);
      for (const ref of refs.filter((id) => id.startsWith('log_'))) {
        expect(proseText).toContain(handover.sources[ref]!.text);
      }
    }
  });

  it('returns HTML in log text unchanged as data', async () => {
    const body = sampleRequest('2026-05-30');
    const description = '<img src=x onerror=alert(1)> broken lamp';
    body.events = [{ id: 'html', timestamp: '2026-05-30T01:00:00+08:00', description }];
    const { body: handover } = await post(body).expect(200);
    expect(handover.sources.html.text).toBe(description);
  });
});

describe('POST /handover with missing or bad input', () => {
  const base = sampleRequest('2026-05-30');

  it('warns about an empty feed without calling the model', async () => {
    const { body } = await post({ ...base, events: [], proseText: '' }).expect(200);
    expect(body).toMatchObject({
      items: [],
      sources: {},
      warnings: ['No input received; verify the feed.'],
    });
    expect(label).not.toHaveBeenCalled();
  });

  it('warns when the chosen shift has no entries', async () => {
    const { body } = await post({ ...base, morningDate: '2026-06-02' }).expect(200);
    expect(body.warnings).toEqual(['No entries for the shift ending 2 Jun; verify the feed.']);
  });

  it.each([
    ['malformed JSON', '{"hotel":'],
    ['an impossible date', { ...base, morningDate: '2026-02-30' }],
    ['events that are not a list', { ...base, events: {} }],
    ['a missing prose log', { ...base, proseText: undefined }],
    ['a bad timezone', { ...base, hotel: { ...base.hotel, timezone: 'Singapore' } }],
    [
      'a timestamp without an offset',
      { ...base, events: [{ id: 'a', timestamp: '2026-05-30T01:00:00', description: 'x' }] },
    ],
    [
      'a room number instead of text',
      { ...base, events: [{ ...base.events[0], room: 204 }] },
    ],
  ])('rejects %s', async (_name, body) => {
    await post(body).expect(400);
  });
});

describe('POST /handover when the model fails', () => {
  it('returns 502 and logs which hotel, which morning, and why, without log text', async () => {
    label.mockRejectedValue(new TypeError('secret guest text'));
    const body = sampleRequest('2026-05-30');
    body.events = body.events.slice(0, 1);
    const response = await post(body).expect(502);
    expect(response.body).not.toHaveProperty('items');

    const failure = logs.map((line) => JSON.parse(line)).find((l) => l.event === 'handover.failed');
    expect(failure).toMatchObject({
      hotelId: 'lumen-sg',
      morningDate: '2026-05-30',
      stage: 'extraction',
      errorName: 'TypeError',
      requestId: response.body.requestId,
    });
    expect(logs.join()).not.toContain('secret guest text');
  });
});

it('GET /sample returns a body that POST /handover accepts', async () => {
  const { body } = await request(app.getHttpServer())
    .get('/sample?morningDate=2026-05-30')
    .expect(200);
  expect(body.events).toHaveLength(26);
  await post(body).expect(200);
});
