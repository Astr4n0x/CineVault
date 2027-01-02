import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

export type WatchMediaType = "movie" | "tv" | "anime";

export interface WatchHistoryItem {
  media_key: string;
  media_id: number;
  media_type: WatchMediaType;
  title: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
  season: number | null;
  episode: number | null;
  audio: "sub" | "dub" | null;
  watched_at: string;
}

export type RecordWatchInput = Omit<WatchHistoryItem, "media_key" | "watched_at">;

const STORAGE_PREFIX = "cinevault.watchHistory.";
const GUEST_SCOPE = "guest";

function getStorageScope(userId: string | null): string {
  return userId ?? GUEST_SCOPE;
}

function getLocalHistory(scope: string): WatchHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${scope}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function setLocalHistory(scope: string, items: WatchHistoryItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${scope}`, JSON.stringify(items.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getGuestWatchHistory(): WatchHistoryItem[] {
  return getLocalHistory(GUEST_SCOPE);
}

export function clearGuestWatchHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${GUEST_SCOPE}`);
  } catch {
    // Ignore storage quota errors
  }
}

export async function uploadGuestWatchHistoryToAccount(userId: string): Promise<void> {
  const guestItems = getGuestWatchHistory();
  if (guestItems.length === 0) return;

  if (supabase) {
    const rows = guestItems.map((item) => ({
      user_id: userId,
      media_key: item.media_key,
      media_id: item.media_id,
      media_type: item.media_type,
      title: item.title,
      poster: item.poster,
      backdrop: item.backdrop,
      rating: item.rating,
      year: item.year,
      season: item.season,
      episode: item.episode,
      audio: item.audio,
      watched_at: item.watched_at,
    }));
    const { error } = await supabase
      .from("watch_history")
      .upsert(rows, { onConflict: "user_id,media_key" });
    if (error) {
      throw new Error(error.message);
    }
  }

  const existing = getLocalHistory(userId);
  const mergedMap = new Map<string, WatchHistoryItem>();
  for (const item of [...guestItems, ...existing]) {
    const prev = mergedMap.get(item.media_key);
    if (!prev || item.watched_at > prev.watched_at) {
      mergedMap.set(item.media_key, item);
    }
  }
  const merged = Array.from(mergedMap.values())
    .sort((a, b) => b.watched_at.localeCompare(a.watched_at))
    .slice(0, 20);
  setLocalHistory(userId, merged);
  clearGuestWatchHistory();
}

export function formatSeriesEpisodeTag(item: {
  media_type: WatchMediaType;
  season: number | null;
  episode: number | null;
}): string | undefined {
  if (item.media_type === "tv" && item.season != null && item.episode != null) {
    return `S${item.season} · E${item.episode}`;
  }
  if (item.media_type === "anime" && item.episode != null) {
    return `EP ${item.episode}`;
  }
  return undefined;
}

export function useWatchHistory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  const { data: items = [], isPending } = useQuery({
    queryKey: ["watch-history", userId],
    enabled: true,
    staleTime: 60_000,
    queryFn: async (): Promise<WatchHistoryItem[]> => {
      const scope = getStorageScope(userId);
      const cached = getLocalHistory(scope);
      if (!userId || !supabase) return cached;

      const { data, error } = await supabase
        .from("watch_history")
        .select(
          "media_key, media_id, media_type, title, poster, backdrop, rating, year, season, episode, audio, watched_at",
        )
        .eq("user_id", userId)
        .order("watched_at", { ascending: false })
        .limit(20);

      if (error || !data) {
        return cached;
      }

      const normalized: WatchHistoryItem[] = data.map((row) => ({
        media_key: String(row["media_key"]),
        media_id: Number(row["media_id"]),
        media_type: (row["media_type"] as WatchMediaType) ?? "movie",
        title: String(row["title"] ?? "Untitled"),
        poster: (row["poster"] as string | null) ?? null,
        backdrop: (row["backdrop"] as string | null) ?? null,
        rating: Number(row["rating"] ?? 0),
        year: String(row["year"] ?? ""),
        season: row["season"] != null ? Number(row["season"]) : null,
        episode: row["episode"] != null ? Number(row["episode"]) : null,
        audio: row["audio"] === "dub" ? "dub" : row["audio"] === "sub" ? "sub" : null,
        watched_at: String(row["watched_at"] ?? new Date().toISOString()),
      }));

      setLocalHistory(userId, normalized);
      return normalized;
    },
  });

  const recordWatch = useCallback(
    async (input: RecordWatchInput) => {
      const scope = getStorageScope(userId);
      const mediaKey = `${input.media_type}:${input.media_id}`;
      const entry: WatchHistoryItem = {
        ...input,
        media_key: mediaKey,
        watched_at: new Date().toISOString(),
      };

      const existing = getLocalHistory(scope).filter((i) => i.media_key !== mediaKey);
      const nextList = [entry, ...existing].slice(0, 20);
      setLocalHistory(scope, nextList);
      queryClient.setQueryData(["watch-history", userId], nextList);

      if (userId && supabase) {
        await supabase.from("watch_history").upsert(
          {
            user_id: userId,
            media_key: mediaKey,
            media_id: input.media_id,
            media_type: input.media_type,
            title: input.title,
            poster: input.poster,
            backdrop: input.backdrop,
            rating: input.rating,
            year: input.year,
            season: input.season,
            episode: input.episode,
            audio: input.audio,
            watched_at: entry.watched_at,
          },
          { onConflict: "user_id,media_key" },
        );
      }
    },
    [queryClient, userId],
  );

  const removeWatch = useCallback(
    async (mediaKey: string) => {
      const scope = getStorageScope(userId);
      const nextList = getLocalHistory(scope).filter((i) => i.media_key !== mediaKey);
      setLocalHistory(scope, nextList);
      queryClient.setQueryData(["watch-history", userId], nextList);

      if (userId && supabase) {
        await supabase
          .from("watch_history")
          .delete()
          .eq("user_id", userId)
          .eq("media_key", mediaKey);
      }
    },
    [queryClient, userId],
  );

  return {
    items,
    isPending: Boolean(userId) && isPending,
    isSignedIn: Boolean(userId),
    recordWatch,
    removeWatch,
  };
}
