export default function MoviesLoading() {
  return (
    <section aria-label="Loading movie catalog" className="space-y-8 animate-pulse">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="h-3 w-40 rounded bg-white/10" />
          <div className="h-9 w-72 rounded-xl bg-white/10" />
          <div className="h-4 w-80 rounded bg-white/5" />
        </div>
        <div className="h-12 w-full rounded-xl bg-white/10 sm:w-80" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-8 w-24 rounded-full bg-white/10" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 12 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[2/3] rounded-xl border border-white/5 bg-white/[0.04]"
          />
        ))}
      </div>
    </section>
  );
}
