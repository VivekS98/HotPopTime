"use client";

import Link from "next/link";
import MovieCard from "./MovieCard";
import { useRef } from "react";

interface Props {
  list?: any[];
  type: "movie" | "tv" | string;
  genre: string;
  id?: string;
  ranked?: boolean;
  seeAllHref?: string;
  hideSeeAll?: boolean;
}

function SkeletonCard() {
  return (
    <div className="flex-shrink-0 w-[166px] sm:w-[178px]">
      <div className="skeleton rounded-2xl aspect-[2/3] w-full" />
      <div className="mt-2.5 space-y-1.5">
        <div className="skeleton h-3.5 rounded-md w-4/5" />
        <div className="skeleton h-2.5 rounded-md w-2/5" />
      </div>
    </div>
  );
}

export default function MovieList({
  list,
  type,
  genre,
  id,
  ranked = false,
  seeAllHref,
  hideSeeAll = false,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const computedSeeAll =
    seeAllHref ||
    (genre === "similar" || genre === "recommendations"
      ? `/list?type=${type}&genere=${genre}&id=${id || "0"}`
      : `/list?type=${type}&genere=${genre}`);

  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({
      left: dir === "right" ? 640 : -640,
      behavior: "smooth",
    });
  };

  if (list === undefined) {
    return (
      <div className="relative">
        <div className="flex gap-4 px-4 sm:px-6 lg:px-10 pb-2 overflow-hidden">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative group/row">
      {/* Left scroll arrow */}
      <button
        id={`scroll-left-${genre}`}
        type="button"
        onClick={() => scroll("left")}
        aria-label="Scroll left"
        className="hidden lg:flex absolute left-3 top-[40%] -translate-y-1/2 z-30 w-11 h-11 items-center justify-center rounded-full
          opacity-0 group-hover/row:opacity-100 focus:opacity-100 transition-all duration-200"
        style={{
          background: "rgba(8,9,26,0.9)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(59,130,246,0.35)",
          boxShadow: "0 6px 24px rgba(0,0,0,0.6)",
        }}
      >
        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* Right scroll arrow */}
      <button
        id={`scroll-right-${genre}`}
        type="button"
        onClick={() => scroll("right")}
        aria-label="Scroll right"
        className="hidden lg:flex absolute right-3 top-[40%] -translate-y-1/2 z-30 w-11 h-11 items-center justify-center rounded-full
          opacity-0 group-hover/row:opacity-100 focus:opacity-100 transition-all duration-200"
        style={{
          background: "rgba(8,9,26,0.9)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(59,130,246,0.35)",
          boxShadow: "0 6px 24px rgba(0,0,0,0.6)",
        }}
      >
        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Edge fades */}
      <div
        className="hidden sm:block absolute left-0 top-0 bottom-0 w-10 pointer-events-none z-10"
        style={{ background: "linear-gradient(90deg, var(--bg-primary), transparent)" }}
      />
      <div
        className="hidden sm:block absolute right-0 top-0 bottom-0 w-16 pointer-events-none z-10"
        style={{ background: "linear-gradient(270deg, var(--bg-primary), transparent)" }}
      />

      {/* Row */}
      <div
        ref={scrollRef}
        className={`scroll-row flex ${ranked ? "gap-3" : "gap-4"} px-4 sm:px-6 lg:px-10 py-3`}
      >
        {list.map((movie, idx) => (
          <MovieCard
            key={`${movie?.id ?? idx}`}
            movie={movie}
            type={type}
            rank={ranked ? idx + 1 : undefined}
          />
        ))}

        {!hideSeeAll && list.length > 0 && (
          <Link
            href={computedSeeAll}
            id={`see-all-${genre}`}
            className="flex-shrink-0 w-[166px] sm:w-[178px] aspect-[2/3] self-start flex flex-col items-center justify-center rounded-2xl transition-all duration-200 gap-3 border border-accent-blue/20 bg-accent-blue/5 hover:bg-accent-blue/15 hover:border-accent-blue/45 group/all"
          >
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-accent-blue/15 border border-accent-blue/30 group-hover/all:scale-105 transition-transform">
              <svg className="w-5 h-5 text-accent-bright" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="text-center px-3">
              <p className="text-sm font-semibold text-accent-bright">See all</p>
              <p className="text-xs text-white/40 mt-0.5 capitalize">
                {genre.replace(/_/g, " ")}
              </p>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
