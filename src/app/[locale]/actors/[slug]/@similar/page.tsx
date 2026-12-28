import React from "react";
import { getCachedSimilarActors } from "@/lib/data/actor-cache";
import { signActorMedia } from "@/lib/images/signed-url";
import { SimilarActorsPanel } from "@/components/actor/SimilarActorsPanel";
import { setRequestLocale } from "next-intl/server";

interface SimilarSlotProps {
  params: {
    slug: string;
    locale: string;
  };
}

export default async function SimilarSlot({ params }: SimilarSlotProps) {
  setRequestLocale(params.locale);
  const similarActors = await getCachedSimilarActors(params.slug);
  const signedSimilar = await Promise.all(similarActors.map(signActorMedia));

  return <SimilarActorsPanel similarActors={signedSimilar} />;
}
