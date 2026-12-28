"use client";

import React from "react";
import { useReducedMotion } from "framer-motion";
import { HeroColorTheme } from "@/lib/video/hero-color-theme";

interface HeroAtmosphereProps {
  theme: HeroColorTheme;
  isTrailerActive: boolean;
}

interface DustParticle {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  tint: "primary" | "secondary" | "warm";
}

// Deterministic particle field so SSR and client hydration match with zero layout jitter
const DUST_PARTICLES: DustParticle[] = [
  { id: 1, left: "6%", top: "78%", size: 2.5, duration: "13s", delay: "-2s", opacity: 0.45, tint: "warm" },
  { id: 2, left: "12%", top: "64%", size: 1.8, duration: "16s", delay: "-6s", opacity: 0.35, tint: "primary" },
  { id: 3, left: "18%", top: "86%", size: 3.2, duration: "19s", delay: "-4s", opacity: 0.28, tint: "secondary" },
  { id: 4, left: "24%", top: "48%", size: 2.0, duration: "14s", delay: "-9s", opacity: 0.42, tint: "warm" },
  { id: 5, left: "29%", top: "74%", size: 2.8, duration: "17s", delay: "-1s", opacity: 0.34, tint: "primary" },
  { id: 6, left: "35%", top: "32%", size: 1.6, duration: "15s", delay: "-11s", opacity: 0.36, tint: "warm" },
  { id: 7, left: "41%", top: "82%", size: 3.0, duration: "20s", delay: "-5s", opacity: 0.3, tint: "secondary" },
  { id: 8, left: "46%", top: "55%", size: 2.2, duration: "12s", delay: "-7s", opacity: 0.44, tint: "primary" },
  { id: 9, left: "52%", top: "24%", size: 1.8, duration: "18s", delay: "-3s", opacity: 0.32, tint: "warm" },
  { id: 10, left: "58%", top: "70%", size: 2.6, duration: "14.5s", delay: "-10s", opacity: 0.38, tint: "primary" },
  { id: 11, left: "63%", top: "42%", size: 3.4, duration: "21s", delay: "-8s", opacity: 0.24, tint: "secondary" },
  { id: 12, left: "69%", top: "85%", size: 2.0, duration: "13.5s", delay: "-1.5s", opacity: 0.42, tint: "warm" },
  { id: 13, left: "74%", top: "58%", size: 2.5, duration: "16.5s", delay: "-12s", opacity: 0.36, tint: "primary" },
  { id: 14, left: "79%", top: "28%", size: 1.7, duration: "15.5s", delay: "-4.5s", opacity: 0.34, tint: "warm" },
  { id: 15, left: "84%", top: "76%", size: 2.9, duration: "18.5s", delay: "-6.5s", opacity: 0.3, tint: "secondary" },
  { id: 16, left: "90%", top: "44%", size: 2.1, duration: "14s", delay: "-9.5s", opacity: 0.4, tint: "primary" },
  { id: 17, left: "94%", top: "68%", size: 1.8, duration: "17.5s", delay: "-2.5s", opacity: 0.32, tint: "warm" },
  { id: 18, left: "15%", top: "22%", size: 2.2, duration: "16s", delay: "-13s", opacity: 0.3, tint: "primary" },
  { id: 19, left: "38%", top: "64%", size: 1.6, duration: "12.5s", delay: "-8.5s", opacity: 0.38, tint: "warm" },
  { id: 20, left: "61%", top: "18%", size: 2.4, duration: "19.5s", delay: "-3.5s", opacity: 0.28, tint: "secondary" },
  { id: 21, left: "81%", top: "16%", size: 2.0, duration: "15s", delay: "-11.5s", opacity: 0.32, tint: "warm" },
  { id: 22, left: "49%", top: "89%", size: 2.7, duration: "17s", delay: "-7.5s", opacity: 0.36, tint: "primary" },
];

/**
 * Contained cinematic atmosphere: dynamic ambient lighting, volumetric light rays,
 * drifting theatrical smoke wisps, floating projector dust motes, and readability scrims.
 * Strictly pointer-events-none and clipped inside the hero section.
 */
export function HeroAtmosphere({ theme, isTrailerActive }: HeroAtmosphereProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden select-none"
    >
      {/* 1. Readability & Theatrical Vignette Gradients (Maintain contrast in both states) */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${
          isTrailerActive ? "opacity-75" : "opacity-100"
        }`}
        style={{
          background:
            "linear-gradient(90deg, rgba(6,6,10,0.92) 0%, rgba(6,6,10,0.68) 38%, rgba(6,6,10,0.22) 72%, rgba(6,6,10,0.45) 100%)",
        }}
      />
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${
          isTrailerActive ? "opacity-90" : "opacity-100"
        }`}
        style={{
          background:
            "linear-gradient(0deg, rgba(6,6,10,0.97) 0%, rgba(6,6,10,0.72) 28%, rgba(6,6,10,0.16) 62%, rgba(6,6,10,0.52) 100%)",
        }}
      />

      {/* 2. Dynamic Color Atmosphere Spotlights (Smoothly morphs between movies) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ease-out ${
          isTrailerActive ? "opacity-35" : "opacity-85"
        }`}
        style={{
          background: `
            radial-gradient(65% 75% at 14% 78%, rgba(${theme.primaryRgb}, 0.28) 0%, transparent 65%),
            radial-gradient(55% 65% at 88% 18%, rgba(${theme.secondaryRgb}, 0.22) 0%, transparent 65%),
            radial-gradient(80% 50% at 50% 100%, rgba(${theme.ambientRgb}, 0.4) 0%, transparent 70%)
          `,
        }}
      />

      {/* 3. Soft Moving Volumetric Light Rays */}
      <div
        className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
          isTrailerActive ? "opacity-20" : "opacity-65"
        }`}
      >
        <div
          className={`absolute -top-[35%] -left-[12%] h-[170%] w-[44%] rotate-[22deg] blur-2xl ${
            reducedMotion ? "" : "hero-light-ray-a"
          }`}
          style={{
            background: `linear-gradient(180deg, rgba(${theme.primaryRgb}, 0.22) 0%, rgba(${theme.primaryRgb}, 0.06) 45%, transparent 82%)`,
          }}
        />
        <div
          className={`absolute -top-[40%] left-[24%] h-[175%] w-[30%] rotate-[26deg] blur-3xl ${
            reducedMotion ? "" : "hero-light-ray-b"
          }`}
          style={{
            background: `linear-gradient(180deg, rgba(255, 255, 255, 0.09) 0%, rgba(${theme.secondaryRgb}, 0.08) 50%, transparent 84%)`,
          }}
        />
        <div
          className={`hidden sm:block absolute -top-[30%] right-[6%] h-[160%] w-[26%] rotate-[-18deg] blur-3xl ${
            reducedMotion ? "" : "hero-light-ray-c"
          }`}
          style={{
            background: `linear-gradient(180deg, rgba(${theme.secondaryRgb}, 0.16) 0%, transparent 78%)`,
          }}
        />
      </div>

      {/* 4. Subtle Cinematic Smoke / Mist Layers */}
      <div
        className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
          isTrailerActive ? "opacity-25" : "opacity-75"
        }`}
      >
        <div
          className={`absolute -bottom-16 -left-1/4 h-[65%] w-[150%] blur-3xl ${
            reducedMotion ? "" : "hero-smoke-drift-a"
          }`}
          style={{
            background: `
              radial-gradient(ellipse 42% 60% at 25% 70%, rgba(${theme.primaryRgb}, 0.16) 0%, transparent 72%),
              radial-gradient(ellipse 45% 55% at 72% 75%, rgba(${theme.secondaryRgb}, 0.14) 0%, transparent 70%)
            `,
          }}
        />
        <div
          className={`absolute -bottom-10 -right-1/4 h-[52%] w-[140%] blur-2xl ${
            reducedMotion ? "" : "hero-smoke-drift-b"
          }`}
          style={{
            background: `
              radial-gradient(ellipse 38% 52% at 40% 65%, rgba(255, 255, 255, 0.06) 0%, transparent 72%),
              radial-gradient(ellipse 40% 50% at 80% 60%, rgba(${theme.primaryRgb}, 0.12) 0%, transparent 68%)
            `,
          }}
        />
      </div>

      {/* 5. Floating Dust Particles (Disabled motion when prefers-reduced-motion) */}
      {!reducedMotion && (
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ${
            isTrailerActive ? "opacity-30" : "opacity-85"
          }`}
        >
          {DUST_PARTICLES.map((p) => {
            const color =
              p.tint === "primary"
                ? `rgba(${theme.primaryRgb}, 0.9)`
                : p.tint === "secondary"
                  ? `rgba(${theme.secondaryRgb}, 0.85)`
                  : "rgba(255, 248, 235, 0.85)";
            return (
              <span
                key={p.id}
                className="hero-dust-particle absolute rounded-full"
                style={{
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  opacity: p.opacity,
                  backgroundColor: color,
                  boxShadow: `0 0 ${p.size * 3}px ${color}`,
                  animationDuration: p.duration,
                  animationDelay: p.delay,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 6. Subtle Anamorphic Top Rim Highlight & Film Grain */}
      <div
        className="absolute inset-x-0 top-0 h-[1px] transition-all duration-1000"
        style={{
          background: `linear-gradient(90deg, transparent 5%, rgba(${theme.primaryRgb}, 0.6) 35%, rgba(${theme.secondaryRgb}, 0.6) 65%, transparent 95%)`,
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  );
}
