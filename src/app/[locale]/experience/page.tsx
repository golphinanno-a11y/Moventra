import React from "react";
import { setRequestLocale } from "next-intl/server";
import { Cinematic3DCarousel } from "@/components/carousel/Cinematic3DCarousel";
import { RouteThemeOverride } from "@/components/theme/ThemeProvider";

interface ExperiencePageProps {
  params: {
    locale: string;
  };
}

export default function ExperiencePage({ params }: ExperiencePageProps) {
  setRequestLocale(params.locale);

  return (
    <RouteThemeOverride theme="dark">
      <Cinematic3DCarousel
        title="3D Cinematic Spotlight"
        subtitle="Explore blockbuster cinema in interactive 3D CoverFlow with cinematic sound and neon depth"
        badge="Featured 3D Stage"
        fullScreen
      />
    </RouteThemeOverride>
  );
}
