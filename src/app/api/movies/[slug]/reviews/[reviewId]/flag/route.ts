import { NextRequest, NextResponse } from "next/server";
import { publicReview, rateLimitResponse, requireReviewSession } from "@/lib/reviews/http";
import {
  flagReview,
  getReviewById,
  hydrateReviewMovie,
  persistReviewMovie,
} from "@/lib/reviews/repository";
import { ReviewFlagSchema } from "@/lib/reviews/schema";

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string; reviewId: string } }
) {
  const auth = requireReviewSession(request);
  if ("response" in auth) return auth.response;
  const limited = rateLimitResponse(`write:${auth.session.userId}`);
  if (limited) return limited;
  await hydrateReviewMovie(params.slug);
  const review = getReviewById(params.slug, params.reviewId);
  if (!review || review.deletedAt) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }
  if (review.authorId === auth.session.userId) {
    return NextResponse.json({ error: "You cannot flag your own review." }, { status: 403 });
  }
  const body: unknown = await request.json().catch(() => ({}));
  const parsed = ReviewFlagSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid flag payload." }, { status: 400 });
  }
  const flagged = flagReview(review, auth.session.userId, parsed.data.reason);
  await persistReviewMovie(params.slug);
  return NextResponse.json({ review: publicReview(flagged, auth.session.userId) });
}
