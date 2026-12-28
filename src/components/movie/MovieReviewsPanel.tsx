"use client";

import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence, LazyMotion, domMax, m } from "framer-motion";
import {
  AlertTriangle,
  Eye,
  Flag,
  Pencil,
  Send,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  FormEvent,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReviewPage } from "@/lib/reviews/repository";
import {
  CreateReviewSchema,
  ReviewSessionSchema,
  ReviewSort,
  ReviewVoteSchema,
  UpdateReviewSchema,
} from "@/lib/reviews/schema";
import {
  loadReviewDraft,
  PendingReview,
  queueReviewDraft,
  readPendingReviews,
  removePendingReview,
  removeReviewDraft,
  ReviewDraft,
  saveReviewDraft,
} from "@/lib/reviews/drafts";

type PublicReview = ReviewPage["reviews"][number];
type ReviewData = InfiniteData<ReviewPage, string | null>;
type CreateMutationResult =
  | { queued: true; review: null }
  | { queued: false; review: PublicReview; idempotencyKey: string };

const VIRTUALIZATION_THRESHOLD = 24;
const SPOILER_PATTERN = /spoiler|twist|ending|climax|revealed|death/i;

function computeWilsonScore(positive: number, total: number): number {
  if (total === 0) return 0;
  const z = 1.96;
  const p = positive / total;
  const denominator = 1 + (z * z) / total;
  const center = p + (z * z) / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  return (center - margin) / denominator;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    const error = new Error(
      payload?.error ?? `Review request failed (${response.status}).`
    ) as Error & { status: number };
    error.status = response.status;
    throw error;
  }
  return (await response.json()) as T;
}

function reviewUrl(movieSlug: string, reviewId?: string, action?: string) {
  return `/api/movies/${encodeURIComponent(movieSlug)}/reviews${
    reviewId ? `/${encodeURIComponent(reviewId)}${action ? `/${action}` : ""}` : ""
  }`;
}

function sortReviewList(items: PublicReview[], sort: ReviewSort): PublicReview[] {
  const copy = [...items];
  copy.sort((left, right) => {
    if (sort === "helpful") {
      return (
        (right.wilsonScore ?? 0) - (left.wilsonScore ?? 0) ||
        right.voteCount - left.voteCount
      );
    }
    if (sort === "controversial") {
      return (
        right.voteCount * (1 - (right.wilsonScore ?? 0)) -
        left.voteCount * (1 - (left.wilsonScore ?? 0))
      );
    }
    return Date.parse(right.createdAt) - Date.parse(left.createdAt);
  });
  return copy;
}

function removeReviewFromCache(
  current: ReviewData | undefined,
  reviewId: string,
  decrementTotal = false
): ReviewData | undefined {
  if (!current) return current;
  let removed = false;
  const pages = current.pages.map((page) => {
    const nextReviews = page.reviews.filter((item) => {
      if (item.id === reviewId) {
        removed = true;
        return false;
      }
      return true;
    });
    return {
      ...page,
      reviews: nextReviews,
      total:
        decrementTotal && removed
          ? Math.max(0, page.total - 1)
          : page.total,
    };
  });
  return { ...current, pages };
}

function mergeReviewEcho(
  current: ReviewData | undefined,
  targetId: string,
  echo: PublicReview,
  sort: ReviewSort,
  mode: "prepend" | "in-place" = "prepend"
): ReviewData | undefined {
  if (!current) return current;
  if (echo.deletedAt !== null || echo.moderationStatus !== "published") {
    return removeReviewFromCache(current, targetId, true);
  }

  let matchedExisting = false;
  const flattened: PublicReview[] = [];
  for (const page of current.pages) {
    for (const review of page.reviews) {
      if (review.id === targetId || review.id === echo.id) {
        if (!matchedExisting) {
          flattened.push(echo);
          matchedExisting = true;
        }
      } else {
        flattened.push(review);
      }
    }
  }

  if (!matchedExisting) {
    if (mode === "prepend" || sort === "recent") {
      flattened.unshift(echo);
    } else {
      flattened.push(echo);
    }
  }

  const ordered =
    sort === "recent" && !matchedExisting
      ? flattened
      : sortReviewList(flattened, sort);

  let offset = 0;
  const pages = current.pages.map((page, index) => {
    const count =
      index === 0 && !matchedExisting
        ? page.reviews.length + 1
        : page.reviews.length;
    const slice =
      index === current.pages.length - 1
        ? ordered.slice(offset)
        : ordered.slice(offset, offset + count);
    offset += slice.length;
    return {
      ...page,
      reviews: slice,
      total: !matchedExisting ? page.total + 1 : page.total,
    };
  });

  return { ...current, pages };
}

async function registerReviewBackgroundSync(): Promise<void> {
  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.register("/watchlist-sw.js");
      const sync = registration as ServiceWorkerRegistration & {
        sync?: { register(tag: string): Promise<void> };
      };
      await sync.sync?.register("cineverse-reviews-sync");
    }
  } catch {
    // Background Sync API is optional across browsers; online listener + timer handles retry.
  }
}

interface ReviewCardProps {
  review: PublicReview;
  isOwner: boolean;
  signedIn: boolean;
  isRevealed: boolean;
  onRevealSpoiler: (reviewId: string) => void;
  onVote: (review: PublicReview, helpful: boolean) => void;
  onStartEdit: (review: PublicReview) => void;
  onDelete: (review: PublicReview) => void;
  onFlag: (review: PublicReview) => void;
}

const ReviewCard = memo(function ReviewCard({
  review,
  isOwner,
  signedIn,
  isRevealed,
  onRevealSpoiler,
  onVote,
  onStartEdit,
  onDelete,
  onFlag,
}: ReviewCardProps) {
  const hasSpoiler = SPOILER_PATTERN.test(review.content);
  const wilson = (review.wilsonScore ?? 0).toFixed(2);

  return (
    <m.article
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 280, damping: 28 }}
      className="rounded-2xl border border-white/[.07] bg-white/[.025] p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white">{review.authorName}</h3>
          <p className="mt-1 text-[11px] text-white/40">
            {new Date(review.createdAt).toLocaleDateString()}
            {review.updatedAt !== review.createdAt && " · edited"}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-100">
          <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {review.rating}/10
        </span>
      </div>

      {hasSpoiler && !isRevealed ? (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-400" />
            <span>Warning: Review may contain spoilers</span>
          </div>
          <button
            type="button"
            onClick={() => onRevealSpoiler(review.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400/30"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Reveal</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-1">
          {hasSpoiler && (
            <span className="mb-1 inline-flex items-center gap-1 rounded-md bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400/80">
              <AlertTriangle className="h-3 w-3" />
              Spoiler unmasked
            </span>
          )}
          <p className="whitespace-pre-wrap text-sm leading-6 text-white/75">
            {review.content}
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/[.06] pt-3">
        <span className="mr-auto text-[11px] text-white/40">
          {review.helpfulCount} found helpful · Wilson {wilson}
        </span>
        {signedIn && !isOwner && (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              aria-pressed={review.viewerVote === true}
              onClick={() => onVote(review, true)}
              aria-label={`Mark ${review.authorName}'s review helpful`}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
                review.viewerVote === true
                  ? "bg-cyan-400/20 text-cyan-200"
                  : "text-white/60 hover:text-cyan-100"
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" /> Helpful
            </button>
            <button
              type="button"
              aria-pressed={review.viewerVote === false}
              onClick={() => onVote(review, false)}
              aria-label={`Mark ${review.authorName}'s review not helpful`}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
                review.viewerVote === false
                  ? "bg-rose-400/20 text-rose-200"
                  : "text-white/50 hover:text-rose-200"
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" /> Not helpful
            </button>
          </div>
        )}
        {isOwner && (
          <>
            <button
              type="button"
              onClick={() => onStartEdit(review)}
              aria-label="Edit your review"
              className="text-white/50 hover:text-white"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(review)}
              aria-label="Delete your review"
              className="text-white/50 hover:text-rose-200"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
        {signedIn && !isOwner && (
          <button
            type="button"
            onClick={() => onFlag(review)}
            aria-label={`Flag ${review.authorName}'s review`}
            className="text-white/45 hover:text-rose-200"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {review.revisions && review.revisions.length > 0 && (
          <details className="basis-full text-xs text-white/45">
            <summary className="cursor-pointer">
              Revision history ({review.revisions.length})
            </summary>
            <ul className="mt-2 space-y-2">
              {review.revisions.map((revision) => (
                <li key={revision.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                  <div>
                    {new Date(revision.updatedAt).toLocaleString()} — {revision.summary}
                  </div>
                  {(revision.before.content !== revision.after.content ||
                    revision.before.rating !== revision.after.rating) && (
                    <div className="mt-1 space-y-0.5 text-[11px]">
                      <div className="text-rose-200/80">
                        - [{revision.before.rating}/10] {revision.before.content}
                      </div>
                      <div className="text-emerald-200/80">
                        + [{revision.after.rating}/10] {revision.after.content}
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </m.article>
  );
});

export function MovieReviewsPanel({
  movieSlug,
  initialPage,
}: {
  movieSlug: string;
  initialPage: ReviewPage;
}) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ["movie-reviews", movieSlug], [movieSlug]);
  const [sort, setSort] = useState<ReviewSort>("recent");
  const [authorName, setAuthorName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [content, setContent] = useState("");
  const [rating, setRating] = useState(8);
  const [draftStatus, setDraftStatus] = useState("Drafts save on this device.");
  const [undo, setUndo] = useState<{ id: string; token: string } | null>(null);
  const [editing, setEditing] = useState<PublicReview | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [isDesktopGrid, setIsDesktopGrid] = useState(true);
  const [scrollMargin, setScrollMargin] = useState(0);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const draftTimer = useRef<number | null>(null);
  const retryTimer = useRef<number | null>(null);
  const dirtyDraftRef = useRef(false);
  const sortRef = useRef<ReviewSort>(sort);
  sortRef.current = sort;

  const reviewsQuery = useInfiniteQuery({
    queryKey: [...queryKey, sort],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ sort });
      if (pageParam) params.set("cursor", pageParam);
      return requestJson<ReviewPage>(`${reviewUrl(movieSlug)}?${params}`);
    },
    initialPageParam: null as string | null,
    initialData:
      sort === "recent"
        ? { pages: [initialPage], pageParams: [null] }
        : undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  const allReviews = useMemo(
    () => reviewsQuery.data?.pages.flatMap((page) => page.reviews) ?? [],
    [reviewsQuery.data]
  );
  const isVirtualized = allReviews.length > VIRTUALIZATION_THRESHOLD;
  const cols = isDesktopGrid ? 2 : 1;

  const reviewRows = useMemo(() => {
    const rows: PublicReview[][] = [];
    for (let index = 0; index < allReviews.length; index += cols) {
      rows.push(allReviews.slice(index, index + cols));
    }
    return rows;
  }, [allReviews, cols]);

  const rowVirtualizer = useWindowVirtualizer({
    count: isVirtualized ? reviewRows.length : 0,
    estimateSize: () => 232,
    overscan: 4,
    scrollMargin,
  });

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const syncViewport = () => setIsDesktopGrid(media.matches);
    syncViewport();
    media.addEventListener("change", syncViewport);
    return () => media.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    if (isVirtualized && listContainerRef.current) {
      setScrollMargin(listContainerRef.current.offsetTop);
    }
  }, [isVirtualized, allReviews.length]);

  useEffect(() => {
    let active = true;
    const syncPendingReviews = () => {
      if (!navigator.onLine) return;
      void readPendingReviews()
        .then(async (pending) => {
          for (const draft of pending) {
            const result = await requestJson<{
              review: PublicReview;
              idempotencyKey: string;
            }>(reviewUrl(draft.movieSlug), {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Idempotency-Key": draft.idempotencyKey,
              },
              body: JSON.stringify({
                content: draft.content,
                rating: draft.rating,
                authorName: draft.authorName,
              }),
            });
            await removePendingReview(draft.idempotencyKey);
            if (!active) return;
            if (draft.movieSlug === movieSlug) {
              if (result.review.moderationStatus === "flagged") {
                queryClient.setQueryData<ReviewData>(
                  [...queryKey, sortRef.current],
                  (current) => removeReviewFromCache(current, result.idempotencyKey, true)
                );
                setMessage(
                  "Your review was flagged by automated moderation and is pending review."
                );
              } else {
                queryClient.setQueryData<ReviewData>(
                  [...queryKey, "recent"],
                  (current) =>
                    mergeReviewEcho(
                      current,
                      result.idempotencyKey,
                      result.review,
                      "recent"
                    )
                );
                setMessage("Your offline review has synced.");
              }
              await removeReviewDraft(movieSlug);
              setContent("");
            }
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setMessage(
              error instanceof Error ? error.message : "Could not sync offline reviews."
            );
          }
        });
    };

    requestJson<{
      authenticated: boolean;
      name: string | null;
      userId: string | null;
    }>("/api/reviews/session")
      .then((session) => {
        if (!active) return;
        setSignedIn(session.authenticated);
        setViewerId(session.userId);
        if (session.name) setAuthorName(session.name);
        if (session.authenticated) {
          void queryClient.invalidateQueries({ queryKey });
          syncPendingReviews();
        }
      })
      .catch((error: unknown) =>
        setMessage(
          error instanceof Error ? error.message : "Could not check reviewer session."
        )
      );

    void loadReviewDraft(movieSlug)
      .then((draft) => {
        if (active && draft) {
          dirtyDraftRef.current = false;
          setAuthorName((current) => current || draft.authorName);
          setContent(draft.content);
          setRating(draft.rating);
          setDraftStatus("Draft restored from this device.");
        }
      })
      .catch((error: unknown) =>
        setDraftStatus(
          error instanceof Error ? error.message : "Draft storage is unavailable."
        )
      );

    const source = new EventSource(`${reviewUrl(movieSlug)}/events`);
    source.addEventListener("review", (rawEvent) => {
      try {
        const payload = JSON.parse((rawEvent as MessageEvent).data) as {
          type?: string;
          review?: PublicReview;
        };
        if (!payload?.review) return;
        const incoming = payload.review;
        const activeSort = sortRef.current;
        queryClient.setQueryData<ReviewData>(
          [...queryKey, activeSort],
          (current) => {
            if (!current) return current;
            if (
              payload.type === "deleted" ||
              incoming.moderationStatus !== "published"
            ) {
              return removeReviewFromCache(current, incoming.id, true);
            }
            const existing = current.pages
              .flatMap((page) => page.reviews)
              .find((item) => item.id === incoming.id);
            const personalized: PublicReview = existing
              ? {
                  ...incoming,
                  viewerVote: incoming.viewerVote ?? existing.viewerVote,
                  revisions: incoming.revisions ?? existing.revisions,
                }
              : incoming;
            return mergeReviewEcho(
              current,
              incoming.id,
              personalized,
              activeSort,
              payload.type === "created" || payload.type === "restored"
                ? "prepend"
                : "in-place"
            );
          }
        );
      } catch {
        void queryClient.invalidateQueries({ queryKey });
      }
    });

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== "REVIEW_SYNC_COMPLETE") return;
      if (event.data.movieSlug !== movieSlug) return;
      const saved = event.data.review as PublicReview;
      const idempotencyKey = event.data.idempotencyKey as string;
      void removePendingReview(idempotencyKey).catch(console.error);
      queryClient.setQueryData<ReviewData>([...queryKey, "recent"], (current) =>
        mergeReviewEcho(current, idempotencyKey, saved, "recent")
      );
      void removeReviewDraft(movieSlug).catch(console.error);
      setContent("");
      setMessage("Your offline review has synced.");
    };

    window.addEventListener("online", syncPendingReviews);
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => {
      active = false;
      if (retryTimer.current) window.clearTimeout(retryTimer.current);
      source.close();
      window.removeEventListener("online", syncPendingReviews);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, [movieSlug, queryClient, queryKey]);

  useEffect(() => {
    if (draftTimer.current) window.clearTimeout(draftTimer.current);
    if (!dirtyDraftRef.current || (!content && !authorName)) return;
    draftTimer.current = window.setTimeout(() => {
      const draft: ReviewDraft = {
        movieSlug,
        authorName,
        content,
        rating,
        updatedAt: new Date().toISOString(),
      };
      void saveReviewDraft(draft)
        .then(() => {
          dirtyDraftRef.current = false;
          setDraftStatus("Draft saved on this device.");
        })
        .catch((error: unknown) =>
          setDraftStatus(
            error instanceof Error ? error.message : "Could not save your draft."
          )
        );
    }, 500);
    return () => {
      if (draftTimer.current) window.clearTimeout(draftTimer.current);
    };
  }, [authorName, content, movieSlug, rating]);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = ReviewSessionSchema.safeParse({
      token: accessToken,
      name: authorName,
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Invalid reviewer credentials.");
      return;
    }
    try {
      await requestJson("/api/reviews/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      setSignedIn(true);
      setAccessToken("");
      const session = await requestJson<{ userId: string }>("/api/reviews/session");
      setViewerId(session.userId);
      await queryClient.invalidateQueries({ queryKey });
      setMessage("You’re signed in and can manage your reviews.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign-in failed.");
    }
  };

  const logout = async () => {
    try {
      await requestJson("/api/reviews/session", { method: "DELETE" });
      setSignedIn(false);
      setViewerId(null);
      setMessage("You’ve signed out. Your local draft is still saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not sign out.");
    }
  };

  const createMutation = useMutation({
    mutationFn: async (draft: PendingReview): Promise<CreateMutationResult> => {
      if (!navigator.onLine) {
        await queueReviewDraft(draft);
        await registerReviewBackgroundSync();
        return { review: null, queued: true };
      }
      try {
        const result = await requestJson<{ review: PublicReview; idempotencyKey: string }>(
          reviewUrl(movieSlug),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Idempotency-Key": draft.idempotencyKey,
            },
            body: JSON.stringify({
              content: draft.content,
              rating: draft.rating,
              authorName: draft.authorName,
            }),
          }
        );
        return { ...result, queued: false };
      } catch (error) {
        const status =
          error instanceof Error &&
          "status" in error &&
          typeof error.status === "number"
            ? error.status
            : undefined;
        if (status !== undefined && status !== 429 && status < 500) throw error;
        await queueReviewDraft(draft);
        await registerReviewBackgroundSync();
        if (retryTimer.current) window.clearTimeout(retryTimer.current);
        retryTimer.current = window.setTimeout(() => {
          if (navigator.onLine) {
            window.dispatchEvent(new Event("online"));
          }
        }, 1200);
        return { review: null, queued: true };
      }
    },
    onMutate: async (draft) => {
      const targetSort = sortRef.current;
      await queryClient.cancelQueries({ queryKey: [...queryKey, targetSort] });
      const key = [...queryKey, targetSort];
      const previous = queryClient.getQueryData<ReviewData>(key);
      const optimistic: PublicReview = {
        id: draft.idempotencyKey,
        movieSlug,
        authorId: viewerId ?? "pending-user",
        authorName: draft.authorName,
        content: draft.content,
        rating: draft.rating,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
        helpfulCount: 0,
        voteCount: 0,
        flags: 0,
        moderationStatus: "published",
        viewerVote: null,
        wilsonScore: 0,
        revisions: null,
      };
      queryClient.setQueryData<ReviewData>(key, (current) => {
        if (!current) {
          return {
            pages: [
              {
                ...initialPage,
                reviews: [optimistic, ...initialPage.reviews],
                total: initialPage.total + 1,
              },
            ],
            pageParams: [null],
          };
        }
        return mergeReviewEcho(current, optimistic.id, optimistic, targetSort, "prepend");
      });
      return { previous, optimisticId: optimistic.id, targetSort };
    },
    onSuccess: async (result, _draft, context) => {
      if (result.queued) {
        setMessage("Saved offline. We’ll send your review when you’re back online.");
        return;
      }
      const targetKey = [...queryKey, context?.targetSort ?? sortRef.current];
      if (result.review.moderationStatus === "flagged") {
        if (context?.optimisticId) {
          queryClient.setQueryData<ReviewData>(targetKey, (current) =>
            removeReviewFromCache(current, context.optimisticId, true)
          );
        }
        await removeReviewDraft(movieSlug);
        setContent("");
        setMessage(
          "Your review was flagged by automated moderation and is pending review."
        );
        return;
      }
      if (context?.optimisticId) {
        queryClient.setQueryData<ReviewData>(targetKey, (current) =>
          mergeReviewEcho(
            current,
            context.optimisticId,
            result.review,
            context.targetSort ?? "recent",
            "prepend"
          )
        );
      }
      await removeReviewDraft(movieSlug);
      setContent("");
      setMessage("Your review has been published.");
    },
    onError: (error, _draft, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          [...queryKey, context.targetSort ?? "recent"],
          context.previous
        );
      }
      setMessage(error instanceof Error ? error.message : "Could not publish the review.");
    },
  });

  const submitReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!content.trim() || !authorName.trim()) return;
    if (editing) {
      const parsed = UpdateReviewSchema.safeParse({
        content: content.trim(),
        rating,
        authorName: authorName.trim(),
        expectedUpdatedAt: editing.updatedAt,
      });
      if (!parsed.success) {
        setMessage(parsed.error.issues[0]?.message ?? "Review content is invalid.");
        return;
      }
      const editKey = [...queryKey, sort];
      const previous = queryClient.getQueryData<ReviewData>(editKey);
      const targetEditing = editing;
      const optimisticEdited: PublicReview = {
        ...targetEditing,
        content: parsed.data.content,
        rating: parsed.data.rating,
        authorName: parsed.data.authorName,
        updatedAt: new Date().toISOString(),
      };
      queryClient.setQueryData<ReviewData>(editKey, (current) =>
        mergeReviewEcho(current, targetEditing.id, optimisticEdited, sort, "in-place")
      );
      void requestJson<{ review: PublicReview }>(reviewUrl(movieSlug, targetEditing.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      })
        .then(({ review }) => {
          if (review.moderationStatus === "flagged") {
            queryClient.setQueryData<ReviewData>(editKey, (current) =>
              removeReviewFromCache(current, targetEditing.id, true)
            );
            setEditing(null);
            setContent("");
            setMessage(
              "Your edit was flagged by automated moderation and is pending review."
            );
            return;
          }
          queryClient.setQueryData<ReviewData>(editKey, (current) =>
            mergeReviewEcho(current, targetEditing.id, review, sort, "in-place")
          );
          setEditing(null);
          setContent("");
          setMessage("Your edit has been saved. A revision was recorded.");
        })
        .catch((error: unknown) => {
          if (previous) queryClient.setQueryData(editKey, previous);
          setMessage(
            error instanceof Error ? error.message : "Could not update your review."
          );
        });
      return;
    }
    const parsed = CreateReviewSchema.safeParse({
      content: content.trim(),
      rating,
      authorName: authorName.trim(),
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Review content is invalid.");
      return;
    }
    createMutation.mutate({
      movieSlug,
      ...parsed.data,
      idempotencyKey: crypto.randomUUID(),
    });
  };

  const castVotes = useCallback(
    async (review: PublicReview, helpful: boolean) => {
      const parsedVote = ReviewVoteSchema.safeParse({ helpful });
      if (!parsedVote.success) return;
      const activeSort = sortRef.current;
      const voteKey = [...queryKey, activeSort];
      const previous = queryClient.getQueryData<ReviewData>(voteKey);

      const previousVote = review.viewerVote;
      const voteCount =
        previousVote === null ? review.voteCount + 1 : review.voteCount;
      const helpfulDelta =
        previousVote === null
          ? helpful
            ? 1
            : 0
          : previousVote === helpful
            ? 0
            : helpful
              ? 1
              : -1;
      const helpfulCount = Math.max(0, review.helpfulCount + helpfulDelta);
      const optimisticVoted: PublicReview = {
        ...review,
        viewerVote: helpful,
        voteCount,
        helpfulCount,
        wilsonScore: computeWilsonScore(helpfulCount, voteCount),
      };
      queryClient.setQueryData<ReviewData>(voteKey, (current) =>
        mergeReviewEcho(current, review.id, optimisticVoted, activeSort, "in-place")
      );

      try {
        const result = await requestJson<{ review: PublicReview }>(
          reviewUrl(movieSlug, review.id, "vote"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsedVote.data),
          }
        );
        queryClient.setQueryData<ReviewData>(voteKey, (current) =>
          mergeReviewEcho(current, review.id, result.review, activeSort, "in-place")
        );
      } catch (error) {
        if (previous) queryClient.setQueryData(voteKey, previous);
        setMessage(
          error instanceof Error ? error.message : "Could not save your vote."
        );
      }
    },
    [movieSlug, queryClient, queryKey]
  );

  const deleteReview = useCallback(
    async (review: PublicReview) => {
      const activeSort = sortRef.current;
      const deleteKey = [...queryKey, activeSort];
      const previous = queryClient.getQueryData<ReviewData>(deleteKey);
      queryClient.setQueryData<ReviewData>(deleteKey, (current) =>
        removeReviewFromCache(current, review.id, true)
      );
      try {
        const result = await requestJson<{ undoToken: string }>(
          reviewUrl(movieSlug, review.id),
          { method: "DELETE" }
        );
        setUndo({ id: review.id, token: result.undoToken });
        setMessage("Review deleted. You have 30 seconds to undo.");
      } catch (error) {
        if (previous) queryClient.setQueryData(deleteKey, previous);
        setMessage(
          error instanceof Error ? error.message : "Could not delete the review."
        );
      }
    },
    [movieSlug, queryClient, queryKey]
  );

  const undoDelete = async () => {
    if (!undo) return;
    const activeSort = sortRef.current;
    try {
      const result = await requestJson<{ review: PublicReview }>(
        reviewUrl(movieSlug, undo.id, "undo"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ undoToken: undo.token }),
        }
      );
      queryClient.setQueryData<ReviewData>([...queryKey, activeSort], (current) =>
        mergeReviewEcho(current, undo.id, result.review, activeSort, "prepend")
      );
      setUndo(null);
      setMessage("Review restored.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not restore the review."
      );
    }
  };

  const flag = useCallback(
    async (review: PublicReview) => {
      try {
        const result = await requestJson<{ review: PublicReview }>(
          reviewUrl(movieSlug, review.id, "flag"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reason: "spam" }),
          }
        );
        const activeSort = sortRef.current;
        if (result.review.moderationStatus === "flagged") {
          queryClient.setQueryData<ReviewData>([...queryKey, activeSort], (current) =>
            removeReviewFromCache(current, review.id, true)
          );
        }
        setMessage("Thanks. This review has been flagged for moderation.");
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Could not flag the review."
        );
      }
    },
    [movieSlug, queryClient, queryKey]
  );

  const handleRevealSpoiler = useCallback((reviewId: string) => {
    setRevealedSpoilers((prev) => ({ ...prev, [reviewId]: true }));
  }, []);

  const handleStartEdit = useCallback((review: PublicReview) => {
    setEditing(review);
    setContent(review.content);
    setRating(review.rating);
  }, []);

  return (
    <LazyMotion features={domMax}>
      <section aria-labelledby="reviews-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.28em] text-cyan-200/70">
              From the audience
            </p>
            <h2
              id="reviews-heading"
              className="mt-2 text-3xl font-black tracking-tight text-white"
            >
              Reviews{" "}
              <span className="text-base text-white/40">
                ({reviewsQuery.data?.pages[0]?.total ?? allReviews.length})
              </span>
            </h2>
          </div>
          <label className="text-xs text-white/60">
            Sort by
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as ReviewSort)}
              className="ml-2 rounded-lg border border-white/15 bg-[#111522] px-3 py-2 text-white"
            >
              <option value="recent">Most recent</option>
              <option value="helpful">Most helpful</option>
              <option value="controversial">Most controversial</option>
            </select>
          </label>
        </div>

        {signedIn ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-white/50">
              <span>Reviewing as {authorName}</span>
              <button
                type="button"
                onClick={() => void logout()}
                className="underline hover:text-white"
              >
                Sign out
              </button>
            </div>
            <form
              onSubmit={submitReview}
              className="space-y-4 rounded-2xl border border-white/10 bg-white/[.025] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-xs font-semibold text-white/70">
                  Your rating
                  <select
                    value={rating}
                    onChange={(event) => {
                      dirtyDraftRef.current = true;
                      setRating(Number(event.target.value));
                    }}
                    className="ml-2 rounded-lg border border-white/15 bg-[#111522] px-3 py-2 text-white"
                  >
                    {Array.from({ length: 10 }, (_, index) => 10 - index).map(
                      (score) => (
                        <option key={score} value={score}>
                          {score} / 10
                        </option>
                      )
                    )}
                  </select>
                </label>
                <span className="text-xs text-white/45" aria-live="polite">
                  {draftStatus}
                </span>
              </div>
              <label className="block">
                <span className="sr-only">Write a review</span>
                <textarea
                  value={content}
                  onChange={(event) => {
                    dirtyDraftRef.current = true;
                    setContent(event.target.value);
                  }}
                  maxLength={3000}
                  rows={4}
                  required
                  placeholder="What stayed with you after the credits?"
                  className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-white placeholder:text-white/35 focus:border-cyan-200 focus:outline-none"
                />
              </label>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-white/40">
                  {content.length}/3000
                </span>
                <div className="flex items-center gap-3">
                  {editing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null);
                        setContent("");
                      }}
                      className="text-xs text-white/60 underline hover:text-white"
                    >
                      Cancel edit
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!content.trim() || createMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#10131b] disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {editing ? "Save edit" : "Publish review"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          <form
            onSubmit={login}
            className="grid gap-3 rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:grid-cols-[1fr_1fr_auto]"
          >
            <label>
              <span className="sr-only">Display name</span>
              <input
                value={authorName}
                onChange={(event) => setAuthorName(event.target.value)}
                required
                minLength={2}
                maxLength={40}
                placeholder="Your display name"
                className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/35"
              />
            </label>
            <label>
              <span className="sr-only">Reviewer access token</span>
              <input
                type="password"
                value={accessToken}
                onChange={(event) => setAccessToken(event.target.value)}
                required
                placeholder="Reviewer access token"
                className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/35"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#10131b]"
            >
              Sign in to review
            </button>
            <p className="text-xs text-white/40 sm:col-span-3">
              Server sign-in requires REVIEW_ACCESS_TOKEN and REVIEW_SESSION_SECRET.
            </p>
          </form>
        )}

        {message && (
          <p role="status" aria-live="polite" className="text-sm text-cyan-100/80">
            {message}
          </p>
        )}
        {undo && (
          <button
            type="button"
            onClick={() => void undoDelete()}
            className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 underline"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            Undo delete
          </button>
        )}

        {reviewsQuery.isError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300/30 bg-rose-300/10 p-4 text-sm text-rose-100"
          >
            Reviews couldn’t be updated. Previously loaded reviews are still shown.
            <button
              type="button"
              onClick={() => void reviewsQuery.refetch()}
              className="ml-2 underline"
            >
              Retry
            </button>
          </div>
        )}

        <div
          ref={listContainerRef}
          data-testid="review-list"
          data-virtualized={isVirtualized ? "true" : "false"}
        >
          {isVirtualized ? (
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const rowItems = reviewRows[virtualRow.index] ?? [];
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    className="grid gap-4 pb-4 md:grid-cols-2"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${
                        virtualRow.start - rowVirtualizer.options.scrollMargin
                      }px)`,
                    }}
                  >
                    {rowItems.map((review) => (
                      <ReviewCard
                        key={review.id}
                        review={review}
                        isOwner={Boolean(viewerId && review.authorId === viewerId)}
                        signedIn={signedIn}
                        isRevealed={Boolean(revealedSpoilers[review.id])}
                        onRevealSpoiler={handleRevealSpoiler}
                        onVote={castVotes}
                        onStartEdit={handleStartEdit}
                        onDelete={deleteReview}
                        onFlag={flag}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <AnimatePresence initial={false}>
              <m.div layout className="grid gap-4 md:grid-cols-2">
                {allReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    isOwner={Boolean(viewerId && review.authorId === viewerId)}
                    signedIn={signedIn}
                    isRevealed={Boolean(revealedSpoilers[review.id])}
                    onRevealSpoiler={handleRevealSpoiler}
                    onVote={castVotes}
                    onStartEdit={handleStartEdit}
                    onDelete={deleteReview}
                    onFlag={flag}
                  />
                ))}
              </m.div>
            </AnimatePresence>
          )}
        </div>

        {reviewsQuery.hasNextPage && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => void reviewsQuery.fetchNextPage()}
              disabled={reviewsQuery.isFetchingNextPage}
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {reviewsQuery.isFetchingNextPage
                ? "Loading reviews…"
                : "Load more reviews"}
            </button>
          </div>
        )}
      </section>
    </LazyMotion>
  );
}
