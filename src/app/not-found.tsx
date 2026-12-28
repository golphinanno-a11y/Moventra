import Link from "next/link";
import { Film, Home } from "lucide-react";

export default function RootNotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 space-y-6 bg-[#080808] text-white">
      <div className="w-20 h-20 rounded-3xl bg-[#121212] border border-[#303030] flex items-center justify-center shadow-[0_0_25px_-5px_rgba(229,9,20,0.45)]">
        <Film className="w-10 h-10 text-[#E50914]" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FF3030]">
          404 Error
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          The page you are looking for has moved or does not exist.
        </p>
      </div>

      <Link
        href="/en"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E50914] hover:bg-[#FF3030] text-white text-xs font-bold shadow-[0_0_20px_rgba(229,9,20,0.5)] transition-all"
      >
        <Home className="w-4 h-4" />
        Return to Moventra Home
      </Link>
    </div>
  );
}
