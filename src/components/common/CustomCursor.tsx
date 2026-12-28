"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function CustomCursor() {
  const reducedMotion = useReducedMotion();
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isPointer, setIsPointer] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(true);

  useEffect(() => {
    // Check if the device has a fine pointer (mouse/trackpad)
    if (typeof window !== "undefined") {
      const finePointer = window.matchMedia("(pointer: fine)").matches;
      setIsTouchDevice(!finePointer);
    }

    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });

      // Check if hovering an interactive element (button, link, input)
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest("button") ||
          target.closest("a") ||
          target.closest("input") ||
          target.closest("[role='button']"))
      ) {
        setIsPointer(true);
      } else {
        setIsPointer(false);
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  if (reducedMotion || isTouchDevice || !position) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-30 transition-transform duration-75 will-change-transform"
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
    >
      {/* Soft Ambient Cinema Red Glow trailing cursor */}
      <div
        className={`-translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ${
          isPointer
            ? "w-48 h-48 bg-[radial-gradient(circle,rgba(229,9,20,0.22)_0%,rgba(178,7,16,0.08)_40%,transparent_70%)]"
            : "w-36 h-36 bg-[radial-gradient(circle,rgba(229,9,20,0.14)_0%,rgba(178,7,16,0.04)_40%,transparent_70%)]"
        }`}
      />
    </motion.div>
  );
}
