import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter, type Href } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "@/lib/theme";
import { fetchList, type MediaType } from "@/lib/tmdb";
import { PosterCard } from "./PosterCard";

interface MediaRowProps {
  title: string;
  mediaType: MediaType;
  path: string;
  genreId?: number;
}

export function MediaRow({ title, mediaType, path, genreId }: MediaRowProps) {
  const router = useRouter();
  const { data, isPending } = useQuery({
    queryKey: ["tmdb-row", mediaType, path, genreId],
    queryFn: () => fetchList({ mediaType, path, genreId, page: 1 }),
    staleTime: 1000 * 60 * 10,
  });

  const items = data?.items ?? [];

  const handleExploreAll = () => {
    if (path.includes("popular")) {
      router.push({ pathname: "/popular", params: { type: mediaType } } as unknown as Href);
    } else if (path.includes("top_rated")) {
      router.push({ pathname: "/top-rated", params: { type: mediaType } } as unknown as Href);
    } else if (path.includes("trending")) {
      router.push({ pathname: "/trending", params: { type: mediaType } } as unknown as Href);
    } else {
      router.push({
        pathname: mediaType === "tv" ? "/(tabs)/series" : "/(tabs)/movies",
        params: genreId ? { genre: String(genreId) } : undefined,
      });
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>{title}</Text>
        <Pressable onPress={handleExploreAll} style={styles.exploreBtn}>
          <Text style={styles.exploreText}>Explore all</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
        </Pressable>
      </View>
      {isPending ? (
        <View style={styles.skeletonRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.skeletonCard} />
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          data={items}
          keyExtractor={(item) => `${item.mediaType}-${item.id}`}
          renderItem={({ item }) => (
            <PosterCard
              title={item.title}
              poster={item.poster}
              rating={item.rating}
              year={item.year}
              onPress={() =>
                router.push({
                  pathname: "/title/[mediaType]/[id]",
                  params: { mediaType: item.mediaType, id: String(item.id) },
                })
              }
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 22,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  heading: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  exploreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  exploreText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  listContent: {
    paddingHorizontal: 16,
  },
  skeletonRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
  },
  skeletonCard: {
    width: 132,
    height: 198,
    borderRadius: 12,
    backgroundColor: Colors.card,
  },
});
