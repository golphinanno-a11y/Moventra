import { NextRequest, NextResponse } from "next/server";
import { isRateLimited } from "@/lib/reviews/repository";
import {
  getTelemetrySnapshot,
  recordTelemetryEvent,
  TelemetryPayloadSchema,
} from "@/lib/telemetry/trace-store";

export async function GET(request: NextRequest) {
  const retryAfter = isRateLimited(`telemetry-read:${request.ip ?? "unknown"}`);
  if (retryAfter !== null) {
    return NextResponse.json(
      { error: "Telemetry rate limit reached." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }
  const snapshot = getTelemetrySnapshot();
  return NextResponse.json(
    {
      counts: {
        webVitals: snapshot.webVitals.length,
        requestTraces: snapshot.requestTraces.length,
        errorTraces: snapshot.errorTraces.length,
      },
      webVitals: snapshot.webVitals.slice(0, 20),
      requestTraces: snapshot.requestTraces.slice(0, 20),
      errorTraces: snapshot.errorTraces.slice(0, 20),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const retryAfter = isRateLimited(`telemetry:${request.ip ?? "unknown"}`);
  if (retryAfter !== null) {
    return NextResponse.json(
      { error: "Telemetry rate limit reached." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = TelemetryPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid telemetry payload." }, { status: 400 });
  }
  recordTelemetryEvent(parsed.data);
  return new NextResponse(null, { status: 204 });
}
