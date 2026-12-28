"use client";

import { motion, useReducedMotion, Variants } from "framer-motion";
import { MovieDetails } from "@/lib/data/movie-repository";
import { MovieCard } from "@/components/movie/MovieCard";

interface MovieGridProps {
  movies: MovieDetails[];
  onPrefetch: (movie: MovieDetails) => void;
}

const gridVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};

export function MovieGrid({ movies, onPrefetch }: MovieGridProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      key={movies.map((movie) => movie.slug).join("|")}
      layout
      variants={gridVariants}
      initial={reducedMotion ? false : "hidden"}
      animate="visible"
      className="grid items-stretch gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
    >
      {movies.map((movie, idx) => (
        <MovieCard key={movie.slug} movie={movie} onPrefetch={onPrefetch} index={idx} />
      ))}
    </motion.div>
  );
}
