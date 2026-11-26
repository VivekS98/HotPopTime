"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isInWatchlist, toggleWatchlist } from "@/utils/watchlist";
import { TMDB_IMG } from "@/utils/api";

interface Props {
  movie: any;
  type: "movie" | "tv" | string;
  fluid?: boolean;
  rank?: number;
  showMediaBadge?: boolean;
  subtitle?: string;
}

export default function MovieCard({
  movie,
  type,
  fluid = false,
  rank,
  showMediaBadge = false,
  subtitle,
}: Props) {
  const mediaType: "movie" | "tv" =
    (movie?.media_type === "tv" || type === "tv") ? "tv" : "movie";
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [inFavorites, setInFavorites] = useState(false);

  const title = movie?.title || movie?.name || "Untitled";
  const date = movie?.release_date || movie?.first_air_date;
  const rating = movie?.vote_average;
  const posterUrl = TMDB_IMG.poster(movie?.poster_path, "w342");
  const year = date ? new Date(date).getFullYear() : null;

  useEffect(() => {
    if (!movie?.id) return;
    const sync = () => {
      setInWatchlist(isInWatchlist(movie.id, mediaType, "watchlist"));
      setInFavorites(isInWatchlist(movie.id, mediaType, "favorites"));
    };
    sync();
    window.addEventListener("hotpop_update_all", sync);
    return () => window.removeEventListener("hotpop_update_all", sync);
  }, [movie?.id, mediaType]);

  const handleQuickAction = (
    e: React.MouseEvent,
    key: "watchlist" | "favorites"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!movie?.id) return;
    const next = toggleWatchlist(
      {
        id: movie.id,
        title,
        poster_path: movie.poster_path || null,
        type: mediaType,
        vote_average: rating,
        release_date: date,
      },
      key
    );
    if (key === "watchlist") setInWatchlist(next);
    if (key === "favorites") setInFavorites(next);
  };

  return (
    <Link
      href={`/info?type=${mediaType}&id=${movie?.id}`}
      id={`card-${mediaType}-${movie?.id}`}
      className={`group block focus:outline-none ${
        fluid ? "w-full" : rank ? "flex-shrink-0 w-[184px] pl-6" : "flex-shrink-0 w-[166px] sm:w-[178px]"
      } relative`}
      aria-label={`View ${title}`}
    >
      {/* Optional Top-10 Cinema Rank Numeral */}
      {rank != null && (
        <span
          aria-hidden="true"
          className="font-outfit font-black text-7xl leading-none select-none pointer-events-none absolute -left-1 bottom-10 z-20 rank-stroke"
        >
          {rank}
        </span>
      )}

      {/* Poster */}
      <div className="movie-card-wrap relative aspect-[2/3] w-full">
        {!loaded && !errored && posterUrl && (
          <div className="absolute inset-0 skeleton z-10" />
        )}

        {posterUrl && !errored ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            sizes={fluid ? "(max-width: 640px) 48vw, (max-width: 1024px) 24vw, 180px" : "180px"}
            className={`object-cover transition-all duration-500 group-hover:scale-105 ${
              loaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
          />
        ) : (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center"
            style={{ background: "var(--bg-elevated)" }}
          >
            <svg className="w-9 h-9 text-white/20 mb-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2z" />
            </svg>
            <span className="text-xs text-white/40 line-clamp-2 font-medium">{title}</span>
          </div>
        )}

        {/* Subtle bottom scrim on hover */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,9,26,0.35) 0%, transparent 40%, rgba(8,9,26,0.92) 100%)",
          }}
        />

        {/* Top-left rating badge */}
        {rating != null && rating > 0 && (
          <div className="absolute top-2 left-2 z-20">
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums border border-gold/25"
              style={{
                background: "rgba(8, 9, 26, 0.78)",
                backdropFilter: "blur(8px)",
              }}
            >
              <svg className="w-2.5 h-2.5 text-gold" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span className="text-gold-light">{rating.toFixed(1)}</span>
            </div>
          </div>
        )}

        {/* Optional media badge */}
        {showMediaBadge && (
          <div className="absolute bottom-2 left-2 z-20 group-hover:opacity-0 transition-opacity">
            <span
              className="px-2 py-0.5 rounded-md text-[10px] font-bold"
              style={{
                background:
                  mediaType === "tv"
                    ? "rgba(59,130,246,0.85)"
                    : "rgba(245,197,24,0.9)",
                color: mediaType === "tv" ? "#fff" : "#08091a",
              }}
            >
              {mediaType === "tv" ? "TV" : "Film"}
            </span>
          </div>
        )}

        {/* Quick Watchlist & Favorite actions */}
        <div className="absolute top-2 right-2 z-30 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 no-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => handleQuickAction(e, "watchlist")}
            aria-label={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
            title={inWatchlist ? "In Watchlist" : "Add to Watchlist"}
            className={`w-7 h-7 no-hover:w-9 no-hover:h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all ${
              inWatchlist
                ? "bg-accent-blue border-accent-bright text-white shadow-blue-sm"
                : "bg-bg-primary/75 border-white/15 text-white/85 hover:bg-accent-blue hover:border-accent-bright"
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {inWatchlist ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.6} d="M5 13l4 4L19 7" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M12 5v14m7-7H5" />
              )}
            </svg>
          </button>

          <button
            type="button"
            onClick={(e) => handleQuickAction(e, "favorites")}
            aria-label={inFavorites ? "Remove from favorites" : "Add to favorites"}
            title={inFavorites ? "Favorited" : "Favorite"}
            className={`w-7 h-7 no-hover:w-9 no-hover:h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all ${
              inFavorites
                ? "bg-gold border-gold-light text-bg-primary shadow-gold-sm"
                : "bg-bg-primary/75 border-white/15 text-white/85 hover:bg-gold hover:text-bg-primary hover:border-gold-light"
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              fill={inFavorites ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </button>
        </div>

        {/* Bottom quick info on hover */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-3 translate-y-1 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-accent-bright">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            Open details
          </span>
        </div>
      </div>

      {/* Title & metadata */}
      <div className="mt-2.5 px-0.5">
        <h3 className="text-[13px] font-semibold text-white/90 group-hover:text-gold transition-colors line-clamp-2 leading-snug">
          {title}
        </h3>
        <p className="text-[11px] text-white/45 mt-0.5 truncate tabular-nums">
          {subtitle ? subtitle : year || "TBA"}
        </p>
      </div>
    </Link>
  );
}
