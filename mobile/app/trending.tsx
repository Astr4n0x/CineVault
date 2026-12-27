import { useLocalSearchParams } from "expo-router";
import { MediaCategoryScreen } from "@/components/MediaCategoryScreen";

export default function TrendingScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return <MediaCategoryScreen category="trending" initialType={type === "tv" ? "tv" : "movie"} />;
}
