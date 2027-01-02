import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PosterCard } from "@/components/PosterCard";
import { useAuth } from "@/lib/auth";
import { Colors } from "@/lib/theme";
import { formatSeriesEpisodeTag, useWatchHistory } from "@/lib/watch-history";
import { useWatchlist } from "@/lib/watchlist";

export default function AccountScreen() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const { items: history, removeWatch } = useWatchHistory();
  const { items: watchlist, removeFromWatchlist } = useWatchlist();

  if (loading) {
    return (
      <SafeAreaView style={styles.center} edges={["top"]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </SafeAreaView>
    );
  }

  const renderSavedSections = (isGuest: boolean) => (
    <>
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>My Watchlist ({watchlist.length})</Text>
          {isGuest && watchlist.length > 0 && <Text style={styles.localBadge}>Saved locally</Text>}
        </View>
        {watchlist.length === 0 ? (
          <Text style={styles.emptySection}>
            Your watchlist is empty. Tap + Watchlist on any title to save it here.
          </Text>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={watchlist}
            keyExtractor={(item) => item.media_key}
            renderItem={({ item }) => (
              <PosterCard
                title={item.title}
                poster={item.poster}
                rating={item.rating}
                year={item.year}
                onRemove={() => void removeFromWatchlist(item.media_key)}
                onPress={() => {
                  if (item.media_type === "anime") {
                    router.push({ pathname: "/anime/[id]", params: { id: String(item.media_id) } });
                  } else {
                    router.push({
                      pathname: "/title/[mediaType]/[id]",
                      params: { mediaType: item.media_type, id: String(item.media_id) },
                    });
                  }
                }}
              />
            )}
          />
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Watch History ({history.length})</Text>
          {isGuest && history.length > 0 && <Text style={styles.localBadge}>Saved locally</Text>}
        </View>
        {history.length === 0 ? (
          <Text style={styles.emptySection}>
            Titles you watch will appear here so you can resume anytime.
          </Text>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={history}
            keyExtractor={(item) => item.media_key}
            renderItem={({ item }) => (
              <PosterCard
                title={item.title}
                poster={item.poster}
                rating={item.rating}
                year={item.year}
                badge={formatSeriesEpisodeTag(item)}
                onRemove={() => void removeWatch(item.media_key)}
                onPress={() => {
                  if (item.media_type === "anime") {
                    router.push({
                      pathname: "/anime/watch/[id]",
                      params: {
                        id: String(item.media_id),
                        ep: String(item.episode ?? 1),
                        audio: item.audio ?? "sub",
                      },
                    });
                  } else {
                    router.push({
                      pathname: "/watch/[mediaType]/[id]",
                      params: {
                        mediaType: item.media_type,
                        id: String(item.media_id),
                        season: item.media_type === "tv" ? String(item.season ?? 1) : undefined,
                        episode: item.media_type === "tv" ? String(item.episode ?? 1) : undefined,
                      },
                    });
                  }
                }}
              />
            )}
          />
        )}
      </View>
    </>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.profileScroll}>
          <View style={styles.profileCard}>
            <View style={styles.profileLeft}>
              <View style={styles.avatarCircleSmall}>
                <Ionicons name="person" size={22} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.profileName}>
                  Guest Account
                </Text>
                <Text numberOfLines={1} style={styles.profileEmail}>
                  Sign in to sync across devices
                </Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [styles.signInBtn, pressed && { opacity: 0.85 }]}
              onPress={() => router.push("/auth" as Href)}
            >
              <Ionicons name="log-in-outline" size={16} color={Colors.primaryForeground} />
              <Text style={styles.signInBtnText}>Sign In / Sign Up</Text>
            </Pressable>
          </View>

          {renderSavedSections(true)}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const displayName =
    (user.user_metadata?.["full_name"] as string | undefined) ||
    user.email?.split("@")[0] ||
    "CineVault Member";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.profileScroll}>
        <View style={styles.profileCard}>
          <View style={styles.profileLeft}>
            <View style={styles.avatarCircleSmall}>
              <Ionicons name="person" size={22} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.profileName}>
                {displayName}
              </Text>
              <Text numberOfLines={1} style={styles.profileEmail}>
                {user.email}
              </Text>
            </View>
          </View>
          <Pressable style={styles.signOutBtn} onPress={() => void signOut()}>
            <Ionicons name="log-out-outline" size={18} color={Colors.text} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>

        {renderSavedSections(false)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
  },
  authCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(234, 179, 8, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  authTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  authSubtitle: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 19,
  },
  warnBox: {
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  warnText: {
    color: "#fde68a",
    fontSize: 12,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    height: 48,
  },
  googleBtnText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    color: Colors.muted,
    fontSize: 11,
    fontWeight: "700",
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    color: Colors.text,
    fontSize: 15,
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.14)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 13,
  },
  noticeBox: {
    backgroundColor: "rgba(34, 197, 94, 0.14)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: {
    color: "#86efac",
    fontSize: 13,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnText: {
    color: Colors.primaryForeground,
    fontSize: 15,
    fontWeight: "800",
  },
  switchModeBtn: {
    marginTop: 16,
    alignItems: "center",
  },
  switchModeText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  profileScroll: {
    padding: 16,
    paddingBottom: 36,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  profileLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircleSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(234, 179, 8, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  profileEmail: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  signOutText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  signInBtnText: {
    color: Colors.primaryForeground,
    fontSize: 13,
    fontWeight: "700",
  },
  section: {
    marginTop: 26,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  localBadge: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "700",
    backgroundColor: "rgba(234, 179, 8, 0.14)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  emptySection: {
    color: Colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
