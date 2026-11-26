"use client";

import { useEffect } from "react";
import Image from "next/image";

interface LightboxModalProps {
  images: string[];
  activeIndex: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
  altPrefix?: string;
}

export default function LightboxModal({
  images,
  activeIndex,
  onChangeIndex,
  onClose,
  altPrefix = "Gallery photo",
}: LightboxModalProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChangeIndex((activeIndex + 1) % images.length);
      if (e.key === "ArrowLeft")
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIndex, images.length, onChangeIndex, onClose]);

  if (activeIndex === null || !images[activeIndex]) return null;

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Image lightbox"
    >
      <div
        className="absolute inset-0 bg-bg-primary/95 backdrop-blur-lg"
        onClick={onClose}
      />

      <button
        onClick={onClose}
        className="fixed top-5 right-5 z-20 w-10 h-10 rounded-full flex items-center justify-center bg-bg-elevated border border-white/15 text-white hover:bg-accent-blue/25 transition-colors"
        aria-label="Close image viewer"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {images.length > 1 && (
        <>
          <button
            onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
            className="fixed left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full flex items-center justify-center bg-bg-elevated/90 border border-accent-blue/30 text-white hover:bg-accent-blue/30 transition-colors"
            aria-label="Previous image"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
            className="fixed right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full flex items-center justify-center bg-bg-elevated/90 border border-accent-blue/30 text-white hover:bg-accent-blue/30 transition-colors"
            aria-label="Next image"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      <div className="relative z-10 w-full max-w-5xl max-h-[85dvh] flex flex-col items-center gap-3">
        <div className="relative w-full h-[72dvh] rounded-2xl overflow-hidden border border-white/10 bg-black/60">
          <Image
            src={images[activeIndex]}
            alt={`${altPrefix} ${activeIndex + 1}`}
            fill
            className="object-contain"
            sizes="90vw"
          />
        </div>
        <div className="text-xs font-medium text-white/60 tabular-nums">
          {activeIndex + 1} / {images.length}
        </div>
      </div>
    </div>
  );
}
