export type LibraryKey = "watchlist" | "favorites" | "watched";

export interface WatchlistItem {
  id: number;
  title: string;
  poster_path: string | null;
  type: "movie" | "tv";
  vote_average?: number;
  release_date?: string;
  added_at?: number;
}

export function getWatchlist(key: LibraryKey = "watchlist"): WatchlistItem[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(`hotpop_${key}`);
  try {
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to parse library:", err);
    return [];
  }
}

export function saveWatchlist(
  items: WatchlistItem[],
  key: LibraryKey = "watchlist"
) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`hotpop_${key}`, JSON.stringify(items));
  window.dispatchEvent(new Event(`hotpop_update_${key}`));
  window.dispatchEvent(new Event("hotpop_update_all"));
}

export function toggleWatchlist(
  item: WatchlistItem,
  key: LibraryKey = "watchlist"
): boolean {
  const current = getWatchlist(key);
  const exists = current.some((i) => i.id === item.id && i.type === item.type);
  let next: WatchlistItem[];
  if (exists) {
    next = current.filter((i) => !(i.id === item.id && i.type === item.type));
  } else {
    next = [{ ...item, added_at: Date.now() }, ...current];
  }
  saveWatchlist(next, key);
  return !exists;
}

export function clearWatchlist(key: LibraryKey) {
  saveWatchlist([], key);
}

export function isInWatchlist(
  id: number,
  type: "movie" | "tv",
  key: LibraryKey = "watchlist"
): boolean {
  const current = getWatchlist(key);
  return current.some((i) => i.id === id && i.type === type);
}

export function getTotalLibraryCount(): number {
  const w = getWatchlist("watchlist");
  const f = getWatchlist("favorites");
  const d = getWatchlist("watched");
  const unique = new Set([
    ...w.map((i) => `${i.type}-${i.id}`),
    ...f.map((i) => `${i.type}-${i.id}`),
    ...d.map((i) => `${i.type}-${i.id}`),
  ]);
  return unique.size;
}
