import {
  fetchList,
  fetchListByCompany,
  fetchListByNetwork,
  fetchPopularPeople,
  fetchRecommendations,
  fetchSimilarList,
  fetchTrending,
  searchMulti,
  searchQuery,
} from "./api";

async function determineFetch(route: string[], page: number, query: string) {
  const [rawType, category, id] = route;
  const mediaType: "movie" | "tv" = rawType === "tv" ? "tv" : "movie";

  switch (category) {
    case "similar":
      return await fetchSimilarList(mediaType, id, page);

    case "recommendations":
      return await fetchRecommendations(mediaType, id, page);

    case "production":
      return await fetchListByCompany(mediaType, id, page);

    case "network":
      return await fetchListByNetwork(id, page);

    case "trending":
      return await fetchTrending(mediaType, id === "week" ? "week" : "day", page);

    case "people":
      return await fetchPopularPeople(page);

    case "search":
      if (rawType === "multi" || rawType === "all") {
        return await searchMulti(query, page);
      }
      if (rawType === "person") {
        return await searchQuery("person", query, page);
      }
      return await searchQuery(mediaType, query, page);

    default:
      return await fetchList(mediaType, category || "popular", page);
  }
}

export async function getFetchList(route: {
  items: string[];
  page: number;
  query: string;
}) {
  try {
    const data = await determineFetch(route.items, route.page, route.query);
    return {
      list: data?.results ?? [],
      page: data?.page ?? route.page,
      total: Math.min(data?.total_pages ?? 0, 500),
      totalResults: data?.total_results ?? 0,
    };
  } catch (err) {
    console.error("getFetchList error:", err);
    return { list: [], page: route.page, total: 0, totalResults: 0 };
  }
}
