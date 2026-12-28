"use client";

import React, { useState, useRef, useEffect } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Moon, Sun, Check, ChevronDown } from "lucide-react";
import { ThemeMode } from "@/lib/theme/schema";
import { useTheme } from "./ThemeProvider";

interface ModeOption {
  value: ThemeMode;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
}

const modes: ModeOption[] = [
  {
    value: "light",
    label: "Light theme",
    description: "Crisp and clear high-readability daytime UI",
    icon: Sun,
    accentColor: "#F59E0B",
  },
  {
    value: "dark",
    label: "Dark theme",
    description: "Premium cinematic red-and-black aesthetic",
    icon: Moon,
    accentColor: "#E50914",
  },
];

export function ThemeToggle() {
  const { mode, resolvedTheme, setMode } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const directIndex = modes.findIndex((item) => item.value === mode);
  const currentIndex =
    directIndex >= 0 ? directIndex : resolvedTheme === "light" ? 0 : 1;
  const currentOption = modes[currentIndex] ?? modes[1];
  const next =
    directIndex >= 0
      ? modes[(directIndex + 1) % modes.length]
      : modes[0];
  const CurrentIcon = currentOption.icon;

  // Handle direct cycle click
  const handleCycle = () => {
    const nextMode = next.value;
    setMode(nextMode);
    setSrAnnouncement(`Theme changed to ${next.label}`);
  };

  // Select specific theme
  const handleSelect = (selectedMode: ThemeMode, label: string) => {
    setMode(selectedMode);
    setDropdownOpen(false);
    setSrAnnouncement(`Theme changed to ${label}`);
  };

  // Close dropdown on click outside or Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      {/* Screen Reader Live Region for Announcements */}
      <span
        className="sr-only"
        aria-live="polite"
        role={srAnnouncement ? "status" : undefined}
      >
        {srAnnouncement}
      </span>

      {/* Primary Action Button (Cycles on Click - Matches e2e test requirements) */}
      <m.div
        animate={
          prefersReducedMotion
            ? undefined
            : { borderColor: `${currentOption.accentColor}44` }
        }
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="inline-flex items-center rounded-xl border border-cine-border bg-cine-900/80 p-0.5 shadow-sm backdrop-blur-md"
      >
        <button
          type="button"
          aria-label={`Current theme: ${mode}. Switch to ${next.label.toLowerCase()}.`}
          title={`Theme: ${mode} (Resolved: ${resolvedTheme})`}
          onClick={handleCycle}
          className="grid h-8 w-8 place-items-center rounded-lg text-slate-200 transition-colors active:scale-90 hover:bg-white/10 hover:text-[#E50914] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E50914]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <m.span
              key={mode}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.75, rotate: -18 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.75, rotate: 18 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 420, damping: 24 }
              }
              className="grid place-items-center"
            >
              <CurrentIcon className="h-4 w-4" />
            </m.span>
          </AnimatePresence>
        </button>

        {/* Dropdown Chevron Toggle for Quick Menu Selection */}
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-expanded={dropdownOpen}
          aria-haspopup="listbox"
          aria-label="Select specific theme"
          title="Open theme menu"
          className="grid h-8 w-5 place-items-center rounded-r-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E50914]"
        >
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              dropdownOpen ? "rotate-180 text-[#E50914]" : ""
            }`}
          />
        </button>
      </m.div>

      {/* Accessible Theme Selection Dropdown Menu */}
      <AnimatePresence>
        {dropdownOpen && (
          <m.div
            role="listbox"
            aria-label="Available themes"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.96 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 380, damping: 28 }
            }
            className="absolute right-0 top-full mt-2 z-50 w-60 rounded-2xl border border-[#303030] bg-[#121212]/98 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            <div className="px-3 py-1.5 border-b border-[#252525] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B3B3B3]">
                Display Theme
              </span>
            </div>

            <div className="space-y-0.5">
              {modes.map((item) => {
                const ItemIcon = item.icon;
                const isSelected =
                  mode === item.value ||
                  (directIndex < 0 && resolvedTheme === item.value);
                return (
                  <button
                    key={item.value}
                    role="option"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => handleSelect(item.value, item.label)}
                    className={`relative flex items-center justify-between w-full p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "text-white border border-[#E50914]/40"
                        : "hover:bg-white/5 text-[#B3B3B3] hover:text-white border border-transparent"
                    }`}
                  >
                    {isSelected && (
                      <m.span
                        layoutId="theme-option-active"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 380, damping: 30 }
                        }
                        className="pointer-events-none absolute inset-0 rounded-xl bg-[#E50914]/15"
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <div
                        className={`p-1.5 rounded-lg transition-colors ${
                          isSelected
                            ? "bg-[#E50914] text-white"
                            : "bg-[#1A1A1A] text-slate-300"
                        }`}
                      >
                        <ItemIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold block truncate text-slate-100">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-[#8C8C8C] block truncate">
                          {item.description}
                        </span>
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="relative z-10 h-4 w-4 text-[#FF3030] flex-shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
