import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmbedPlayer } from "@/components/EmbedPlayer";
import { PosterCard } from "@/components/PosterCard";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  buildDownloadUrl,
  getEmbedServer,
  isValidServerId,
  withAutoplayParam,
  type MediaKind,
} from "@/lib/servers";
import { Colors } from "@/lib/theme";
import {
  fetchDetail,
  fetchRecommendations,
  fetchTvSeasonEpisodes,
  fetchTvSeasons,
} from "@/lib/tmdb";
import { useWatchHistory } from "@/lib/watch-history";

export default function WatchScreen() {
  const { mediaType, id, season: sParam, episode: eParam } = useLocalSearchParams<{
    mediaType: string;
    id: string;
    season?: string;
    episode?: string;
  }>();

  const router = useRouter();
  const normalizedType: MediaKind = mediaType === "tv" ? "tv" : "movie";
  const isTV = normalizedType === "tv";
  const numericId = Number(id);

  const [serverId, setServerId] = useState(DEFAULT_SERVER_ID);
  const [season, setSeason] = useState(Math.max(1, Number(sParam) || 1));
  const [episode, setEpisode] = useState(Math.max(1, Number(eParam) || 1));
  const [blockRedirects, setBlockRedirects] = useState(true);

  const { recordWatch } = useWatchHistory();

  useEffect(() => {
    void AsyncStorage.getItem(SERVER_STORAGE_KEY).then((saved) => {
      if (saved && isValidServerId(saved)) {
        setServerId(saved);
      }
    });
  }, []);

  const { data: detail } = useQuery({
    queryKey: ["tmdb-detail", normalizedType, numericId],
    queryFn: () => fetchDetail(normalizedType, numericId),
    enabled: Number.isFinite(numericId),
  });

  const { data: seasons = [] } = useQuery({
    queryKey: ["tmdb-seasons", numericId],
    queryFn: () => fetchTvSeasons(numericId),
    enabled: isTV && Number.isFinite(numericId),
  });

  const { data: seasonEpisodes = [] } = useQuery({
    queryKey: ["tmdb-season-episodes", numericId, season],
    queryFn: () => fetchTvSeasonEpisodes(numericId, season),
    enabled: isTV && Number.isFinite(numericId),
  });

  const { data: recommendations = [] } = useQuery({
    queryKey: ["tmdb-recommendations", normalizedType, numericId],
    queryFn: () => fetchRecommendations(normalizedType, numericId),
    enabled: Number.isFinite(numericId),
  });

  useEffect(() => {
    if (!detail) return;
    void recordWatch({
      media_id: detail.id,
      media_type: normalizedType,
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.backdrop,
      rating: detail.rating,
      year: detail.year,
      season: isTV ? season : null,
      episode: isTV ? episode : null,
      audio: null,
    });
  }, [detail, episode, isTV, normalizedType, recordWatch, season]);

  const currentServer = useMemo(() => getEmbedServer(serverId), [serverId]);
  const embedUrl = useMemo(
    () =>
      withAutoplayParam(
        currentServer.buildUrl({
          mediaType: normalizedType,
          id: String(numericId),
          season,
          episode,
        }),
      ),
    [currentServer, episode, normalizedType, numericId, season],
  );

  const currentSeasonInfo = seasons.find((s) => s.number === season);
  const episodeCount = currentSeasonInfo?.episodeCount ?? 24;

  const selectServer = (nextId: string) => {
    setServerId(nextId);
    void AsyncStorage.setItem(SERVER_STORAGE_KEY, nextId);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <EmbedPlayer
        embedUrl={embedUrl}
        blockRedirects={blockRedirects}
        onToggleBlockRedirects={() => setBlockRedirects((v) => !v)}
      />

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{detail?.title ?? "Loading..."}</Text>
            {isTV && (
              <Text style={styles.subtitle}>
                Season {season} · Episode {episode}
              </Text>
            )}
          </View>
          <Pressable
            style={styles.downloadBtn}
            onPress={() =>
              void WebBrowser.openBrowserAsync(
                buildDownloadUrl({
                  mediaType: normalizedType,
                  id: String(numericId),
                  season,
                  episode,
                }),
              )
            }
          >
            <Ionicons name="download-outline" size={16} color={Colors.text} />
            <Text style={styles.downloadText}>Download</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Streaming Server</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {EMBED_SERVERS.map((srv) => {
            const active = srv.id === serverId;
            return (
              <Pressable
                key={srv.id}
                onPress={() => selectServer(srv.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{srv.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isTV && (
          <>
            <View style={styles.epHeader}>
              <Text style={styles.sectionLabel}>Season</Text>
              <View style={styles.navBtns}>
                <Pressable
                  disabled={episode <= 1}
                  onPress={() => setEpisode((e) => Math.max(1, e - 1))}
                  style={[styles.navBtn, episode <= 1 && { opacity: 0.4 }]}
                >
                  <Ionicons name="chevron-back" size={16} color={Colors.text} />
                  <Text style={styles.navBtnText}>Prev</Text>
                </Pressable>
                <Pressable
                  disabled={episode >= episodeCount}
                  onPress={() => setEpisode((e) => Math.min(episodeCount, e + 1))}
                  style={[styles.navBtn, episode >= episodeCount && { opacity: 0.4 }]}
                >
                  <Text style={styles.navBtnText}>Next</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.text} />
                </Pressable>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {(seasons.length > 0 ? seasons : [{ number: 1, name: "Season 1", episodeCount: 24 }]).map(
                (s) => {
                  const active = s.number === season;
                  return (
                    <Pressable
                      key={s.number}
                      onPress={() => {
                        setSeason(s.number);
                        setEpisode(1);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        S{s.number}
                      </Text>
                    </Pressable>
                  );
                },
              )}
            </ScrollView>

            <Text style={styles.sectionLabel}>Episodes</Text>
            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator
              style={styles.epScrollBox}
              contentContainerStyle={styles.epList}
            >
              {(seasonEpisodes.length > 0
                ? seasonEpisodes
                : Array.from({ length: episodeCount }, (_, i) => ({
                    number: i + 1,
                    name: `Episode ${i + 1}`,
                    overview: "",
                    rating: 0,
                    airDate: null,
                    runtime: null,
                    still: null,
                  }))
              ).map((ep) => {
                const active = ep.number === episode;
                const formattedDate = ep.airDate
                  ? new Date(`${ep.airDate}T00:00:00`).toLocaleDateString("en-US")
                  : null;
                return (
                  <Pressable
                    key={ep.number}
                    onPress={() => setEpisode(ep.number)}
                    style={[styles.epCard, active && styles.epCardActive]}
                  >
                    <View style={styles.epThumbWrap}>
                      {ep.still ? (
                        <Image source={{ uri: ep.still }} style={styles.epThumb} resizeMode="cover" />
                      ) : (
                        <View style={styles.epThumbFallback}>
                          <Text style={styles.epThumbFallbackText}>E{ep.number}</Text>
                        </View>
                      )}
                      {ep.runtime ? (
                        <View style={styles.runtimeBadge}>
                          <Text style={styles.runtimeText}>{ep.runtime}m</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.epMeta}>
                      <Text style={styles.epCardTitle} numberOfLines={1}>
                        {ep.number}. {ep.name}
                      </Text>
                      <View style={styles.epSubRow}>
                        {ep.rating > 0 && (
                          <View style={styles.ratingBadge}>
                            <Text style={styles.ratingText}>{ep.rating.toFixed(1)}</Text>
                          </View>
                        )}
                        {formattedDate ? (
                          <Text style={styles.airDateText}>{formattedDate}</Text>
                        ) : null}
                      </View>
                      {ep.overview ? (
                        <Text style={styles.epOverview} numberOfLines={2}>
                          {ep.overview}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}

        {recommendations.length > 0 && (
          <View style={styles.recSection}>
            <Text style={styles.recHeading}>You might also like</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={recommendations}
              keyExtractor={(item) => `${item.mediaType}-${item.id}`}
              renderItem={({ item }) => (
                <PosterCard
                  title={item.title}
                  poster={item.poster}
                  rating={item.rating}
                  year={item.year}
                  onPress={() =>
                    router.push({
                      pathname: "/watch/[mediaType]/[id]",
                      params: { mediaType: item.mediaType, id: String(item.id) },
                    })
                  }
                />
              )}
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  body: {
    padding: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  downloadText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  title: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
  },
  chip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  chipTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
  epHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  navBtns: {
    flexDirection: "row",
    gap: 8,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  navBtnText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  epScrollBox: {
    maxHeight: 420,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  epList: {
    padding: 8,
    gap: 10,
  },
  epCard: {
    flexDirection: "row",
    gap: 12,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  epCardActive: {
    borderColor: Colors.primary,
    backgroundColor: "rgba(245, 197, 24, 0.08)",
  },
  epThumbWrap: {
    width: 112,
    height: 64,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: Colors.elevated,
    position: "relative",
  },
  epThumb: {
    width: "100%",
    height: "100%",
  },
  epThumbFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  epThumbFallbackText: {
    color: Colors.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  runtimeBadge: {
    position: "absolute",
    right: 4,
    bottom: 4,
    backgroundColor: "rgba(0,0,0,0.8)",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  runtimeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  epMeta: {
    flex: 1,
    gap: 3,
  },
  epCardTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  epSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ratingBadge: {
    backgroundColor: "#8b5cf6",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  ratingText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  airDateText: {
    color: Colors.muted,
    fontSize: 11,
  },
  epOverview: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  recSection: {
    marginTop: 26,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  recHeading: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 12,
  },
});
