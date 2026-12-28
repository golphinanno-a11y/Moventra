"use client";

import React, { useRef, useState } from "react";
import { MovieDetails } from "@/lib/data/movie-repository";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { SectionHeadingReveal } from "@/components/motion/MotionScroll";
import { MovieCard } from "@/components/movie/MovieCard";

interface MovieCarouselProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: string;
  movies: MovieDetails[];
  exploreLink?: string;
}

export function MovieCarousel({
  title,
  subtitle,
  icon,
  badge,
  movies,
  exploreLink,
}: MovieCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  // Mouse drag-to-scroll state
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
  };

  const handleMouseLeaveOrUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleScroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const offset = direction === "left" ? -420 : 420;
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  if (!movies || movies.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Animated Header */}
      <SectionHeadingReveal
        icon={icon}
        title={title}
        subtitle={subtitle}
        badge={
          badge ? (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#E50914]/15 text-[#FF3030] border border-[#E50914]/30">
              {badge}
            </span>
          ) : undefined
        }
        actions={
          <div className="flex items-center gap-2">
            {exploreLink && (
              <Link
                href={exploreLink}
                className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#E50914] hover:text-[#FF3030] hover:underline mr-2"
              >
                <span>Explore all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <motion.button
              whileHover={reducedMotion ? {} : { scale: 1.1, backgroundColor: "#252525" }}
              whileTap={reducedMotion ? {} : { scale: 0.92 }}
              type="button"
              onClick={() => handleScroll("left")}
              className="p-2 rounded-lg bg-[#1A1A1A] text-white border border-[#313131] hover:border-[#E50914] transition-colors cursor-pointer"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileHover={reducedMotion ? {} : { scale: 1.1, backgroundColor: "#252525" }}
              whileTap={reducedMotion ? {} : { scale: 0.92 }}
              type="button"
              onClick={() => handleScroll("right")}
              className="p-2 rounded-lg bg-[#1A1A1A] text-white border border-[#313131] hover:border-[#E50914] transition-colors cursor-pointer"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        }
      />

      {/* Horizontal Drag-To-Scroll Carousel with IMDb Movie Cards */}
      <div
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeaveOrUp}
        onMouseUp={handleMouseLeaveOrUp}
        onMouseMove={handleMouseMove}
        className={`flex items-stretch gap-3 sm:gap-4 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-[#313131] scrollbar-track-[#121212] scroll-smooth ${
          isDragging ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
      >
        {movies.map((movie, idx) => (
          <div
            key={movie.id || movie.slug}
            className="w-40 sm:w-48 lg:w-52 flex-shrink-0 snap-start"
          >
            <MovieCard movie={movie} index={idx} />
          </div>
        ))}
      </div>
    </section>
  );
}
