import { NextRequest, NextResponse } from "next/server";
import { getReviewSession } from "@/lib/reviews/auth";
import { ThemeModeSchema } from "@/lib/theme/schema";
import { rateLimitResponse, requireReviewSession } from "@/lib/reviews/http";

const globalForPreferences = globalThis as typeof globalThis & {
  cineverseThemePreferences?: Map<string, string>;
};
const preferences =
  globalForPreferences.cineverseThemePreferences ??
  (globalForPreferences.cineverseThemePreferences = new Map());

async function redisThemeCommand<T>(command: string[]): Promise<T> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Upstash theme storage is not configured.");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Upstash theme storage failed (${response.status}).`);
  const payload = (await response.json()) as { result?: T; error?: string };
  if (payload.error) throw new Error(`Upstash theme storage failed: ${payload.error}`);
  return payload.result as T;
}

export async function GET(request: NextRequest) {
  const session = getReviewSession(request);
  let theme: string | null = null;
  if (session) {
    if (process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_TOKEN) {
      theme = await redisThemeCommand<string | null>([
        "GET",
        `cineverse:theme:${session.userId}`,
      ]);
    } else {
      theme = preferences.get(session.userId) ?? null;
    }
  }
  return NextResponse.json({
    theme,
  });
}

export async function POST(request: NextRequest) {
  const auth = requireReviewSession(request);
  if ("response" in auth) return auth.response;
  const limited = rateLimitResponse(`theme:${auth.session.userId}`);
  if (limited) return limited;
  const body: unknown = await request.json().catch(() => null);
  const parsed = ThemeModeSchema.safeParse(
    typeof body === "object" && body !== null && "theme" in body
      ? body.theme
      : undefined
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid theme preference." }, { status: 400 });
  }
  if (process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_TOKEN) {
    await redisThemeCommand([
      "SET",
      `cineverse:theme:${auth.session.userId}`,
      parsed.data,
    ]);
  } else {
    preferences.set(auth.session.userId, parsed.data);
  }
  return NextResponse.json({ theme: parsed.data });
}
