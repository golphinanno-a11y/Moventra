import { NextRequest } from "next/server";
import {
  hydrateReviewMovie,
  isRateLimited,
  subscribeToReviews,
} from "@/lib/reviews/repository";
import { publicReview } from "@/lib/reviews/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const retryAfter = isRateLimited(`sse:${request.ip ?? "unknown"}`);
  if (retryAfter !== null) {
    return new Response("Too many event streams.", {
      status: 429,
      headers: { "Retry-After": String(retryAfter) },
    });
  }
  await hydrateReviewMovie(params.slug);

  const encoder = new TextEncoder();
  let pending: string | null = null;
  let closed = false;
  let enqueue: ((payload: string) => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      enqueue = (payload: string) => {
        if (closed) return;
        if ((controller.desiredSize ?? 0) <= 0) {
          pending = payload;
          return;
        }
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          closed = true;
        }
      };
      enqueue(`event: ready\ndata: ${JSON.stringify({ connected: true })}\n\n`);
      const unsubscribe = subscribeToReviews(params.slug, (event) => {
        enqueue?.(
          `event: review\ndata: ${JSON.stringify({
            type: event.type,
            review: publicReview(event.review),
          })}\n\n`
        );
      });
      const heartbeat = setInterval(() => {
        if (pending && (controller.desiredSize ?? 0) > 0) {
          const message = pending;
          pending = null;
          enqueue?.(message);
        } else {
          enqueue?.(": keep-alive\n\n");
        }
      }, 15_000);
      const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // The client may have closed the stream between the check and close.
        }
      };
      request.signal.addEventListener("abort", close, { once: true });
    },
    pull(controller) {
      if (closed || !pending) return;
      if ((controller.desiredSize ?? 0) > 0) {
        const message = pending;
        pending = null;
        try {
          controller.enqueue(encoder.encode(message));
        } catch {
          closed = true;
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
