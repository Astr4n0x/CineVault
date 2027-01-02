import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import type { WatchMediaType } from "./watch-history";

export interface WatchlistItem {
  media_key: string;
  media_id: number;
  media_type: WatchMediaType;
  title: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
  added_at: string;
}

export type WatchlistInput = Omit<WatchlistItem, "media_key" | "added_at">;

const STORAGE_PREFIX = "cinevault.watchlist.";
const GUEST_SCOPE = "guest";

function getStorageScope(userId: string | null): string {
  return userId ?? GUEST_SCOPE;
}

function getLocalWatchlist(scope: string): WatchlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${scope}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchlistItem[]) : [];
  } catch {
    return [];
  }
}

function setLocalWatchlist(scope: string, items: WatchlistItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${scope}`, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getGuestWatchlist(): WatchlistItem[] {
  return getLocalWatchlist(GUEST_SCOPE);
}

export function clearGuestWatchlist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${GUEST_SCOPE}`);
  } catch {
    // Ignore storage quota errors
  }
}

export async function uploadGuestWatchlistToAccount(userId: string): Promise<void> {
  const guestItems = getGuestWatchlist();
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
      added_at: item.added_at,
    }));
    const { error } = await supabase
      .from("watchlist")
      .upsert(rows, { onConflict: "user_id,media_key" });
    if (error) {
      throw new Error(error.message);
    }
  }

  const existing = getLocalWatchlist(userId);
  const mergedMap = new Map<string, WatchlistItem>();
  for (const item of [...guestItems, ...existing]) {
    const prev = mergedMap.get(item.media_key);
    if (!prev || item.added_at > prev.added_at) {
      mergedMap.set(item.media_key, item);
    }
  }
  const merged = Array.from(mergedMap.values())
    .sort((a, b) => b.added_at.localeCompare(a.added_at))
    .slice(0, 50);
  setLocalWatchlist(userId, merged);
  clearGuestWatchlist();
}

export function useWatchlist() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  const { data: items = [], isPending } = useQuery({
    queryKey: ["watchlist", userId],
    enabled: true,
    staleTime: 60_000,
    queryFn: async (): Promise<WatchlistItem[]> => {
      const scope = getStorageScope(userId);
      const cached = getLocalWatchlist(scope);
      if (!userId || !supabase) return cached;

      const { data, error } = await supabase
        .from("watchlist")
        .select("media_key, media_id, media_type, title, poster, backdrop, rating, year, added_at")
        .eq("user_id", userId)
        .order("added_at", { ascending: false })
        .limit(50);

      if (error || !data) {
        return cached;
      }

      const normalized: WatchlistItem[] = data.map((row) => ({
        media_key: String(row["media_key"]),
        media_id: Number(row["media_id"]),
        media_type: (row["media_type"] as WatchMediaType) ?? "movie",
        title: String(row["title"] ?? "Untitled"),
        poster: (row["poster"] as string | null) ?? null,
        backdrop: (row["backdrop"] as string | null) ?? null,
        rating: Number(row["rating"] ?? 0),
        year: String(row["year"] ?? ""),
        added_at: String(row["added_at"] ?? new Date().toISOString()),
      }));

      setLocalWatchlist(userId, normalized);
      return normalized;
    },
  });

  const isInWatchlist = useCallback(
    (mediaType: WatchMediaType, mediaId: number) => {
      const key = `${mediaType}:${mediaId}`;
      return items.some((i) => i.media_key === key);
    },
    [items],
  );

  const removeFromWatchlist = useCallback(
    async (mediaKey: string) => {
      const scope = getStorageScope(userId);
      const nextList = getLocalWatchlist(scope).filter((i) => i.media_key !== mediaKey);
      setLocalWatchlist(scope, nextList);
      queryClient.setQueryData(["watchlist", userId], nextList);

      if (userId && supabase) {
        await supabase.from("watchlist").delete().eq("user_id", userId).eq("media_key", mediaKey);
      }
    },
    [queryClient, userId],
  );

  const toggleWatchlist = useCallback(
    async (input: WatchlistInput): Promise<boolean> => {
      const scope = getStorageScope(userId);
      const mediaKey = `${input.media_type}:${input.media_id}`;
      const exists = items.some((i) => i.media_key === mediaKey);

      if (exists) {
        await removeFromWatchlist(mediaKey);
        return false;
      }

      const entry: WatchlistItem = {
        ...input,
        media_key: mediaKey,
        added_at: new Date().toISOString(),
      };

      const nextList = [entry, ...getLocalWatchlist(scope).filter((i) => i.media_key !== mediaKey)];
      setLocalWatchlist(scope, nextList);
      queryClient.setQueryData(["watchlist", userId], nextList);

      if (userId && supabase) {
        await supabase.from("watchlist").upsert(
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
            added_at: entry.added_at,
          },
          { onConflict: "user_id,media_key" },
        );
      }

      return true;
    },
    [items, queryClient, removeFromWatchlist, userId],
  );

  return {
    items,
    isPending: Boolean(userId) && isPending,
    isSignedIn: Boolean(userId),
    isInWatchlist,
    toggleWatchlist,
    removeFromWatchlist,
  };
}
