import { useLocalSearchParams } from "expo-router";
import { CatalogBrowseScreen } from "@/components/CatalogBrowseScreen";

export default function SeriesScreen() {
  const { genre } = useLocalSearchParams<{ genre?: string }>();
  const genreNum = Number(genre);
  const initialGenreId = Number.isFinite(genreNum) && genreNum >= 1 ? Math.floor(genreNum) : undefined;
  return <CatalogBrowseScreen title="Series" mediaType="tv" initialGenreId={initialGenreId} />;
}
