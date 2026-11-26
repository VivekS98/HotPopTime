"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  clearWatchlist,
  getWatchlist,
  LibraryKey,
  toggleWatchlist,
  WatchlistItem,
} from "@/utils/watchlist";
import { TMDB_IMG } from "@/utils/api";

interface WatchlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WatchlistDrawer({ isOpen, onClose }: WatchlistDrawerProps) {
  const [activeTab, setActiveTab] = useState<LibraryKey>("watchlist");
  const [mediaFilter, setMediaFilter] = useState<"all" | "movie" | "tv">("all");
  const [counts, setCounts] = useState({ watchlist: 0, favorites: 0, watched: 0 });
  const [items, setItems] = useState<WatchlistItem[]>([]);

  const loadAll = useCallback(() => {
    const w = getWatchlist("watchlist");
    const f = getWatchlist("favorites");
    const d = getWatchlist("watched");
    setCounts({ watchlist: w.length, favorites: f.length, watched: d.length });
    setItems(activeTab === "watchlist" ? w : activeTab === "favorites" ? f : d);
  }, [activeTab]);

  useEffect(() => {
    if (isOpen) loadAll();
    window.addEventListener("hotpop_update_all", loadAll);
    return () => window.removeEventListener("hotpop_update_all", loadAll);
  }, [isOpen, loadAll]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const handleRemove = (e: React.MouseEvent, item: WatchlistItem) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWatchlist(item, activeTab);
  };

  const handleMarkWatched = (e: React.MouseEvent, item: WatchlistItem) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWatchlist(item, "watched");
    if (activeTab === "watchlist") {
      toggleWatchlist(item, "watchlist");
    }
  };

  if (!isOpen) return null;

  const filteredItems =
    mediaFilter === "all"
      ? items
      : items.filter((item) => item.type === mediaFilter);

  return (
    <div
      className="fixed inset-0 z-[110] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Your library"
    >
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        className="relative w-full max-w-md h-full flex flex-col z-10 border-l border-accent-blue/20 shadow-2xl"
        style={{
          background: "rgba(10, 12, 30, 0.97)",
          backdropFilter: "blur(28px)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] border-b border-white/5">
          <div>
            <h2 className="font-outfit font-bold text-xl text-white">Your library</h2>
            <p className="text-xs text-white/45 mt-0.5">
              Saved locally in your browser
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-white/60 hover:text-white transition-colors"
            aria-label="Close library"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 p-2 gap-1.5 border-b border-white/5 bg-white/[0.02]">
          {(
            [
              { key: "watchlist", label: "Watchlist", active: "bg-blue-gradient text-white shadow-blue-sm" },
              { key: "favorites", label: "Favorites", active: "bg-gold-gradient text-bg-primary shadow-gold-sm" },
              { key: "watched", label: "Watched", active: "bg-indigo-500 text-white" },
            ] as { key: LibraryKey; label: string; active: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`py-2 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                activeTab === tab.key
                  ? tab.active
                  : "text-white/50 hover:text-white/80 hover:bg-white/5"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  activeTab === tab.key
                    ? "bg-black/20"
                    : "bg-white/10 text-white/60"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        {/* Sub-filter & clear */}
        {items.length > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
            <div className="flex items-center gap-1">
              {(["all", "movie", "tv"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setMediaFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    mediaFilter === f
                      ? "bg-accent-blue/20 text-accent-bright border border-accent-blue/40"
                      : "text-white/45 hover:text-white"
                  }`}
                >
                  {f === "all" ? "All" : f === "movie" ? "Movies" : "TV"}
                </button>
              ))}
            </div>
            <button
              onClick={() => clearWatchlist(activeTab)}
              className="text-xs font-medium text-white/40 hover:text-red-400 transition-colors"
            >
              Clear list
            </button>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-2.5">
          {filteredItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-white/45">
              <div className="w-14 h-14 rounded-2xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center mb-4">
                <svg className="w-7 h-7 text-accent-bright/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-white/80">
                Nothing in {activeTab} yet
              </p>
              <p className="text-xs text-white/45 mt-1 max-w-[240px]">
                Use the + or heart buttons on any movie or TV show to save it here.
              </p>
              <Link
                href="/discover"
                onClick={onClose}
                className="mt-5 btn-blue px-5 py-2 text-xs"
              >
                Explore Discover
              </Link>
            </div>
          ) : (
            filteredItems.map((item) => {
              const year = item.release_date
                ? new Date(item.release_date).getFullYear()
                : null;
              const imgUrl = TMDB_IMG.poster(item.poster_path, "w185");
              return (
                <Link
                  key={`${item.type}-${item.id}`}
                  href={`/info?type=${item.type}&id=${item.id}`}
                  onClick={onClose}
                  className="flex items-center gap-3.5 p-2.5 rounded-2xl bg-bg-card/80 border border-white/5 hover:bg-bg-elevated hover:border-accent-blue/30 transition-all group"
                >
                  <div className="relative w-12 h-[72px] rounded-xl overflow-hidden bg-white/5 flex-shrink-0">
                    {imgUrl ? (
                      <Image
                        src={imgUrl}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-white/20">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2z" />
                        </svg>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <span
                      className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1"
                      style={{
                        background:
                          item.type === "tv"
                            ? "rgba(59,130,246,0.16)"
                            : "rgba(245,197,24,0.14)",
                        color: item.type === "tv" ? "#93c5fd" : "#fde68a",
                      }}
                    >
                      {item.type === "tv" ? "TV Show" : "Movie"}
                    </span>
                    <h3 className="text-sm font-semibold text-white/95 truncate group-hover:text-gold transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-white/45 mt-0.5 tabular-nums">
                      {year || "TBA"}
                      {item.vote_average ? ` • ★ ${item.vote_average.toFixed(1)}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {activeTab === "watchlist" && (
                      <button
                        type="button"
                        onClick={(e) => handleMarkWatched(e, item)}
                        title="Move to Watched"
                        aria-label="Mark as watched"
                        className="p-2 rounded-full bg-white/5 hover:bg-emerald-500/20 text-white/45 hover:text-emerald-300 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                        </svg>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleRemove(e, item)}
                      title="Remove"
                      aria-label="Remove item"
                      className="p-2 rounded-full bg-white/5 hover:bg-red-500/15 text-white/40 hover:text-red-400 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
