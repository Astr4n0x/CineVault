import { createFileRoute } from "@tanstack/react-router";
import { MediaCategoryGrid } from "@/components/MediaCategoryGrid";
import type { MediaType } from "@/lib/tmdb.functions";

export const Route = createFileRoute("/trending")({
  validateSearch: (search: Record<string, unknown>): { type?: MediaType | undefined } => ({
    type: search["type"] === "tv" ? "tv" : search["type"] === "movie" ? "movie" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Trending Movies & Series - CineVault" },
      {
        name: "description",
        content: "Browse this week's trending movies and TV series.",
      },
    ],
  }),
  component: TrendingPage,
});

function TrendingPage() {
  const { type } = Route.useSearch();
  return <TrendingPageContent type={type} />;
}

export function TrendingPageContent({ type }: { type?: MediaType | undefined }) {
  return <MediaCategoryGrid category="trending" initialType={type ?? "movie"} />;
}
