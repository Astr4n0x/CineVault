import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { Colors } from "@/lib/theme";
import {
  clearGuestWatchHistory,
  getGuestWatchHistory,
  uploadGuestWatchHistoryToAccount,
} from "@/lib/watch-history";
import {
  clearGuestWatchlist,
  getGuestWatchlist,
  uploadGuestWatchlistToAccount,
} from "@/lib/watchlist";

type PromptStep = "ask" | "warn";

export function GuestCacheSyncModal() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();

  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<PromptStep>("ask");
  const [historyCount, setHistoryCount] = useState(0);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) {
      setVisible(false);
      return;
    }

    let cancelled = false;
    void Promise.all([getGuestWatchHistory(), getGuestWatchlist()]).then(([h, w]) => {
      if (cancelled) return;
      if (h.length > 0 || w.length > 0) {
        setHistoryCount(h.length);
        setWatchlistCount(w.length);
        setStep("ask");
        setError(null);
        setVisible(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loading, user]);

  if (!visible || !user) return null;

  const refreshQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["watch-history", user.id] }),
      queryClient.invalidateQueries({ queryKey: ["watchlist", user.id] }),
      queryClient.invalidateQueries({ queryKey: ["watch-history", null] }),
      queryClient.invalidateQueries({ queryKey: ["watchlist", null] }),
    ]);
  };

  const handleUpload = async () => {
    setBusy(true);
    setError(null);
    try {
      await Promise.all([
        uploadGuestWatchHistoryToAccount(user.id),
        uploadGuestWatchlistToAccount(user.id),
      ]);
      await refreshQueries();
      setVisible(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload cached data.");
    } finally {
      setBusy(false);
    }
  };

  const handleWipe = async () => {
    setBusy(true);
    setError(null);
    try {
      await Promise.all([clearGuestWatchHistory(), clearGuestWatchlist()]);
      await refreshQueries();
      setVisible(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.iconCircle, step === "warn" && styles.warnIconCircle]}>
            <Ionicons
              name={step === "warn" ? "warning" : "cloud-upload"}
              size={28}
              color={step === "warn" ? "#f87171" : Colors.primary}
            />
          </View>

          {step === "ask" ? (
            <>
              <Text style={styles.title}>Save Local Data to Account?</Text>
              <Text style={styles.body}>
                You have {historyCount} watch history item{historyCount === 1 ? "" : "s"} and{" "}
                {watchlistCount} watchlist item{watchlistCount === 1 ? "" : "s"} saved on this
                device. Would you like to store this data in your account?
              </Text>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
                onPress={() => void handleUpload()}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color={Colors.primaryForeground} />
                ) : (
                  <Text style={styles.primaryBtnText}>Yes, Store in Account</Text>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.85 }]}
                onPress={() => {
                  setError(null);
                  setStep("warn");
                }}
                disabled={busy}
              >
                <Text style={styles.secondaryBtnText}>No, Don&apos;t Store</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>Local Data Will Be Wiped</Text>
              <Text style={styles.body}>
                Warning: All locally cached watch history and watchlist data on this device will be
                permanently wiped, and only your logged-in account&apos;s data will be shown.
              </Text>

              <Pressable
                style={({ pressed }) => [styles.dangerBtn, pressed && { opacity: 0.85 }]}
                onPress={() => void handleWipe()}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.dangerBtnText}>Wipe Local Data &amp; Continue</Text>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.85 }]}
                onPress={() => setStep("ask")}
                disabled={busy}
              >
                <Text style={styles.secondaryBtnText}>Go Back</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(234, 179, 8, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  warnIconCircle: {
    backgroundColor: "rgba(239, 68, 68, 0.14)",
  },
  title: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 10,
  },
  body: {
    color: Colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 18,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginBottom: 10,
  },
  primaryBtnText: {
    color: Colors.primaryForeground,
    fontSize: 15,
    fontWeight: "700",
  },
  dangerBtn: {
    backgroundColor: "#dc2626",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginBottom: 10,
  },
  dangerBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryBtn: {
    backgroundColor: Colors.elevated,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryBtnText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
});
