import { useLocalSearchParams } from "expo-router";
import { MediaCategoryScreen } from "@/components/MediaCategoryScreen";

export default function TopRatedScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return <MediaCategoryScreen category="top-rated" initialType={type === "tv" ? "tv" : "movie"} />;
}
