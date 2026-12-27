import { useLocalSearchParams } from "expo-router";
import { CatalogBrowseScreen } from "@/components/CatalogBrowseScreen";

export default function MoviesScreen() {
  const { genre } = useLocalSearchParams<{ genre?: string }>();
  const genreNum = Number(genre);
  const initialGenreId = Number.isFinite(genreNum) && genreNum >= 1 ? Math.floor(genreNum) : undefined;
  return <CatalogBrowseScreen title="Movies" mediaType="movie" initialGenreId={initialGenreId} />;
}
