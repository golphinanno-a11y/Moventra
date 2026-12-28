import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "cineverse-review-session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface ReviewSession {
  userId: string;
  name: string;
  expiresAt: number;
}

export function authenticateReviewer(
  token: string,
  name: string
): { userId: string; name: string } | null {
  const configuredUsers = process.env.REVIEW_USERS_JSON;
  if (configuredUsers) {
    try {
      const users: unknown = JSON.parse(configuredUsers);
      if (typeof users !== "object" || users === null || Array.isArray(users)) {
        return null;
      }
      const entry = Object.entries(users).find(
        ([configuredName, configuredToken]) =>
          configuredName.toLowerCase() === name.toLowerCase() &&
          typeof configuredToken === "string" &&
          equalSecret(token, configuredToken)
      );
      return entry
        ? {
            userId: createHmac("sha256", sessionSecret())
              .update(entry[0].toLowerCase())
              .digest("hex")
              .slice(0, 24),
            name: entry[0],
          }
        : null;
    } catch {
      throw new Error("REVIEW_USERS_JSON is not valid JSON.");
    }
  }
  if (!verifyReviewAccessToken(token)) return null;
  return {
    userId: createHmac("sha256", sessionSecret())
      .update(name.toLowerCase())
      .digest("hex")
      .slice(0, 24),
    name,
  };
}

function sessionSecret(): string {
  const secret = process.env.REVIEW_SESSION_SECRET;
  if (!secret) throw new Error("REVIEW_SESSION_SECRET is not configured.");
  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function equalSecret(actual: string, expected: string): boolean {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return (
    actualBytes.length === expectedBytes.length &&
    timingSafeEqual(actualBytes, expectedBytes)
  );
}

export function getReviewSession(request: NextRequest): ReviewSession | null {
  return getReviewSessionFromCookie(request.cookies.get(COOKIE_NAME)?.value);
}

export function getReviewSessionFromCookie(
  value: string | undefined
): ReviewSession | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  try {
    if (!equalSecret(signature, sign(payload))) return null;
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as ReviewSession;
    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function createReviewSessionResponse(
  request: NextRequest,
  user: { userId: string; name: string }
): NextResponse {
  const payload = Buffer.from(
    JSON.stringify({
      userId: user.userId,
      name: user.name,
      expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
    } satisfies ReviewSession)
  ).toString("base64url");
  const response = NextResponse.json({ authenticated: true, name: user.name });
  response.cookies.set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearReviewSessionResponse(): NextResponse {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export function verifyReviewAccessToken(token: string): boolean {
  const expected = process.env.REVIEW_ACCESS_TOKEN;
  return Boolean(expected && equalSecret(token, expected));
}
