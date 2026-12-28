import { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const internationalizedMiddleware = createMiddleware(routing);

function contentSecurityPolicy(nonce: string): string {
  const development = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://www.youtube.com https://www.youtube-nocookie.com https://s.ytimg.com https://*.ytimg.com https://*.youtube.com https://*.youtube-nocookie.com https://www.google.com https://static.doubleclick.net${development ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com https://m.media-amazon.com https://image.tmdb.org https://upload.wikimedia.org https://cdn.jsdelivr.net https://i.ytimg.com https://*.ytimg.com https://*.youtube.com https://*.youtube-nocookie.com",
    "font-src 'self' data:",
    "connect-src 'self' https://api.themoviedb.org https://www.youtube.com https://www.youtube-nocookie.com https://*.youtube.com https://*.youtube-nocookie.com https://*.googlevideo.com https://googleads.g.doubleclick.net https://*.ytimg.com https://suggestqueries.google.com",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://*.youtube.com https://*.youtube-nocookie.com 'self'",
    "child-src https://www.youtube-nocookie.com https://www.youtube.com https://*.youtube.com https://*.youtube-nocookie.com 'self'",
    "media-src 'self' blob: data: https://*.googlevideo.com https://*.youtube.com https://*.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}

export default function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  requestHeaders.set("Content-Security-Policy", policy);

  const modifiedRequest = new NextRequest(request, { headers: requestHeaders });
  const response = internationalizedMiddleware(modifiedRequest);
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("x-nonce", nonce);
  if (!response.headers.has("Location")) {
    response.headers.set("x-middleware-request-x-nonce", nonce);
    response.headers.set("x-middleware-request-x-pathname", request.nextUrl.pathname);
  }
  return response;
}

export const config = {
  // Match only internationalized pathnames
  matcher: [
    "/",
    "/(ta|hi|en)/:path*",
    "/((?!api|_next|_vercel|.*\\..*).*)",
  ],
};
