"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { searchMulti, TMDB_IMG } from "@/utils/api";
import Image from "next/image";

interface SearchProps {
  isMobile?: boolean;
  onNavigate?: () => void;
}

type FilterTab = "all" | "movie" | "tv" | "person";

export default function Search({ isMobile = false, onNavigate }: SearchProps) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [activeIdx, setActiveIdx] = useState(-1);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (isMobile) inputRef.current?.focus();
  }, [isMobile]);

  // Global "/" shortcut to focus desktop search
  useEffect(() => {
    if (isMobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobile]);

  // Close dropdown on outside click
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Debounced multi-search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setActiveIdx(-1);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchMulti(trimmed, 1);
        const filtered = (res.results || []).filter(
          (item: any) =>
            item.media_type === "movie" ||
            item.media_type === "tv" ||
            item.media_type === "person"
        );
        setSuggestions(filtered.slice(0, 12));
        setActiveIdx(-1);
      } catch (err) {
        console.error("Search fetch error:", err);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query]);

  const visibleSuggestions =
    activeTab === "all"
      ? suggestions.slice(0, 7)
      : suggestions.filter((s) => s.media_type === activeTab).slice(0, 7);

  const navigateToItem = (item: any) => {
    if (item.media_type === "person") {
      router.push(`/person?id=${item.id}`);
    } else {
      const mType = item.media_type === "tv" ? "tv" : "movie";
      router.push(`/info?type=${mType}&id=${item.id}`);
    }
    setQuery("");
    setSuggestions([]);
    setFocused(false);
    onNavigate?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIdx >= 0 && visibleSuggestions[activeIdx]) {
      navigateToItem(visibleSuggestions[activeIdx]);
      return;
    }
    if (query.trim().length > 1) {
      const searchType = activeTab === "all" ? "multi" : activeTab;
      router.push(
        `/list?type=${searchType}&genere=search&query=${encodeURIComponent(
          query.trim()
        )}&page=1`
      );
      setFocused(false);
      onNavigate?.();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setFocused(false);
      inputRef.current?.blur();
      return;
    }
    if (!focused || visibleSuggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % visibleSuggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) =>
        prev <= 0 ? visibleSuggestions.length - 1 : prev - 1
      );
    }
  };

  const showDropdown = focused && query.trim().length >= 2;

  return (
    <div ref={wrapRef} className="relative w-full">
      <form
        id={isMobile ? "mobile-search-form" : "desktop-search-form"}
        onSubmit={handleSubmit}
        className="relative w-full"
      >
        <div
          className="flex items-center w-full rounded-full transition-all duration-200"
          style={{
            background: focused
              ? "rgba(15, 17, 40, 0.95)"
              : "rgba(255, 255, 255, 0.06)",
            border: `1px solid ${
              focused ? "rgba(96, 165, 250, 0.55)" : "rgba(99, 130, 246, 0.18)"
            }`,
            boxShadow: focused
              ? "0 0 0 3px rgba(59, 130, 246, 0.12), 0 8px 24px rgba(0, 0, 0, 0.4)"
              : "none",
          }}
        >
          <svg
            className="flex-shrink-0 ml-3.5 w-4 h-4 transition-colors duration-200"
            style={{
              color: focused ? "#60a5fa" : "rgba(255,255,255,0.4)",
            }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>

          <input
            ref={inputRef}
            id={isMobile ? "mobile-search-input" : "desktop-search-input"}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search movies, TV shows, actors…"
            className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder-white/35 outline-none px-3 py-2"
            autoComplete="off"
            spellCheck={false}
          />

          {query.length === 0 && !isMobile && !focused && (
            <kbd className="hidden lg:inline-flex items-center justify-center mr-2 px-1.5 py-0.5 text-[10px] font-semibold text-white/35 bg-white/5 border border-white/10 rounded">
              /
            </kbd>
          )}

          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                inputRef.current?.focus();
              }}
              className="p-1.5 mr-1 rounded-full hover:bg-white/10 transition-colors"
              aria-label="Clear search"
            >
              <svg
                className="w-3.5 h-3.5 text-white/45"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}

          <button
            type="submit"
            id={isMobile ? "mobile-search-submit" : "desktop-search-submit"}
            aria-label="Submit search"
            className="flex-shrink-0 mr-1 p-1.5 rounded-full transition-all duration-200 hover:brightness-110"
            style={{
              background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
            }}
          >
            <svg
              className="w-3.5 h-3.5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </form>

      {/* Multi-Search Suggestion Dropdown */}
      {showDropdown && (
        <div
          className="absolute top-full left-0 right-0 mt-2 rounded-2xl z-50 overflow-hidden shadow-card border border-accent-blue/25"
          style={{
            background: "rgba(12, 14, 34, 0.98)",
            backdropFilter: "blur(24px)",
          }}
        >
          {/* Filter tabs */}
          <div className="flex items-center gap-1 px-2.5 pt-2.5 pb-2 border-b border-white/5">
            {(
              [
                { id: "all", label: "All" },
                { id: "movie", label: "Movies" },
                { id: "tv", label: "TV" },
                { id: "person", label: "People" },
              ] as { id: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setActiveIdx(-1);
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "bg-accent-blue text-white"
                    : "text-white/50 hover:text-white hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-1.5 max-h-[min(380px,55dvh)] overflow-y-auto overscroll-contain">
            {loading && (
              <div className="p-4 text-xs text-white/50 text-center flex items-center justify-center gap-2">
                <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-accent-blue rounded-full animate-spin" />
                Searching…
              </div>
            )}

            {!loading && visibleSuggestions.length === 0 && (
              <div className="p-4 text-xs text-white/45 text-center">
                No matches for &ldquo;{query.trim()}&rdquo;
              </div>
            )}

            {!loading &&
              visibleSuggestions.map((item, idx) => {
                const isPerson = item.media_type === "person";
                const isTV = item.media_type === "tv";
                const imgUrl = isPerson
                  ? TMDB_IMG.profile(item.profile_path, "w185")
                  : TMDB_IMG.poster(item.poster_path, "w185");
                const date = item.release_date || item.first_air_date;
                const year = date ? new Date(date).getFullYear() : null;
                const knownFor = isPerson
                  ? item.known_for
                      ?.slice(0, 2)
                      .map((k: any) => k.title || k.name)
                      .filter(Boolean)
                      .join(", ")
                  : null;

                return (
                  <button
                    key={`${item.media_type}-${item.id}`}
                    type="button"
                    onClick={() => navigateToItem(item)}
                    className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors ${
                      idx === activeIdx
                        ? "bg-accent-blue/20"
                        : "hover:bg-white/5"
                    }`}
                  >
                    <div
                      className={`relative flex-shrink-0 overflow-hidden bg-bg-elevated border border-white/10 ${
                        isPerson ? "w-10 h-10 rounded-full" : "w-9 h-12 rounded-lg"
                      }`}
                    >
                      {imgUrl ? (
                        <Image
                          src={imgUrl}
                          alt={item.title || item.name || ""}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-white/25">
                          {isPerson ? (
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2z" />
                            </svg>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-white truncate">
                          {item.title || item.name}
                        </p>
                        <span
                          className="flex-shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded"
                          style={{
                            background: isPerson
                              ? "rgba(99,102,241,0.18)"
                              : isTV
                              ? "rgba(59,130,246,0.16)"
                              : "rgba(245,197,24,0.14)",
                            color: isPerson
                              ? "#a5b4fc"
                              : isTV
                              ? "#93c5fd"
                              : "#f5c518",
                          }}
                        >
                          {isPerson ? "Person" : isTV ? "TV" : "Film"}
                        </span>
                      </div>
                      <p className="text-xs text-white/45 truncate mt-0.5">
                        {isPerson
                          ? item.known_for_department +
                            (knownFor ? ` • ${knownFor}` : "")
                          : `${year || "TBA"}${
                              item.vote_average > 0
                                ? ` • ★ ${item.vote_average.toFixed(1)}`
                                : ""
                            }`}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>

          {!loading && suggestions.length > 0 && (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full py-2.5 px-3 text-xs font-semibold text-accent-bright hover:text-white bg-accent-blue/10 hover:bg-accent-blue/20 border-t border-white/5 transition-colors text-center"
            >
              See all results for &ldquo;{query.trim()}&rdquo;
            </button>
          )}
        </div>
      )}
    </div>
  );
}
