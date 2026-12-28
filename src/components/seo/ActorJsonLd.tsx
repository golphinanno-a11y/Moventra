import React from "react";
import { Actor } from "@/types/actor";

interface ActorJsonLdProps {
  actor: Actor;
  locale: string;
}

export function ActorJsonLd({ actor, locale }: ActorJsonLdProps) {
  const bio = actor.biography[locale] || actor.biography.en || "";

  // Collect all unique alternate names across scripts
  const alternateNamesList = Array.from(
    new Set(
      Object.values(actor.alternateNames).filter(
        (val): val is string => Boolean(val) && val !== actor.name
      )
    )
  );

  // Collect social links for sameAs
  const sameAsLinks = Object.values(actor.socialLinks).filter(
    (url): url is string => Boolean(url)
  );

  const schema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `https://cineverse.app/actors/${actor.slug}#person`,
    name: actor.name,
    alternateName: alternateNamesList.length > 0 ? alternateNamesList : undefined,
    description: bio,
    image: actor.profileImage,
    birthDate: actor.dateOfBirth,
    birthPlace: {
      "@type": "Place",
      name: actor.placeOfBirth,
    },
    nationality: {
      "@type": "Country",
      name: actor.nationality,
    },
    jobTitle: actor.occupation,
    sameAs: sameAsLinks.length > 0 ? sameAsLinks : undefined,
    performerIn: actor.credits.slice(0, 10).map((movie) => ({
      "@type": "Movie",
      name: movie.alternateTitles?.[locale] || movie.title,
      datePublished: movie.releaseYear.toString(),
      characterName: movie.actorRole,
      director: movie.director ? { "@type": "Person", name: movie.director } : undefined,
      aggregateRating: movie.rating
        ? {
            "@type": "AggregateRating",
            ratingValue: movie.rating,
            bestRating: 10,
            worstRating: 1,
            ratingCount: 1000,
          }
        : undefined,
    })),
  };

  // Safely serialize JSON-LD to prevent XSS attacks
  const jsonLdString = JSON.stringify(schema).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdString }}
    />
  );
}

