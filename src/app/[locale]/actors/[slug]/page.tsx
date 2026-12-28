import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import {
  getCachedActorBySlug,
  getCachedAllActors,
} from "@/lib/data/actor-cache";
import { signActorMedia } from "@/lib/images/signed-url";
import { ActorHeader } from "@/components/actor/ActorHeader";
import { ActorOverview } from "@/components/actor/ActorOverview";
import { ActorCareerStats } from "@/components/actor/ActorCareerStats";
import { ActorPopularRoles } from "@/components/actor/ActorPopularRoles";
import { ActorCollaborations } from "@/components/actor/ActorCollaborations";
import { ActorJsonLd } from "@/components/seo/ActorJsonLd";
import { setRequestLocale } from "next-intl/server";

const ActorCareerTimeline = dynamic(() =>
  import("@/components/actor/ActorCareerTimeline").then(
    (m) => m.ActorCareerTimeline
  )
);

const FilmographyExplorer = dynamic(() =>
  import("@/components/filmography/FilmographyExplorer").then(
    (m) => m.FilmographyExplorer
  )
);

// ISR: Cache page and revalidate in background every 1 hour (3600 seconds)
export const revalidate = 3600;

interface ActorPageProps {
  params: {
    locale: string;
    slug: string;
  };
}

// Generate static params for pre-rendering
export async function generateStaticParams() {
  const actors = await getCachedAllActors();
  const locales = ["en", "ta", "hi"];

  const params: { locale: string; slug: string }[] = [];
  for (const locale of locales) {
    for (const actor of actors) {
      params.push({ locale, slug: actor.slug });
    }
  }
  return params;
}

// Dynamic SEO Metadata
export async function generateMetadata({
  params,
}: ActorPageProps): Promise<Metadata> {
  const actor = await getCachedActorBySlug(params.slug);

  if (!actor) {
    return {
      title: "Actor Not Found | Moventra",
      description: "The requested cinema personality profile could not be found.",
    };
  }

  const localizedName = actor.alternateNames[params.locale] || actor.name;
  const bio = actor.biography[params.locale] || actor.biography.en || "";
  const title = `${actor.name} (${localizedName}) – Biography, Filmography & Awards | Moventra`;
  const description = `${bio.slice(0, 155)}... Explore ${actor.name}'s complete verified movies, awards, and career milestones.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://cineverse.app/${params.locale}/actors/${actor.slug}`,
      languages: {
        en: `https://cineverse.app/en/actors/${actor.slug}`,
        ta: `https://cineverse.app/ta/actors/${actor.slug}`,
        hi: `https://cineverse.app/hi/actors/${actor.slug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `https://cineverse.app/${params.locale}/actors/${actor.slug}`,
      siteName: "Moventra",
      images: [
        {
          url: actor.profileImage,
          width: 800,
          height: 1000,
          alt: actor.name,
        },
      ],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [actor.profileImage],
    },
  };
}

export default async function ActorProfilePage({ params }: ActorPageProps) {
  setRequestLocale(params.locale);
  const actor = await getCachedActorBySlug(params.slug);

  if (!actor) {
    notFound();
  }

  const signedActor = await signActorMedia(actor);
  const locale = params.locale;

  // Trim client prop payloads to only fields needed by interactive islands
  const explorerCredits = signedActor.credits.map((credit) => ({
    ...credit,
    description: {
      en: credit.description[locale] || credit.description.en,
    },
  }));

  const timelineActor = {
    ...signedActor,
    biography: { en: "" },
    careerHighlights: [],
    credits: explorerCredits,
  };

  return (
    <div className="space-y-12">
      {/* Schema.org Person JSON-LD */}
      <ActorJsonLd actor={actor} locale={params.locale} />

      {/* Main Profile Header (RSC + LCP Priority + Signed Image Optimization) */}
      <ActorHeader
        actor={signedActor}
        canonicalProfileImage={actor.profileImage}
      />

      {/* Career Statistics & Genre Repertoire (RSC) */}
      <div className="cv-below-fold">
        <ActorCareerStats actor={signedActor} />
      </div>

      {/* Popular Iconic Roles Showcase (RSC + Signed Images) */}
      <div className="cv-below-fold">
        <Suspense fallback={<div className="h-64 rounded-3xl bg-cine-900/60 border border-cine-border/60" />}>
          <ActorPopularRoles actor={signedActor} />
        </Suspense>
      </div>

      {/* Biography & Career Highlights (RSC) */}
      <div className="cv-below-fold">
        <ActorOverview actor={signedActor} />
      </div>

      {/* Interactive Chronological Career Timeline (Client) */}
      <div className="cv-below-fold">
        <ActorCareerTimeline actor={timelineActor} />
      </div>

      {/* Interactive Filmography Explorer with TanStack Virtual (Client) */}
      <div className="cv-below-fold">
        <FilmographyExplorer
          movies={explorerCredits}
          actorName={signedActor.name}
        />
      </div>

      {/* Cast & Crew Connections (RSC + Signed Images) */}
      <div className="cv-below-fold">
        <Suspense fallback={<div className="h-48 rounded-3xl bg-cine-900/60 border border-cine-border/60" />}>
          <ActorCollaborations actor={signedActor} />
        </Suspense>
      </div>
    </div>
  );
}
