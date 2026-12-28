import React from "react";

interface ActorProfileLayoutProps {
  children: React.ReactNode;
  awards: React.ReactNode;
  social: React.ReactNode;
  similar: React.ReactNode;
}

export default function ActorProfileLayout({
  children,
  awards,
  social,
  similar,
}: ActorProfileLayoutProps) {
  return (
    <div className="space-y-10">
      {/* Primary Server Component Profile & Filmography Explorer */}
      {children}

      {/* Parallel Route Slots Section */}
      <section className="space-y-8 pt-4 cv-below-fold">
        {/* Awards Parallel Slot */}
        <div id="awards-slot">{awards}</div>

        {/* Social Links Parallel Slot */}
        <div id="social-slot">{social}</div>

        {/* Similar Actors Parallel Slot */}
        <div id="similar-slot">{similar}</div>
      </section>
    </div>
  );
}

