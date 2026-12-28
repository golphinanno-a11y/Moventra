import React from "react";
import { getCachedActorBySlug } from "@/lib/data/actor-cache";
import { AwardsTimeline } from "@/components/actor/AwardsTimeline";
import { setRequestLocale } from "next-intl/server";

interface AwardsSlotProps {
  params: {
    slug: string;
    locale: string;
  };
}

export default async function AwardsSlot({ params }: AwardsSlotProps) {
  setRequestLocale(params.locale);
  const actor = await getCachedActorBySlug(params.slug);

  if (!actor) return null;

  return <AwardsTimeline awards={actor.awards} />;
}
