"use client";

import React, { useState, useEffect } from "react";
import { motion, useReducedMotion, Variants } from "framer-motion";

interface MovieTitleLetterRevealProps {
  text: string;
  className?: string;
  delay?: number;
  highlightGlow?: boolean;
}

export function MovieTitleLetterReveal({
  text,
  className = "",
  delay = 0.15,
  highlightGlow = true,
}: MovieTitleLetterRevealProps) {
  const reducedMotion = useReducedMotion();
  const [animationFinished, setAnimationFinished] = useState(false);

  // Reset completion state when text changes
  useEffect(() => {
    setAnimationFinished(false);
    const totalDuration = delay * 1000 + text.length * 28 + 450;
    const timer = setTimeout(() => {
      setAnimationFinished(true);
    }, totalDuration);
    return () => clearTimeout(timer);
  }, [text, delay]);

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  const words = text.split(" ");

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.026,
        delayChildren: delay,
      },
    },
  };

  const letterVariants: Variants = {
    hidden: {
      opacity: 0,
      y: 18,
      filter: "blur(6px)",
      scale: 0.95,
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      scale: 1,
      transition: {
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <motion.span
      key={text}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={`inline-block transition-all duration-700 ${
        highlightGlow && animationFinished
          ? "drop-shadow-[0_0_18px_rgba(229,9,20,0.45)] text-white"
          : ""
      } ${className}`}
      aria-label={text}
    >
      {words.map((word, wordIndex) => (
        <span
          key={`word-${wordIndex}-${word}`}
          className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0"
        >
          {Array.from(word).map((char, charIndex) => (
            <motion.span
              key={`char-${wordIndex}-${charIndex}-${char}`}
              variants={letterVariants}
              className="inline-block will-change-transform"
            >
              {char}
            </motion.span>
          ))}
        </span>
      ))}
    </motion.span>
  );
}
