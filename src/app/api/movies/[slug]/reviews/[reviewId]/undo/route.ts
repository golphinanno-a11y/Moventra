import { NextRequest, NextResponse } from "next/server";
import { publicReview, rateLimitResponse, requireReviewSession } from "@/lib/reviews/http";
import { hydrateReviewMovie, persistReviewMovie, undoDelete } from "@/lib/reviews/repository";
import { ReviewUndoSchema } from "@/lib/reviews/schema";

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const auth = requireReviewSession(request);
  if ("response" in auth) return auth.response;
  const limited = rateLimitResponse(`write:${auth.session.userId}`);
  if (limited) return limited;
  await hydrateReviewMovie(params.slug);
  const body: unknown = await request.json().catch(() => null);
  const parsed = ReviewUndoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid undo token." }, { status: 400 });
  }
  const review = undoDelete(parsed.data.undoToken, auth.session.userId);
  if (!review) {
    return NextResponse.json(
      { error: "The undo window expired or this review cannot be restored." },
      { status: 410 }
    );
  }
  await persistReviewMovie(params.slug);
  return NextResponse.json({ review: publicReview(review, auth.session.userId) });
}
