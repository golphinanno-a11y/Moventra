import { NextRequest, NextResponse } from "next/server";
import {
  authenticateReviewer,
  clearReviewSessionResponse,
  createReviewSessionResponse,
  getReviewSession,
} from "@/lib/reviews/auth";
import { rateLimitResponse } from "@/lib/reviews/http";
import { ReviewSessionSchema } from "@/lib/reviews/schema";

export async function GET(request: NextRequest) {
  const limited = rateLimitResponse(`session-read:${request.ip ?? "unknown"}`, {
    capacity: 120,
    refillPerSecond: 2,
  });
  if (limited) return limited;
  return NextResponse.json({
    authenticated: Boolean(getReviewSession(request)),
    name: getReviewSession(request)?.name ?? null,
    userId: getReviewSession(request)?.userId ?? null,
  });
}

export async function POST(request: NextRequest) {
  const limited = rateLimitResponse(`session:${request.ip ?? "unknown"}`);
  if (limited) return limited;
  if (
    (!process.env.REVIEW_ACCESS_TOKEN && !process.env.REVIEW_USERS_JSON) ||
    !process.env.REVIEW_SESSION_SECRET
  ) {
    return NextResponse.json(
      { error: "Review sign-in is not configured on this server." },
      { status: 503 }
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = ReviewSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reviewer credentials." },
      { status: 401 }
    );
  }
  const user = authenticateReviewer(parsed.data.token, parsed.data.name);
  if (!user) {
    return NextResponse.json(
      { error: "Invalid reviewer credentials." },
      { status: 401 }
    );
  }
  return createReviewSessionResponse(request, user);
}

export async function DELETE() {
  return clearReviewSessionResponse();
}
