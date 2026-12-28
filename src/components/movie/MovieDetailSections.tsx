import {
  getCachedMovieCredits,
  getCachedMovieReviews,
} from "@/lib/data/movie-cache";
import {
  hydrateReviewMovie,
  listReviews,
} from "@/lib/reviews/repository";
import { getReviewSessionFromCookie } from "@/lib/reviews/auth";
import { cookies } from "next/headers";
import { MovieCastCarousel } from "@/components/movie/MovieCastCarousel";
import { MovieReviewsPanel } from "@/components/movie/MovieReviewsPanel";
import { buildSignedImageProxyUrl } from "@/lib/images/signed-url";

function SectionSkeleton({ label }: { label: string }) {
  return (
    <div
      aria-label={`Loading ${label}`}
      className="h-48 animate-pulse rounded-3xl border border-white/5 bg-white/[0.025]"
    />
  );
}

export function CreditsFallback() {
  return <SectionSkeleton label="cast" />;
}

export function ReviewsFallback() {
  return <SectionSkeleton label="reviews" />;
}

export async function MovieCreditsSection({ slug }: { slug: string }) {
  const rawCast = await getCachedMovieCredits(slug);
  const cast = await Promise.all(
    rawCast.map(async (member) => ({
      ...member,
      profilePath: member.profilePath
        ? await buildSignedImageProxyUrl(member.profilePath)
        : null,
    }))
  );
  return <MovieCastCarousel cast={cast} />;
}

export async function MovieUserReviewsSection({ slug }: { slug: string }) {
  await hydrateReviewMovie(slug);
  const session = getReviewSessionFromCookie(
    cookies().get("cineverse-review-session")?.value
  );
  const initialReviewPage = listReviews({
    movieSlug: slug,
    userId: session?.userId,
    sort: "recent",
  });
  return <MovieReviewsPanel movieSlug={slug} initialPage={initialReviewPage} />;
}

export async function MovieReviewsSection({ slug }: { slug: string }) {
  const reviews = await getCachedMovieReviews(slug);

  return (
    <section aria-labelledby="reviews-heading" className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="w-1.5 h-6 bg-[#E50914] rounded-full inline-block shrink-0 shadow-[0_0_8px_rgba(229,9,20,0.6)]" />
        <div>
          <h2 id="reviews-heading" className="text-2xl font-bold tracking-tight text-white flex items-center gap-1.5 group cursor-pointer hover:text-[#FF3030] transition-colors">
            <span>User Reviews</span>
            <span className="text-white/40 group-hover:text-[#FF3030]">&gt;</span>
          </h2>
          <p className="text-xs text-[#8C8C8C] mt-0.5">
            Verified reviews and audience reactions
          </p>
        </div>
      </div>
      {reviews.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-xl border border-[#313131] bg-[#1A1A1A] p-5 hover:border-[#E50914]/50 transition-colors">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-bold text-white">{review.author}</h3>
                {review.rating !== null && (
                  <span className="shrink-0 text-xs font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/30">
                    ★ {review.rating}/10
                  </span>
                )}
              </div>
              <p className="mt-3 line-clamp-5 text-sm leading-6 text-white/70">{review.content}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-[#313131] bg-[#1A1A1A] p-6 text-sm text-[#8C8C8C]">
          No audience reviews yet. Be the first to share your thoughts on this title!
        </p>
      )}
    </section>
  );
}
