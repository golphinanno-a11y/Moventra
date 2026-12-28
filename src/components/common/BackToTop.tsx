"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronUp } from "lucide-react";

export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 350);
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    toggleVisibility();

    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={reducedMotion ? false : { opacity: 0, scale: 0.8, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, scale: 0.8, y: 16 }}
          whileHover={reducedMotion ? {} : { scale: 1.15, y: -2 }}
          whileTap={reducedMotion ? {} : { scale: 0.92 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="fixed bottom-6 right-6 z-40 p-3 sm:p-3.5 rounded-full bg-cine-900/90 border border-cine-border/90 text-white backdrop-blur-xl shadow-2xl hover:border-cine-accent-purple hover:shadow-[0_0_24px_rgba(168,85,247,0.45)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-cine-accent-cyan"
          aria-label="Back to top"
          title="Scroll to top"
        >
          <ChevronUp className="w-5 h-5 text-cine-accent-cyan" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
