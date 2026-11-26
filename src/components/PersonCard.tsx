"use client";

import Image from "next/image";
import Link from "next/link";
import { TMDB_IMG } from "@/utils/api";

interface PersonCardProps {
  person: {
    id: number;
    name: string;
    profile_path?: string | null;
    character?: string;
    job?: string;
    known_for_department?: string;
    known_for?: any[];
  };
  variant?: "carousel" | "grid";
}

export default function PersonCard({
  person,
  variant = "carousel",
}: PersonCardProps) {
  const imgUrl = TMDB_IMG.profile(person.profile_path, "w185");
  const subtitle =
    person.character ||
    person.job ||
    person.known_for
      ?.slice(0, 2)
      .map((k) => k.title || k.name)
      .filter(Boolean)
      .join(", ") ||
    person.known_for_department ||
    "";

  return (
    <Link
      href={`/person?id=${person.id}`}
      className={`group block rounded-2xl p-3 transition-all duration-200 border border-accent-blue/15 bg-bg-card/70 hover:bg-bg-elevated hover:border-accent-blue/40 hover:-translate-y-1 ${
        variant === "carousel" ? "flex-shrink-0 w-[144px] sm:w-[156px]" : "w-full"
      }`}
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-bg-elevated border border-white/10 mb-3">
        {imgUrl ? (
          <Image
            src={imgUrl}
            alt={person.name}
            fill
            sizes="160px"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/20">
            <svg className="w-11 h-11" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          </div>
        )}
      </div>
      <p className="text-sm font-semibold text-white/95 group-hover:text-gold transition-colors truncate leading-tight">
        {person.name}
      </p>
      {subtitle && (
        <p className="text-xs text-white/45 truncate mt-1 leading-snug">
          {subtitle}
        </p>
      )}
    </Link>
  );
}
