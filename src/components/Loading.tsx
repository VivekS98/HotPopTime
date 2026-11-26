"use client";

import BrandLogo from "./BrandLogo";

export default function Loading() {
  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center"
      style={{ background: "var(--bg-primary)" }}
    >
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full opacity-30 animate-pulse"
          style={{
            background: "radial-gradient(circle, rgba(59,130,246,0.2) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full opacity-20 animate-pulse"
          style={{
            background: "radial-gradient(circle, rgba(245,197,24,0.16) 0%, transparent 70%)",
            animationDelay: "0.6s",
          }}
        />
      </div>

      <div className="relative flex flex-col items-center gap-6">
        <BrandLogo size="lg" />

        {/* Sleek progress bar */}
        <div className="w-48 h-1 rounded-full overflow-hidden bg-white/10">
          <div
            className="h-full w-1/2 rounded-full animate-pulse"
            style={{
              background: "linear-gradient(90deg, #f5c518, #3b82f6, #f5c518)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
