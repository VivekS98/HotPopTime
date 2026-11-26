"use client";

import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { width: 130, height: 16, className: "h-[18px] w-auto" },
  md: { width: 170, height: 21, className: "h-[17px] min-[400px]:h-[20px] sm:h-[26px] w-auto" },
  lg: { width: 280, height: 35, className: "h-[26px] min-[400px]:h-[32px] sm:h-[40px] w-auto" },
};

export default function BrandLogo({ size = "md", className = "" }: BrandLogoProps) {
  const cfg = SIZE_MAP[size];
  return (
    <span className={`inline-flex items-center select-none ${className}`}>
      <Image
        src="/logo.png"
        alt="HotPopTime"
        width={cfg.width}
        height={cfg.height}
        priority
        className={`${cfg.className} object-contain transition-all duration-300 drop-shadow-[0_0_12px_rgba(245,197,24,0.28)] group-hover:drop-shadow-[0_0_20px_rgba(245,197,24,0.55)]`}
      />
    </span>
  );
}
