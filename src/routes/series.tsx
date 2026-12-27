import { createFileRoute } from "@tanstack/react-router";
import { BrowseGrid } from "@/components/BrowseGrid";

export const Route = createFileRoute("/series")({
  validateSearch: (search: Record<string, unknown>): { genre?: number | undefined } => {
    const g = Number(search["genre"]);
    return {
      genre: Number.isFinite(g) && g >= 1 ? Math.floor(g) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "All TV Series by Genre - CineVault" },
      {
        name: "description",
        content: "Explore TV series across every genre — drama, crime, sci-fi, animation and more.",
      },
      { property: "og:title", content: "All TV Series by Genre - CineVault" },
      {
        property: "og:description",
        content: "Explore TV series across every genre with ratings and details.",
      },
    ],
  }),
  component: SeriesRouteComponent,
});

function SeriesRouteComponent() {
  const { genre } = Route.useSearch();
  return <SeriesPageContent initialGenreId={genre} />;
}

export function SeriesPageContent({ initialGenreId }: { initialGenreId?: number | undefined }) {
  return <BrowseGrid mediaType="tv" heading="Series" initialGenreId={initialGenreId} />;
}
