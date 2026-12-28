import { z } from "zod";
import { Actor } from "@/types/actor";

export const MovieCreditSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  alternateTitles: z.record(z.string(), z.string().optional()).optional(),
  releaseYear: z.number().int().min(1888).max(2100),
  genre: z.array(z.string()).min(1),
  language: z.string().min(1),
  poster: z.string().min(1),
  rating: z.number().min(0).max(10),
  actorRole: z.string().min(1),
  roleType: z.enum(["Lead", "Supporting", "Cameo"]),
  description: z.object({
    en: z.string(),
    ta: z.string().optional(),
    hi: z.string().optional(),
  }).catchall(z.string().optional()),
  boxOffice: z.string().optional(),
  director: z.string().optional(),
});

export const AwardSchema = z.object({
  id: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  title: z.string().min(1),
  category: z.string().min(1),
  movieTitle: z.string().min(1),
  status: z.enum(["Won", "Nominated"]),
  organization: z.string().min(1),
});

export const ActorPolicySchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  alternateNames: z.record(z.string(), z.string().optional()),
  biography: z.object({
    en: z.string(),
    ta: z.string().optional(),
    hi: z.string().optional(),
  }).catchall(z.string().optional()),
  profileImage: z.string().min(1),
  coverImage: z.string().optional(),
  dateOfBirth: z.string().min(4),
  placeOfBirth: z.string().min(1),
  nationality: z.string().min(1),
  occupation: z.array(z.string()).min(1),
  yearsActive: z.string().min(1),
  totalMovies: z.number().int().nonnegative(),
  careerHighlights: z.array(z.string()),
  credits: z.array(MovieCreditSchema),
  awards: z.array(AwardSchema),
  socialLinks: z.object({
    instagram: z.string().optional(),
    twitter: z.string().optional(),
    imdb: z.string().optional(),
    wikipedia: z.string().optional(),
    officialWebsite: z.string().optional(),
  }),
  similarActorSlugs: z.array(z.string()),
  updatedAt: z.string().min(1),
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  industry: z.enum(["Hollywood", "Tamil", "Telugu", "Malayalam", "Hindi"]),
  viewsThisWeek: z.number().nonnegative().optional(),
  addedAt: z.string().optional(),
  quote: z.string().optional(),
});

export interface PolicyEvaluation {
  allowed: boolean;
  reason?: string;
}

/**
 * Policy layer mirroring firestore.rules:
 * - Validates actor documents before serving or writing
 * - Sanitizes URL fields against non-HTTP(S) / javascript: schemes
 * - Guards write/revalidation operations with admin token verification
 */
export function sanitizePublicUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function enforceActorReadPolicy(actor: Actor | null): Actor | null {
  if (!actor) return null;
  const parsed = ActorPolicySchema.safeParse(actor);
  if (!parsed.success) {
    console.warn("Actor policy rejected invalid record:", actor.slug);
    return null;
  }

  const safeActor = parsed.data;
  return {
    ...safeActor,
    profileImage: sanitizePublicUrl(safeActor.profileImage) || "/api/poster?title=Actor",
    coverImage: sanitizePublicUrl(safeActor.coverImage),
    socialLinks: {
      instagram: sanitizePublicUrl(safeActor.socialLinks.instagram),
      twitter: sanitizePublicUrl(safeActor.socialLinks.twitter),
      imdb: sanitizePublicUrl(safeActor.socialLinks.imdb),
      wikipedia: sanitizePublicUrl(safeActor.socialLinks.wikipedia),
      officialWebsite: sanitizePublicUrl(safeActor.socialLinks.officialWebsite),
    },
    credits: safeActor.credits.map((credit) => ({
      ...credit,
      poster: sanitizePublicUrl(credit.poster) || "/api/poster?title=" + encodeURIComponent(credit.title),
    })),
  };
}

export function evaluateAdminPolicy(providedToken: string | null): PolicyEvaluation {
  const expected =
    process.env.REVALIDATION_SECRET || "cineverse_super_secret_token_2026";
  if (!providedToken || providedToken !== expected) {
    return {
      allowed: false,
      reason: "Unauthorized: valid admin/revalidation token required",
    };
  }
  return { allowed: true };
}
