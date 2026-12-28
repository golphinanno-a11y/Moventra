import { NextRequest, NextResponse } from "next/server";
import { Review, takeReviewRateLimit, wilsonScore } from "./repository";
import { ReviewSession, getReviewSession } from "./auth";

export function rateLimitResponse(
  key: string,
  options?: { capacity?: number; refillPerSecond?: number }
): NextResponse | null {
  const retryAfter = takeReviewRateLimit(key, options);
  if (retryAfter === null) return null;
  return NextResponse.json(
    { error: "Too many review requests. Please try again shortly." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfter) },
    }
  );
}

export function requireReviewSession(
  request: NextRequest
): { session: ReviewSession } | { response: NextResponse } {
  const session = getReviewSession(request);
  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Sign in to manage reviews." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function publicReview(
  review: Review,
  userId?: string
): Omit<Review, "votes" | "revisions" | "idempotencyKey" | "flaggedBy" | "flagReasons"> & {
  viewerVote: boolean | null;
  wilsonScore: number;
  revisions: Review["revisions"] | null;
} {
  const { votes, revisions, idempotencyKey, flaggedBy, flagReasons, ...publicFields } = review;
  void idempotencyKey;
  void flaggedBy;
  void flagReasons;
  return {
    ...publicFields,
    viewerVote: userId ? votes[userId] ?? null : null,
    wilsonScore: wilsonScore(review.helpfulCount, review.voteCount),
    revisions: userId === review.authorId ? revisions : null,
  };
}
