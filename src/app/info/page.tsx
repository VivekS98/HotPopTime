"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import MovieList from "@/components/MovieList";
import PersonCard from "@/components/PersonCard";
import Loading from "@/components/Loading";
import TrailerModal, { VideoItem } from "@/components/TrailerModal";
import LightboxModal from "@/components/LightboxModal";
import { fetchDetails, fetchTvSeason, TMDB_IMG } from "@/utils/api";
import { WATCH_REGIONS } from "@/utils/filters";
import { getWatchProviderUrl } from "@/utils/watchProviders";
import { isInWatchlist, LibraryKey, toggleWatchlist } from "@/utils/watchlist";

function formatMoney(amount?: number) {
  if (!amount || amount <= 0) return null;
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  return `$${amount.toLocaleString()}`;
}

function formatRuntime(mins?: number) {
  if (!mins || mins <= 0) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function extractCertification(data: any, isTV: boolean): string | null {
  if (isTV) {
    const list = data?.content_ratings?.results || [];
    const us = list.find((r: any) => r.iso_3166_1 === "US");
    return us?.rating || list[0]?.rating || null;
  }
  const list = data?.release_dates?.results || [];
  const us = list.find((r: any) => r.iso_3166_1 === "US") || list[0];
  const cert = us?.release_dates?.find((d: any) => d.certification)?.certification;
  return cert || null;
}

export default function InfoPage() {
  const params = useSearchParams();
  const id = params.get("id") || "0";
  const type = params.get("type") === "tv" ? "tv" : "movie";
  const isTV = type === "tv";

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Library states
  const [inWatchlist, setInWatchlist] = useState(false);
  const [inFavorites, setInFavorites] = useState(false);
  const [inWatched, setInWatched] = useState(false);
  const [copied, setCopied] = useState(false);

  // Interactive sections
  const [watchRegion, setWatchRegion] = useState("US");
  const [creditsTab, setCreditsTab] = useState<"cast" | "crew">("cast");
  const [showAllCredits, setShowAllCredits] = useState(false);
  const [mediaTab, setMediaTab] = useState<"videos" | "backdrops" | "posters">("videos");
  const [relatedTab, setRelatedTab] = useState<"recommendations" | "similar">("recommendations");
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});

  // TV Season state
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seasonCache, setSeasonCache] = useState<Record<number, any>>({});
  const [loadingSeason, setLoadingSeason] = useState(false);

  // Modals
  const [activeVideoKey, setActiveVideoKey] = useState<string | null>(null);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Fetch everything via single append_to_response request
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    setShowAllCredits(false);
    setCreditsTab("cast");
    setSeasonCache({});
    setExpandedReviews({});
    window.scrollTo({ top: 0, behavior: "smooth" });

    fetchDetails(type, id)
      .then((res) => {
        if (cancelled) return;
        if (!res || !res.id) {
          setError("Title not found.");
          return;
        }
        setData(res);
        document.title = `${res.title || res.name} — HotPopTime`;
        if (type === "tv" && res.seasons?.length) {
          const firstRegular =
            res.seasons.find((s: any) => s.season_number >= 1) || res.seasons[0];
          setSelectedSeason(firstRegular.season_number);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          setError("Could not load details right now. Try refreshing.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [type, id]);

  // Fetch selected TV season episodes
  useEffect(() => {
    if (!isTV || !data?.id) return;
    if (seasonCache[selectedSeason]) return;
    let cancelled = false;
    setLoadingSeason(true);
    fetchTvSeason(String(data.id), selectedSeason)
      .then((res) => {
        if (!cancelled) {
          setSeasonCache((prev) => ({ ...prev, [selectedSeason]: res }));
        }
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoadingSeason(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isTV, data?.id, selectedSeason, seasonCache]);

  // Sync library badges
  useEffect(() => {
    if (!data?.id) return;
    const sync = () => {
      setInWatchlist(isInWatchlist(data.id, type, "watchlist"));
      setInFavorites(isInWatchlist(data.id, type, "favorites"));
      setInWatched(isInWatchlist(data.id, type, "watched"));
    };
    sync();
    window.addEventListener("hotpop_update_all", sync);
    return () => window.removeEventListener("hotpop_update_all", sync);
  }, [data?.id, type]);

  const handleToggle = (key: LibraryKey) => {
    if (!data?.id) return;
    const next = toggleWatchlist(
      {
        id: data.id,
        title: data.title || data.name,
        poster_path: data.poster_path,
        type,
        vote_average: data.vote_average,
        release_date: data.release_date || data.first_air_date,
      },
      key
    );
    if (key === "watchlist") setInWatchlist(next);
    if (key === "favorites") setInFavorites(next);
    if (key === "watched") setInWatched(next);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored silently
    }
  };

  const videos: VideoItem[] = useMemo(() => {
    const raw = data?.videos?.results || [];
    return raw
      .filter((v: any) => v.site === "YouTube")
      .sort((a: any, b: any) => {
        const score = (v: any) =>
          (v.type === "Trailer" ? 4 : v.type === "Teaser" ? 3 : 1) +
          (v.official ? 2 : 0);
        return score(b) - score(a);
      });
  }, [data?.videos?.results]);

  const officialTrailer = videos[0] || null;
  const cast: any[] = useMemo(() => data?.credits?.cast || [], [data?.credits?.cast]);
  const crew: any[] = useMemo(() => data?.credits?.crew || [], [data?.credits?.crew]);

  // Key creators / directors / writers for header credits
  const keyPeople = useMemo(() => {
    const items: { id: number; name: string; role: string }[] = [];
    const seen = new Set<string>();
    if (isTV && data?.created_by?.length) {
      for (const c of data.created_by) {
        const k = `${c.id}-Creator`;
        if (!seen.has(k)) {
          seen.add(k);
          items.push({ id: c.id, name: c.name, role: "Creator" });
        }
      }
    }
    const importantJobs = ["Director", "Screenplay", "Writer", "Story", "Original Music Composer"];
    for (const member of crew) {
      if (importantJobs.includes(member.job)) {
        const k = `${member.id}-${member.job}`;
        if (!seen.has(k) && items.length < 6) {
          seen.add(k);
          items.push({ id: member.id, name: member.name, role: member.job });
        }
      }
    }
    return items;
  }, [crew, data?.created_by, isTV]);

  // Grouped crew by department
  const groupedCrew = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const c of crew) {
      const dept = c.department || "Other";
      if (!map[dept]) map[dept] = [];
      map[dept].push(c);
    }
    return Object.entries(map).sort((a, b) => b[1].length - a[1].length);
  }, [crew]);

  const keywords: any[] = useMemo(
    () => data?.keywords?.keywords || data?.keywords?.results || [],
    [data?.keywords]
  );

  const backdrops: any[] = useMemo(
    () => (data?.images?.backdrops || []).slice(0, 16),
    [data?.images?.backdrops]
  );
  const posters: any[] = useMemo(
    () => (data?.images?.posters || []).slice(0, 16),
    [data?.images?.posters]
  );
  const reviews: any[] = useMemo(
    () => (data?.reviews?.results || []).slice(0, 6),
    [data?.reviews?.results]
  );

  const recommendations = data?.recommendations?.results || [];
  const similar = data?.similar?.results || [];
  const activeRelated =
    relatedTab === "recommendations" && recommendations.length > 0
      ? recommendations
      : similar.length > 0
      ? similar
      : recommendations;

  const watchProvidersByRegion = data?.["watch/providers"]?.results || {};
  const providerData = watchProvidersByRegion[watchRegion];

  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 pt-24">
        <h1 className="font-outfit font-bold text-2xl text-white mb-2">{error}</h1>
        <p className="text-white/50 text-sm mb-6">
          Check the link or explore trending titles instead.
        </p>
        <Link href="/" className="btn-gold px-6 py-2.5 text-sm">
          Back to Home
        </Link>
      </div>
    );
  }

  if (!data?.id) return <Loading />;

  const title = data.title || data.name;
  const date = data.release_date || data.first_air_date;
  const year = date ? new Date(date).getFullYear() : null;
  const rating = data.vote_average;
  const certification = extractCertification(data, isTV);
  const runtimeStr = formatRuntime(
    data.runtime || (Array.isArray(data.episode_run_time) ? data.episode_run_time[0] : undefined)
  );
  const budgetStr = formatMoney(data.budget);
  const revenueStr = formatMoney(data.revenue);
  const roi =
    data.budget > 0 && data.revenue > 0
      ? (data.revenue / data.budget).toFixed(1)
      : null;

  const backdropUrl = TMDB_IMG.backdrop(data.backdrop_path, "original");
  const posterUrl = TMDB_IMG.poster(data.poster_path, "w500");
  const imdbId = data.external_ids?.imdb_id || data.imdb_id;
  const currentSeasonData = seasonCache[selectedSeason];

  return (
    <div className="min-h-screen pb-16">
      {/* ══════════════════════════════════════
          BACKDROP CANVAS
      ══════════════════════════════════════ */}
      <div className="relative w-full h-[54vh] min-h-[380px] max-h-[560px] overflow-hidden">
        {backdropUrl ? (
          <Image
            src={backdropUrl}
            alt={title}
            fill
            priority
            sizes="100vw"
            className="object-cover object-top"
          />
        ) : (
          <div className="absolute inset-0 bg-bg-secondary" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, #08091a 0%, rgba(8,9,26,0.72) 48%, rgba(8,9,26,0.35) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,9,26,0.65) 0%, transparent 35%, rgba(8,9,26,0.75) 75%, #08091a 100%)",
          }}
        />
      </div>

      {/* ══════════════════════════════════════
          HERO DETAILS GRID
      ══════════════════════════════════════ */}
      <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 -mt-56 sm:-mt-64 relative z-10">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-stretch md:items-start">
          {/* Left column: Poster + Rating + Library actions */}
          <div className="w-full md:w-[250px] lg:w-[270px] flex-shrink-0">
            <div className="relative aspect-[2/3] w-[170px] min-[400px]:w-[200px] sm:w-[230px] md:w-full mx-auto rounded-3xl overflow-hidden poster-glow bg-bg-card">
              {posterUrl ? (
                <Image
                  src={posterUrl}
                  alt={title}
                  fill
                  priority
                  sizes="270px"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-white/20">
                  <svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2z" />
                  </svg>
                </div>
              )}
            </div>

            {/* Score summary */}
            {rating > 0 && (
              <div className="mt-4 p-3.5 rounded-2xl glass flex items-center justify-between max-w-sm mx-auto md:max-w-none">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-gold/15 border border-gold/35 flex items-center justify-center">
                    <svg className="w-5 h-5 text-gold" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-outfit font-black text-xl text-gold tabular-nums">
                        {rating.toFixed(1)}
                      </span>
                      <span className="text-xs text-white/40">/ 10</span>
                    </div>
                    <p className="text-[11px] text-white/45 tabular-nums">
                      {data.vote_count?.toLocaleString()} votes
                    </p>
                  </div>
                </div>
                {imdbId && (
                  <a
                    href={`https://www.imdb.com/title/${imdbId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg text-xs font-black bg-gold text-bg-primary hover:brightness-110 transition-all"
                  >
                    IMDb
                  </a>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-3 grid grid-cols-1 gap-2 max-w-sm mx-auto md:max-w-none">
              <button
                id="details-watchlist-btn"
                type="button"
                onClick={() => handleToggle("watchlist")}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  inWatchlist
                    ? "bg-blue-gradient text-white shadow-blue-sm"
                    : "bg-bg-card border border-accent-blue/25 text-white/85 hover:border-accent-blue/60 hover:bg-accent-blue/15"
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {inWatchlist ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 4v16m8-8H4" />
                  )}
                </svg>
                {inWatchlist ? "In Watchlist" : "Add to Watchlist"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="details-favorite-btn"
                  type="button"
                  onClick={() => handleToggle("favorites")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    inFavorites
                      ? "bg-gold-gradient text-bg-primary shadow-gold-sm"
                      : "bg-bg-card border border-white/10 text-white/75 hover:border-gold/40 hover:text-gold"
                  }`}
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill={inFavorites ? "currentColor" : "none"}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {inFavorites ? "Favorited" : "Favorite"}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggle("watched")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    inWatched
                      ? "bg-indigo-500 text-white"
                      : "bg-bg-card border border-white/10 text-white/75 hover:border-indigo-400/50 hover:text-indigo-300"
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {inWatched ? "Watched" : "Mark Seen"}
                </button>
              </div>
            </div>
          </div>

          {/* Right column: Title, Metadata, Overview, Key Crew, Facts */}
          <div className="flex-1 min-w-0 slide-up">
            {/* Meta pills */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                style={{
                  background: isTV ? "rgba(59,130,246,0.16)" : "rgba(245,197,24,0.14)",
                  border: isTV
                    ? "1px solid rgba(59,130,246,0.38)"
                    : "1px solid rgba(245,197,24,0.38)",
                  color: isTV ? "#93c5fd" : "#f5c518",
                }}
              >
                {isTV ? "TV Series" : "Feature Film"}
              </span>

              {certification && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold text-white/85 border border-white/25 bg-white/5">
                  {certification}
                </span>
              )}

              {year && (
                <span className="text-sm font-semibold text-white/70 tabular-nums">
                  {year}
                </span>
              )}

              {runtimeStr && (
                <span className="text-sm text-white/55 tabular-nums">
                  {runtimeStr}{isTV ? " / ep" : ""}
                </span>
              )}

              {data.number_of_seasons && (
                <span className="text-sm text-white/55 tabular-nums">
                  {data.number_of_seasons} Season{data.number_of_seasons !== 1 ? "s" : ""}
                  {data.number_of_episodes ? ` (${data.number_of_episodes} eps)` : ""}
                </span>
              )}

              {data.status && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                  style={{
                    background:
                      data.status === "Released" || data.status === "Ended"
                        ? "rgba(34,197,94,0.14)"
                        : "rgba(59,130,246,0.14)",
                    border:
                      data.status === "Released" || data.status === "Ended"
                        ? "1px solid rgba(34,197,94,0.3)"
                        : "1px solid rgba(59,130,246,0.3)",
                    color:
                      data.status === "Released" || data.status === "Ended"
                        ? "#86efac"
                        : "#93c5fd",
                  }}
                >
                  {data.status}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="font-outfit font-black text-[1.75rem] min-[400px]:text-3xl sm:text-5xl text-white leading-[1.08] tracking-tight mb-2 break-words">
              {title}
            </h1>

            {data.tagline && (
              <p className="italic text-accent-bright/80 text-base mb-5">
                &ldquo;{data.tagline}&rdquo;
              </p>
            )}

            {/* Primary CTA bar */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              {officialTrailer && (
                <button
                  id="details-trailer-btn"
                  type="button"
                  onClick={() => setActiveVideoKey(officialTrailer.key)}
                  className="btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Watch Trailer
                </button>
              )}

              {data.homepage && (
                <a
                  href={data.homepage}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
                >
                  Official Site
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              )}

              <button
                type="button"
                onClick={handleShare}
                className="btn-ghost inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                {copied ? "Link Copied!" : "Share"}
              </button>
            </div>

            {/* Clickable Genres */}
            {data.genres?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {data.genres.map((g: any) => (
                  <Link
                    key={g.id}
                    href={`/discover?type=${type}&genre=${g.id}`}
                    className="genre-tag"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Overview */}
            {data.overview && (
              <div className="mb-7 max-w-3xl">
                <h2 className="font-outfit font-bold text-sm text-accent-bright mb-2">
                  Synopsis
                </h2>
                <p className="text-white/75 text-base leading-relaxed">
                  {data.overview}
                </p>
              </div>
            )}

            {/* Clickable Key Crew (Directors / Writers / Creators) */}
            {keyPeople.length > 0 && (
              <div className="mb-7">
                <h2 className="font-outfit font-bold text-sm text-accent-bright mb-3">
                  Key Creative Team
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-3xl">
                  {keyPeople.map((person, idx) => (
                    <Link
                      key={`${person.id}-${person.role}-${idx}`}
                      href={`/person?id=${person.id}`}
                      className="p-3 rounded-xl bg-bg-card/70 border border-accent-blue/15 hover:border-gold/45 hover:bg-bg-elevated transition-all group"
                    >
                      <p className="text-sm font-bold text-white group-hover:text-gold transition-colors truncate">
                        {person.name}
                      </p>
                      <p className="text-xs text-white/45 mt-0.5">{person.role}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Facts & Box Office Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 p-5 rounded-2xl glass max-w-3xl">
              {date && (
                <div>
                  <p className="text-xs text-accent-bright/80 font-semibold">Release Date</p>
                  <p className="text-sm font-semibold text-white mt-0.5 tabular-nums">{date}</p>
                </div>
              )}
              {data.spoken_languages?.length > 0 && (
                <div>
                  <p className="text-xs text-accent-bright/80 font-semibold">Language</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {data.spoken_languages
                      .slice(0, 3)
                      .map((l: any) => l.english_name)
                      .join(", ")}
                  </p>
                </div>
              )}
              {budgetStr && (
                <div>
                  <p className="text-xs text-accent-bright/80 font-semibold">Budget</p>
                  <p className="text-sm font-semibold text-white mt-0.5 tabular-nums">{budgetStr}</p>
                </div>
              )}
              {revenueStr && (
                <div>
                  <p className="text-xs text-accent-bright/80 font-semibold">Box Office</p>
                  <p className="text-sm font-semibold text-white mt-0.5 tabular-nums flex items-center gap-1.5">
                    {revenueStr}
                    {roi && Number(roi) >= 1 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {roi}x
                      </span>
                    )}
                  </p>
                </div>
              )}
              {data.origin_country?.length > 0 && (
                <div>
                  <p className="text-xs text-accent-bright/80 font-semibold">Country</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {data.origin_country.join(", ")}
                  </p>
                </div>
              )}
              {data.original_title && data.original_title !== title && (
                <div className="col-span-2">
                  <p className="text-xs text-accent-bright/80 font-semibold">Original Title</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{data.original_title}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════
            WHERE TO WATCH (STREAMING PROVIDERS)
        ══════════════════════════════════════ */}
        {Object.keys(watchProvidersByRegion).length > 0 && (
          <section className="mt-14">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                  Where to Watch
                </h2>
                <div className="section-line w-28 mt-1.5" />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="region-select" className="text-xs text-white/50 font-medium">
                  Region
                </label>
                <select
                  id="region-select"
                  value={watchRegion}
                  onChange={(e) => setWatchRegion(e.target.value)}
                  className="bg-bg-card border border-accent-blue/25 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-gold"
                >
                  {WATCH_REGIONS.map((r) => (
                    <option key={r.code} value={r.code} className="bg-bg-secondary">
                      {r.label} ({r.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {providerData &&
            (providerData.flatrate?.length ||
              providerData.rent?.length ||
              providerData.buy?.length ||
              providerData.free?.length ||
              providerData.ads?.length) ? (
              <div className="glass-card p-5 sm:p-6 space-y-5">
                {[
                  { key: "flatrate", label: "Stream" },
                  { key: "free", label: "Free" },
                  { key: "ads", label: "Free with Ads" },
                  { key: "rent", label: "Rent" },
                  { key: "buy", label: "Buy" },
                ].map(({ key, label }) => {
                  const list = providerData[key];
                  if (!list?.length) return null;
                  return (
                    <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <span className="text-xs font-bold text-accent-bright w-28 flex-shrink-0">
                        {label}
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        {list.map((p: any) => {
                          const watchUrl = getWatchProviderUrl(
                            p.provider_name,
                            title,
                            providerData.link
                          );
                          return (
                            <a
                              key={p.provider_id}
                              href={watchUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open ${title} on ${p.provider_name}`}
                              className="group flex items-center gap-2 px-3 py-1.5 rounded-xl bg-bg-elevated border border-white/10 hover:border-gold/55 hover:bg-accent-blue/15 hover:-translate-y-0.5 transition-all"
                            >
                              {p.logo_path && (
                                <Image
                                  src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                                  alt={p.provider_name}
                                  width={24}
                                  height={24}
                                  className="rounded-md"
                                />
                              )}
                              <span className="text-xs font-semibold text-white/90 group-hover:text-gold transition-colors">
                                {p.provider_name}
                              </span>
                              <svg
                                className="w-3 h-3 text-white/35 group-hover:text-gold transition-colors"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                />
                              </svg>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {providerData.link && (
                  <p className="text-xs text-white/40 pt-1">
                    Availability powered by JustWatch via{" "}
                    <a
                      href={providerData.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent-bright hover:underline"
                    >
                      TMDB Watch Page
                    </a>
                  </p>
                )}
              </div>
            ) : (
              <div className="glass-card p-5 text-sm text-white/50">
                No streaming or rental listings reported for {watchRegion}. Try switching regions above.
              </div>
            )}
          </section>
        )}

        {/* ══════════════════════════════════════
            FRANCHISE / COLLECTION BANNER
        ══════════════════════════════════════ */}
        {data.belongs_to_collection && (
          <section className="mt-14">
            <Link
              href={`/collection?id=${data.belongs_to_collection.id}`}
              className="group relative block rounded-3xl overflow-hidden border border-gold/25 hover:border-gold/60 transition-all min-h-[190px]"
            >
              {data.belongs_to_collection.backdrop_path && (
                <Image
                  src={TMDB_IMG.backdrop(data.belongs_to_collection.backdrop_path, "w1280")!}
                  alt={data.belongs_to_collection.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="100vw"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(95deg, rgba(8,9,26,0.95) 0%, rgba(8,9,26,0.75) 55%, rgba(8,9,26,0.35) 100%)",
                }}
              />
              <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-gold">Part of a Collection</span>
                  <h3 className="font-outfit font-black text-2xl sm:text-3xl text-white mt-1">
                    {data.belongs_to_collection.name}
                  </h3>
                  <p className="text-sm text-white/60 mt-1">
                    Explore every film in this series in chronological order
                  </p>
                </div>
                <span className="btn-gold px-5 py-2.5 text-sm inline-flex items-center gap-2 self-start sm:self-center flex-shrink-0">
                  View Collection
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </Link>
          </section>
        )}

        {/* ══════════════════════════════════════
            CLICKABLE CAST & FULL CREW SECTION
        ══════════════════════════════════════ */}
        {(cast.length > 0 || crew.length > 0) && (
          <section className="mt-14" id="section-cast">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                  Cast &amp; Crew
                </h2>
                <div className="section-line w-28 mt-1.5" />
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="inline-flex rounded-full p-0.5"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(99,130,246,0.18)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setCreditsTab("cast")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      creditsTab === "cast"
                        ? "bg-gold text-bg-primary"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Cast ({cast.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditsTab("crew")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      creditsTab === "crew"
                        ? "bg-accent-blue text-white"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Crew ({crew.length})
                  </button>
                </div>

                {creditsTab === "cast" && cast.length > 12 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCredits((v) => !v)}
                    className="btn-ghost px-3.5 py-1.5 text-xs font-semibold text-accent-bright"
                  >
                    {showAllCredits ? "Show less" : `Show all ${cast.length}`}
                  </button>
                )}
              </div>
            </div>

            {creditsTab === "cast" ? (
              showAllCredits ? (
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3.5">
                  {cast.map((actor) => (
                    <PersonCard
                      key={`${actor.id}-${actor.credit_id}`}
                      person={actor}
                      variant="grid"
                    />
                  ))}
                </div>
              ) : (
                <div className="scroll-row flex gap-3.5 pb-2">
                  {cast.slice(0, 18).map((actor) => (
                    <PersonCard
                      key={`${actor.id}-${actor.credit_id}`}
                      person={actor}
                      variant="carousel"
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {groupedCrew.slice(0, 9).map(([dept, members]) => (
                  <div key={dept} className="glass-card p-4">
                    <h3 className="font-outfit font-bold text-sm text-gold mb-3">
                      {dept}
                    </h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {members.slice(0, 14).map((m: any) => (
                        <Link
                          key={`${m.id}-${m.credit_id}`}
                          href={`/person?id=${m.id}`}
                          className="flex items-center justify-between gap-3 py-1.5 px-2 rounded-lg hover:bg-white/5 transition-colors group"
                        >
                          <span className="text-sm font-semibold text-white/90 group-hover:text-gold truncate">
                            {m.name}
                          </span>
                          <span className="text-xs text-white/45 flex-shrink-0 truncate max-w-[140px]">
                            {m.job}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ══════════════════════════════════════
            TV SEASONS & EPISODES EXPLORER
        ══════════════════════════════════════ */}
        {isTV && data.seasons?.length > 0 && (
          <section className="mt-14" id="section-seasons">
            <div className="mb-5">
              <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                Seasons &amp; Episodes
              </h2>
              <div className="section-line w-36 mt-1.5" />
            </div>

            {/* Season pills */}
            <div className="scroll-row flex gap-2 pb-3 mb-4">
              {data.seasons.map((season: any) => {
                const active = season.season_number === selectedSeason;
                return (
                  <button
                    key={season.id || season.season_number}
                    type="button"
                    onClick={() => setSelectedSeason(season.season_number)}
                    className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                      active
                        ? "bg-blue-gradient text-white border-accent-bright shadow-blue-sm"
                        : "bg-bg-card border-white/10 text-white/65 hover:text-white hover:border-accent-blue/40"
                    }`}
                  >
                    {season.name} ({season.episode_count})
                  </button>
                );
              })}
            </div>

            {/* Episodes list */}
            {loadingSeason ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-32 rounded-2xl" />
                ))}
              </div>
            ) : currentSeasonData?.episodes?.length > 0 ? (
              <div className="space-y-4">
                {currentSeasonData.overview && (
                  <p className="text-sm text-white/65 max-w-3xl leading-relaxed">
                    {currentSeasonData.overview}
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentSeasonData.episodes.map((ep: any) => {
                    const still = TMDB_IMG.still(ep.still_path, "w300");
                    return (
                      <div
                        key={ep.id}
                        className="glass-card p-3.5 flex flex-col sm:flex-row gap-4 hover:border-accent-blue/35 transition-colors"
                      >
                        <div className="relative w-full sm:w-44 aspect-video rounded-xl overflow-hidden bg-bg-elevated flex-shrink-0">
                          {still ? (
                            <Image
                              src={still}
                              alt={ep.name}
                              fill
                              sizes="200px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-white/20 text-xs font-bold">
                              E{String(ep.episode_number).padStart(2, "0")}
                            </div>
                          )}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-bg-primary/85 text-gold tabular-nums">
                            E{String(ep.episode_number).padStart(2, "0")}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-bold text-white leading-snug">
                              {ep.name}
                            </h3>
                            {ep.vote_average > 0 && (
                              <span className="text-xs font-bold text-gold tabular-nums flex-shrink-0">
                                ★ {ep.vote_average.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-white/45 mt-1 tabular-nums">
                            {ep.air_date && <span>{ep.air_date}</span>}
                            {ep.runtime && <span>{ep.runtime}m</span>}
                          </div>
                          {ep.overview && (
                            <p className="text-xs text-white/60 mt-2 line-clamp-3 leading-relaxed">
                              {ep.overview}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-white/45">No episode details available for this season yet.</p>
            )}
          </section>
        )}

        {/* ══════════════════════════════════════
            MEDIA GALLERY (VIDEOS / BACKDROPS / POSTERS)
        ══════════════════════════════════════ */}
        {(videos.length > 0 || backdrops.length > 0 || posters.length > 0) && (
          <section className="mt-14" id="section-media">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                  Videos &amp; Photos
                </h2>
                <div className="section-line w-32 mt-1.5" />
              </div>

              <div
                className="inline-flex rounded-full p-0.5"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(99,130,246,0.18)",
                }}
              >
                {videos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMediaTab("videos")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      mediaTab === "videos"
                        ? "bg-gold text-bg-primary"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Videos ({videos.length})
                  </button>
                )}
                {backdrops.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMediaTab("backdrops")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      mediaTab === "backdrops"
                        ? "bg-accent-blue text-white"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Backdrops ({backdrops.length})
                  </button>
                )}
                {posters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMediaTab("posters")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      mediaTab === "posters"
                        ? "bg-accent-blue text-white"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Posters ({posters.length})
                  </button>
                )}
              </div>
            </div>

            {mediaTab === "videos" && videos.length > 0 && (
              <div className="scroll-row flex gap-4 pb-2">
                {videos.slice(0, 12).map((video) => (
                  <button
                    key={video.id || video.key}
                    type="button"
                    onClick={() => setActiveVideoKey(video.key)}
                    className="group flex-shrink-0 w-[270px] sm:w-[300px] text-left rounded-2xl overflow-hidden bg-bg-card border border-white/10 hover:border-gold/45 transition-all"
                  >
                    <div className="relative aspect-video w-full bg-black overflow-hidden">
                      <Image
                        src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
                        alt={video.name}
                        fill
                        sizes="300px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105 opacity-85 group-hover:opacity-100"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/10 transition-colors">
                        <div className="w-12 h-12 rounded-full bg-gold/95 text-bg-primary flex items-center justify-center shadow-gold-sm group-hover:scale-110 transition-transform">
                          <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-bold text-white truncate group-hover:text-gold transition-colors">
                        {video.name}
                      </p>
                      <p className="text-[11px] text-white/45 mt-0.5">{video.type}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {mediaTab === "backdrops" && backdrops.length > 0 && (
              <div className="scroll-row flex gap-4 pb-2">
                {backdrops.map((img, idx) => (
                  <button
                    key={img.file_path}
                    type="button"
                    onClick={() => {
                      setLightboxImages(
                        backdrops.map((b) => TMDB_IMG.backdrop(b.file_path, "original")!)
                      );
                      setLightboxIndex(idx);
                    }}
                    className="group relative flex-shrink-0 w-[290px] sm:w-[340px] aspect-video rounded-2xl overflow-hidden border border-white/10 hover:border-accent-bright/60 transition-all"
                  >
                    <Image
                      src={TMDB_IMG.backdrop(img.file_path, "w780")!}
                      alt={`${title} backdrop ${idx + 1}`}
                      fill
                      sizes="340px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            )}

            {mediaTab === "posters" && posters.length > 0 && (
              <div className="scroll-row flex gap-4 pb-2">
                {posters.map((img, idx) => (
                  <button
                    key={img.file_path}
                    type="button"
                    onClick={() => {
                      setLightboxImages(
                        posters.map((p) => TMDB_IMG.poster(p.file_path, "original")!)
                      );
                      setLightboxIndex(idx);
                    }}
                    className="group relative flex-shrink-0 w-[160px] sm:w-[180px] aspect-[2/3] rounded-2xl overflow-hidden border border-white/10 hover:border-gold/55 transition-all"
                  >
                    <Image
                      src={TMDB_IMG.poster(img.file_path, "w342")!}
                      alt={`${title} poster ${idx + 1}`}
                      fill
                      sizes="180px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ══════════════════════════════════════
            STUDIOS, NETWORKS & CLICKABLE KEYWORDS
        ══════════════════════════════════════ */}
        {(data.production_companies?.length > 0 ||
          data.networks?.length > 0 ||
          keywords.length > 0) && (
          <section className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Studios & Networks */}
            {(data.production_companies?.length > 0 || data.networks?.length > 0) && (
              <div className="lg:col-span-7 space-y-6">
                {data.networks?.length > 0 && (
                  <div>
                    <h2 className="font-outfit font-bold text-lg text-white mb-3">
                      Networks
                    </h2>
                    <div className="flex flex-wrap gap-3">
                      {data.networks.map((net: any) => (
                        <Link
                          key={net.id}
                          href={`/list?type=tv&genere=network&id=${net.id}&name=${encodeURIComponent(
                            net.name
                          )}`}
                          className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-bg-card border border-accent-blue/20 hover:border-accent-bright/60 hover:bg-accent-blue/15 transition-all group"
                        >
                          {net.logo_path && (
                            <div className="relative w-14 h-7 flex-shrink-0 bg-white/90 rounded-md px-1.5 py-0.5">
                              <Image
                                src={TMDB_IMG.logo(net.logo_path, "w154")!}
                                alt={net.name}
                                fill
                                className="object-contain p-1"
                                sizes="56px"
                              />
                            </div>
                          )}
                          <span className="text-xs font-semibold text-white/85 group-hover:text-white">
                            {net.name}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {data.production_companies?.length > 0 && (
                  <div>
                    <h2 className="font-outfit font-bold text-lg text-white mb-3">
                      Production Studios
                    </h2>
                    <div className="flex flex-wrap gap-3">
                      {data.production_companies.map((company: any) => (
                        <Link
                          key={company.id}
                          id={`production-${company.id}`}
                          href={`/list?type=${type}&genere=production&id=${company.id}&name=${encodeURIComponent(
                            company.name
                          )}`}
                          className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-bg-card border border-accent-blue/20 hover:border-gold/50 hover:bg-bg-elevated transition-all group"
                        >
                          {company.logo_path && (
                            <div className="relative w-14 h-7 flex-shrink-0 bg-white/90 rounded-md px-1.5 py-0.5">
                              <Image
                                src={TMDB_IMG.logo(company.logo_path, "w154")!}
                                alt={company.name}
                                fill
                                className="object-contain p-1"
                                sizes="56px"
                              />
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-semibold text-white/85 group-hover:text-gold transition-colors">
                              {company.name}
                            </p>
                            {company.origin_country && (
                              <p className="text-[10px] text-white/40">{company.origin_country}</p>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Clickable Keywords */}
            {keywords.length > 0 && (
              <div className="lg:col-span-5">
                <h2 className="font-outfit font-bold text-lg text-white mb-3">
                  Themes &amp; Keywords
                </h2>
                <div className="flex flex-wrap gap-2">
                  {keywords.slice(0, 18).map((kw: any) => (
                    <Link
                      key={kw.id}
                      href={`/discover?type=${type}&keyword=${kw.id}&name=${encodeURIComponent(
                        kw.name
                      )}`}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 hover:bg-accent-blue/20 border border-white/10 hover:border-accent-blue/45 text-white/70 hover:text-white transition-all"
                    >
                      #{kw.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ══════════════════════════════════════
            COMMUNITY REVIEWS
        ══════════════════════════════════════ */}
        {reviews.length > 0 && (
          <section className="mt-14" id="section-reviews">
            <div className="mb-5">
              <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                Audience Reviews
              </h2>
              <div className="section-line w-32 mt-1.5" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => {
                const isExpanded = !!expandedReviews[rev.id];
                const authorRating = rev.author_details?.rating;
                const isLong = rev.content?.length > 340;
                return (
                  <article key={rev.id} className="glass-card p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-accent-blue/20 border border-accent-blue/35 flex items-center justify-center font-outfit font-bold text-sm text-accent-bright flex-shrink-0">
                            {(rev.author || "?")[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {rev.author}
                            </p>
                            <p className="text-[11px] text-white/40">
                              {rev.created_at
                                ? new Date(rev.created_at).toLocaleDateString()
                                : ""}
                            </p>
                          </div>
                        </div>

                        {authorRating != null && (
                          <span className="rating-badge flex-shrink-0">
                            ★ {authorRating}/10
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-sm text-white/70 leading-relaxed whitespace-pre-line ${
                          !isExpanded && isLong ? "line-clamp-5" : ""
                        }`}
                      >
                        {rev.content}
                      </p>
                    </div>

                    {isLong && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReviews((prev) => ({
                            ...prev,
                            [rev.id]: !prev[rev.id],
                          }))
                        }
                        className="mt-3 text-xs font-semibold text-accent-bright hover:text-gold self-start transition-colors"
                      >
                        {isExpanded ? "Show less" : "Read full review"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════
            RECOMMENDATIONS & SIMILAR TITLES
        ══════════════════════════════════════ */}
        {(recommendations.length > 0 || similar.length > 0) && (
          <section className="mt-16" id="section-related">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                  More Like This
                </h2>
                <div className="section-line w-32 mt-1.5" />
              </div>

              {recommendations.length > 0 && similar.length > 0 && (
                <div
                  className="inline-flex rounded-full p-0.5"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(99,130,246,0.18)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setRelatedTab("recommendations")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      relatedTab === "recommendations"
                        ? "bg-gold text-bg-primary"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Recommended
                  </button>
                  <button
                    type="button"
                    onClick={() => setRelatedTab("similar")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      relatedTab === "similar"
                        ? "bg-accent-blue text-white"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Similar
                  </button>
                </div>
              )}
            </div>

            <div className="-mx-4 sm:-mx-6 lg:-mx-10">
              <MovieList
                list={activeRelated}
                type={type}
                genre={relatedTab}
                id={String(data.id)}
              />
            </div>
          </section>
        )}
      </div>

      {/* Modals */}
      <TrailerModal
        videos={videos}
        activeKey={activeVideoKey}
        onSelectKey={setActiveVideoKey}
        onClose={() => setActiveVideoKey(null)}
        title={title}
      />

      <LightboxModal
        images={lightboxImages}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
        altPrefix={title}
      />
    </div>
  );
}
