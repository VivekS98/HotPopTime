"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import MovieCard from "@/components/MovieCard";
import Pagination from "@/components/Pagination";
import { discoverMedia } from "@/utils/api";
import { DECADES, GENRES, LANGUAGES, SORT_OPTIONS } from "@/utils/filters";

export default function DiscoverPage() {
  const router = useRouter();
  const params = useSearchParams();

  const type: "movie" | "tv" = params.get("type") === "tv" ? "tv" : "movie";
  const page = Number(params.get("page")) || 1;
  const sortBy = params.get("sort") || "popularity.desc";
  const minRating = Number(params.get("minRating")) || 0;
  const yearFrom = params.get("from") || "";
  const yearTo = params.get("to") || "";
  const language = params.get("lang") || "all";
  const keyword = params.get("keyword") || "";
  const company = params.get("company") || "";
  const network = params.get("network") || "";
  const tagName = params.get("name") || "";
  const genreParam = params.get("genre") || "";

  const selectedGenres = genreParam
    .split(",")
    .map((s) => Number(s))
    .filter((n) => !Number.isNaN(n) && n > 0);

  const [results, setResults] = useState<any[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === "" || v === "all" || v === "0") {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      if (resetPage) next.set("page", "1");
      router.push(`/discover?${next.toString()}`);
    },
    [params, router]
  );

  const toggleGenre = (gid: number) => {
    const exists = selectedGenres.includes(gid);
    const next = exists
      ? selectedGenres.filter((id) => id !== gid)
      : [...selectedGenres, gid];
    updateParams({ genre: next.length ? next.join(",") : null });
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    document.title = `Discover ${type === "tv" ? "TV Shows" : "Movies"} — HotPopTime`;

    discoverMedia({
      type,
      genres: selectedGenres,
      sortBy,
      page,
      minRating,
      yearFrom,
      yearTo,
      language,
      keyword,
      company,
      network,
    })
      .then((res) => {
        if (cancelled) return;
        setResults(res.results || []);
        setTotalPages(Math.min(res.total_pages || 0, 500));
        setTotalResults(res.total_results || 0);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    type,
    genreParam,
    sortBy,
    page,
    minRating,
    yearFrom,
    yearTo,
    language,
    keyword,
    company,
    network,
  ]);

  const handleSurpriseFromResults = () => {
    if (!results.length) return;
    const pick = results[Math.floor(Math.random() * results.length)];
    router.push(`/info?type=${type}&id=${pick.id}`);
  };

  const hasActiveFilters =
    selectedGenres.length > 0 ||
    minRating > 0 ||
    Boolean(yearFrom) ||
    language !== "all" ||
    Boolean(keyword) ||
    Boolean(company) ||
    Boolean(network) ||
    sortBy !== "popularity.desc";

  const genres = GENRES[type];
  const sortOptions = SORT_OPTIONS[type];
  const activeFilterCount =
    selectedGenres.length +
    (minRating > 0 ? 1 : 0) +
    (yearFrom ? 1 : 0) +
    (language !== "all" ? 1 : 0) +
    (sortBy !== "popularity.desc" ? 1 : 0) +
    (keyword || company || network ? 1 : 0);

  return (
    <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-outfit font-black text-3xl sm:text-4xl text-white tracking-tight">
            Discover {type === "tv" ? "TV Shows" : "Movies"}
          </h1>
          <p className="text-sm text-white/50 mt-1 tabular-nums">
            {loading
              ? "Searching catalog…"
              : `${totalResults.toLocaleString()} matching titles`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Type switcher */}
          <div
            className="inline-flex rounded-full p-1"
            style={{
              background: "rgba(59,130,246,0.08)",
              border: "1px solid rgba(59,130,246,0.2)",
            }}
          >
            <button
              type="button"
              onClick={() =>
                router.push("/discover?type=movie")
              }
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                type === "movie"
                  ? "bg-gold-gradient text-bg-primary shadow-gold-sm"
                  : "text-white/55 hover:text-white"
              }`}
            >
              Movies
            </button>
            <button
              type="button"
              onClick={() =>
                router.push("/discover?type=tv")
              }
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                type === "tv"
                  ? "bg-blue-gradient text-white shadow-blue-sm"
                  : "text-white/55 hover:text-white"
              }`}
            >
              TV Shows
            </button>
          </div>

          {results.length > 0 && (
            <button
              type="button"
              onClick={handleSurpriseFromResults}
              className="btn-gold px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              Surprise Me
            </button>
          )}
        </div>
      </div>

      {/* Mobile filter toggle */}
      <button
        type="button"
        onClick={() => setFiltersOpen((v) => !v)}
        aria-expanded={filtersOpen}
        aria-controls="discover-filters"
        className="md:hidden w-full mb-4 flex items-center justify-between px-4 py-3 rounded-2xl bg-bg-card border border-accent-blue/25 text-sm font-semibold text-white"
      >
        <span className="inline-flex items-center gap-2">
          <svg className="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          Filters &amp; sorting
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-gold text-bg-primary text-[11px] font-bold tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </span>
        <svg
          className={`w-4 h-4 text-white/60 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Filter Panel */}
      <div
        id="discover-filters"
        className={`glass-card p-5 sm:p-6 mb-8 space-y-5 ${filtersOpen ? "" : "hidden md:block"}`}
      >
        {/* Active special tag (keyword / studio / network) */}
        {(keyword || company || network) && (
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-white/5">
            <span className="text-xs font-semibold text-white/50">Active filter:</span>
            <button
              type="button"
              onClick={() =>
                updateParams({ keyword: null, company: null, network: null, name: null })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gold/15 border border-gold/40 text-gold hover:bg-gold/25 transition-colors"
            >
              {keyword ? `#${tagName || keyword}` : tagName || company || network}
              <span aria-hidden="true">×</span>
            </button>
          </div>
        )}

        {/* Genres */}
        <div>
          <p className="text-xs font-bold text-accent-bright mb-2.5">Genres</p>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => {
              const active = selectedGenres.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenre(g.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                    active
                      ? "bg-gold text-bg-primary border-gold font-bold shadow-gold-sm"
                      : "bg-bg-elevated/70 border-accent-blue/20 text-white/75 hover:border-accent-bright/50 hover:text-white"
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls row: Sort, Rating, Decade, Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-white/5">
          {/* Sort */}
          <div>
            <label htmlFor="discover-sort" className="block text-xs font-bold text-accent-bright mb-2">
              Sort By
            </label>
            <select
              id="discover-sort"
              value={sortBy}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="w-full bg-bg-elevated border border-accent-blue/25 rounded-xl px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-gold"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-bg-secondary">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Language */}
          <div>
            <label htmlFor="discover-lang" className="block text-xs font-bold text-accent-bright mb-2">
              Original Language
            </label>
            <select
              id="discover-lang"
              value={language}
              onChange={(e) => updateParams({ lang: e.target.value })}
              className="w-full bg-bg-elevated border border-accent-blue/25 rounded-xl px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-gold"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-bg-secondary">
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {/* Min Rating */}
          <div>
            <p className="text-xs font-bold text-accent-bright mb-2">Minimum Rating</p>
            <div className="flex items-center gap-1.5">
              {[0, 6, 7, 8].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => updateParams({ minRating: r === 0 ? null : String(r) })}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    minRating === r
                      ? "bg-gold text-bg-primary border-gold"
                      : "bg-bg-elevated border-white/10 text-white/65 hover:text-white"
                  }`}
                >
                  {r === 0 ? "Any" : `${r}+`}
                </button>
              ))}
            </div>
          </div>

          {/* Decade */}
          <div>
            <label htmlFor="discover-decade" className="block text-xs font-bold text-accent-bright mb-2">
              Release Era
            </label>
            <select
              id="discover-decade"
              value={`${yearFrom}-${yearTo}`}
              onChange={(e) => {
                const [f, t] = e.target.value.split("-");
                updateParams({ from: f || null, to: t || null });
              }}
              className="w-full bg-bg-elevated border border-accent-blue/25 rounded-xl px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-gold"
            >
              {DECADES.map((d) => (
                <option key={d.label} value={`${d.from}-${d.to}`} className="bg-bg-secondary">
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => router.push(`/discover?type=${type}`)}
              className="text-xs font-semibold text-white/50 hover:text-gold transition-colors"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-7 gap-x-4 gap-y-6">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i}>
              <div className="skeleton aspect-[2/3] w-full rounded-2xl" />
              <div className="skeleton h-3.5 w-3/4 mt-2.5 rounded" />
              <div className="skeleton h-2.5 w-1/3 mt-1.5 rounded" />
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <h2 className="font-outfit font-bold text-xl text-white mb-2">
            No matching titles
          </h2>
          <p className="text-sm text-white/50 mb-5">
            Try removing a genre or lowering the minimum rating.
          </p>
          <button
            type="button"
            onClick={() => router.push(`/discover?type=${type}`)}
            className="btn-gold px-5 py-2.5 text-xs"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-7 gap-x-4 gap-y-7">
            {results.map((movie) => (
              <MovieCard key={movie.id} movie={movie} type={type} fluid />
            ))}
          </div>
          <Pagination total={totalPages} />
        </>
      )}
    </div>
  );
}
