import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CloudUpload } from "lucide-react";
import { useAuth } from "@/lib/auth";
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
import { Button } from "@/components/ui/button";

type PromptStep = "ask" | "warn";

export function GuestCacheSyncDialog() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<PromptStep>("ask");
  const [historyCount, setHistoryCount] = useState(0);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) {
      setOpen(false);
      return;
    }

    const guestHistory = getGuestWatchHistory();
    const guestWatchlist = getGuestWatchlist();
    if (guestHistory.length > 0 || guestWatchlist.length > 0) {
      setHistoryCount(guestHistory.length);
      setWatchlistCount(guestWatchlist.length);
      setStep("ask");
      setError(null);
      setOpen(true);
    }
  }, [loading, user]);

  if (!open || !user) return null;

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
      setOpen(false);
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
      clearGuestWatchHistory();
      clearGuestWatchlist();
      await refreshQueries();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-card p-6 shadow-2xl">
        <div
          className={`mx-auto mb-4 flex size-14 items-center justify-center rounded-full ${
            step === "warn" ? "bg-red-500/15 text-red-400" : "bg-primary/15 text-primary"
          }`}
        >
          {step === "warn" ? (
            <AlertTriangle className="size-7" />
          ) : (
            <CloudUpload className="size-7" />
          )}
        </div>

        {step === "ask" ? (
          <>
            <h2 className="text-center text-xl font-bold text-foreground">
              Save Local Data to Account?
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
              You have {historyCount} watch history item{historyCount === 1 ? "" : "s"} and{" "}
              {watchlistCount} watchlist item{watchlistCount === 1 ? "" : "s"} cached on this
              device. Would you like to store this data in your account?
            </p>

            {error && (
              <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-center text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                type="button"
                className="w-full font-semibold"
                disabled={busy}
                onClick={() => void handleUpload()}
              >
                {busy ? "Uploading..." : "Yes, Store in Account"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  setStep("warn");
                }}
              >
                No, Don&apos;t Store
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-center text-xl font-bold text-foreground">
              Local Data Will Be Wiped
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
              Warning: All locally cached watch history and watchlist data on this device will be
              permanently wiped, and only your logged-in account&apos;s data will be shown.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                type="button"
                variant="destructive"
                className="w-full font-semibold"
                disabled={busy}
                onClick={() => void handleWipe()}
              >
                {busy ? "Wiping..." : "Wipe Local Data & Continue"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => setStep("ask")}
              >
                Go Back
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
