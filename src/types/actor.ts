export type RoleType = "Lead" | "Supporting" | "Cameo";

export type AwardStatus = "Won" | "Nominated";

export type MovieIndustry = "Hollywood" | "Tamil" | "Telugu" | "Malayalam" | "Hindi";

export interface MovieCredit {
  id: string;
  title: string;
  alternateTitles?: {
    en?: string;
    ta?: string;
    hi?: string;
    [key: string]: string | undefined;
  };
  releaseYear: number;
  genre: string[];
  language: string;
  poster: string;
  rating: number; // e.g., 8.9 / 10
  actorRole: string;
  roleType: RoleType;
  description: {
    en: string;
    ta?: string;
    hi?: string;
    [key: string]: string | undefined;
  };
  boxOffice?: string;
  director?: string;
}

export interface Award {
  id: string;
  year: number;
  title: string;
  category: string;
  movieTitle: string;
  status: AwardStatus;
  organization: string;
}

export interface SocialLinks {
  instagram?: string;
  twitter?: string;
  imdb?: string;
  wikipedia?: string;
  officialWebsite?: string;
}

export interface Actor {
  id: string;
  slug: string;
  name: string;
  alternateNames: {
    en?: string;
    ta?: string;
    hi?: string;
    original?: string;
    native?: string;
    [key: string]: string | undefined;
  };
  biography: {
    en: string;
    ta?: string;
    hi?: string;
    [key: string]: string | undefined;
  };
  profileImage: string;
  coverImage?: string;
  dateOfBirth: string; // ISO date 'YYYY-MM-DD'
  placeOfBirth: string;
  nationality: string;
  occupation: string[];
  yearsActive: string;
  totalMovies: number;
  careerHighlights: string[];
  credits: MovieCredit[];
  awards: Award[];
  socialLinks: SocialLinks;
  similarActorSlugs: string[];
  updatedAt: string;
  isFeatured?: boolean;
  isTrending?: boolean;
  industry: MovieIndustry;
  viewsThisWeek?: number;
  addedAt?: string;
  quote?: string;
}

export interface FilmographyFilters {
  searchQuery: string;
  releaseYear: string; // 'all' | '2020s' | '2010s' | '2000s' | 'before2000'
  genre: string; // 'all' | genre name
  roleType: string; // 'all' | 'Lead' | 'Supporting' | 'Cameo'
  language: string; // 'all' | language name
  sortBy: "newest" | "oldest" | "rating" | "alpha";
}

