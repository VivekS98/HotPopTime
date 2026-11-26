"use client";

import Link from "next/link";
import MovieCard from "@/components/MovieCard";
import PersonCard from "@/components/PersonCard";
import Pagination from "@/components/Pagination";
import { getFetchList } from "@/utils/fetchList";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const CATEGORY_LABELS: Record<string, string> = {
  now_playing: "Now Playing",
  popular: "Popular",
  top_rated: "Top Rated",
  upcoming: "Coming Soon",
  airing_today: "Airing Today",
  on_the_air: "On The Air",
  trending: "Trending",
  similar: "Similar Titles",
  recommendations: "Recommended Titles",
  production: "Studio Catalog",
  network: "Network Originals",
  people: "Popular Cast & Creators",
  search: "Search Results",
};

export default function ListPage() {
  const [list, setList] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const query = params.get("query") || "";
  const genere = params.get("genere") || "popular";
  const id = params.get("id") || "0";
  const type = params.get("type") || "movie";
  const customName = params.get("name") || "";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: "smooth" });

    getFetchList({ items: [type, genere, id], page, query })
      .then((data) => {
        if (cancelled) return;
        setList(data.list ?? []);
        setTotal(data.total ?? 0);
        setTotalResults(data.totalResults ?? 0);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [type, id, page, genere, query]);

  const isSearch = genere === "search";
  const isPeoplePage = genere === "people" || type === "person";

  const heading = isSearch
    ? `Results for "${query}"`
    : customName
    ? customName
    : CATEGORY_LABELS[genere] ?? genere.replace(/_/g, " ");

  const subBadge = isPeoplePage
    ? "People"
    : type === "multi" || type === "all"
    ? "All Media"
    : type === "tv"
    ? "TV Shows"
    : "Movies";

  const switchSearchScope = (nextType: string) => {
    router.push(
      `/list?type=${nextType}&genere=search&query=${encodeURIComponent(query)}&page=1`
    );
  };

  return (
    <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span
            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold mb-3"
            style={{
              background:
                type === "tv"
                  ? "rgba(59,130,246,0.16)"
                  : "rgba(245,197,24,0.14)",
              border:
                type === "tv"
                  ? "1px solid rgba(59,130,246,0.35)"
                  : "1px solid rgba(245,197,24,0.35)",
              color: type === "tv" ? "#93c5fd" : "#f5c518",
            }}
          >
            {subBadge}
          </span>
          <h1 className="font-outfit font-black text-3xl sm:text-4xl text-white tracking-tight">
            {heading}
          </h1>
          {!loading && totalResults > 0 && (
            <p className="text-white/45 text-sm mt-1.5 tabular-nums">
              {totalResults.toLocaleString()} results • Page {page} of {total}
            </p>
          )}
        </div>

        {/* Search scope tabs */}
        {isSearch && (
          <div className="inline-flex rounded-full p-1 bg-white/5 border border-accent-blue/20 self-start">
            {[
              { id: "multi", label: "All" },
              { id: "movie", label: "Movies" },
              { id: "tv", label: "TV Shows" },
              { id: "person", label: "People" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchSearchScope(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  type === tab.id || (tab.id === "multi" && type === "all")
                    ? "bg-gold text-bg-primary"
                    : "text-white/55 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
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
      ) : list.length === 0 ? (
        <div className="glass-card p-12 text-center max-w-lg mx-auto my-10">
          <h2 className="font-outfit font-bold text-xl text-white mb-2">
            Nothing found
          </h2>
          <p className="text-white/50 text-sm mb-6">
            {isSearch
              ? `No matches found for "${query}". Try another spelling or switch tabs.`
              : "No titles available for this category right now."}
          </p>
          <Link href="/discover" className="btn-gold px-6 py-2.5 text-sm">
            Explore Discover Hub
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-7 gap-x-4 gap-y-7">
            {list.map((item: any, idx: number) => {
              const itemIsPerson =
                isPeoplePage || item.media_type === "person";
              if (itemIsPerson) {
                return (
                  <PersonCard
                    key={`person-${item.id}-${idx}`}
                    person={item}
                    variant="grid"
                  />
                );
              }
              const cardType =
                item.media_type === "tv" || type === "tv" ? "tv" : "movie";
              return (
                <MovieCard
                  key={`${cardType}-${item.id}-${idx}`}
                  movie={item}
                  type={cardType}
                  fluid
                  showMediaBadge={type === "multi" || type === "all"}
                />
              );
            })}
          </div>
          <Pagination total={total} />
        </>
      )}
    </div>
  );
}
