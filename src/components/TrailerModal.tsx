"use client";

import { useEffect } from "react";

export interface VideoItem {
  id: string;
  key: string;
  name: string;
  type: string;
  site: string;
  official?: boolean;
}

interface TrailerModalProps {
  videos: VideoItem[];
  activeKey: string | null;
  onSelectKey: (key: string) => void;
  onClose: () => void;
  title?: string;
}

export default function TrailerModal({
  videos,
  activeKey,
  onSelectKey,
  onClose,
  title,
}: TrailerModalProps) {
  useEffect(() => {
    if (!activeKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [activeKey, onClose]);

  if (!activeKey) return null;

  const currentVideo = videos.find((v) => v.key === activeKey);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={currentVideo?.name || title || "Video player"}
    >
      <div
        className="absolute inset-0 bg-bg-primary/90 backdrop-blur-md"
        onClick={onClose}
      />

      <div
        className="relative z-10 w-full flex flex-col gap-3"
        style={{ maxWidth: "min(64rem, calc((100dvh - 9rem) * 16 / 9))" }}
      >
        <div className="flex items-center justify-between gap-4 px-1">
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-outfit font-bold text-white truncate">
              {currentVideo?.name || title || "Trailer"}
            </p>
            {currentVideo?.type && (
              <span className="text-xs text-accent-bright font-medium">
                {currentVideo.type}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-bg-elevated/90 hover:bg-accent-blue/25 border border-white/10 text-white transition-colors"
            aria-label="Close video player"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-accent-blue/25 bg-black shadow-blue">
          <iframe
            key={activeKey}
            src={`https://www.youtube.com/embed/${activeKey}?autoplay=1&rel=0`}
            title={currentVideo?.name || "YouTube video player"}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        {videos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scroll-row">
            {videos.slice(0, 10).map((video) => {
              const isSelected = video.key === activeKey;
              return (
                <button
                  key={video.id || video.key}
                  onClick={() => onSelectKey(video.key)}
                  className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border text-left max-w-[220px] ${
                    isSelected
                      ? "bg-gold/15 border-gold/50 text-gold"
                      : "bg-bg-card/80 border-white/10 text-white/70 hover:text-white hover:border-accent-blue/40"
                  }`}
                >
                  <span className="block truncate">{video.name}</span>
                  <span className="block text-[10px] opacity-65 mt-0.5">{video.type}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
