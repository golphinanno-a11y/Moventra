export interface CatalogMovieEntry {
  title: string;
  releaseYear: number;
  genres: string[];
  rating: number;
  director: string;
  runtime: number;
  language: "Tamil" | "English";
  overview: string;
  slug?: string;
}

export type CompactMovieTuple = [
  title: string,
  releaseYear: number,
  genres: string[],
  rating: number,
  director: string,
  runtime: number,
  overview: string,
  slug?: string,
];
