import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Film, Sparkles, Tv } from "lucide-react";
import { useEffect, useState } from "react";
import { getList, type MediaType } from "@/lib/tmdb.functions";
import { MediaCard } from "./MediaCard";
import { PaginationBar } from "./PaginationBar";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";

export type MediaCategoryKind = "popular" | "top-rated" | "trending";

const CATEGORY_META: Record<
  MediaCategoryKind,
  {
    title: string;
    subtitle: string;
    route: string;
    pathFor: (mediaType: MediaType) => string;
  }
> = {
  popular: {
    title: "Popular",
    subtitle: "What audiences are streaming most right now.",
    route: "/popular",
    pathFor: (t) => (t === "tv" ? "/tv/popular" : "/movie/popular"),
  },
  "top-rated": {
    title: "Top Rated",
    subtitle: "Critically acclaimed and highest-rated titles of all time.",
    route: "/top-rated",
    pathFor: (t) => (t === "tv" ? "/tv/top_rated" : "/movie/top_rated"),
  },
  trending: {
    title: "Trending",
    subtitle: "This week's fastest-rising films and series.",
    route: "/trending",
    pathFor: (t) => (t === "tv" ? "/trending/tv/week" : "/trending/movie/week"),
  },
};

export function MediaCategoryGrid({
  category,
  initialType = "movie",
}: {
  category: MediaCategoryKind;
  initialType?: MediaType;
}) {
  const fetchList = useServerFn(getList);
  const navigate = useNavigate();
  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setMediaType(initialType);
    setPage(1);
  }, [initialType, category]);

  const meta = CATEGORY_META[category];
  const path = meta.pathFor(mediaType);

  const list = useQuery({
    queryKey: ["category", category, mediaType, page],
    queryFn: () => fetchList({ data: { mediaType, path, page, pagesPerBatch: 3 } }),
    staleTime: 5 * 60_000,
  });

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSelectType = (nextType: MediaType) => {
    if (nextType === mediaType) return;
    setMediaType(nextType);
    setPage(1);
    void navigate({
      to: meta.route,
      search: { type: nextType },
      replace: true,
    });
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkles className="size-3.5" />
            Curated Library
          </div>
          <h1 className="mt-1 text-4xl md:text-6xl">
            {meta.title}
            <span className="ml-3 text-2xl text-muted-foreground md:text-3xl">
              / {mediaType === "tv" ? "Series" : "Movies"}
            </span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => handleSelectType("movie")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                mediaType === "movie"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Film className="size-3.5" />
              Movies
            </button>
            <button
              type="button"
              onClick={() => handleSelectType("tv")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                mediaType === "tv"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Tv className="size-3.5" />
              Series
            </button>
          </div>

          {list.data?.totalPages ? (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums">
              Page {page} of {list.data.totalPages}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {list.isPending
          ? Array.from({ length: 18 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl" />
            ))
          : list.data?.items.map((item) => <MediaCard key={item.id} item={item} fluid />)}
      </div>

      {list.isError && (
        <p className="mt-8 text-sm text-muted-foreground">
          Couldn&apos;t load titles right now. Please try again in a moment.
        </p>
      )}

      <PaginationBar
        page={page}
        totalPages={list.data?.totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
