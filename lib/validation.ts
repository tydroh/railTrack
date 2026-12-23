import { z } from 'zod';
import { isIsoDay, minutesOfClock } from '@/lib/dates';

export const searchSchema = z
  .object({
    from: z.string().min(1),
    to: z.string().min(1),
    date: z.string().refine(isIsoDay, 'Некоректна дата'),
    time: z
      .string()
      .refine(
        (value) => minutesOfClock(value) !== null && Number(value.split(':')[0]) <= 23,
        'Час має бути у форматі ГГ:ХХ',
      ),
    mode: z.enum(['depart', 'arrive']).default('depart'),
    maxTransfers: z.coerce.number().int().min(0).max(2).default(0),
    scope: z.enum(['date', 'all']).optional(),
    transferMode: z.enum(['any', 'only']).optional(),
    maxWaitMinutes: z.coerce.number().int().min(8).max(720).optional(),
    sort: z.enum(['earliest', 'fastest', 'fewest']).default('earliest'),
  })
  .refine((value) => value.from !== value.to, {
    message: 'Початкова та кінцева станції повинні відрізнятися',
    path: ['to'],
  });
export type SearchQuery = z.infer<typeof searchSchema>;

export const stationSchema = z.object({
  nameEn: z.string().trim().max(120).nullable().optional(),
  id: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Za-z0-9-]+$/),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  region: z.string().trim().min(2).max(120),
  aliases: z.string().max(400).default(''),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});
export const adminTrainSchema = z
  .object({
    trainId: z.string().optional(),
    number: z.string().trim().min(2).max(24),
    title: z.string().trim().min(3).max(120),
    routeName: z.string().trim().min(3).max(120).optional(),
    type: z.string().trim().min(3).max(60).default('Приміський'),
    weekdays: z.string().regex(/^[01]{7}$/, '7 цифр від понеділка до неділі, 1 означає курсування'),
    startsOn: z.string().refine(isIsoDay),
    endsOn: z.string().refine(isIsoDay),
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
    note: z.string().max(500).default(''),
    sourceUrl: z.string().url().optional().or(z.literal('')),
    sourceName: z.string().trim().min(3).max(120).default('Ручне внесення'),
    stops: z
      .array(
        z.object({
          distanceKm: z.number().nonnegative().nullable().optional(),
          stationCode: z.string().min(2),
          arrival: z.string().nullable(),
          departure: z.string().nullable(),
        }),
      )
      .min(2)
      .max(100),
  })
  .refine((v) => v.startsOn <= v.endsOn, { message: 'Період закінчення раніше початку' });
export const noticeSchema = z.object({
  title: z.string().trim().min(5).max(180),
  description: z.string().trim().min(5).max(4000),
  kind: z.enum(['INFO', 'SCHEDULE', 'CANCEL', 'DELAY']),
  trainId: z.string().optional(),
  trainNumber: z.string().optional().default(''),
  oldText: z.string().max(500).optional().default(''),
  newText: z.string().max(500).optional().default(''),
  sourceUrl: z.string().url().optional().or(z.literal('')),
  startsOn: z.string().refine(isIsoDay).optional().or(z.literal('')),
  endsOn: z.string().refine(isIsoDay).optional().or(z.literal('')),
  verified: z.boolean().default(false),
});
export const favoriteSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().max(70).default(''),
});
