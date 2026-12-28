"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion, Variants } from "framer-motion";
import { HeroColorTheme } from "@/lib/video/hero-color-theme";

interface HeroLivingTitleProps {
  text: string;
  theme: HeroColorTheme;
  className?: string;
  delay?: number;
  compact?: boolean;
}

/**
 * Living cinematic movie title with letter-by-letter reveal, subtle dynamic movie-tinted
 * glow, and smooth replay whenever the featured movie changes.
 */
export function HeroLivingTitle({
  text,
  theme,
  className = "",
  delay = 0.14,
  compact = false,
}: HeroLivingTitleProps) {
  const reducedMotion = useReducedMotion();
  const [revealDone, setRevealDone] = useState(false);

  useEffect(() => {
    setRevealDone(false);
    if (reducedMotion) {
      setRevealDone(true);
      return;
    }
    const durationMs = Math.min(1800, delay * 1000 + text.length * 26 + 420);
    const timer = window.setTimeout(() => setRevealDone(true), durationMs);
    return () => window.clearTimeout(timer);
  }, [text, delay, reducedMotion]);

  if (reducedMotion) {
    return (
      <span
        className={`inline-block text-white ${className}`}
        style={{
          textShadow: `0 4px 24px rgba(0,0,0,0.85), 0 0 26px rgba(${theme.primaryRgb}, 0.32)`,
        }}
      >
        {text}
      </span>
    );
  }

  const words = text.split(" ");
  const hasComplexScript = /[^\u0000-\u024F]/.test(text);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: compact ? 0.015 : 0.025,
        delayChildren: delay,
      },
    },
  };

  const charVariants: Variants = {
    hidden: {
      opacity: 0,
      y: compact ? 10 : 22,
      scale: 0.92,
      filter: "blur(7px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        duration: 0.48,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <motion.span
      key={`${text}-${compact ? "compact" : "full"}`}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      aria-label={text}
      className={`inline-block transition-[text-shadow] duration-1000 ${
        revealDone ? "hero-title-living-glow" : ""
      } ${className}`}
      style={
        {
          "--hero-glow-rgb": theme.primaryRgb,
          "--hero-glow-rgb-2": theme.secondaryRgb,
          textShadow: revealDone
            ? `0 4px 26px rgba(0, 0, 0, 0.9), 0 0 28px rgba(${theme.primaryRgb}, 0.42), 0 0 64px rgba(${theme.secondaryRgb}, 0.22)`
            : "0 4px 20px rgba(0, 0, 0, 0.8)",
        } as React.CSSProperties
      }
    >
      {words.map((word, wordIdx) => (
        <React.Fragment key={`w-${wordIdx}-${word}`}>
          <span className="inline-block whitespace-nowrap">
            {hasComplexScript ? (
              <motion.span
                variants={charVariants}
                className="inline-block will-change-transform"
              >
                {word}
              </motion.span>
            ) : (
              Array.from(word).map((char, charIdx) => (
                <motion.span
                  key={`c-${wordIdx}-${charIdx}-${char}`}
                  variants={charVariants}
                  className="inline-block will-change-transform"
                >
                  {char}
                </motion.span>
              ))
            )}
          </span>
          {wordIdx < words.length - 1 && " "}
        </React.Fragment>
      ))}
    </motion.span>
  );
}
