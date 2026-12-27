import { useLocalSearchParams } from "expo-router";
import { MediaCategoryScreen } from "@/components/MediaCategoryScreen";

export default function PopularScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return <MediaCategoryScreen category="popular" initialType={type === "tv" ? "tv" : "movie"} />;
}
