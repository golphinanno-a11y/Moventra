export default function MovieDetailsLoading() {
  return (
    <div aria-label="Loading movie details" className="space-y-10 animate-pulse">
      <div className="h-[360px] rounded-3xl border border-white/10 bg-white/[0.04]" />
      <div className="h-[460px] rounded-[2rem] border border-white/10 bg-white/[0.03]" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-44 rounded-2xl border border-white/10 bg-white/[0.03]" />
        <div className="h-44 rounded-2xl border border-white/10 bg-white/[0.03]" />
      </div>
    </div>
  );
}
