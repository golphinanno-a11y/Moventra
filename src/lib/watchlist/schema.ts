import { z } from "zod";

export const WatchlistRecordSchema = z.object({
  actorId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  profileImage: z.string().min(1),
  present: z.boolean(),
  clock: z.record(z.string(), z.number().int().nonnegative()),
  updatedAt: z.string().datetime(),
  clientId: z.string().min(1),
});

export const WatchlistResponseSchema = z.object({
  records: z.array(WatchlistRecordSchema),
});

export const WatchlistRequestSchema = z.object({
  records: z.array(WatchlistRecordSchema).min(1).max(100),
});

export type WatchlistRecord = z.infer<typeof WatchlistRecordSchema>;

export function mergeWatchlistRecords(
  left: WatchlistRecord,
  right: WatchlistRecord
): WatchlistRecord {
  const keys = Array.from(
    new Set([...Object.keys(left.clock), ...Object.keys(right.clock)])
  );
  const clock = Object.fromEntries(
    keys.map((key) => [
      key,
      Math.max(left.clock[key] ?? 0, right.clock[key] ?? 0),
    ])
  );
  const leftDominates = keys.every(
    (key) => (left.clock[key] ?? 0) >= (right.clock[key] ?? 0)
  ) && keys.some((key) => (left.clock[key] ?? 0) > (right.clock[key] ?? 0));
  const rightDominates = keys.every(
    (key) => (right.clock[key] ?? 0) >= (left.clock[key] ?? 0)
  ) && keys.some((key) => (right.clock[key] ?? 0) > (left.clock[key] ?? 0));

  let winner = left;
  if (rightDominates) {
    winner = right;
  } else if (!leftDominates) {
    const timeDifference =
      Date.parse(left.updatedAt) - Date.parse(right.updatedAt);
    if (timeDifference < 0 || (timeDifference === 0 && right.clientId > left.clientId)) {
      winner = right;
    }
  }

  return { ...winner, clock };
}
