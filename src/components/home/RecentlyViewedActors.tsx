"use client";

import React, { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Clock, ArrowRight, User } from "lucide-react";

interface RecentItem {
  slug: string;
  name: string;
  profileImage: string;
  nationality: string;
  viewedAt: number;
}

export function RecentlyViewedTracker({
  slug,
  name,
  profileImage,
  nationality,
}: {
  slug: string;
  name: string;
  profileImage: string;
  nationality: string;
}) {
  useEffect(() => {
    try {
      const stored = localStorage.getItem("cineverse_recent_actors");
      const list: RecentItem[] = stored ? JSON.parse(stored) : [];
      const updated = [
        { slug, name, profileImage, nationality, viewedAt: Date.now() },
        ...list.filter((i) => i.slug !== slug),
      ].slice(0, 8);
      localStorage.setItem("cineverse_recent_actors", JSON.stringify(updated));
    } catch {
      // Ignore localStorage errors
    }
  }, [slug, name, profileImage, nationality]);

  return null;
}

export function RecentlyViewedList() {
  const t = useTranslations("home");
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("cineverse_recent_actors");
      if (stored) {
        setItems(JSON.parse(stored));
      }
    } catch {
      // Ignore
    }
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-[#303030] pb-3">
        <Clock className="w-5 h-5 text-[#E50914]" />
        <h3 className="text-xl font-bold text-white tracking-tight">
          {t("recentlyViewed")}
        </h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={`/actors/${item.slug}`}
            className="group bg-[#1A1A1A] border border-[#303030] hover:border-[#E50914] rounded-xl p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(229,9,20,0.4)] text-center flex flex-col items-center"
          >
            <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-[#303030] group-hover:border-[#E50914] mb-2 transition-colors">
              <img
                src={item.profileImage}
                alt={item.name}
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
              />
            </div>
            <p className="text-xs font-bold text-white group-hover:text-[#FF3030] truncate w-full">
              {item.name}
            </p>
            <p className="text-[10px] text-[#B3B3B3] truncate w-full">
              {item.nationality}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

