import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCw,
  Server,
  ShieldCheck,
  ShieldOff,
  Star,
  User,
} from "lucide-react";
import {
  getDetail,
  getRecommendations,
  getTvSeasonEpisodes,
  getTvSeasons,
} from "@/lib/tmdb.functions";
import { MediaCard } from "@/components/MediaCard";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  buildDownloadUrl,
  getEmbedServer,
  isValidServerId,
  withAutoplayParam,
  type MediaKind,
} from "@/lib/servers";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { usePlayerFullscreen } from "@/hooks/use-player-fullscreen";
import { useWatchHistory } from "@/lib/watch-history";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/watch/$mediaType/$id")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    server?: string | undefined;
    season?: number | undefined;
    episode?: number | undefined;
  } => {
    const s = Number(search["season"]);
    const e = Number(search["episode"]);
    return {
      server:
        typeof search["server"] === "string" && isValidServerId(search["server"])
          ? search["server"]
          : undefined,
      season: Number.isFinite(s) && s >= 1 ? Math.floor(s) : undefined,
      episode: Number.isFinite(e) && e >= 1 ? Math.floor(e) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Watch - CineVault" },
      { name: "description", content: "Stream this title for free via CineVault." },
    ],
  }),
  component: PlayerPage,
});

function PlayerPage() {
  const { mediaType, id } = Route.useParams();
  const search = Route.useSearch();
  return <PlayerPageContent mediaType={mediaType} id={id} search={search} />;
}

export function PlayerPageContent({
  mediaType,
  id,
  search,
}: {
  mediaType: string;
  id: string;
  search: {
    server?: string | undefined;
    season?: number | undefined;
    episode?: number | undefined;
  };
}) {
  const { server: searchServer, season: searchSeason, episode: searchEpisode } = search;
  const navigate = useNavigate();
  const normalizedMediaType: MediaKind = mediaType === "tv" ? "tv" : "movie";
  const isTV = normalizedMediaType === "tv";

  const fetchDetail = useServerFn(getDetail);
  const fetchSeasons = useServerFn(getTvSeasons);
  const fetchSeasonEpisodes = useServerFn(getTvSeasonEpisodes);
  const fetchRecommendations = useServerFn(getRecommendations);

  const { data: detail, isPending: detailPending } = useQuery({
    queryKey: ["detail", mediaType, id],
    queryFn: () => fetchDetail({ data: { mediaType: normalizedMediaType, id: Number(id) } }),
  });

  useEffect(() => {
    if (detail?.title) {
      document.title = `Watch ${detail.title} - CineVault`;
    }
  }, [detail?.title]);

  const { data: recommendations, isPending: recommendationsPending } = useQuery({
    queryKey: ["recommendations", normalizedMediaType, id],
    queryFn: () =>
      fetchRecommendations({ data: { mediaType: normalizedMediaType, id: Number(id) } }),
  });

  const { data: seasons } = useQuery({
    queryKey: ["seasons", id],
    queryFn: () => fetchSeasons({ data: { id: Number(id) } }),
    enabled: isTV,
  });

  const [serverId, setServerId] = useState<string>(searchServer ?? DEFAULT_SERVER_ID);
  const [season, setSeason] = useState(searchSeason ?? 1);
  const [episode, setEpisode] = useState(searchEpisode ?? 1);

  const { data: seasonEpisodes, isPending: episodesPending } = useQuery({
    queryKey: ["season-episodes", id, season],
    queryFn: () => fetchSeasonEpisodes({ data: { id: Number(id), season } }),
    enabled: isTV,
  });
  const { recordWatch } = useWatchHistory();
  const [reloadKey, setReloadKey] = useState(0);
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [isTheater, setIsTheater] = useState(false);
  const [blockRedirects, setBlockRedirects] = useState(true);
  const recommendationsScrollerRef = useRef<HTMLDivElement>(null);

  const scrollRecommendations = (direction: -1 | 1) => {
    const el = recommendationsScrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(320, el.clientWidth * 0.75), behavior: "smooth" });
  };

  const {
    playerWrapperRef,
    isFullscreen,
    isRotatedPseudoFullscreen,
    isPseudoFullscreen,
    toggleFullscreen,
  } = usePlayerFullscreen();

  // Sync from URL search param or hydrate preferred server from localStorage after mount.
  useEffect(() => {
    if (searchServer && isValidServerId(searchServer)) {
      setServerId(searchServer);
      return;
    }
    try {
      const saved = window.localStorage.getItem(SERVER_STORAGE_KEY);
      if (saved && isValidServerId(saved)) {
        setServerId(saved);
      }
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
  }, [searchServer]);

  const handleSelectServer = useCallback(
    (nextId: string) => {
      setServerId(nextId);
      setIsFrameLoading(true);
      try {
        window.localStorage.setItem(SERVER_STORAGE_KEY, nextId);
      } catch {
        // Ignore storage access errors.
      }
      void navigate({
        to: "/watch/$mediaType/$id",
        params: { mediaType, id },
        search: {
          server: nextId,
          season: isTV ? season : undefined,
          episode: isTV ? episode : undefined,
        },
        replace: true,
      });
    },
    [navigate, mediaType, id, isTV, season, episode],
  );

  const currentSeason = useMemo(() => seasons?.find((s) => s.number === season), [seasons, season]);

  const episodeCount = currentSeason?.episodeCount ?? 1;
  const episodes = useMemo(
    () => Array.from({ length: episodeCount }, (_, i) => i + 1),
    [episodeCount],
  );

  const activeServer = useMemo(() => getEmbedServer(serverId), [serverId]);
  const embedUrl = useMemo(
    () =>
      withAutoplayParam(
        activeServer.buildUrl({
          mediaType: normalizedMediaType,
          id,
          season,
          episode,
        }),
      ),
    [activeServer, normalizedMediaType, id, season, episode],
  );

  // Trigger loading indicator on stream change with a safety timeout so it never sticks.
  useEffect(() => {
    setIsFrameLoading(true);
    const timer = window.setTimeout(() => setIsFrameLoading(false), 4500);
    return () => window.clearTimeout(timer);
  }, [embedUrl, reloadKey]);

  useEffect(() => {
    if (!detail) return;
    void recordWatch({
      media_id: detail.id,
      media_type: normalizedMediaType,
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.backdrop,
      rating: detail.rating,
      year: detail.year,
      season: isTV ? season : null,
      episode: isTV ? episode : null,
      audio: null,
    });
  }, [detail, episode, isTV, normalizedMediaType, recordWatch, season]);

  const canGoPrevEpisode = useMemo(() => {
    if (!isTV) return false;
    if (episode > 1) return true;
    const idx = seasons?.findIndex((s) => s.number === season) ?? -1;
    return idx > 0;
  }, [isTV, episode, seasons, season]);

  const canGoNextEpisode = useMemo(() => {
    if (!isTV) return false;
    if (episode < episodeCount) return true;
    const idx = seasons?.findIndex((s) => s.number === season) ?? -1;
    return Boolean(seasons && idx >= 0 && idx < seasons.length - 1);
  }, [isTV, episode, episodeCount, seasons, season]);

  const goPrevEpisode = () => {
    if (episode > 1) {
      setEpisode((ep) => ep - 1);
      return;
    }
    if (!seasons) return;
    const idx = seasons.findIndex((s) => s.number === season);
    if (idx > 0) {
      const prevSeason = seasons[idx - 1];
      if (prevSeason) {
        setSeason(prevSeason.number);
        setEpisode(Math.max(1, prevSeason.episodeCount));
      }
    }
  };

  const goNextEpisode = () => {
    if (episode < episodeCount) {
      setEpisode((ep) => ep + 1);
      return;
    }
    if (!seasons) return;
    const idx = seasons.findIndex((s) => s.number === season);
    if (idx >= 0 && idx < seasons.length - 1) {
      const nextSeason = seasons[idx + 1];
      if (nextSeason) {
        setSeason(nextSeason.number);
        setEpisode(1);
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] overflow-x-clip px-4 py-3 sm:py-6 md:px-8 md:py-8">
      <div className="mb-3 flex items-center justify-between gap-4 sm:mb-4">
        <Link
          to="/title/$mediaType/$id"
          params={{ mediaType, id }}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to {detail?.title ?? "details"}
        </Link>
        {isTV && (
          <span className="rounded-md bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
            Season {season} · Episode {episode}
          </span>
        )}
      </div>

      <div className={cn("flex flex-col gap-6 md:gap-8", !isTheater && "lg:flex-row")}>
        {/* Main Column (Player + Server Switcher + Details) */}
        <div className="min-w-0 w-full flex-1">
          {/* Video Frame Wrapper */}
          <div
            ref={playerWrapperRef}
            className={cn(
              "relative overflow-hidden bg-black shadow-lg [&:fullscreen]:fixed [&:fullscreen]:inset-0 [&:fullscreen]:mx-0 [&:fullscreen]:h-full [&:fullscreen]:w-full [&:fullscreen]:max-w-none [&:fullscreen]:rounded-none [&:fullscreen]:ring-0 [&:-webkit-full-screen]:fixed [&:-webkit-full-screen]:inset-0 [&:-webkit-full-screen]:mx-0 [&:-webkit-full-screen]:h-full [&:-webkit-full-screen]:w-full [&:-webkit-full-screen]:max-w-none [&:-webkit-full-screen]:rounded-none [&:-webkit-full-screen]:ring-0",
              isRotatedPseudoFullscreen
                ? "fixed top-1/2 left-1/2 z-[100] h-[100dvw] w-[100dvh] -translate-x-1/2 -translate-y-1/2 rotate-90 rounded-none ring-0"
                : isPseudoFullscreen
                  ? "fixed inset-0 z-[100] h-[100dvh] w-[100dvw] rounded-none ring-0"
                  : "-mx-4 aspect-video w-[calc(100%+2rem)] rounded-none ring-0 sm:mx-auto sm:w-full sm:max-w-[calc(85dvh*16/9)] sm:rounded-xl sm:ring-1 sm:ring-border",
            )}
          >
            <iframe
              key={`${embedUrl}-${reloadKey}-${blockRedirects ? "safe" : "open"}`}
              src={embedUrl}
              className="h-full w-full border-0"
              sandbox={
                blockRedirects
                  ? "allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
                  : undefined
              }
              allowFullScreen
              allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *; accelerometer *; gyroscope *"
              title={`Watch ${detail?.title ?? "title"} (${activeServer.name})`}
              onLoad={() => setIsFrameLoading(false)}
            />

            {/* Non-blocking stream loading indicator */}
            {isFrameLoading && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 backdrop-blur-[2px] transition-opacity">
                <Loader2 className="size-8 animate-spin text-primary" />
                <span className="text-xs font-medium tracking-wide text-foreground/90">
                  Loading {activeServer.name}...
                </span>
              </div>
            )}

            {/* Exit button shown only while wrapper fullscreen is active */}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Exit fullscreen"
                className="absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-lg bg-black/75 px-3 py-1.5 text-xs font-medium text-white opacity-75 ring-1 ring-white/20 backdrop-blur-sm transition-opacity hover:opacity-100 sm:right-4 sm:top-4 sm:opacity-50"
              >
                <Minimize2 className="size-3.5" />
                Exit Fullscreen
              </button>
            )}
          </div>

          {/* Player Controls & Server Selection */}
          <div className="glass-panel mt-4 rounded-2xl p-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Server className="size-4 text-primary" />
                <span className="text-sm font-semibold">Servers</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isTV && (
                  <div className="mr-1 flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!canGoPrevEpisode}
                      onClick={goPrevEpisode}
                      title="Previous episode"
                    >
                      <ChevronLeft className="size-4" />
                      Prev
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!canGoNextEpisode}
                      onClick={goNextEpisode}
                      title="Next episode"
                    >
                      Next
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant={blockRedirects ? "default" : "outline"}
                  onClick={() => setBlockRedirects((v) => !v)}
                  title={
                    blockRedirects
                      ? "Popup & redirect ad shield is ON. Click to disable if a server won't play."
                      : "Popup & redirect ad shield is OFF. Click to block popup/redirect ads."
                  }
                  className="gap-1.5"
                >
                  {blockRedirects ? (
                    <>
                      <ShieldCheck className="size-3.5" />
                      Ad Shield
                    </>
                  ) : (
                    <>
                      <ShieldOff className="size-3.5" />
                      Shield Off
                    </>
                  )}
                </Button>

                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  title="Download via VidVault"
                >
                  <a
                    href={buildDownloadUrl({
                      mediaType: normalizedMediaType,
                      id,
                      season,
                      episode,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="size-3.5" />
                    Download
                  </a>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setReloadKey((k) => k + 1)}
                  title="Reload current server"
                  className="gap-1.5"
                >
                  <RotateCw className="size-3.5" />
                  Reload
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant={isTheater ? "default" : "outline"}
                  onClick={() => setIsTheater((v) => !v)}
                  title="Toggle theater mode"
                  className="hidden gap-1.5 lg:inline-flex"
                >
                  <Monitor className="size-3.5" />
                  Theater
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void toggleFullscreen()}
                  title="Toggle fullscreen (F)"
                  className="gap-1.5"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="size-3.5" />
                      Exit
                    </>
                  ) : (
                    <>
                      <Maximize2 className="size-3.5" />
                      Fullscreen
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div
              className="mt-3 flex flex-wrap gap-2"
              role="radiogroup"
              aria-label="Streaming servers"
            >
              {EMBED_SERVERS.map((server, idx) => {
                const isSelected = server.id === activeServer.id;
                return (
                  <button
                    key={server.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectServer(server.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-5 items-center justify-center rounded text-[11px] font-bold",
                        isSelected
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-secondary text-muted-foreground",
                      )}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-semibold">{server.name}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-xs text-muted-foreground">
              Playing on <span className="font-medium text-foreground">{activeServer.name}</span> —{" "}
              {activeServer.description}.{" "}
              {blockRedirects
                ? "Ad Shield is blocking popup & redirect ads (turn it off if a server refuses to load)."
                : "Ad Shield is off — switch it on to block popup/redirect ads."}
            </p>
          </div>

          {/* Title Metadata */}
          <div className="mt-6">
            {detailPending ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-bold md:text-3xl lg:text-4xl">{detail?.title}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1 font-medium text-primary">
                    <Star className="size-4 fill-primary" />
                    {detail?.rating?.toFixed(1)}
                  </span>
                  <span>{detail?.year}</span>
                  {detail?.runtime ? <span>{detail.runtime} min</span> : null}
                  {isTV && (
                    <span className="rounded bg-primary/20 px-2 py-0.5 font-medium text-primary">
                      S{season} E{episode}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex gap-3">
                  <Button asChild variant="secondary" className="gap-2">
                    <Link to="/title/$mediaType/$id" params={{ mediaType, id }}>
                      <Info className="size-4" />
                      More Info
                    </Link>
                  </Button>
                </div>

                <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
                  {detail?.overview}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar (Episodes for TV / Cast for Movie) */}
        <div className={cn("w-full shrink-0", !isTheater && "lg:w-[350px] xl:w-[400px]")}>
          {isTV ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-5 text-xl font-semibold">Episodes</h2>

              <div className="space-y-5">
                <div className="flex flex-col gap-2">
                  <label
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    htmlFor="season-select"
                  >
                    Season
                  </label>
                  <div className="relative">
                    <select
                      id="season-select"
                      className="w-full appearance-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      value={season}
                      onChange={(e) => {
                        setSeason(Number(e.target.value));
                        setEpisode(1);
                      }}
                    >
                      {seasons?.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.name || `Season ${s.number}`}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Episodes
                  </span>
                  <div className="max-h-[520px] space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                    {episodesPending
                      ? Array.from({ length: 5 }).map((_, i) => (
                          <Skeleton key={i} className="h-24 w-full rounded-lg" />
                        ))
                      : (seasonEpisodes && seasonEpisodes.length > 0
                          ? seasonEpisodes
                          : episodes.map((ep) => ({
                              number: ep,
                              name: `Episode ${ep}`,
                              overview: "",
                              rating: 0,
                              airDate: null,
                              runtime: null,
                              still: null,
                            }))
                        ).map((ep) => {
                          const active = ep.number === episode;
                          const formattedDate = ep.airDate
                            ? new Date(`${ep.airDate}T00:00:00`).toLocaleDateString("en-US")
                            : null;
                          return (
                            <button
                              key={ep.number}
                              type="button"
                              onClick={() => setEpisode(ep.number)}
                              className={cn(
                                "flex w-full cursor-pointer gap-3 rounded-lg border p-2.5 text-left transition-colors",
                                active
                                  ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                                  : "border-border bg-background/50 hover:border-primary/40 hover:bg-background/80",
                              )}
                            >
                              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-muted sm:w-32">
                                {ep.still ? (
                                  <img
                                    src={ep.still}
                                    alt={ep.name}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-muted-foreground">
                                    E{ep.number}
                                  </div>
                                )}
                                {ep.runtime ? (
                                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                                    {ep.runtime}m
                                  </span>
                                ) : null}
                              </div>

                              <div className="flex min-w-0 flex-1 flex-col gap-1">
                                <span className="line-clamp-1 text-sm font-semibold text-foreground">
                                  {ep.number}. {ep.name}
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  {ep.rating > 0 && (
                                    <span className="inline-flex items-center rounded-full bg-violet-500 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                                      {ep.rating.toFixed(1)}
                                    </span>
                                  )}
                                  {formattedDate && (
                                    <span className="text-[11px] text-muted-foreground tabular-nums">
                                      {formattedDate}
                                    </span>
                                  )}
                                </div>
                                {ep.overview && (
                                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                    {ep.overview}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-xl font-semibold">Top Cast</h2>
              {detailPending ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {detail?.cast?.slice(0, 6).map((c) => (
                    <div key={c.id} className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-white/10">
                        {c.photo ? (
                          <img src={c.photo} alt={c.name} className="h-full w-full object-cover" />
                        ) : (
                          <User className="size-5 text-muted-foreground opacity-50" />
                        )}
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="truncate text-sm font-semibold">{c.name}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {c.character}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* You might also like */}
      {(recommendationsPending || (recommendations && recommendations.length > 0)) && (
        <section className="group/row relative mt-12 border-t border-white/[0.06] pt-8">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-5 w-1 rounded-full bg-primary" />
            <h2 className="text-2xl tracking-wide md:text-3xl">You might also like</h2>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => scrollRecommendations(-1)}
              aria-label="Scroll You might also like left"
              className="absolute left-2 top-[38%] z-10 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/75 text-white opacity-0 shadow-xl backdrop-blur-md transition-all hover:border-primary/60 hover:bg-black group-hover/row:opacity-100 md:flex"
            >
              <ChevronLeft className="size-5" />
            </button>

            <div
              ref={recommendationsScrollerRef}
              className="no-scrollbar flex gap-4 overflow-x-auto pb-2 md:gap-5"
            >
              {recommendationsPending
                ? Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton
                      key={i}
                      className="aspect-[2/3] w-[152px] shrink-0 rounded-xl sm:w-[184px]"
                    />
                  ))
                : recommendations?.map((item) => (
                    <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />
                  ))}
            </div>

            <button
              type="button"
              onClick={() => scrollRecommendations(1)}
              aria-label="Scroll You might also like right"
              className="absolute right-2 top-[38%] z-10 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/75 text-white opacity-0 shadow-xl backdrop-blur-md transition-all hover:border-primary/60 hover:bg-black group-hover/row:opacity-100 md:flex"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
