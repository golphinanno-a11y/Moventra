"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateActorProfile(slug: string): Promise<{
  revalidated: boolean;
  timestamp: string;
}> {
  const normalized = slug.toLowerCase().trim();
  if (!/^[a-z0-9-]{1,120}$/.test(normalized)) {
    return { revalidated: false, timestamp: new Date().toISOString() };
  }

  revalidatePath(`/[locale]/actors/${normalized}`, "page");
  revalidatePath(`/en/actors/${normalized}`, "page");
  revalidatePath(`/ta/actors/${normalized}`, "page");
  revalidatePath(`/hi/actors/${normalized}`, "page");
  revalidateTag(`actor-${normalized}`);
  revalidateTag("actors-list");

  return {
    revalidated: true,
    timestamp: new Date().toISOString(),
  };
}
