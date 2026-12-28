import { getCachedMoviePage } from "@/lib/data/movie-cache";
import { MovieBrowse } from "@/components/movie/MovieBrowse";
import { setRequestLocale } from "next-intl/server";

interface MoviesPageProps {
  params: { locale: string };
  searchParams?: { language?: string; genre?: string; query?: string };
}

export default async function MoviesPage({ params, searchParams }: MoviesPageProps) {
  setRequestLocale(params.locale);
  const initialLanguage = searchParams?.language || "All";
  const initialGenre = searchParams?.genre || "All";
  const initialQuery = searchParams?.query || "";
  const initialPage = await getCachedMoviePage(
    initialQuery,
    null,
    24,
    initialLanguage,
    initialGenre,
    "rating"
  );
  return (
    <MovieBrowse
      initialPage={initialPage}
      initialLanguage={initialLanguage}
      initialGenre={initialGenre}
      initialQuery={initialQuery}
    />
  );
}
