"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import MovieCard from "@/components/MovieCard";
import { fetchCollectionDetails, TMDB_IMG } from "@/utils/api";

export default function CollectionPage() {
  const params = useSearchParams();
  const id = params.get("id") || "0";

  const [collection, setCollection] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setCollection(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });

    fetchCollectionDetails(id)
      .then((res) => {
        if (cancelled) return;
        if (!res || !res.id) {
          setError("Collection not found.");
          return;
        }
        setCollection(res);
        document.title = `${res.name} — HotPopTime`;
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          setError("Could not load collection right now.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const sortedParts = useMemo(() => {
    const parts = [...(collection?.parts || [])];
    return parts.sort((a, b) => {
      const da = a.release_date || "9999-12-31";
      const db = b.release_date || "9999-12-31";
      return da.localeCompare(db);
    });
  }, [collection?.parts]);

  const avgRating = useMemo(() => {
    const rated = sortedParts.filter((p) => (p.vote_average || 0) > 0);
    if (!rated.length) return null;
    const sum = rated.reduce((acc, p) => acc + p.vote_average, 0);
    return (sum / rated.length).toFixed(1);
  }, [sortedParts]);

  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 pt-24">
        <h1 className="font-outfit font-bold text-2xl text-white mb-2">{error}</h1>
        <Link href="/" className="btn-gold px-6 py-2.5 text-sm mt-4">
          Back to Home
        </Link>
      </div>
    );
  }

  if (!collection?.id) return <Loading />;

  const backdropUrl = TMDB_IMG.backdrop(collection.backdrop_path, "original");
  const posterUrl = TMDB_IMG.poster(collection.poster_path, "w500");

  return (
    <div className="min-h-screen pb-20">
      {/* Hero Banner */}
      <div className="relative w-full h-[50vh] min-h-[360px] max-h-[520px] overflow-hidden">
        {backdropUrl ? (
          <Image
            src={backdropUrl}
            alt={collection.name}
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
              "linear-gradient(95deg, #08091a 0%, rgba(8,9,26,0.78) 50%, rgba(8,9,26,0.35) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,9,26,0.6) 0%, transparent 40%, #08091a 100%)",
          }}
        />
      </div>

      {/* Main Content */}
      <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 -mt-52 relative z-10">
        <div className="flex flex-col md:flex-row gap-8 items-stretch md:items-start mb-14">
          {posterUrl && (
            <div className="relative w-[200px] sm:w-[230px] aspect-[2/3] rounded-3xl overflow-hidden poster-glow flex-shrink-0 mx-auto md:mx-0">
              <Image
                src={posterUrl}
                alt={collection.name}
                fill
                priority
                sizes="230px"
                className="object-cover"
              />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-gold/15 border border-gold/35 text-gold">
                Film Collection
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white/80 tabular-nums">
                {sortedParts.length} Films
              </span>
              {avgRating && (
                <span className="rating-badge">★ {avgRating} avg</span>
              )}
            </div>

            <h1 className="font-outfit font-black text-3xl sm:text-5xl text-white tracking-tight mb-4">
              {collection.name}
            </h1>

            {collection.overview && (
              <p className="text-white/70 text-sm sm:text-base leading-relaxed max-w-3xl">
                {collection.overview}
              </p>
            )}
          </div>
        </div>

        {/* Chronological Grid */}
        <div className="mb-6">
          <h2 className="font-outfit font-bold text-2xl text-white">
            Movies in Order
          </h2>
          <div className="section-line w-32 mt-1.5" />
        </div>

        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-7 gap-x-5 gap-y-8">
          {sortedParts.map((movie, idx) => (
            <div key={movie.id} className="relative">
              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-bold text-gold tabular-nums">
                  Part {idx + 1}
                </span>
                {movie.release_date && (
                  <span className="text-xs text-white/40 tabular-nums">
                    ({new Date(movie.release_date).getFullYear()})
                  </span>
                )}
              </div>
              <MovieCard movie={movie} type="movie" fluid />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
