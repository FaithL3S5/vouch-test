import { z } from 'zod';

const eventSchema = z.object({
  id: z.string().trim().min(1),
  timestamp: z.iso.datetime({ offset: true }),
  description: z.string(),
  type: z.string().nullish(),
  room: z.string().nullish(),
  guest: z.string().nullish(),
  status: z.string().nullish(),
});

export const handoverRequestSchema = z.object({
  hotel: z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    timezone: z.string().regex(/^[+-](0\d|1[0-4]):[0-5]\d$/, 'Expected an offset such as +08:00'),
  }),
  events: z.array(eventSchema),
  proseText: z.string(),
  morningDate: z.iso.date(),
});

export type HotelEvent = z.infer<typeof eventSchema>;
export type HandoverRequest = z.infer<typeof handoverRequestSchema>;
