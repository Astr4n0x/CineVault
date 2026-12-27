import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Film, Loader2, Search, Sparkles, Star, Tv } from "lucide-react";
import { getAnimeList } from "@/lib/anime.functions";
import { getList } from "@/lib/tmdb.functions";

export interface SearchSuggestionItem {
  key: string;
  id: number;
  kind: "movie" | "tv" | "anime";
  title: string;
  poster: string | null;
  rating: number;
  year: string;
}

interface SearchSuggestionsProps {
  query: string;
  isAnimeSection: boolean;
  onSelectItem: (item: SearchSuggestionItem) => void;
  onSearchAll: () => void;
}

export function SearchSuggestions({
  query,
  isAnimeSection,
  onSelectItem,
  onSearchAll,
}: SearchSuggestionsProps) {
  const fetchTmdbList = useServerFn(getList);
  const fetchAnimeList = useServerFn(getAnimeList);
  const trimmed = query.trim();

  const { data: tmdbData, isFetching: tmdbFetching } = useQuery({
    queryKey: ["search-suggestions-tmdb", trimmed],
    enabled: trimmed.length >= 2 && !isAnimeSection,
    staleTime: 60_000,
    queryFn: () =>
      fetchTmdbList({
        data: { mediaType: "movie", path: "/search/multi", query: trimmed, page: 1 },
      }),
  });

  const { data: animeData, isFetching: animeFetching } = useQuery({
    queryKey: ["search-suggestions-anime", trimmed],
    enabled: trimmed.length >= 2 && isAnimeSection,
    staleTime: 60_000,
    queryFn: () =>
      fetchAnimeList({
        data: { kind: "discover", query: trimmed, page: 1, limit: 6 },
      }),
  });

  if (trimmed.length < 2) return null;

  const isFetching = isAnimeSection ? animeFetching : tmdbFetching;
  const items: SearchSuggestionItem[] = isAnimeSection
    ? (animeData?.items ?? []).slice(0, 6).map((item) => ({
        key: `anime-${item.id}`,
        id: item.id,
        kind: "anime",
        title: item.title,
        poster: item.poster,
        rating: item.rating,
        year: item.year,
      }))
    : (tmdbData?.items ?? []).slice(0, 6).map((item) => ({
        key: `${item.mediaType}-${item.id}`,
        id: item.id,
        kind: item.mediaType,
        title: item.title,
        poster: item.poster,
        rating: item.rating,
        year: item.year,
      }));

  return (
    <div
      role="listbox"
      aria-label="Search suggestions"
      className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-card/95 shadow-2xl backdrop-blur-xl"
    >
      {isFetching && items.length === 0 ? (
        <div className="flex items-center gap-2 px-4 py-3 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin text-primary" />
          <span>Searching...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="px-4 py-3 text-xs text-muted-foreground">
          No suggestions for &ldquo;{trimmed}&rdquo;
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="option"
              onClick={() => onSelectItem(item)}
              className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-white/[0.06]"
            >
              {item.poster ? (
                <img
                  src={item.poster}
                  alt={item.title}
                  className="h-12 w-8 shrink-0 rounded-md bg-white/5 object-cover"
                />
              ) : (
                <div className="flex h-12 w-8 shrink-0 items-center justify-center rounded-md bg-white/5 text-muted-foreground">
                  {item.kind === "anime" ? (
                    <Sparkles className="size-3.5" />
                  ) : item.kind === "tv" ? (
                    <Tv className="size-3.5" />
                  ) : (
                    <Film className="size-3.5" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="uppercase tracking-wider text-primary/90">
                    {item.kind === "tv" ? "Series" : item.kind}
                  </span>
                  {item.year ? <span>{item.year}</span> : null}
                  {item.rating > 0 ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="size-2.5 fill-primary text-primary" />
                      {item.rating.toFixed(1)}
                    </span>
                  ) : null}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onSearchAll}
        className="flex w-full cursor-pointer items-center gap-2 border-t border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-left text-xs font-medium text-primary transition-colors hover:bg-white/[0.06]"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="truncate">See all results for &ldquo;{trimmed}&rdquo;</span>
      </button>
    </div>
  );
}
