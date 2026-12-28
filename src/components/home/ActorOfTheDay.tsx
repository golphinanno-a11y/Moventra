"use client";

import React, { useRef } from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Star, Award, Sparkles, Quote, ArrowRight, Calendar } from "lucide-react";
import { useLocale } from "next-intl";

interface ActorOfTheDayProps {
  actor: Actor;
}

export function ActorOfTheDay({ actor }: ActorOfTheDayProps) {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const glowY = useTransform(
    scrollYProgress,
    [0, 1],
    reducedMotion ? ["0px", "0px"] : ["-30px", "30px"]
  );

  const todayFormatted = new Intl.DateTimeFormat(locale, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const nativeName =
    actor.alternateNames[locale] ||
    actor.alternateNames.native ||
    actor.alternateNames.original;

  const wonAwards = actor.awards.filter((a) => a.status === "Won").length;

  return (
    <motion.section
      ref={sectionRef}
      initial={reducedMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-3xl bg-card-gradient border-2 border-cine-accent-gold/40 p-6 sm:p-8 lg:p-10 shadow-glow-gold backdrop-blur-xl"
    >
      {/* Decorative Radial Background with subtle parallax */}
      <motion.div
        style={{ y: glowY }}
        className="absolute top-0 right-0 w-96 h-96 bg-cine-accent-gold/10 rounded-full blur-3xl pointer-events-none will-change-transform"
      />
      <motion.div
        style={{ y: glowY }}
        className="absolute bottom-0 left-0 w-80 h-80 bg-cine-accent-purple/10 rounded-full blur-3xl pointer-events-none will-change-transform"
      />

      <div className="relative z-10 flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
        {/* Left: Prominent Portrait with Hover Micro-effects */}
        <motion.div
          data-cinema-surface="dark"
          whileHover={reducedMotion ? {} : { scale: 1.03 }}
          transition={{ type: "spring", stiffness: 350, damping: 22 }}
          className="relative w-48 sm:w-60 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-cine-accent-gold/60 shadow-2xl flex-shrink-0 group"
        >
          <img
            src={actor.profileImage}
            alt={actor.name}
            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-cine-950 via-transparent to-transparent opacity-70" />

          {/* Daily Gold Badge */}
          <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-cine-950/90 border border-cine-accent-gold/70 text-cine-accent-gold text-xs font-black shadow-lg backdrop-blur-md flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 fill-cine-accent-gold text-cine-accent-gold" />
            <span>DAILY ICON</span>
          </div>
        </motion.div>

        {/* Right: Details & Quote with Staggered Entrance */}
        <div className="flex-1 space-y-4 text-center lg:text-left">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cine-accent-gold/15 border border-cine-accent-gold/40 text-xs font-bold text-cine-accent-gold shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Actor of the Day
            </span>

            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cine-850 border border-cine-border text-xs text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-cine-accent-cyan" />
              {todayFormatted}
            </span>

            <span className="px-3 py-1 rounded-full bg-cine-850 border border-cine-border text-xs text-cine-accent-cyan font-semibold">
              {actor.industry} Cinema
            </span>
          </div>

          {/* Names */}
          <div>
            {nativeName && nativeName !== actor.name && (
              <p className="text-base text-cine-accent-cyan font-semibold mb-0.5">
                {nativeName}
              </p>
            )}
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
              {actor.name}
            </h2>
          </div>

          {/* Actor Quote */}
          {actor.quote && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, x: -15 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative p-4 rounded-2xl bg-cine-850/70 border border-cine-border/70 text-left"
            >
              <Quote className="w-6 h-6 text-cine-accent-gold/40 absolute -top-2.5 -left-1.5 pointer-events-none" />
              <p className="text-sm italic text-slate-200 pl-4 leading-relaxed font-serif">
                &ldquo;{actor.quote}&rdquo;
              </p>
            </motion.div>
          )}

          {/* Bio snippet */}
          <p className="text-xs sm:text-sm text-slate-300 line-clamp-3 leading-relaxed">
            {actor.biography[locale] || actor.biography.en}
          </p>

          {/* Highlights & CTA */}
          <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4">
            <motion.div
              whileHover={reducedMotion ? {} : { scale: 1.04, y: -2 }}
              whileTap={reducedMotion ? {} : { scale: 0.96 }}
            >
              <Link
                href={`/actors/${actor.slug}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#B20710] to-[#E50914] text-white font-black text-sm shadow-[0_0_25px_rgba(229,9,20,0.5)] group"
              >
                <span>Explore Today&apos;s Icon</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </Link>
            </motion.div>

            {wonAwards > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs text-cine-accent-gold font-bold bg-cine-850 px-3.5 py-2 rounded-full border border-cine-accent-gold/30">
                <Award className="w-4 h-4 fill-cine-accent-gold" />
                {wonAwards} Major Accolades Won
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

