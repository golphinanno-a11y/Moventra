"use client";

import React, { useState, useEffect } from "react";
import { Link, usePathname } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { GlobalSearch } from "./GlobalSearch";
import { LanguageSelector } from "./LanguageSelector";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  Menu,
  X,
  Bookmark,
  Search,
  Film,
  Users,
  Home,
  Sparkles,
  ArrowLeftRight,
  ExternalLink,
  ChevronDown,
  Star,
  Clapperboard,
  Tv,
  Award,
} from "lucide-react";
import {
  getWatchlistSnapshot,
  subscribeToWatchlist,
  initializeWatchlist,
} from "@/lib/watchlist/repository";

export function Navbar() {
  const t = useTranslations("common");
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [watchlistCount, setWatchlistCount] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const updateCount = () => {
      setWatchlistCount(getWatchlistSnapshot().length);
    };
    const unsubscribe = subscribeToWatchlist(updateCount);
    void initializeWatchlist().then(updateCount).catch(() => {});
    return () => {
      unsubscribe();
    };
  }, []);

  const navCategories = [
    {
      title: "Movies",
      icon: Film,
      items: [
        { label: "Top 250 Movies", href: "/movies" },
        { label: "Most Popular Movies", href: "/movies?sort=popular" },
        { label: "Browse by Genre", href: "/movies" },
        { label: "Top Box Office", href: "/movies" },
      ],
    },
    {
      title: "Celebs",
      icon: Users,
      items: [
        { label: "Born Today", href: "/actors" },
        { label: "Most Popular Celebs", href: "/actors" },
        { label: "Celebrity Filmography", href: "/actors" },
      ],
    },
    {
      title: "Watch & Experience",
      icon: Sparkles,
      items: [
        { label: "What to Watch", href: "/movies" },
        { label: "Latest Movie Trailers", href: "/movies" },
        { label: "Originals & Features", href: "/movies" },
      ],
    },
    {
      title: "Community",
      icon: Award,
      items: [
        { label: "Your Watchlist", href: "/watchlist" },
        { label: "Actor & Film Compare", href: "/compare" },
        { label: "User Reviews & Ratings", href: "/movies" },
      ],
    },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          isScrolled
            ? "border-b border-[#2B2B2B] bg-[#121212]/96 backdrop-blur-2xl shadow-2xl py-0"
            : "border-b border-[#2B2B2B]/70 bg-[#121212]/90 backdrop-blur-xl py-0.5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
            {/* Left: Moventra Red Brand Logo */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Link
                href="/"
                className="flex items-center gap-2.5 group transition-transform hover:scale-[1.02] active:scale-95"
                aria-label="Moventra Home"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-[#B20710] to-[#E50914] p-0.5 shadow-[0_0_18px_rgba(229,9,20,0.55)]">
                  <div className="w-full h-full bg-[#121212] rounded-[10px] flex items-center justify-center">
                    <Clapperboard className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914] group-hover:rotate-6 transition-transform" />
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-none">
                    Mov<span className="text-[#E50914]">entra</span>
                  </span>
                </div>
              </Link>

              {/* Menu Dropdown Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-[#252525] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer select-none"
                aria-label="Toggle Navigation Menu"
              >
                <Menu className="w-4 h-4 text-white" />
                <span className="hidden sm:inline">Menu</span>
              </button>
            </div>

            {/* Center: Search Bar */}
            <div className="flex-1 max-w-xl lg:max-w-2xl px-1 sm:px-2">
              <GlobalSearch />
            </div>

            {/* Right: Quick Links (Watchlist, Compare, Theme & Lang) */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Watchlist Ribbon Button */}
              <Link
                href="/watchlist"
                className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded hover:bg-[#252525] text-white text-xs sm:text-sm font-semibold transition-colors group"
                aria-label="View Watchlist"
              >
                <div className="relative">
                  <Bookmark className="w-4 h-4 fill-white text-white group-hover:text-[#E50914] transition-colors" />
                </div>
                <span className="hidden md:inline">Watchlist</span>
                {watchlistCount > 0 && (
                  <span className="bg-[#E50914] text-white text-[10px] font-black px-1.5 py-0.2 rounded-full min-w-4 text-center">
                    {watchlistCount}
                  </span>
                )}
              </Link>

              {/* Compare Link */}
              <Link
                href="/compare"
                className="hidden xl:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-[#252525] text-white/90 hover:text-white text-xs font-semibold transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Compare</span>
              </Link>

              <div className="flex items-center gap-1 ml-0.5 sm:ml-1">
                <ThemeToggle />
                <LanguageSelector />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Full-Featured Mega Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* Menu Modal Content */}
          <div className="relative min-h-screen sm:min-h-0 sm:max-w-4xl mx-auto sm:my-8 bg-[#121212] border-0 sm:border sm:border-[#313131] sm:rounded-2xl shadow-2xl p-6 sm:p-8">
              {/* Header */}
              <div className="flex items-center justify-between pb-6 border-b border-[#252525]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#B20710] to-[#E50914] p-0.5 shadow-[0_0_18px_rgba(229,9,20,0.55)]">
                    <div className="w-full h-full bg-[#121212] rounded-[10px] flex items-center justify-center">
                      <Clapperboard className="w-4 h-4 text-[#E50914]" />
                    </div>
                  </div>
                  <span className="text-white text-lg font-bold">
                    Explore Mov<span className="text-[#E50914]">entra</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-full hover:bg-[#252525] text-white/80 hover:text-white transition-colors"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Categorized Menu Columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 py-8">
                {navCategories.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <div key={cat.title} className="space-y-4">
                      <div className="flex items-center gap-2 text-white font-bold text-base">
                        <span className="w-1 h-5 bg-[#E50914] rounded-full inline-block" />
                        <Icon className="w-4 h-4 text-[#E50914]" />
                        <span>{cat.title}</span>
                      </div>
                      <ul className="space-y-2.5 pl-3">
                        {cat.items.map((item) => (
                          <li key={item.label}>
                            <Link
                              href={item.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className="text-sm text-[#B3B3B3] hover:text-[#FF3030] transition-colors block py-0.5"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {/* Quick Footer Links */}
              <div className="pt-6 border-t border-[#252525] flex flex-wrap items-center justify-between gap-4 text-xs text-[#8C8C8C]">
                <div className="flex items-center gap-4">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="hover:text-white transition-colors"
                  >
                    Home
                  </Link>
                  <Link
                    href="/movies"
                    onClick={() => setMobileMenuOpen(false)}
                    className="hover:text-white transition-colors"
                  >
                    All Movies
                  </Link>
                  <Link
                    href="/actors"
                    onClick={() => setMobileMenuOpen(false)}
                    className="hover:text-white transition-colors"
                  >
                    Actors &amp; Filmmakers
                  </Link>
                </div>
                <span>&copy; {new Date().getFullYear()} Moventra Platform. All rights reserved.</span>
              </div>
          </div>
        </div>
      )}
    </>
  );
}
