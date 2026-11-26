const API_KEY = "0de978b80925eb0e40210d8773fb3375";
const BASE_URL = "https://api.themoviedb.org/3";

export const TMDB_IMG = {
  poster: (path: string | null | undefined, size: "w185" | "w342" | "w500" | "original" = "w342") =>
    path ? `https://image.tmdb.org/t/p/${size}${path}` : null,
  backdrop: (path: string | null | undefined, size: "w780" | "w1280" | "original" = "w1280") =>
    path ? `https://image.tmdb.org/t/p/${size}${path}` : null,
  profile: (path: string | null | undefined, size: "w185" | "h632" | "original" = "w185") =>
    path ? `https://image.tmdb.org/t/p/${size}${path}` : null,
  logo: (path: string | null | undefined, size: "w92" | "w154" | "w185" | "original" = "w154") =>
    path ? `https://image.tmdb.org/t/p/${size}${path}` : null,
  still: (path: string | null | undefined, size: "w300" | "w780" | "original" = "w300") =>
    path ? `https://image.tmdb.org/t/p/${size}${path}` : null,
};

async function apiCall(path: string): Promise<any> {
  const sep = path.includes("?") ? "&" : "?";
  const result = await fetch(`${BASE_URL}/${path}${sep}api_key=${API_KEY}`);
  if (!result.ok) {
    throw new Error(`TMDB request failed (${result.status})`);
  }
  return await result.json();
}

export async function fetchDetails(type = "movie", id: string) {
  const append = [
    "credits",
    "videos",
    "images",
    "recommendations",
    "similar",
    "keywords",
    "watch/providers",
    "external_ids",
    "reviews",
    type === "tv" ? "content_ratings" : "release_dates",
  ].join(",");

  return await apiCall(
    `${type}/${id}?append_to_response=${encodeURIComponent(append)}&include_image_language=en,null`
  );
}

export async function fetchTrending(
  type: "movie" | "tv" | "all" | "person" = "movie",
  timeWindow: "day" | "week" = "day",
  page = 1
) {
  return await apiCall(`trending/${type}/${timeWindow}?page=${page}`);
}

export async function fetchList(
  type = "movie",
  movieList = "popular",
  page = 1
) {
  return await apiCall(`${type}/${movieList}?page=${page}`);
}

export async function fetchListByCompany(type = "movie", id: string, page = 1) {
  return await apiCall(
    `discover/${type}?sort_by=popularity.desc&with_companies=${encodeURIComponent(id)}&page=${page}`
  );
}

export async function fetchListByNetwork(id: string, page = 1) {
  return await apiCall(
    `discover/tv?sort_by=popularity.desc&with_networks=${encodeURIComponent(id)}&page=${page}`
  );
}

export async function fetchSimilarList(type = "movie", id: string, page = 1) {
  return await apiCall(`${type}/${id}/similar?page=${page}`);
}

export async function fetchRecommendations(type = "movie", id: string, page = 1) {
  return await apiCall(`${type}/${id}/recommendations?page=${page}`);
}

export async function searchQuery(type = "movie", query: string, page = 1) {
  return await apiCall(
    `search/${type}?query=${encodeURIComponent(query)}&page=${page}`
  );
}

export async function searchMulti(query: string, page = 1) {
  return await apiCall(
    `search/multi?query=${encodeURIComponent(query)}&page=${page}`
  );
}

export async function fetchCredits(type = "movie", id: string) {
  return await apiCall(`${type}/${id}/credits`);
}

export async function fetchVideos(type = "movie", id: string) {
  return await apiCall(`${type}/${id}/videos`);
}

export async function fetchPersonDetails(id: string) {
  return await apiCall(
    `person/${id}?append_to_response=combined_credits,images,external_ids`
  );
}

export async function fetchPopularPeople(page = 1) {
  return await apiCall(`person/popular?page=${page}`);
}

export async function fetchCollectionDetails(id: string) {
  return await apiCall(`collection/${id}`);
}

export async function fetchTvSeason(tvId: string, seasonNumber: number) {
  return await apiCall(`tv/${tvId}/season/${seasonNumber}`);
}

export interface DiscoverParams {
  type?: "movie" | "tv";
  genres?: number[];
  sortBy?: string;
  page?: number;
  minRating?: number;
  minVotes?: number;
  yearFrom?: string;
  yearTo?: string;
  language?: string;
  company?: string;
  network?: string;
  keyword?: string;
  person?: string;
}

export async function discoverMedia(params: DiscoverParams = {}) {
  const type = params.type || "movie";
  const query = new URLSearchParams();
  query.set("sort_by", params.sortBy || "popularity.desc");
  query.set("page", String(params.page || 1));

  if (params.genres && params.genres.length > 0) {
    query.set("with_genres", params.genres.join(","));
  }
  if (params.minRating && params.minRating > 0) {
    query.set("vote_average.gte", String(params.minRating));
    query.set("vote_count.gte", String(params.minVotes ?? 50));
  } else if (params.sortBy === "vote_average.desc") {
    query.set("vote_count.gte", String(params.minVotes ?? 200));
  }
  if (params.yearFrom) {
    query.set(
      type === "tv" ? "first_air_date.gte" : "primary_release_date.gte",
      `${params.yearFrom}-01-01`
    );
  }
  if (params.yearTo) {
    query.set(
      type === "tv" ? "first_air_date.lte" : "primary_release_date.lte",
      `${params.yearTo}-12-31`
    );
  }
  if (params.language && params.language !== "all") {
    query.set("with_original_language", params.language);
  }
  if (params.company) {
    query.set("with_companies", params.company);
  }
  if (params.network && type === "tv") {
    query.set("with_networks", params.network);
  }
  if (params.keyword) {
    query.set("with_keywords", params.keyword);
  }
  if (params.person) {
    query.set("with_people", params.person);
  }

  return await apiCall(`discover/${type}?${query.toString()}`);
}

export async function discoverList(
  type = "movie",
  genreId?: string,
  sortBy = "popularity.desc",
  page = 1
) {
  return discoverMedia({
    type: type === "tv" ? "tv" : "movie",
    genres: genreId && genreId !== "all" && genreId !== "0" ? [Number(genreId)] : undefined,
    sortBy,
    page,
  });
}
