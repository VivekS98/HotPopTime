"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import MovieCard from "@/components/MovieCard";
import LightboxModal from "@/components/LightboxModal";
import { fetchPersonDetails, TMDB_IMG } from "@/utils/api";

function calculateAge(birthday?: string | null, deathday?: string | null): number | null {
  if (!birthday) return null;
  const birth = new Date(birthday);
  const end = deathday ? new Date(deathday) : new Date();
  let age = end.getFullYear() - birth.getFullYear();
  const m = end.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) age--;
  return age >= 0 ? age : null;
}

export default function PersonPage() {
  const params = useSearchParams();
  const id = params.get("id") || "0";

  const [person, setPerson] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [bioExpanded, setBioExpanded] = useState(false);

  // Filmography filters
  const [roleFilter, setRoleFilter] = useState<"all" | "cast" | "crew">("all");
  const [mediaFilter, setMediaFilter] = useState<"all" | "movie" | "tv">("all");
  const [sortBy, setSortBy] = useState<"popularity" | "rating" | "newest">("popularity");
  const [viewMode, setViewMode] = useState<"grid" | "timeline">("grid");

  // Photo lightbox
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setPerson(null);
    setError(null);
    setBioExpanded(false);
    window.scrollTo({ top: 0, behavior: "smooth" });

    fetchPersonDetails(id)
      .then((res) => {
        if (cancelled) return;
        if (!res || !res.id) {
          setError("Person not found.");
          return;
        }
        setPerson(res);
        document.title = `${res.name} — HotPopTime`;
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          setError("Could not load this profile right now.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const rawCast: any[] = useMemo(
    () => (person?.combined_credits?.cast || []).map((c: any) => ({ ...c, _roleGroup: "cast" })),
    [person?.combined_credits?.cast]
  );
  const rawCrew: any[] = useMemo(
    () => (person?.combined_credits?.crew || []).map((c: any) => ({ ...c, _roleGroup: "crew" })),
    [person?.combined_credits?.crew]
  );

  // Known For top highlights (deduplicated by media_type+id)
  const knownFor = useMemo(() => {
    const primary =
      person?.known_for_department === "Acting"
        ? rawCast
        : rawCrew.length > 0
        ? rawCrew
        : rawCast;
    const seen = new Set<string>();
    const unique: any[] = [];
    for (const item of primary) {
      if (!item.poster_path) continue;
      const key = `${item.media_type}-${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
    }
    return unique
      .sort((a, b) => (b.vote_count || 0) * 0.4 + (b.popularity || 0) - ((a.vote_count || 0) * 0.4 + (a.popularity || 0)))
      .slice(0, 10);
  }, [person?.known_for_department, rawCast, rawCrew]);

  // Filtered & sorted filmography
  const filmography = useMemo(() => {
    const combined =
      roleFilter === "cast"
        ? rawCast
        : roleFilter === "crew"
        ? rawCrew
        : [...rawCast, ...rawCrew];

    // Deduplicate by media_type + id, merging roles
    const map = new Map<string, any>();
    for (const item of combined) {
      if (mediaFilter !== "all" && item.media_type !== mediaFilter) continue;
      const key = `${item.media_type}-${item.id}`;
      const roleLabel = item.character || item.job || "";
      if (map.has(key)) {
        const existing = map.get(key);
        if (roleLabel && !existing._roles.includes(roleLabel)) {
          existing._roles.push(roleLabel);
        }
      } else {
        map.set(key, { ...item, _roles: roleLabel ? [roleLabel] : [] });
      }
    }

    const list = Array.from(map.values());
    if (sortBy === "rating") {
      list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    } else if (sortBy === "newest") {
      list.sort((a, b) => {
        const da = a.release_date || a.first_air_date || "0000";
        const db = b.release_date || b.first_air_date || "0000";
        return db.localeCompare(da);
      });
    } else {
      list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }
    return list;
  }, [rawCast, rawCrew, roleFilter, mediaFilter, sortBy]);

  const photos: string[] = useMemo(
    () =>
      (person?.images?.profiles || [])
        .slice(0, 16)
        .map((p: any) => TMDB_IMG.profile(p.file_path, "original")!)
        .filter(Boolean),
    [person?.images?.profiles]
  );

  if (error) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-4">
        <h1 className="font-outfit font-bold text-2xl text-white mb-2">{error}</h1>
        <Link href="/" className="btn-gold px-6 py-2.5 text-sm mt-4">
          Back to Home
        </Link>
      </div>
    );
  }

  if (!person?.id) return <Loading />;

  const profileUrl = TMDB_IMG.profile(person.profile_path, "h632");
  const age = calculateAge(person.birthday, person.deathday);
  const bioIsLong = (person.biography?.length || 0) > 520;
  const ext = person.external_ids || {};

  return (
    <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-20">
      {/* ══════════════════════════════════════
          PROFILE HEADER
      ══════════════════════════════════════ */}
      <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-stretch md:items-start">
        {/* Portrait + Personal Info */}
        <div className="w-full md:w-[270px] flex-shrink-0">
          <div className="relative aspect-[2/3] max-w-[260px] mx-auto md:max-w-none w-full rounded-3xl overflow-hidden poster-glow bg-bg-card">
            {profileUrl ? (
              <Image
                src={profileUrl}
                alt={person.name}
                fill
                priority
                sizes="270px"
                className="object-cover object-top"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-white/20">
                <svg className="w-20 h-20" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </div>
            )}
          </div>

          {/* Personal Facts Card */}
          <div className="mt-5 glass-card p-5 space-y-3.5 text-sm">
            <h2 className="font-outfit font-bold text-base text-white">Personal Info</h2>
            {person.known_for_department && (
              <div>
                <p className="text-xs font-semibold text-accent-bright/80">Known For</p>
                <p className="text-white/90 font-medium mt-0.5">{person.known_for_department}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-accent-bright/80">Known Credits</p>
              <p className="text-white/90 font-medium mt-0.5 tabular-nums">
                {rawCast.length + rawCrew.length}
              </p>
            </div>
            {person.birthday && (
              <div>
                <p className="text-xs font-semibold text-accent-bright/80">Born</p>
                <p className="text-white/90 font-medium mt-0.5 tabular-nums">
                  {person.birthday}
                  {age !== null && !person.deathday ? ` (${age} years old)` : ""}
                </p>
              </div>
            )}
            {person.deathday && (
              <div>
                <p className="text-xs font-semibold text-accent-bright/80">Died</p>
                <p className="text-white/90 font-medium mt-0.5 tabular-nums">
                  {person.deathday}
                  {age !== null ? ` (aged ${age})` : ""}
                </p>
              </div>
            )}
            {person.place_of_birth && (
              <div>
                <p className="text-xs font-semibold text-accent-bright/80">Place of Birth</p>
                <p className="text-white/90 font-medium mt-0.5">{person.place_of_birth}</p>
              </div>
            )}

            {/* Social / External Links */}
            {(ext.imdb_id || ext.instagram_id || ext.twitter_id || person.homepage) && (
              <div className="pt-2 flex flex-wrap gap-2">
                {ext.imdb_id && (
                  <a
                    href={`https://www.imdb.com/name/${ext.imdb_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg text-xs font-black bg-gold text-bg-primary hover:brightness-110 transition-all"
                  >
                    IMDb
                  </a>
                )}
                {ext.instagram_id && (
                  <a
                    href={`https://instagram.com/${ext.instagram_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/10 hover:bg-accent-blue/25 text-white transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {ext.twitter_id && (
                  <a
                    href={`https://x.com/${ext.twitter_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/10 hover:bg-accent-blue/25 text-white transition-colors"
                  >
                    X / Twitter
                  </a>
                )}
                {person.homepage && (
                  <a
                    href={person.homepage}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/10 hover:bg-accent-blue/25 text-white transition-colors"
                  >
                    Website
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Name, Biography, Known For */}
        <div className="flex-1 min-w-0">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 mb-3">
            {person.known_for_department || "Talent"}
          </span>

          <h1 className="font-outfit font-black text-4xl sm:text-5xl text-white tracking-tight mb-5">
            {person.name}
          </h1>

          {/* Biography */}
          <div className="mb-10 max-w-3xl">
            <h2 className="font-outfit font-bold text-base text-accent-bright mb-2.5">
              Biography
            </h2>
            {person.biography ? (
              <>
                <p
                  className={`text-white/75 text-sm sm:text-base leading-relaxed whitespace-pre-line ${
                    !bioExpanded && bioIsLong ? "line-clamp-6" : ""
                  }`}
                >
                  {person.biography}
                </p>
                {bioIsLong && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((v) => !v)}
                    className="mt-2.5 text-xs font-bold text-gold hover:text-gold-light transition-colors"
                  >
                    {bioExpanded ? "Show less" : "Read full biography"}
                  </button>
                )}
              </>
            ) : (
              <p className="text-sm text-white/45">
                No biography available for {person.name} yet.
              </p>
            )}
          </div>

          {/* Known For Row */}
          {knownFor.length > 0 && (
            <div className="mb-10">
              <h2 className="font-outfit font-bold text-xl text-white">Known For</h2>
              <div className="section-line w-24 mt-1.5 mb-5" />
              <div className="scroll-row flex gap-4 pb-2">
                {knownFor.map((item) => (
                  <MovieCard
                    key={`${item.media_type}-${item.id}`}
                    movie={item}
                    type={item.media_type}
                    showMediaBadge
                    subtitle={item.character || item.job}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Portrait Gallery */}
          {photos.length > 1 && (
            <div className="mb-10">
              <h2 className="font-outfit font-bold text-xl text-white">Photos</h2>
              <div className="section-line w-20 mt-1.5 mb-5" />
              <div className="scroll-row flex gap-3 pb-2">
                {photos.slice(0, 12).map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="relative flex-shrink-0 w-28 sm:w-32 aspect-[2/3] rounded-2xl overflow-hidden border border-white/10 hover:border-gold/55 transition-all group"
                  >
                    <Image
                      src={url}
                      alt={`${person.name} photo ${idx + 1}`}
                      fill
                      sizes="140px"
                      className="object-cover object-top group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════
          COMPLETE FILMOGRAPHY
      ══════════════════════════════════════ */}
      <section className="mt-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-outfit font-bold text-2xl sm:text-3xl text-white">
              Complete Filmography
            </h2>
            <p className="text-xs text-white/45 mt-1 tabular-nums">
              Showing {filmography.length} titles
            </p>
            <div className="section-line w-36 mt-2" />
          </div>

          {/* Filter controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Role tabs */}
            <div className="inline-flex rounded-full p-0.5 bg-white/5 border border-accent-blue/20">
              {(
                [
                  { id: "all", label: "All Roles" },
                  { id: "cast", label: `Acting (${rawCast.length})` },
                  { id: "crew", label: `Crew (${rawCrew.length})` },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRoleFilter(r.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    roleFilter === r.id
                      ? "bg-gold text-bg-primary"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Media tabs */}
            <div className="inline-flex rounded-full p-0.5 bg-white/5 border border-accent-blue/20">
              {(["all", "movie", "tv"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMediaFilter(m)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    mediaFilter === m
                      ? "bg-accent-blue text-white"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {m === "all" ? "All" : m === "movie" ? "Movies" : "TV"}
                </button>
              ))}
            </div>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort filmography"
              className="bg-bg-card border border-accent-blue/25 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-gold"
            >
              <option value="popularity" className="bg-bg-secondary">Most Popular</option>
              <option value="rating" className="bg-bg-secondary">Highest Rated</option>
              <option value="newest" className="bg-bg-secondary">Newest First</option>
            </select>

            {/* View mode */}
            <div className="inline-flex rounded-full p-0.5 bg-white/5 border border-accent-blue/20">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                  viewMode === "grid" ? "bg-white/15 text-white" : "text-white/45"
                }`}
              >
                Posters
              </button>
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                  viewMode === "timeline" ? "bg-white/15 text-white" : "text-white/45"
                }`}
              >
                List
              </button>
            </div>
          </div>
        </div>

        {filmography.length === 0 ? (
          <div className="glass-card p-10 text-center text-sm text-white/50">
            No credits match the selected filters.
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 gap-x-4 gap-y-6">
            {filmography.slice(0, 60).map((item) => (
              <MovieCard
                key={`${item.media_type}-${item.id}`}
                movie={item}
                type={item.media_type}
                fluid
                showMediaBadge
                subtitle={item._roles.slice(0, 2).join(" • ") || undefined}
              />
            ))}
          </div>
        ) : (
          <div className="glass-card divide-y divide-white/5 overflow-hidden">
            {filmography.map((item) => {
              const date = item.release_date || item.first_air_date;
              const year = date ? new Date(date).getFullYear() : "TBA";
              return (
                <Link
                  key={`${item.media_type}-${item.id}`}
                  href={`/info?type=${item.media_type}&id=${item.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-accent-blue/10 transition-colors group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-xs font-bold text-gold tabular-nums w-12 flex-shrink-0">
                      {year}
                    </span>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded flex-shrink-0"
                      style={{
                        background:
                          item.media_type === "tv"
                            ? "rgba(59,130,246,0.16)"
                            : "rgba(245,197,24,0.14)",
                        color: item.media_type === "tv" ? "#93c5fd" : "#fde68a",
                      }}
                    >
                      {item.media_type === "tv" ? "TV" : "Film"}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white group-hover:text-gold transition-colors truncate">
                        {item.title || item.name}
                      </p>
                      {item._roles.length > 0 && (
                        <p className="text-xs text-white/50 truncate">
                          as {item._roles.join(", ")}
                        </p>
                      )}
                    </div>
                  </div>

                  {item.vote_average > 0 && (
                    <span className="text-xs font-bold text-gold tabular-nums flex-shrink-0">
                      ★ {item.vote_average.toFixed(1)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <LightboxModal
        images={photos}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
        altPrefix={person.name}
      />
    </div>
  );
}
