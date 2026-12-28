import React from "react";
import { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getActorRepository } from "@/lib/data/actor-repository";
import { getAllCatalogMovies } from "@/lib/data/movie-repository";
import { ComparisonView } from "@/components/compare/ComparisonView";
import { signActorMedia } from "@/lib/images/signed-url";

export const metadata: Metadata = {
  title: "Compare Actors & Movies Head-to-Head | Moventra",
  description:
    "Direct side-by-side comparison of world-class cinema talent, box office ratings, critical accolades, and filmographic depth.",
};

interface ComparePageProps {
  params: {
    locale: string;
  };
  searchParams?: {
    actor1?: string;
    actor2?: string;
    movie1?: string;
    movie2?: string;
  };
}

export default async function ComparePage({
  params,
  searchParams,
}: ComparePageProps) {
  setRequestLocale(params.locale);

  const repository = getActorRepository();
  const [rawActors, allMovies] = await Promise.all([
    repository.getAllActors(),
    Promise.resolve(getAllCatalogMovies()),
  ]);
  const allActors = await Promise.all(rawActors.map(signActorMedia));

  return (
    <div className="min-h-screen py-4 sm:py-8">
      <ComparisonView
        allActors={allActors}
        allMovies={allMovies}
        initialActor1={searchParams?.actor1}
        initialActor2={searchParams?.actor2}
        initialMovie1={searchParams?.movie1}
        initialMovie2={searchParams?.movie2}
      />
    </div>
  );
}
