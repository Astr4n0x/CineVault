import { createFileRoute } from "@tanstack/react-router";
import { MediaCategoryGrid } from "@/components/MediaCategoryGrid";
import type { MediaType } from "@/lib/tmdb.functions";

export const Route = createFileRoute("/popular")({
  validateSearch: (search: Record<string, unknown>): { type?: MediaType | undefined } => ({
    type: search["type"] === "tv" ? "tv" : search["type"] === "movie" ? "movie" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Popular Movies & Series - CineVault" },
      {
        name: "description",
        content: "Browse the most popular movies and TV series right now.",
      },
    ],
  }),
  component: PopularPage,
});

function PopularPage() {
  const { type } = Route.useSearch();
  return <PopularPageContent type={type} />;
}

export function PopularPageContent({ type }: { type?: MediaType | undefined }) {
  return <MediaCategoryGrid category="popular" initialType={type ?? "movie"} />;
}
