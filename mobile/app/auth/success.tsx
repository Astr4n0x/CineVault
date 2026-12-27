import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { Colors } from "@/lib/theme";

export default function SignInSuccessScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const displayName =
    (user?.user_metadata?.["full_name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Member";

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
        </View>

        <Text style={styles.title}>Sign In Successful</Text>
        <Text style={styles.subtitle}>
          Welcome back, <Text style={styles.highlight}>{displayName}</Text>!
          {user?.email ? `\nSigned in as ${user.email}.` : ""}
        </Text>

        <View style={styles.infoBox}>
          <Ionicons name="sync-outline" size={18} color={Colors.primary} />
          <Text style={styles.infoText}>
            Your Watchlist and Watch History are now synced across your devices.
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.homeBtn, pressed && { opacity: 0.85 }]}
          onPress={() => router.replace("/(tabs)")}
        >
          <Ionicons name="home" size={18} color={Colors.primaryForeground} />
          <Text style={styles.homeBtnText}>Go to Home</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.accountBtn, pressed && { opacity: 0.85 }]}
          onPress={() => router.replace("/(tabs)/account")}
        >
          <Text style={styles.accountBtnText}>View Account</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 26,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 8,
  },
  highlight: {
    color: Colors.primary,
    fontWeight: "700",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    marginTop: 20,
    width: "100%",
  },
  infoText: {
    flex: 1,
    color: Colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  homeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 48,
    width: "100%",
    marginTop: 22,
  },
  homeBtnText: {
    color: Colors.primaryForeground,
    fontSize: 15,
    fontWeight: "800",
  },
  accountBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    height: 46,
    width: "100%",
    marginTop: 10,
  },
  accountBtnText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
});
