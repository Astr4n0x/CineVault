import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const BASE = "https://api.themoviedb.org/3";

async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}) {
  const key = process.env["TMDB_API_KEY"];
  if (!key) throw new Error("TMDB_API_KEY is not configured");

  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const headers: Record<string, string> = { accept: "application/json" };
  // TMDB supports both v3 api_key and v4 bearer tokens.
  if (key.startsWith("ey")) headers["Authorization"] = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) throw new Error(`TMDB request failed (${res.status})`);
  return (await res.json()) as T;
}

export type MediaType = "movie" | "tv";

export type MediaItem = {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
};

type RawItem = {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  media_type?: string;
};

const img = (p: string | null | undefined, size: string) =>
  p ? `https://image.tmdb.org/t/p/${size}${p}` : null;

function normalize(raw: RawItem, fallback: MediaType): MediaItem {
  const mediaType: MediaType =
    raw.media_type === "tv" || raw.media_type === "movie" ? raw.media_type : fallback;
  const date = raw.release_date || raw.first_air_date || "";
  return {
    id: raw.id,
    mediaType,
    title: raw.title || raw.name || "Untitled",
    overview: raw.overview || "",
    poster: img(raw.poster_path, "w500"),
    backdrop: img(raw.backdrop_path, "original"),
    rating: Math.round((raw.vote_average || 0) * 10) / 10,
    year: date ? date.slice(0, 4) : "",
  };
}

const listSchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  path: z.string(),
  page: z.number().optional(),
  genreId: z.number().optional(),
  query: z.string().optional(),
  pagesPerBatch: z.number().int().min(1).max(3).optional(),
});

export const getList = createServerFn({ method: "GET" })
  .validator((d: unknown) => listSchema.parse(d))
  .handler(async ({ data }) => {
    const { mediaType, path, page = 1, genreId, query, pagesPerBatch = 1 } = data;
    const baseParams = {
      with_genres: genreId,
      query,
      include_adult: "false",
      sort_by: path.includes("discover") ? "popularity.desc" : undefined,
    };

    const startTmdbPage = (page - 1) * pagesPerBatch + 1;
    const first = await tmdb<{ results: RawItem[]; total_pages: number }>(path, {
      ...baseParams,
      page: startTmdbPage,
    });

    const cappedTmdbPages = Math.min(first.total_pages ?? 1, 500);
    const extraPageNumbers: number[] = [];
    for (let offset = 1; offset < pagesPerBatch; offset++) {
      const nextPage = startTmdbPage + offset;
      if (nextPage <= cappedTmdbPages) {
        extraPageNumbers.push(nextPage);
      }
    }

    const extraResponses =
      extraPageNumbers.length > 0
        ? await Promise.all(
            extraPageNumbers.map((p) =>
              tmdb<{ results: RawItem[]; total_pages: number }>(path, {
                ...baseParams,
                page: p,
              }),
            ),
          )
        : [];

    const seen = new Set<number>();
    const items: MediaItem[] = [];
    for (const res of [first, ...extraResponses]) {
      for (const r of res.results) {
        if ((r.poster_path || r.backdrop_path) && !seen.has(r.id)) {
          seen.add(r.id);
          items.push(normalize(r, mediaType));
        }
      }
    }

    return {
      items,
      totalPages: Math.max(1, Math.ceil(cappedTmdbPages / pagesPerBatch)),
    };
  });

export const getTrending = createServerFn({ method: "GET" }).handler(async () => {
  const res = await tmdb<{ results: RawItem[] }>("/trending/all/week");
  return res.results
    .filter((r) => r.backdrop_path && (r.media_type === "movie" || r.media_type === "tv"))
    .slice(0, 8)
    .map((r) => normalize(r, "movie"));
});

export const getGenres = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ mediaType: z.enum(["movie", "tv"]) }).parse(d))
  .handler(async ({ data }) => {
    const res = await tmdb<{ genres: { id: number; name: string }[] }>(
      `/genre/${data.mediaType}/list`,
    );
    return res.genres;
  });

export const getDetail = createServerFn({ method: "GET" })
  .validator((d: unknown) =>
    z.object({ mediaType: z.enum(["movie", "tv"]), id: z.number() }).parse(d),
  )
  .handler(async ({ data }) => {
    type Provider = { provider_id: number; provider_name: string; logo_path?: string | null };
    const raw = await tmdb<
      RawItem & {
        genres?: { id: number; name: string }[];
        runtime?: number;
        number_of_seasons?: number;
        tagline?: string;
        homepage?: string;
        credits?: {
          cast?: { id: number; name: string; character?: string; profile_path?: string | null }[];
        };
        videos?: {
          results?: { key: string; site: string; type: string; official?: boolean; name: string }[];
        };
        "watch/providers"?: {
          results?: Record<
            string,
            {
              link?: string;
              flatrate?: Provider[];
              rent?: Provider[];
              buy?: Provider[];
              ads?: Provider[];
              free?: Provider[];
            }
          >;
        };
      }
    >(`/${data.mediaType}/${data.id}`, { append_to_response: "credits,videos,watch/providers" });

    const vids = raw.videos?.results ?? [];
    const trailer =
      vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
      vids.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
      vids.find((v) => v.site === "YouTube" && v.type === "Teaser");

    const regions = raw["watch/providers"]?.results ?? {};
    const region = regions["US"] ? "US" : Object.keys(regions)[0];
    const wp = region ? regions[region] : undefined;
    const dedupe = (list: Provider[] | undefined, kind: string) =>
      (list ?? []).map((p) => ({
        id: p.provider_id,
        name: p.provider_name,
        logo: img(p.logo_path, "w92"),
        kind,
      }));

    return {
      ...normalize(raw, data.mediaType),
      tagline: raw.tagline || "",
      genres: raw.genres?.map((g) => g.name) ?? [],
      runtime: raw.runtime ?? null,
      seasons: raw.number_of_seasons ?? null,
      trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
      watch: {
        region: region ?? null,
        link: wp?.link ?? raw.homepage ?? null,
        providers: [
          ...dedupe(wp?.flatrate, "Stream"),
          ...dedupe(wp?.free, "Free"),
          ...dedupe(wp?.ads, "Free with ads"),
          ...dedupe(wp?.rent, "Rent"),
          ...dedupe(wp?.buy, "Buy"),
        ],
      },
      cast:
        raw.credits?.cast?.slice(0, 12).map((c) => ({
          id: c.id,
          name: c.name,
          character: c.character ?? "",
          photo: img(c.profile_path, "w300"),
        })) ?? [],
    };
  });

export const getTvSeasons = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ id: z.number() }).parse(d))
  .handler(async ({ data }) => {
    type SeasonRaw = {
      id: number;
      season_number: number;
      name: string;
      episode_count: number;
      air_date?: string | null;
    };
    const raw = await tmdb<{ seasons?: SeasonRaw[] }>(`/tv/${data.id}`);
    return (raw.seasons ?? [])
      .filter((s) => s.season_number > 0)
      .map((s) => ({
        number: s.season_number,
        name: s.name,
        episodeCount: s.episode_count,
      }));
  });

export type TvEpisodeDetail = {
  number: number;
  name: string;
  overview: string;
  rating: number;
  airDate: string | null;
  runtime: number | null;
  still: string | null;
};

export const getTvSeasonEpisodes = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ id: z.number(), season: z.number().int().min(1) }).parse(d))
  .handler(async ({ data }): Promise<TvEpisodeDetail[]> => {
    type EpisodeRaw = {
      episode_number: number;
      name?: string;
      overview?: string;
      vote_average?: number;
      air_date?: string | null;
      runtime?: number | null;
      still_path?: string | null;
    };
    const raw = await tmdb<{ episodes?: EpisodeRaw[] }>(`/tv/${data.id}/season/${data.season}`);
    return (raw.episodes ?? []).map((ep) => ({
      number: ep.episode_number,
      name: ep.name || `Episode ${ep.episode_number}`,
      overview: ep.overview || "",
      rating: Math.round((ep.vote_average || 0) * 10) / 10,
      airDate: ep.air_date ?? null,
      runtime: ep.runtime ?? null,
      still: img(ep.still_path, "w300"),
    }));
  });

export const getRecommendations = createServerFn({ method: "GET" })
  .validator((d: unknown) =>
    z.object({ mediaType: z.enum(["movie", "tv"]), id: z.number() }).parse(d),
  )
  .handler(async ({ data }): Promise<MediaItem[]> => {
    const rec = await tmdb<{ results?: RawItem[] }>(
      `/${data.mediaType}/${data.id}/recommendations`,
    );
    const items = rec.results?.filter((r) => r.poster_path || r.backdrop_path) ?? [];
    if (items.length > 0) {
      return items.slice(0, 18).map((r) => normalize(r, data.mediaType));
    }
    const sim = await tmdb<{ results?: RawItem[] }>(`/${data.mediaType}/${data.id}/similar`);
    return (sim.results ?? [])
      .filter((r) => r.poster_path || r.backdrop_path)
      .slice(0, 18)
      .map((r) => normalize(r, data.mediaType));
  });
