import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { evaluateAdminPolicy } from "@/lib/data/actor-policy";
import { clearMovieProviderCache } from "@/lib/data/movie-repository";

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const querySecret = searchParams.get("secret");
    const authHeader = request.headers.get("authorization");
    const bearerSecret = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

    const providedSecret = querySecret || bearerSecret;
    const policy = evaluateAdminPolicy(providedSecret);

    if (!policy.allowed) {
      return NextResponse.json(
        {
          revalidated: false,
          error: "Unauthorized",
          message: policy.reason || "Invalid or missing revalidation secret token",
        },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const slug = searchParams.get("slug") || body?.slug;

    if (slug) {
      if (searchParams.get("type") === "movie") {
        clearMovieProviderCache();
        revalidateTag("movies");
        revalidateTag("movie-details");
        revalidatePath(`/[locale]/movies/${slug}`, "page");
        return NextResponse.json({
          revalidated: true,
          slug,
          revalidatedTag: "movie-details",
          timestamp: new Date().toISOString(),
        });
      }
      // Revalidate all locale paths for this actor
      revalidatePath(`/[locale]/actors/${slug}`, "page");
      revalidatePath(`/en/actors/${slug}`, "page");
      revalidatePath(`/ta/actors/${slug}`, "page");
      revalidatePath(`/hi/actors/${slug}`, "page");
      revalidateTag(`actor-${slug}`);

      return NextResponse.json({
        revalidated: true,
        slug,
        revalidatedPaths: [
          `/en/actors/${slug}`,
          `/ta/actors/${slug}`,
          `/hi/actors/${slug}`,
        ],
        revalidatedTag: `actor-${slug}`,
        timestamp: new Date().toISOString(),
      });
    }

    // If no slug provided, revalidate main listing and home
    revalidatePath("/[locale]", "page");
    revalidatePath("/[locale]/actors", "page");
    clearMovieProviderCache();
    revalidateTag("actors-list");
    revalidateTag("movies");
    revalidateTag("movie-details");

    return NextResponse.json({
      revalidated: true,
      scope: "global",
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        revalidated: false,
        error: "Internal Server Error",
        message: err?.message || "Failed to revalidate path",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  // Helpful developer guidance for testing revalidation endpoint
  return NextResponse.json({
    endpoint: "/api/revalidate",
    method: "POST",
    usage: "POST /api/revalidate?secret=cineverse_super_secret_token_2026&slug=cillian-murphy",
    description: "Secure on-demand ISR revalidation endpoint protected by bearer token or query parameter.",
  });
}
