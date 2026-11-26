"use client";

import { ReactNode, useEffect, useState, useCallback } from "react";
import Search from "./Search";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import WatchlistDrawer from "./WatchlistDrawer";
import BrandLogo from "./BrandLogo";
import { getTotalLibraryCount } from "@/utils/watchlist";

interface Props {
  children: ReactNode;
}

export default function Layout({ children }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [libCount, setLibCount] = useState(0);

  const pathname = usePathname();
  const params = useSearchParams();
  const type = params.get("type");
  const isTV = type === "tv";
  const isHeroOverlap =
    pathname === "/" ||
    pathname.startsWith("/info") ||
    pathname.startsWith("/collection");

  const updateCount = useCallback(() => {
    setLibCount(getTotalLibraryCount());
  }, []);

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 24);
  }, []);

  useEffect(() => {
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    updateCount();
    window.addEventListener("hotpop_update_all", updateCount);
    return () => window.removeEventListener("hotpop_update_all", updateCount);
  }, [updateCount]);

  useEffect(() => {
    setMobileSearch(false);
    setMobileNav(false);
  }, [pathname, params]);

  const navLinks = [
    {
      href: "/",
      label: "Movies",
      active: pathname === "/" && !isTV,
    },
    {
      href: "/?type=tv",
      label: "TV Shows",
      active: pathname === "/" && isTV,
    },
    {
      href: `/discover?type=${isTV ? "tv" : "movie"}`,
      label: "Discover",
      active: pathname.startsWith("/discover"),
    },
    {
      href: "/list?type=person&genere=people",
      label: "People",
      active:
        pathname.startsWith("/person") ||
        (pathname.startsWith("/list") && params.get("genere") === "people"),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Unified Persistent Navbar */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled || !isHeroOverlap || mobileNav || mobileSearch
            ? "glass-nav py-3"
            : "py-4 bg-gradient-to-b from-bg-primary/90 via-bg-primary/45 to-transparent"
        }`}
      >
        <div
          className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center gap-2 sm:gap-4"
          style={{ paddingTop: "env(safe-area-inset-top)" }}
        >
          {/* Logo matching favicon.jpg */}
          <Link
            href="/"
            id="nav-logo"
            className="flex items-center flex-shrink-0 group py-1"
            aria-label="HotPopTime Home"
          >
            <BrandLogo size="md" />
          </Link>

          {/* Primary Navigation — Desktop */}
          <nav className="hidden lg:flex items-center gap-1 ml-2" aria-label="Main navigation">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-all ${
                  link.active
                    ? "bg-gold/15 text-gold border border-gold/35"
                    : "text-white/65 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Multi-Search — Desktop */}
          <div className="hidden md:flex flex-1 max-w-md ml-auto">
            <Search />
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 ml-auto md:ml-0">
            {/* Mobile search toggle */}
            <button
              id="nav-mobile-search"
              type="button"
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-full btn-ghost"
              onClick={() => {
                setMobileSearch((v) => !v);
                setMobileNav(false);
              }}
              aria-label="Toggle search"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* Library Button */}
            <button
              id="nav-library-btn"
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative flex items-center gap-2 px-3 sm:px-3.5 h-9 rounded-full btn-ghost text-sm"
              aria-label="Open Library"
            >
              <svg className="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              <span className="hidden sm:inline font-semibold text-xs">Library</span>
              {libCount > 0 && (
                <span className="flex h-5 min-w-[20px] px-1 items-center justify-center rounded-full bg-accent-blue text-[10px] font-bold text-white tabular-nums">
                  {libCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-full btn-ghost"
              onClick={() => {
                setMobileNav((v) => !v);
                setMobileSearch(false);
              }}
              aria-label="Toggle menu"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileNav ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Search Drawer */}
        {mobileSearch && (
          <div className="md:hidden px-4 pt-3 pb-2 border-t border-white/5 mt-2">
            <Search isMobile onNavigate={() => setMobileSearch(false)} />
          </div>
        )}

        {/* Mobile Nav Links */}
        {mobileNav && (
          <nav
            className="lg:hidden px-4 pt-3 pb-2 border-t border-white/5 mt-2 flex flex-wrap gap-2"
            aria-label="Mobile navigation"
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  link.active
                    ? "bg-gold/15 text-gold border border-gold/35"
                    : "bg-white/5 text-white/75 border border-white/10"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${!isHeroOverlap ? "pt-[calc(76px+env(safe-area-inset-top))]" : ""}`}>
        {children}
      </main>

      {/* Rich Footer */}
      <footer className="relative mt-20 overflow-hidden border-t border-accent-blue/15 bg-bg-secondary/60">
        <div className="max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-[calc(3rem+env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-10 pb-10 border-b border-white/5">
            {/* Brand column */}
            <div className="col-span-2 md:col-span-5 space-y-4">
              <Link href="/" className="inline-block group">
                <BrandLogo size="md" />
              </Link>
              <p className="text-sm text-white/50 max-w-sm leading-relaxed">
                Explore trending films, acclaimed series, full cast filmographies,
                trailers, franchises, and streaming availability in one place.
              </p>
            </div>

            {/* Explore Movies */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-outfit font-bold text-white">Movies</h3>
              <ul className="space-y-2 text-sm text-white/50">
                <li><Link href="/list?type=movie&genere=now_playing" className="hover:text-gold transition-colors">Now Playing</Link></li>
                <li><Link href="/list?type=movie&genere=popular" className="hover:text-gold transition-colors">Popular</Link></li>
                <li><Link href="/list?type=movie&genere=top_rated" className="hover:text-gold transition-colors">Top Rated</Link></li>
                <li><Link href="/list?type=movie&genere=upcoming" className="hover:text-gold transition-colors">Upcoming</Link></li>
              </ul>
            </div>

            {/* Explore TV */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-outfit font-bold text-white">TV Shows</h3>
              <ul className="space-y-2 text-sm text-white/50">
                <li><Link href="/list?type=tv&genere=airing_today" className="hover:text-accent-bright transition-colors">Airing Today</Link></li>
                <li><Link href="/list?type=tv&genere=on_the_air" className="hover:text-accent-bright transition-colors">On The Air</Link></li>
                <li><Link href="/list?type=tv&genere=popular" className="hover:text-accent-bright transition-colors">Popular</Link></li>
                <li><Link href="/list?type=tv&genere=top_rated" className="hover:text-accent-bright transition-colors">Top Rated</Link></li>
              </ul>
            </div>

            {/* Tools */}
            <div className="col-span-2 md:col-span-3 space-y-3">
              <h3 className="text-sm font-outfit font-bold text-white">Explore More</h3>
              <ul className="space-y-2 text-sm text-white/50">
                <li><Link href="/discover?type=movie" className="hover:text-gold transition-colors">Advanced Discover Filters</Link></li>
                <li><Link href="/list?type=person&genere=people" className="hover:text-gold transition-colors">Popular Cast &amp; Crew</Link></li>
                <li>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="hover:text-gold transition-colors"
                  >
                    My Watchlist &amp; Favorites
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
            <p>
              Crafted with <span className="text-red-400">♥</span> by{" "}
              <a
                href="https://vkcodes.com"
                target="_blank"
                rel="noreferrer"
                className="text-accent-bright hover:text-blue-300 transition-colors font-semibold"
              >
                VKcodes
              </a>{" "}
              • © {new Date().getFullYear()} HotPopTime
            </p>
            <p>
              Film &amp; TV data powered by{" "}
              <a
                href="https://www.themoviedb.org"
                target="_blank"
                rel="noreferrer"
                className="text-accent-bright/80 hover:text-accent-bright transition-colors font-medium"
              >
                TMDB
              </a>
            </p>
          </div>
        </div>
      </footer>

      <WatchlistDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
