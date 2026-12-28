import { setRequestLocale } from "next-intl/server";
import { BookOpen, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { RouteThemeOverride } from "@/components/theme/ThemeProvider";

export default function ThemeDocsPage({
  params,
}: {
  params: { locale: string };
}) {
  setRequestLocale(params.locale);

  return (
    <RouteThemeOverride
      theme="light"
      className="theme-route-docs space-y-8 rounded-3xl border p-6 sm:p-10 shadow-sm"
    >
      <header className="space-y-3 border-b border-slate-200 pb-6">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-rose-600">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Documentation Route Override
        </p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
          Moventra Theming &amp; CSP Architecture
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          This documentation route uses the Theme API per-route override (
          <code>light</code>) while movie trailer stages stay in{" "}
          <code>dark</code> mode, preserving the user&apos;s persisted global
          preference cleanly without layout shifts.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <Layers className="mb-3 h-5 w-5 text-rose-600" aria-hidden="true" />
          <h2 className="text-base font-bold">CSS Variables &amp; Chunks</h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Dark and Light theme chunks load lazily on demand with zero
            cumulative layout shift (CLS = 0).
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <Sparkles className="mb-3 h-5 w-5 text-rose-600" aria-hidden="true" />
          <h2 className="text-base font-bold">Framer Motion Transitions</h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Cross-fades and spring-based selector transitions respect{" "}
            <code>prefers-reduced-motion</code>.
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <ShieldCheck className="mb-3 h-5 w-5 text-rose-600" aria-hidden="true" />
          <h2 className="text-base font-bold">Nonce-Based CSP</h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Per-request cryptographic nonces secure inline theme styles and
            pre-hydration theme resolution scripts.
          </p>
        </article>
      </div>
    </RouteThemeOverride>
  );
}
