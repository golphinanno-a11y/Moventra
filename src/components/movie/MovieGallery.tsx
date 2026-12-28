"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react";
import { Link } from "@/i18n/routing";
import { MovieDetails } from "@/lib/data/movie-repository";
import { WatchlistToggle } from "@/components/watchlist/WatchlistToggle";

interface MovieGalleryProps {
  movie: MovieDetails;
  adjacentMovies: MovieDetails[];
}

const preloadRequests = new Map<string, Promise<void>>();

function preloadMovie(
  slug: string,
  locale: string,
  prefetch: (href: string) => void
): void {
  const key = `${locale}:${slug}`;
  if (preloadRequests.has(key)) return;

  const href = `/${locale}/movies/${slug}`;
  const request = fetch(`/api/movies/${encodeURIComponent(slug)}`, {
    headers: { Purpose: "prefetch" },
  })
    .then((response) => {
      if (!response.ok) throw new Error(`Movie preload failed (${response.status}).`);
      prefetch(href);
    })
    .catch((error: unknown) => {
      preloadRequests.delete(key);
      console.warn("Could not preload adjacent movie.", error);
    });
  preloadRequests.set(key, request);
}

export function MovieGallery({ movie, adjacentMovies }: MovieGalleryProps) {
  const locale = useLocale();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const artwork = [
    { src: movie.backdrop, alt: `${movie.title} cinematic backdrop` },
    { src: movie.poster, alt: `${movie.title} official poster` },
  ];

  const moveTo = useCallback(
    (index: number) => setActiveIndex((index + artwork.length) % artwork.length),
    [artwork.length]
  );

  useEffect(() => setIsHydrated(true), []);

  useEffect(() => {
    if (prefersReducedMotion || isPaused || !autoPlayEnabled || trailerOpen) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % artwork.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [artwork.length, autoPlayEnabled, isPaused, prefersReducedMotion, trailerOpen]);

  useEffect(() => {
    if (!trailerOpen) return;
    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const closeButton = dialog?.querySelector<HTMLElement>("[data-dialog-close]");
    closeButton?.focus();

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setTrailerOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      previouslyFocused?.focus();
    };
  }, [trailerOpen]);

  const handlePreload = (slug: string) =>
    preloadMovie(slug, locale, (href) => router.prefetch(href));

  const swipe = (offset: number, velocity = 0) => {
    if (offset < -50 || velocity < -500) moveTo(activeIndex + 1);
    if (offset > 50 || velocity > 500) moveTo(activeIndex - 1);
  };

  return (
    <section
      aria-label={`${movie.title} image gallery`}
      aria-roledescription="carousel"
      data-hydrated={isHydrated}
      className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0c101b] shadow-[0_35px_100px_rgba(0,0,0,.45)]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
    >
      <div
        className="relative min-h-[510px] overflow-hidden sm:min-h-[590px] lg:min-h-[650px]"
        onTouchStart={(event) => {
          touchStart.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const end = event.changedTouches[0]?.clientX ?? touchStart.current;
          swipe(end - touchStart.current);
          touchStart.current = null;
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
            <motion.div
            key={activeIndex}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.035 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.65 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.22}
            dragMomentum={true}
            onDragEnd={(_, info) => swipe(info.offset.x, info.velocity.x)}
            role="tabpanel"
            id="movie-image-panel"
            aria-labelledby={`movie-image-tab-${activeIndex}`}
            aria-roledescription="slide"
            aria-label={`${activeIndex + 1} of ${artwork.length}: ${artwork[activeIndex].alt}`}
            tabIndex={0}
          >
            <img
              src={artwork[activeIndex].src}
              alt={artwork[activeIndex].alt}
              loading={activeIndex === 0 ? "eager" : "lazy"}
              fetchPriority={activeIndex === 0 ? "high" : "auto"}
              className="h-full min-h-[510px] w-full select-none object-cover object-center opacity-75 sm:min-h-[590px] lg:min-h-[650px]"
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>

        <div className="sr-only" aria-live="polite">
          {`Showing image ${activeIndex + 1} of ${artwork.length}: ${artwork[activeIndex].alt}`}
        </div>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080a11] via-[#080a11]/75 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080a11] via-transparent to-[#080a11]/15" />

        <div className="absolute left-5 top-5 flex items-center gap-2 sm:left-8 sm:top-8">
          <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.22em] text-white/75 backdrop-blur-md">
            Moventra original
          </span>
          <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1.5 text-xs font-bold text-amber-100">
            <Star className="mr-1 inline h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {movie.rating.toFixed(1)}
          </span>
        </div>

        <div className="absolute inset-y-0 left-0 flex max-w-3xl flex-col justify-end px-6 pb-20 pt-24 sm:px-10 sm:pb-24 lg:px-16">
          <p className="mb-4 text-xs font-bold uppercase tracking-[.3em] text-cyan-200/90">
            {movie.genres.slice(0, 3).join("  /  ") || "Featured film"}
          </p>
          <h2 className="max-w-3xl text-3xl font-black leading-[1.02] tracking-[-.04em] text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
            {movie.title} — Media Gallery
          </h2>
          <p className="mt-5 text-sm font-medium tracking-wide text-white/65 sm:text-base">
            {movie.releaseYear || "Release date unavailable"}
            <span className="mx-3 text-white/25">•</span>
            {movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : movie.language}
            <span className="mx-3 text-white/25">•</span>
            Directed by {movie.director}
          </p>
          <p className="mt-6 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
            {movie.overview || "A story waiting to be discovered."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setTrailerOpen(true)}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-white px-6 text-sm font-extrabold text-[#10131b] transition hover:bg-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Watch trailer
            </button>
            <a
              href="#cast-heading"
              className="inline-flex min-h-12 items-center rounded-full border border-white/20 bg-white/5 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
            >
              Explore the cast
            </a>
            <WatchlistToggle
              actor={{
                id: `movie:${movie.slug}`,
                slug: movie.slug,
                name: movie.title,
                profileImage: movie.poster,
              }}
            />
          </div>
        </div>

        <div className="absolute bottom-5 right-5 flex items-center gap-2 sm:bottom-8 sm:right-8">
          <button
            type="button"
            onClick={() => setAutoPlayEnabled((enabled) => !enabled)}
            disabled={prefersReducedMotion === true}
            aria-label={
              prefersReducedMotion
                ? "Autoplay is disabled by your reduced motion preference"
                : autoPlayEnabled
                  ? "Pause image autoplay"
                  : "Play image autoplay"
            }
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {autoPlayEnabled && !prefersReducedMotion ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <div role="tablist" aria-label="Choose movie image" className="mr-2 flex gap-1">
            {artwork.map((image, index) => (
              <button
                key={image.src}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                id={`movie-image-tab-${index}`}
                type="button"
                role="tab"
                aria-controls="movie-image-panel"
                aria-label={`Show image ${index + 1}: ${image.alt}`}
                aria-selected={activeIndex === index}
                tabIndex={activeIndex === index ? 0 : -1}
                onClick={() => moveTo(index)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                    event.preventDefault();
                    const next =
                      (index + (event.key === "ArrowRight" ? 1 : -1) + artwork.length) %
                      artwork.length;
                    tabRefs.current[next]?.focus();
                    tabRefs.current[next]?.click();
                  }
                }}
                className={`h-2.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  activeIndex === index ? "w-8 bg-white" : "w-2.5 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => moveTo(activeIndex - 1)}
            aria-label="Previous image"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => moveTo(activeIndex + 1)}
            aria-label="Next image"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {adjacentMovies.length > 0 && (
        <nav
          aria-label="More films"
          className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory border-t border-white/10 px-5 py-4"
        >
          {adjacentMovies.map((adjacent) => (
            <Link
              key={adjacent.slug}
              href={`/movies/${adjacent.slug}`}
              onMouseEnter={() => handlePreload(adjacent.slug)}
              onFocus={() => handlePreload(adjacent.slug)}
              className="group snap-start flex min-w-[185px] items-center gap-3 rounded-xl p-2 transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200"
            >
              <img
                src={adjacent.poster}
                alt=""
                loading="lazy"
                className="h-14 w-10 rounded-md object-cover"
              />
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-white/85 group-hover:text-cyan-100">
                  {adjacent.title}
                </span>
                <span className="mt-1 block text-[10px] text-white/45">
                  {adjacent.releaseYear} · {adjacent.rating.toFixed(1)}
                </span>
              </span>
            </Link>
          ))}
        </nav>
      )}

      {trailerOpen && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-black/85 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setTrailerOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="trailer-title"
            onBlurCapture={(event) => {
              const next = event.relatedTarget;
              if (next instanceof Node && !event.currentTarget.contains(next)) {
                window.requestAnimationFrame(() => {
                  dialogRef.current?.querySelector<HTMLElement>("[data-dialog-close]")?.focus();
                });
              }
            }}
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#111522] shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4">
              <h2 id="trailer-title" className="font-bold text-white">
                {movie.title} — Official trailer
              </h2>
              <button
                type="button"
                data-dialog-close
                onClick={() => setTrailerOpen(false)}
                aria-label="Close trailer"
                className="rounded-full border border-white/20 px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200"
              >
                Close
              </button>
            </div>
            {movie.trailerKey ? (
              <iframe
                title={`${movie.title} official trailer`}
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(movie.trailerKey)}?autoplay=1`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                tabIndex={-1}
                className="aspect-video w-full"
              />
            ) : (
              <div className="grid aspect-video place-items-center bg-black/30 px-8 text-center">
                <p className="max-w-md text-sm leading-6 text-white/65">
                  The trailer isn’t available right now. You can still explore the film and its cast.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
