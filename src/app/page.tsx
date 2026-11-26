"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import MovieList from "@/components/MovieList";
import PersonCard from "@/components/PersonCard";
import TrailerModal, { VideoItem } from "@/components/TrailerModal";
import {
  fetchList,
  fetchPopularPeople,
  fetchTrending,
  fetchVideos,
  TMDB_IMG,
} from "@/utils/api";
import { GENRES, getGenreName } from "@/utils/filters";
import { isInWatchlist, toggleWatchlist } from "@/utils/watchlist";

const MOVIE_SECTIONS = [
  { key: "nowPlaying", label: "Now Playing", genre: "now_playing" },
  { key: "popular", label: "Popular Movies", genre: "popular" },
  { key: "topRated", label: "Top Rated", genre: "top_rated" },
  { key: "upcoming", label: "Coming Soon", genre: "upcoming" },
];

const TV_SECTIONS = [
  { key: "airingToday", label: "Airing Today", genre: "airing_today" },
  { key: "onTheAir", label: "On The Air", genre: "on_the_air" },
  { key: "popular", label: "Popular TV Shows", genre: "popular" },
  { key: "topRated", label: "Top Rated Series", genre: "top_rated" },
];

export default function Home() {
  const params = useSearchParams();
  const router = useRouter();
  const isTV = params.get("type") === "tv";
  const mediaType: "movie" | "tv" = isTV ? "tv" : "movie";

  const [lists, setLists] = useState<Record<string, any[]>>({});
  const [trendingWindow, setTrendingWindow] = useState<"day" | "week">("day");
  const [trendingList, setTrendingList] = useState<any[] | undefined>(undefined);
  const [people, setPeople] = useState<any[]>([]);

  const [heroSlides, setHeroSlides] = useState<any[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroInWatchlist, setHeroInWatchlist] = useState(false);

  const [trailerVideos, setTrailerVideos] = useState<VideoItem[]>([]);
  const [activeTrailerKey, setActiveTrailerKey] = useState<string | null>(null);
  const [loadingTrailer, setLoadingTrailer] = useState(false);

  // Load main lists + popular people
  useEffect(() => {
    let cancelled = false;
    setLists({});
    setHeroSlides([]);
    setActiveSlide(0);

    async function loadHome() {
      try {
        if (mediaType === "movie") {
          const [nowPlaying, popular, topRated, upcoming, trending, popPeople] =
            await Promise.all([
              fetchList("movie", "now_playing"),
              fetchList("movie", "popular"),
              fetchList("movie", "top_rated"),
              fetchList("movie", "upcoming"),
              fetchTrending("movie", "day"),
              fetchPopularPeople(1),
            ]);

          if (cancelled) return;
          const trendResults = trending.results ?? [];
          setLists({
            nowPlaying: nowPlaying.results ?? [],
            popular: popular.results ?? [],
            topRated: topRated.results ?? [],
            upcoming: upcoming.results ?? [],
          });
          setTrendingList(trendResults.slice(0, 10));
          setPeople((popPeople.results ?? []).slice(0, 14));
          const slides = trendResults
            .filter((m: any) => m.backdrop_path && m.overview)
            .slice(0, 5);
          setHeroSlides(slides);
        } else {
          const [airingToday, onTheAir, popular, topRated, trending, popPeople] =
            await Promise.all([
              fetchList("tv", "airing_today"),
              fetchList("tv", "on_the_air"),
              fetchList("tv", "popular"),
              fetchList("tv", "top_rated"),
              fetchTrending("tv", "day"),
              fetchPopularPeople(1),
            ]);

          if (cancelled) return;
          const trendResults = trending.results ?? [];
          setLists({
            airingToday: airingToday.results ?? [],
            onTheAir: onTheAir.results ?? [],
            popular: popular.results ?? [],
            topRated: topRated.results ?? [],
          });
          setTrendingList(trendResults.slice(0, 10));
          setPeople((popPeople.results ?? []).slice(0, 14));
          const slides = trendResults
            .filter((m: any) => m.backdrop_path && m.overview)
            .slice(0, 5);
          setHeroSlides(slides);
        }
      } catch (err) {
        console.error("Failed loading home content:", err);
      }
    }

    void loadHome();
    return () => {
      cancelled = true;
    };
  }, [mediaType]);

  // Refetch trending when day/week toggles
  useEffect(() => {
    let cancelled = false;
    fetchTrending(mediaType, trendingWindow)
      .then((res) => {
        if (!cancelled) setTrendingList((res.results ?? []).slice(0, 10));
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [mediaType, trendingWindow]);

  // Auto-advance hero carousel
  useEffect(() => {
    if (heroSlides.length <= 1 || heroPaused || activeTrailerKey) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroSlides.length, heroPaused, activeTrailerKey]);

  const currentHero = heroSlides[activeSlide];

  // Sync hero watchlist state
  const syncHeroWatchlist = useCallback(() => {
    if (!currentHero?.id) return;
    setHeroInWatchlist(isInWatchlist(currentHero.id, mediaType, "watchlist"));
  }, [currentHero?.id, mediaType]);

  useEffect(() => {
    syncHeroWatchlist();
    window.addEventListener("hotpop_update_all", syncHeroWatchlist);
    return () => window.removeEventListener("hotpop_update_all", syncHeroWatchlist);
  }, [syncHeroWatchlist]);

  const handleHeroWatchlist = () => {
    if (!currentHero?.id) return;
    const next = toggleWatchlist(
      {
        id: currentHero.id,
        title: currentHero.title || currentHero.name,
        poster_path: currentHero.poster_path,
        type: mediaType,
        vote_average: currentHero.vote_average,
        release_date: currentHero.release_date || currentHero.first_air_date,
      },
      "watchlist"
    );
    setHeroInWatchlist(next);
  };

  const handlePlayHeroTrailer = async () => {
    if (!currentHero?.id || loadingTrailer) return;
    setLoadingTrailer(true);
    try {
      const res = await fetchVideos(mediaType, String(currentHero.id));
      const ytVideos: VideoItem[] = (res.results || []).filter(
        (v: any) => v.site === "YouTube"
      );
      const preferred =
        ytVideos.find((v) => v.type === "Trailer" && v.official) ||
        ytVideos.find((v) => v.type === "Trailer") ||
        ytVideos.find((v) => v.type === "Teaser") ||
        ytVideos[0];

      if (preferred) {
        setTrailerVideos(ytVideos);
        setActiveTrailerKey(preferred.key);
      } else {
        router.push(`/info?type=${mediaType}&id=${currentHero.id}`);
      }
    } catch {
      router.push(`/info?type=${mediaType}&id=${currentHero.id}`);
    } finally {
      setLoadingTrailer(false);
    }
  };

  const handleSurpriseMe = () => {
    const pool = [
      ...(lists.topRated ?? []),
      ...(lists.popular ?? []),
      ...(trendingList ?? []),
    ].filter((item) => item?.id && (item.vote_average ?? 0) >= 6.8);
    if (pool.length === 0) {
      router.push(`/discover?type=${mediaType}`);
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    router.push(`/info?type=${mediaType}&id=${pick.id}`);
  };

  const sections = isTV ? TV_SECTIONS : MOVIE_SECTIONS;
  const genreList = GENRES[mediaType];
  const heroTitle = currentHero?.title || currentHero?.name;
  const heroDate = currentHero?.release_date || currentHero?.first_air_date;
  const heroYear = heroDate ? new Date(heroDate).getFullYear() : null;
  const heroBackdrop = TMDB_IMG.backdrop(currentHero?.backdrop_path, "original");

  return (
    <div>
      {/* ════════════════════════════════════════
          CINEMATIC HERO CAROUSEL
      ════════════════════════════════════════ */}
      <section
        id="hero-banner"
        className="relative w-full min-h-[580px] sm:min-h-[640px] flex items-end overflow-hidden"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
      >
        {/* Backdrop */}
        {heroBackdrop ? (
          <Image
            key={currentHero.id}
            src={heroBackdrop}
            alt={heroTitle || "Featured title"}
            fill
            priority
            sizes="100vw"
            className="object-cover object-top transition-opacity duration-700"
          />
        ) : (
          <div className="absolute inset-0 skeleton rounded-none" />
        )}

        {/* Cinematic atmospheric scrims */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, #08091a 0%, rgba(8,9,26,0.82) 42%, rgba(8,9,26,0.28) 78%, rgba(8,9,26,0.5) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,9,26,0.55) 0%, transparent 32%, rgba(8,9,26,0.75) 78%, #08091a 100%)",
          }}
        />

        {/* Hero inner layout */}
        <div className="relative z-10 w-full max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 pt-28 pb-10 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            {/* Left content */}
            <div className="lg:col-span-8">
              {currentHero ? (
                <div key={currentHero.id} className="slide-up max-w-2xl">
                  {/* Metadata row */}
                  <div className="flex flex-wrap items-center gap-2.5 mb-4">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                      style={{
                        background: isTV
                          ? "rgba(59,130,246,0.18)"
                          : "rgba(245,197,24,0.16)",
                        border: isTV
                          ? "1px solid rgba(59,130,246,0.4)"
                          : "1px solid rgba(245,197,24,0.4)",
                        color: isTV ? "#93c5fd" : "#f5c518",
                      }}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isTV ? "bg-accent-bright" : "bg-gold"
                        }`}
                      />
                      Trending #{activeSlide + 1} {isTV ? "Series" : "Film"}
                    </span>

                    {currentHero.vote_average > 0 && (
                      <span className="rating-badge">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                        {currentHero.vote_average.toFixed(1)}
                      </span>
                    )}

                    {heroYear && (
                      <span className="text-sm font-semibold text-white/65 tabular-nums">
                        {heroYear}
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h1 className="font-outfit font-black text-[2rem] min-[400px]:text-4xl sm:text-5xl lg:text-6xl text-white leading-[1.05] tracking-tight mb-4 drop-shadow-2xl break-words">
                    {heroTitle}
                  </h1>

                  {/* Clickable Genre Chips */}
                  {currentHero.genre_ids?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {currentHero.genre_ids.slice(0, 4).map((gid: number) => {
                        const name = getGenreName(mediaType, gid);
                        if (!name) return null;
                        return (
                          <Link
                            key={gid}
                            href={`/discover?type=${mediaType}&genre=${gid}`}
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 hover:bg-accent-blue/30 border border-white/15 hover:border-accent-bright/50 text-white/85 transition-colors backdrop-blur-sm"
                          >
                            {name}
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {/* Overview */}
                  {currentHero.overview && (
                    <p className="text-white/70 text-sm sm:text-base leading-relaxed line-clamp-3 mb-7 max-w-xl">
                      {currentHero.overview}
                    </p>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/info?type=${mediaType}&id=${currentHero.id}`}
                      id="hero-view-btn"
                      className="btn-gold inline-flex items-center gap-2 px-6 py-3 text-sm"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
                      </svg>
                      View Details
                    </Link>

                    <button
                      type="button"
                      onClick={handlePlayHeroTrailer}
                      disabled={loadingTrailer}
                      className="btn-blue inline-flex items-center gap-2 px-5 py-3 text-sm disabled:opacity-60"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                      {loadingTrailer ? "Loading…" : "Watch Trailer"}
                    </button>

                    <button
                      type="button"
                      onClick={handleHeroWatchlist}
                      className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold border transition-all backdrop-blur-md ${
                        heroInWatchlist
                          ? "bg-accent-blue/25 border-accent-bright/60 text-white"
                          : "bg-white/10 border-white/15 text-white/90 hover:bg-white/15"
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {heroInWatchlist ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 5v14m7-7H5" />
                        )}
                      </svg>
                      {heroInWatchlist ? "In Watchlist" : "Watchlist"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-w-xl space-y-4">
                  <div className="skeleton h-6 w-36 rounded-full" />
                  <div className="skeleton h-12 w-80 rounded-xl" />
                  <div className="skeleton h-4 w-96 rounded" />
                  <div className="skeleton h-4 w-72 rounded" />
                  <div className="flex gap-3 pt-2">
                    <div className="skeleton h-11 w-36 rounded-full" />
                    <div className="skeleton h-11 w-36 rounded-full" />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Hero Slide Switcher */}
            {heroSlides.length > 1 && (
              <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 scroll-row">
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === activeSlide;
                  const thumb = TMDB_IMG.backdrop(slide.backdrop_path, "w780");
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`flex-shrink-0 lg:flex-shrink flex items-center gap-3 p-2 rounded-2xl border text-left transition-all backdrop-blur-md w-[210px] lg:w-full ${
                        isActive
                          ? "bg-bg-elevated/90 border-gold/55 shadow-gold-sm"
                          : "bg-bg-primary/55 border-white/10 hover:bg-bg-card/80 hover:border-accent-blue/35 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <div className="relative w-16 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-bg-card">
                        {thumb && (
                          <Image
                            src={thumb}
                            alt={slide.title || slide.name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold truncate ${isActive ? "text-gold" : "text-white/90"}`}>
                          {slide.title || slide.name}
                        </p>
                        <p className="text-[11px] text-white/45 tabular-nums mt-0.5">
                          ★ {slide.vote_average?.toFixed(1) || "N/A"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          MODE SWITCHER + GENRE EXPLORER RIBBON
      ════════════════════════════════════════ */}
      <section className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          {/* Movies / TV Pill Switcher */}
          <div
            className="inline-flex items-center rounded-full p-1 gap-1 self-start"
            style={{
              background: "rgba(59,130,246,0.08)",
              border: "1px solid rgba(59,130,246,0.18)",
            }}
          >
            <button
              id="home-movies-pill"
              type="button"
              onClick={() => router.push("/")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-all ${
                !isTV
                  ? "bg-gold-gradient text-bg-primary shadow-gold-sm"
                  : "text-white/55 hover:text-white"
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2zM8 17H6v-2h2v2zm0-4H6v-2h2v2zm0-4H6V7h2v2zm10 8h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V7h2v2z" />
              </svg>
              Movies
            </button>
            <button
              id="home-tv-pill"
              type="button"
              onClick={() => router.push("/?type=tv")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-all ${
                isTV
                  ? "bg-blue-gradient text-white shadow-blue-sm"
                  : "text-white/55 hover:text-white"
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z" />
              </svg>
              TV Shows
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 text-gold border-gold/25 hover:border-gold/55"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Surprise Me
            </button>
            <Link
              href={`/discover?type=${mediaType}`}
              className="btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 text-accent-bright"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Advanced Filters
            </Link>
          </div>
        </div>

        {/* Genre Chips Ribbon */}
        <div className="scroll-row flex items-center gap-2 pb-1">
          {genreList.map((g) => (
            <Link
              key={g.id}
              href={`/discover?type=${mediaType}&genre=${g.id}`}
              className="genre-tag"
            >
              {g.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════
          TRENDING TOP 10 ROW
      ════════════════════════════════════════ */}
      <div className="space-y-14 pb-10">
        <section id="section-trending">
          <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                  Top 10 Trending {isTV ? "TV Shows" : "Movies"}
                </h2>
                <div className="section-line w-36 mt-1.5" />
              </div>

              <div className="flex items-center gap-3">
                <div
                  className="inline-flex rounded-full p-0.5"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(99,130,246,0.18)",
                  }}
                >
                  {(["day", "week"] as const).map((win) => (
                    <button
                      key={win}
                      type="button"
                      onClick={() => setTrendingWindow(win)}
                      className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all ${
                        trendingWindow === win
                          ? "bg-accent-blue text-white shadow-blue-sm"
                          : "text-white/55 hover:text-white"
                      }`}
                    >
                      {win === "day" ? "Today" : "This Week"}
                    </button>
                  ))}
                </div>

                <Link
                  href={`/list?type=${mediaType}&genere=trending&id=${trendingWindow}`}
                  className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-accent-bright hover:text-blue-300 transition-colors"
                >
                  See all
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>

          <MovieList
            list={trendingList}
            type={mediaType}
            genre="trending"
            id={trendingWindow}
            ranked
            seeAllHref={`/list?type=${mediaType}&genere=trending&id=${trendingWindow}`}
          />
        </section>

        {/* ════════════════════════════════════════
            CURATED CATEGORY ROWS
        ════════════════════════════════════════ */}
        {sections.map((section) => (
          <section key={section.key} id={`section-${section.genre}`}>
            <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 mb-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                    {section.label}
                  </h2>
                  <div className="section-line w-28 mt-1.5" />
                </div>

                <Link
                  href={`/list?type=${mediaType}&genere=${section.genre}`}
                  id={`section-see-all-${section.genre}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-accent-bright hover:text-blue-300 transition-colors"
                >
                  See all
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>

            <MovieList
              list={lists[section.key]}
              type={mediaType}
              genre={section.genre}
            />
          </section>
        ))}

        {/* ════════════════════════════════════════
            POPULAR PEOPLE / CAST SPOTLIGHT
        ════════════════════════════════════════ */}
        {people.length > 0 && (
          <section id="section-people">
            <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 mb-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-outfit font-bold text-xl sm:text-2xl text-white">
                    Popular Cast &amp; Creators
                  </h2>
                  <div className="section-line w-32 mt-1.5" />
                </div>

                <Link
                  href="/list?type=person&genere=people"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-accent-bright hover:text-blue-300 transition-colors"
                >
                  Browse all
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>

            <div className="scroll-row flex gap-4 px-4 sm:px-6 lg:px-10 pb-2">
              {people.map((person) => (
                <PersonCard key={person.id} person={person} variant="carousel" />
              ))}
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════
            DISCOVER CALLOUT BANNER
        ════════════════════════════════════════ */}
        <section className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="glass-card p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-accent-blue/25 relative overflow-hidden">
            <div
              className="absolute -right-24 -top-24 w-72 h-72 rounded-full pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle, rgba(245,197,24,0.14) 0%, transparent 70%)",
              }}
            />
            <div className="relative z-10 max-w-xl">
              <h2 className="font-outfit font-bold text-2xl sm:text-3xl text-white">
                Looking for something specific?
              </h2>
              <p className="text-sm sm:text-base text-white/60 mt-2 leading-relaxed">
                Combine genres, decades, minimum ratings, and original languages
                in our Discover hub—or let us pick a high-rated surprise for you.
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap gap-3">
              <Link
                href={`/discover?type=${mediaType}`}
                className="btn-gold px-6 py-3 text-sm"
              >
                Open Discover Hub
              </Link>
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="btn-ghost px-5 py-3 text-sm"
              >
                Pick a Random Title
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Hero Trailer Lightbox */}
      <TrailerModal
        videos={trailerVideos}
        activeKey={activeTrailerKey}
        onSelectKey={setActiveTrailerKey}
        onClose={() => setActiveTrailerKey(null)}
        title={heroTitle}
      />
    </div>
  );
}
