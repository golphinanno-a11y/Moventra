"use client";

import React from "react";
import { CinemaCurtainReveal } from "@/components/cinema/CinemaCurtainReveal";

export interface TrailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  trailerKey: string | null;
  title: string;
  slug?: string;
  language?: string;
  backdropUrl?: string;
  posterUrl?: string;
  releaseYear?: number | string;
  genres?: string[];
}

export function TrailerModal(props: TrailerModalProps) {
  return <CinemaCurtainReveal {...props} />;
}

export { CinemaCurtainReveal };
