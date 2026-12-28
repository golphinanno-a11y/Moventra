import { createHash, randomUUID } from "crypto";
import { z } from "zod";
import { ReviewSort } from "./schema";

export interface ReviewRevision {
  id: string;
  updatedAt: string;
  authorId: string;
  summary: string;
  before: { content: string; rating: number };
  after: { content: string; rating: number };
}

export interface ReviewModerationResult {
  action: "publish" | "flag";
  reason?: string;
}

export type ReviewModerationHook = (context: {
  phase: "create" | "update" | "flag";
  content: string;
  flags: number;
  reason?: string;
}) => ReviewModerationResult;

export interface Review {
  id: string;
  idempotencyKey: string;
  movieSlug: string;
  authorId: string;
  authorName: string;
  content: string;
  rating: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  helpfulCount: number;
  voteCount: number;
  votes: Record<string, boolean>;
  flags: number;
  flaggedBy: string[];
  flagReasons?: string[];
  moderationReason?: string | null;
  moderationStatus: "published" | "flagged";
  revisions: ReviewRevision[];
}

export interface ReviewPage {
  reviews: Array<
    Omit<Review, "votes" | "revisions" | "idempotencyKey" | "flaggedBy" | "flagReasons"> & {
      viewerVote: boolean | null;
      wilsonScore: number;
      revisions: ReviewRevision[] | null;
    }
  >;
  nextCursor: string | null;
  total: number;
}

interface ReviewState {
  byMovie: Map<string, Review[]>;
  idempotency: Map<string, Review>;
  listeners: Map<string, Set<(event: ReviewEvent) => void>>;
  buckets: Map<string, { tokens: number; updatedAt: number }>;
  undoTokens: Map<string, { reviewId: string; userId: string; expiresAt: number }>;
  rateWindows: Map<string, { count: number; resetAt: number }>;
  hydratedMovies: Set<string>;
}

export type ReviewEvent = {
  type: "created" | "updated" | "deleted" | "restored" | "voted" | "flagged";
  review: Review;
};

const globalState = globalThis as typeof globalThis & {
  cineverseReviewState?: ReviewState;
};
const state =
  globalState.cineverseReviewState ??
  (globalState.cineverseReviewState = {
    byMovie: new Map(),
    idempotency: new Map(),
    listeners: new Map(),
    buckets: new Map(),
    undoTokens: new Map(),
    rateWindows: new Map(),
    hydratedMovies: new Set(),
  });
const DELETE_UNDO_MS = 30_000;
const PROFANITY_TERMS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "bullshit",
  "motherfucker",
];

const moderationHooks: ReviewModerationHook[] = [
  ({ content }) => {
    const matched = PROFANITY_TERMS.some((term) =>
      new RegExp(`\\b${term}\\b`, "i").test(content)
    );
    return matched
      ? { action: "flag", reason: "Automated profanity filter match" }
      : { action: "publish" };
  },
  ({ flags }) =>
    flags >= 3
      ? { action: "flag", reason: "Community abuse flag threshold reached" }
      : { action: "publish" },
];

export function registerReviewModerationHook(hook: ReviewModerationHook): () => void {
  moderationHooks.push(hook);
  return () => {
    const index = moderationHooks.indexOf(hook);
    if (index >= 0) moderationHooks.splice(index, 1);
  };
}

function runModerationHooks(context: {
  phase: "create" | "update" | "flag";
  content: string;
  flags: number;
  reason?: string;
}): ReviewModerationResult {
  for (const hook of moderationHooks) {
    const verdict = hook(context);
    if (verdict.action === "flag") return verdict;
  }
  return { action: "publish" };
}

const StoredReviewSchema = z.object({
  id: z.string(),
  idempotencyKey: z.string(),
  movieSlug: z.string(),
  authorId: z.string(),
  authorName: z.string(),
  content: z.string(),
  rating: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
  helpfulCount: z.number(),
  voteCount: z.number(),
  votes: z.record(z.string(), z.boolean()),
  flags: z.number(),
  flaggedBy: z.array(z.string()),
  flagReasons: z.array(z.string()).optional(),
  moderationReason: z.string().nullable().optional(),
  moderationStatus: z.enum(["published", "flagged"]),
  revisions: z.array(
    z.object({
      id: z.string(),
      updatedAt: z.string(),
      authorId: z.string(),
      summary: z.string(),
      before: z.object({ content: z.string(), rating: z.number() }),
      after: z.object({ content: z.string(), rating: z.number() }),
    })
  ),
});

function upstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url && !token) return null;
  if (!url || !token) {
    throw new Error("Both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required.");
  }
  return { url: url.replace(/\/$/, ""), token };
}

async function redisCommand<T>(command: string[]): Promise<T> {
  const config = upstashConfig();
  if (!config) throw new Error("Upstash is not configured.");
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Upstash request failed (${response.status}).`);
  const payload = (await response.json()) as { result?: T; error?: string };
  if (payload.error) throw new Error(`Upstash request failed: ${payload.error}`);
  return payload.result as T;
}

function redisMovieKey(movieSlug: string): string {
  return `cineverse:reviews:${movieSlug}`;
}

export async function hydrateReviewMovie(movieSlug: string): Promise<void> {
  if (state.hydratedMovies.has(movieSlug)) return;
  if (upstashConfig()) {
    const stored = await redisCommand<string | null>([
      "GET",
      redisMovieKey(movieSlug),
    ]);
    if (stored) {
      const parsed = z.array(StoredReviewSchema).safeParse(JSON.parse(stored));
      if (!parsed.success) throw new Error("Stored review data failed validation.");
      state.byMovie.set(movieSlug, parsed.data);
      for (const review of parsed.data) {
        state.idempotency.set(
          `${movieSlug}:${review.authorId}:${review.idempotencyKey}`,
          review
        );
      }
    }
  }
  state.hydratedMovies.add(movieSlug);
}

export async function persistReviewMovie(movieSlug: string): Promise<void> {
  if (!upstashConfig()) return;
  await redisCommand([
    "SET",
    redisMovieKey(movieSlug),
    JSON.stringify(movieReviews(movieSlug)),
  ]);
}

function movieReviews(slug: string): Review[] {
  let reviews = state.byMovie.get(slug);
  if (!reviews) {
    reviews = [];
    state.byMovie.set(slug, reviews);
  }
  return reviews;
}

function publish(movieSlug: string, event: ReviewEvent): void {
  for (const listener of state.listeners.get(movieSlug) ?? []) listener(event);
}

export function subscribeToReviews(
  movieSlug: string,
  listener: (event: ReviewEvent) => void
): () => void {
  let listeners = state.listeners.get(movieSlug);
  if (!listeners) {
    listeners = new Set();
    state.listeners.set(movieSlug, listeners);
  }
  listeners.add(listener);
  return () => {
    listeners?.delete(listener);
    if (listeners?.size === 0) state.listeners.delete(movieSlug);
  };
}

export function takeReviewRateLimit(
  key: string,
  options?: { capacity?: number; refillPerSecond?: number }
): number | null {
  const now = Date.now();
  const capacity = options?.capacity ?? 20;
  const refillPerSecond = options?.refillPerSecond ?? 0.2;
  const bucket = state.buckets.get(key) ?? { tokens: capacity, updatedAt: now };
  bucket.tokens = Math.min(
    capacity,
    bucket.tokens + ((now - bucket.updatedAt) / 1000) * refillPerSecond
  );
  bucket.updatedAt = now;
  if (bucket.tokens < 1) {
    state.buckets.set(key, bucket);
    return Math.ceil((1 - bucket.tokens) / refillPerSecond);
  }
  bucket.tokens -= 1;
  state.buckets.set(key, bucket);
  return null;
}

export function isRateLimited(key: string): number | null {
  const now = Date.now();
  const window = state.rateWindows.get(key) ?? {
    count: 0,
    resetAt: now + 60_000,
  };
  if (now >= window.resetAt) {
    window.count = 0;
    window.resetAt = now + 60_000;
  }
  window.count += 1;
  state.rateWindows.set(key, window);
  return window.count > 60 ? Math.ceil((window.resetAt - now) / 1000) : null;
}

export function createReview(input: {
  movieSlug: string;
  userId: string;
  authorName: string;
  content: string;
  rating: number;
  idempotencyKey: string;
}): Review {
  const dedupeKey = `${input.movieSlug}:${input.userId}:${input.idempotencyKey}`;
  const existing = state.idempotency.get(dedupeKey);
  if (existing) return existing;
  const now = new Date().toISOString();
  const moderation = runModerationHooks({
    phase: "create",
    content: input.content,
    flags: 0,
  });
  const review: Review = {
    id: randomUUID(),
    idempotencyKey: input.idempotencyKey,
    movieSlug: input.movieSlug,
    authorId: input.userId,
    authorName: input.authorName,
    content: input.content,
    rating: input.rating,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    helpfulCount: 0,
    voteCount: 0,
    votes: {},
    flags: 0,
    flaggedBy: [],
    flagReasons: [],
    moderationReason: moderation.reason ?? null,
    moderationStatus: moderation.action === "flag" ? "flagged" : "published",
    revisions: [],
  };
  movieReviews(input.movieSlug).unshift(review);
  state.idempotency.set(dedupeKey, review);
  publish(input.movieSlug, { type: "created", review });
  return review;
}

export function getReviewById(movieSlug: string, reviewId: string): Review | null {
  const direct = movieReviews(movieSlug).find((review) => review.id === reviewId);
  if (direct) return direct;
  for (const list of Array.from(state.byMovie.values())) {
    const found = list.find((r: Review) => r.id === reviewId);
    if (found) return found;
  }
  return null;
}

function revisionSummary(
  before: string,
  after: string
): string {
  let prefix = 0;
  while (
    prefix < before.length &&
    prefix < after.length &&
    before[prefix] === after[prefix]
  ) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const removed = before.slice(prefix, before.length - suffix);
  const added = after.slice(prefix, after.length - suffix);
  return `${removed.length ? `Removed "${removed.slice(0, 48)}"` : "No text removed"}; ${
    added.length ? `added "${added.slice(0, 48)}"` : "no text added"
  }`;
}

export function updateReview(
  review: Review,
  input: { content: string; rating: number; authorName: string }
): Review {
  const now = new Date().toISOString();
  review.revisions.unshift({
    id: randomUUID(),
    updatedAt: now,
    authorId: review.authorId,
    summary: revisionSummary(review.content, input.content),
    before: { content: review.content, rating: review.rating },
    after: { content: input.content, rating: input.rating },
  });
  review.content = input.content;
  review.rating = input.rating;
  review.authorName = input.authorName;
  review.updatedAt = now;
  const moderation = runModerationHooks({
    phase: "update",
    content: input.content,
    flags: review.flags,
  });
  review.moderationReason = moderation.reason ?? null;
  review.moderationStatus = moderation.action === "flag" ? "flagged" : "published";
  publish(review.movieSlug, { type: "updated", review });
  return review;
}

export function softDeleteReview(review: Review, userId: string): string {
  review.deletedAt = new Date().toISOString();
  const token = randomUUID();
  state.undoTokens.set(token, {
    reviewId: review.id,
    userId,
    expiresAt: Date.now() + DELETE_UNDO_MS,
  });
  publish(review.movieSlug, { type: "deleted", review });
  return token;
}

export function undoDelete(token: string, userId: string): Review | null {
  const undo = state.undoTokens.get(token);
  if (!undo || undo.userId !== userId || undo.expiresAt < Date.now()) {
    state.undoTokens.delete(token);
    return null;
  }
  state.undoTokens.delete(token);
  const review = Array.from(state.byMovie.values())
    .reduce<Review[]>((all, current) => all.concat(current), [])
    .find((item) => item.id === undo.reviewId);
  if (!review) return null;
  review.deletedAt = null;
  review.updatedAt = new Date().toISOString();
  publish(review.movieSlug, { type: "restored", review });
  return review;
}

export function voteForReview(
  review: Review,
  userId: string,
  helpful: boolean
): Review {
  review.votes[userId] = helpful;
  review.voteCount = Object.keys(review.votes).length;
  review.helpfulCount = Object.values(review.votes).filter(Boolean).length;
  publish(review.movieSlug, { type: "voted", review });
  return review;
}

export function flagReview(
  review: Review,
  userId: string,
  reason?: string
): Review {
  if (review.flaggedBy.includes(userId)) return review;
  review.flaggedBy.push(userId);
  review.flags = review.flaggedBy.length;
  if (reason) {
    review.flagReasons = [...(review.flagReasons ?? []), reason];
  }
  const moderation = runModerationHooks({
    phase: "flag",
    content: review.content,
    flags: review.flags,
    reason,
  });
  if (moderation.action === "flag") {
    review.moderationStatus = "flagged";
    review.moderationReason = moderation.reason ?? "Flagged by moderation";
  }
  publish(review.movieSlug, { type: "flagged", review });
  return review;
}

export function wilsonScore(positive: number, total: number): number {
  if (total === 0) return 0;
  const z = 1.96;
  const p = positive / total;
  const denominator = 1 + (z * z) / total;
  const center = p + (z * z) / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  return (center - margin) / denominator;
}

export function listReviews(input: {
  movieSlug: string;
  userId?: string;
  sort: ReviewSort;
  cursor?: string;
  limit?: number;
}): ReviewPage {
  const limit = Math.max(1, Math.min(input.limit ?? 20, 50));
  const available = movieReviews(input.movieSlug).filter(
    (review) => review.deletedAt === null && review.moderationStatus === "published"
  );
  const scored = available.map((review) => ({
    ...review,
    viewerVote: input.userId ? review.votes[input.userId] ?? null : null,
    wilsonScore: wilsonScore(review.helpfulCount, review.voteCount),
  }));
  scored.sort((left, right) => {
    if (input.sort === "helpful") {
      return right.wilsonScore - left.wilsonScore || right.voteCount - left.voteCount;
    }
    if (input.sort === "controversial") {
      return (
        right.voteCount * (1 - right.wilsonScore) -
        left.voteCount * (1 - left.wilsonScore)
      );
    }
    return Date.parse(right.createdAt) - Date.parse(left.createdAt);
  });
  const cursorIndex = input.cursor
    ? scored.findIndex((review) => review.id === decodeCursor(input.cursor!))
    : -1;
  const offset = cursorIndex >= 0 ? cursorIndex + 1 : 0;
  const reviews = scored.slice(offset, offset + limit).map((review) => {
    const { votes, revisions, idempotencyKey, flaggedBy, flagReasons, ...safeReview } =
      review;
    void idempotencyKey;
    void flaggedBy;
    void flagReasons;
    return {
      ...safeReview,
      viewerVote: input.userId ? votes[input.userId] ?? null : null,
      revisions: input.userId === review.authorId ? revisions : null,
    };
  });
  const nextCursor =
    offset + limit < scored.length && reviews.length
      ? encodeCursor(reviews[reviews.length - 1].id)
      : null;
  return { reviews, nextCursor, total: scored.length };
}

export function getReviewRevisionHash(review: Review): string {
  return createHash("sha256")
    .update(JSON.stringify(review.revisions))
    .digest("hex");
}

function encodeCursor(value: string): string {
  return Buffer.from(value).toString("base64url");
}

function decodeCursor(value: string): string {
  try {
    return Buffer.from(value, "base64url").toString("utf8");
  } catch {
    return "";
  }
}
