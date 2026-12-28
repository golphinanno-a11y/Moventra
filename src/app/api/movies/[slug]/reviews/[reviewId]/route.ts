import { NextRequest, NextResponse } from "next/server";
import { publicReview, rateLimitResponse, requireReviewSession } from "@/lib/reviews/http";
import {
  getReviewById,
  hydrateReviewMovie,
  persistReviewMovie,
  softDeleteReview,
  updateReview,
} from "@/lib/reviews/repository";
import { UpdateReviewSchema } from "@/lib/reviews/schema";

interface ReviewRouteContext {
  params: { slug: string; reviewId: string };
}

export async function PATCH(request: NextRequest, { params }: ReviewRouteContext) {
  const auth = requireReviewSession(request);
  if ("response" in auth) return auth.response;
  const limited = rateLimitResponse(`write:${auth.session.userId}`);
  if (limited) return limited;
  await hydrateReviewMovie(params.slug);
  const review = getReviewById(params.slug, params.reviewId);
  if (!review || review.deletedAt) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }
  if (review.authorId !== auth.session.userId) {
    return NextResponse.json({ error: "You can only edit your own review." }, { status: 403 });
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = UpdateReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review update.", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  if (parsed.data.expectedUpdatedAt !== review.updatedAt) {
    return NextResponse.json(
      { error: "This review changed elsewhere. Refresh before editing." },
      { status: 409 }
    );
  }
  const updated = updateReview(review, parsed.data);
  await persistReviewMovie(params.slug);
  return NextResponse.json({ review: publicReview(updated, auth.session.userId) });
}

export async function DELETE(request: NextRequest, { params }: ReviewRouteContext) {
  const auth = requireReviewSession(request);
  if ("response" in auth) return auth.response;
  const limited = rateLimitResponse(`write:${auth.session.userId}`);
  if (limited) return limited;
  await hydrateReviewMovie(params.slug);
  const review = getReviewById(params.slug, params.reviewId);
  if (!review || review.deletedAt) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }
  if (review.authorId !== auth.session.userId) {
    return NextResponse.json({ error: "You can only delete your own review." }, { status: 403 });
  }
  const undoToken = softDeleteReview(review, auth.session.userId);
  await persistReviewMovie(params.slug);
  return NextResponse.json({
    deleted: true,
    undoToken,
    expiresIn: 30,
    review: publicReview(review, auth.session.userId),
  });
}
