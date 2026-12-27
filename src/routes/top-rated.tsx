import { createFileRoute } from "@tanstack/react-router";
import { MediaCategoryGrid } from "@/components/MediaCategoryGrid";
import type { MediaType } from "@/lib/tmdb.functions";

export const Route = createFileRoute("/top-rated")({
  validateSearch: (search: Record<string, unknown>): { type?: MediaType | undefined } => ({
    type: search["type"] === "tv" ? "tv" : search["type"] === "movie" ? "movie" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Top Rated Movies & Series - CineVault" },
      {
        name: "description",
        content: "Browse the highest-rated movies and TV series of all time.",
      },
    ],
  }),
  component: TopRatedPage,
});

function TopRatedPage() {
  const { type } = Route.useSearch();
  return <TopRatedPageContent type={type} />;
}

export function TopRatedPageContent({ type }: { type?: MediaType | undefined }) {
  return <MediaCategoryGrid category="top-rated" initialType={type ?? "movie"} />;
}
