import { createFileRoute } from "@tanstack/react-router";
import { BrowseGrid } from "@/components/BrowseGrid";

export const Route = createFileRoute("/movies")({
  validateSearch: (search: Record<string, unknown>): { genre?: number | undefined } => {
    const g = Number(search["genre"]);
    return {
      genre: Number.isFinite(g) && g >= 1 ? Math.floor(g) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "All Movies by Genre - CineVault" },
      {
        name: "description",
        content:
          "Browse every movie by genre — action, comedy, horror, drama and more, with ratings and details.",
      },
      { property: "og:title", content: "All Movies by Genre - CineVault" },
      {
        property: "og:description",
        content: "Browse every movie by genre with ratings, posters and details.",
      },
    ],
  }),
  component: MoviesRouteComponent,
});

function MoviesRouteComponent() {
  const { genre } = Route.useSearch();
  return <MoviesPageContent initialGenreId={genre} />;
}

export function MoviesPageContent({ initialGenreId }: { initialGenreId?: number | undefined }) {
  return <BrowseGrid mediaType="movie" heading="Movies" initialGenreId={initialGenreId} />;
}
