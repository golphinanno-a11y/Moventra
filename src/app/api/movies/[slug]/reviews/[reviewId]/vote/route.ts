import { NextRequest, NextResponse } from "next/server";
import { publicReview, rateLimitResponse, requireReviewSession } from "@/lib/reviews/http";
import {
  getReviewById,
  hydrateReviewMovie,
  persistReviewMovie,
  voteForReview,
} from "@/lib/reviews/repository";
import { ReviewVoteSchema } from "@/lib/reviews/schema";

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
  const body: unknown = await request.json().catch(() => null);
  const parsed = ReviewVoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "A helpful vote is required." }, { status: 400 });
  }
  if (review.authorId === auth.session.userId) {
    return NextResponse.json({ error: "You cannot vote on your own review." }, { status: 403 });
  }
  const updated = voteForReview(review, auth.session.userId, parsed.data.helpful);
  await persistReviewMovie(params.slug);
  return NextResponse.json({ review: publicReview(updated, auth.session.userId) });
}
