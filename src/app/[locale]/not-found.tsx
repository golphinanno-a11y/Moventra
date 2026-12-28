import React from "react";
import { Link } from "@/i18n/routing";
import { Film, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 space-y-6">
      <div className="w-20 h-20 rounded-3xl bg-cine-900 border border-cine-border flex items-center justify-center shadow-glow-purple">
        <Film className="w-10 h-10 text-cine-accent-purple" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-cine-accent-cyan">
          404 Error
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          Profile or Reel Not Found
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          The cinema personality, movie credit, or filmography page you are looking for has either been moved or does not exist in our archive.
        </p>
      </div>

      <div className="pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cine-accent-purple hover:bg-purple-600 text-white text-xs font-bold shadow-glow-purple transition-all"
        >
          <Home className="w-4 h-4" />
          Return to Moventra Home
        </Link>
      </div>
    </div>
  );
}

