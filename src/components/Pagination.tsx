"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface Props {
  total: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

export default function Pagination({ total, currentPage, onPageChange }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const page = currentPage ?? (Number(params.get("page")) || 1);
  const cappedTotal = Math.min(total, 500);

  if (cappedTotal <= 1) return null;

  const hasPrev = page > 1;
  const hasNext = page < cappedTotal;

  const buildHref = (p: number) => {
    const next = new URLSearchParams(params.toString());
    next.set("page", String(p));
    return `${pathname}?${next.toString()}`;
  };

  const pages: number[] = [];
  const delta = 2;
  for (
    let i = Math.max(1, page - delta);
    i <= Math.min(cappedTotal, page + delta);
    i++
  ) {
    pages.push(i);
  }

  const showLeftEllipsis = pages[0] > 2;
  const showRightEllipsis = pages[pages.length - 1] < cappedTotal - 1;
  const showFirstPage = pages[0] > 1;
  const showLastPage = pages[pages.length - 1] < cappedTotal;

  const btnBase =
    "inline-flex items-center justify-center min-w-[38px] h-10 px-2.5 rounded-xl text-sm font-semibold tabular-nums transition-all duration-200";

  const renderControl = (
    targetPage: number,
    label: React.ReactNode,
    className: string,
    id?: string,
    ariaLabel?: string,
    isCurrent?: boolean
  ) => {
    if (onPageChange) {
      return (
        <button
          key={id || targetPage}
          type="button"
          id={id}
          onClick={() => onPageChange(targetPage)}
          aria-label={ariaLabel}
          aria-current={isCurrent ? "page" : undefined}
          className={className}
        >
          {label}
        </button>
      );
    }
    return (
      <Link
        key={id || targetPage}
        href={buildHref(targetPage)}
        id={id}
        aria-label={ariaLabel}
        aria-current={isCurrent ? "page" : undefined}
        className={className}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1.5 mt-12 mb-6 flex-wrap"
    >
      {hasPrev ? (
        renderControl(
          page - 1,
          <>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="hidden sm:inline text-xs ml-1">Prev</span>
          </>,
          `${btnBase} px-3 bg-white/5 hover:bg-accent-blue/15 border border-white/10 hover:border-accent-blue/40 text-white`,
          "pagination-prev",
          "Previous page"
        )
      ) : (
        <span className={`${btnBase} px-3 opacity-30 bg-white/5 border border-white/5 text-white/40`}>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="hidden sm:inline text-xs ml-1">Prev</span>
        </span>
      )}

      {showFirstPage && (
        <>
          {renderControl(
            1,
            "1",
            `${btnBase} bg-white/5 hover:bg-accent-blue/15 border border-white/10 hover:border-accent-blue/40 text-white`,
            "pagination-page-1"
          )}
          {showLeftEllipsis && <span className="text-white/30 text-sm px-1">…</span>}
        </>
      )}

      {pages.map((p) =>
        renderControl(
          p,
          String(p),
          `${btnBase} ${
            p === page
              ? "bg-gold text-bg-primary font-bold shadow-gold-sm pointer-events-none"
              : "bg-white/5 hover:bg-accent-blue/15 border border-white/10 hover:border-gold/40 text-white hover:text-gold"
          }`,
          `pagination-page-${p}`,
          `Page ${p}`,
          p === page
        )
      )}

      {showLastPage && (
        <>
          {showRightEllipsis && <span className="text-white/30 text-sm px-1">…</span>}
          {renderControl(
            cappedTotal,
            String(cappedTotal),
            `${btnBase} bg-white/5 hover:bg-accent-blue/15 border border-white/10 hover:border-accent-blue/40 text-white`,
            `pagination-page-${cappedTotal}`
          )}
        </>
      )}

      {hasNext ? (
        renderControl(
          page + 1,
          <>
            <span className="hidden sm:inline text-xs mr-1">Next</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </>,
          `${btnBase} px-3 bg-white/5 hover:bg-accent-blue/15 border border-white/10 hover:border-accent-blue/40 text-white`,
          "pagination-next",
          "Next page"
        )
      ) : (
        <span className={`${btnBase} px-3 opacity-30 bg-white/5 border border-white/5 text-white/40`}>
          <span className="hidden sm:inline text-xs mr-1">Next</span>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </span>
      )}
    </nav>
  );
}
