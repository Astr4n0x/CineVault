import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "@/lib/theme";
import { fetchList, type MediaType } from "@/lib/tmdb";
import { PaginationBar } from "./PaginationBar";
import { PosterCard } from "./PosterCard";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = Math.floor((SCREEN_WIDTH - 16 * 2 - 12 * 2) / 3);

export type MediaCategoryKind = "popular" | "top-rated" | "trending";

const CATEGORY_META: Record<
  MediaCategoryKind,
  {
    title: string;
    subtitle: string;
    pathFor: (mediaType: MediaType) => string;
  }
> = {
  popular: {
    title: "Popular",
    subtitle: "What audiences are streaming most right now.",
    pathFor: (t) => (t === "tv" ? "/tv/popular" : "/movie/popular"),
  },
  "top-rated": {
    title: "Top Rated",
    subtitle: "Critically acclaimed and highest-rated titles.",
    pathFor: (t) => (t === "tv" ? "/tv/top_rated" : "/movie/top_rated"),
  },
  trending: {
    title: "Trending",
    subtitle: "This week's fastest-rising films and series.",
    pathFor: (t) => (t === "tv" ? "/trending/tv/week" : "/trending/movie/week"),
  },
};

export function MediaCategoryScreen({
  category,
  initialType = "movie",
}: {
  category: MediaCategoryKind;
  initialType?: MediaType;
}) {
  const router = useRouter();
  const listRef = useRef<FlatList>(null);
  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setMediaType(initialType);
    setPage(1);
  }, [initialType, category]);

  const meta = CATEGORY_META[category];
  const path = meta.pathFor(mediaType);

  const { data, isPending } = useQuery({
    queryKey: ["tmdb-category", category, mediaType, page],
    queryFn: () => fetchList({ mediaType, path, page, pagesPerBatch: 3 }),
    staleTime: 1000 * 60 * 5,
  });

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {meta.title}{" "}
            <Text style={styles.titleSub}>/ {mediaType === "tv" ? "Series" : "Movies"}</Text>
          </Text>
          <Text style={styles.subtitle}>{meta.subtitle}</Text>
        </View>

        <View style={styles.toggleGroup}>
          <Pressable
            onPress={() => {
              setMediaType("movie");
              setPage(1);
            }}
            style={[styles.toggleBtn, mediaType === "movie" && styles.toggleBtnActive]}
          >
            <Ionicons
              name="film"
              size={14}
              color={mediaType === "movie" ? Colors.primaryForeground : Colors.textSecondary}
            />
            <Text
              style={[styles.toggleText, mediaType === "movie" && styles.toggleTextActive]}
            >
              Movies
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMediaType("tv");
              setPage(1);
            }}
            style={[styles.toggleBtn, mediaType === "tv" && styles.toggleBtnActive]}
          >
            <Ionicons
              name="tv"
              size={14}
              color={mediaType === "tv" ? Colors.primaryForeground : Colors.textSecondary}
            />
            <Text style={[styles.toggleText, mediaType === "tv" && styles.toggleTextActive]}>
              Series
            </Text>
          </Pressable>
        </View>
      </View>

      {isPending ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={items}
          numColumns={3}
          keyExtractor={(item) => `${item.mediaType}-${item.id}`}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => (
            <View style={{ marginBottom: 16 }}>
              <PosterCard
                title={item.title}
                poster={item.poster}
                rating={item.rating}
                year={item.year}
                width={CARD_WIDTH}
                onPress={() =>
                  router.push({
                    pathname: "/title/[mediaType]/[id]",
                    params: { mediaType: item.mediaType, id: String(item.id) },
                  })
                }
              />
            </View>
          )}
          ListFooterComponent={
            <PaginationBar page={page} totalPages={totalPages} onPageChange={handlePageChange} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 12,
  },
  title: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  titleSub: {
    color: Colors.muted,
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  toggleGroup: {
    flexDirection: "row",
    alignSelf: "flex-start",
    backgroundColor: Colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    gap: 4,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
  },
  toggleText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  toggleTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  row: {
    justifyContent: "flex-start",
  },
});
