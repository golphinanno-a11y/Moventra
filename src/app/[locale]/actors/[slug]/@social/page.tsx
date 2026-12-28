import React from "react";
import { getCachedActorBySlug } from "@/lib/data/actor-cache";
import { SocialLinksPanel } from "@/components/actor/SocialLinksPanel";
import { setRequestLocale } from "next-intl/server";

interface SocialSlotProps {
  params: {
    slug: string;
    locale: string;
  };
}

export default async function SocialSlot({ params }: SocialSlotProps) {
  setRequestLocale(params.locale);
  const actor = await getCachedActorBySlug(params.slug);

  if (!actor) return null;

  return <SocialLinksPanel socialLinks={actor.socialLinks} actorName={actor.name} />;
}
