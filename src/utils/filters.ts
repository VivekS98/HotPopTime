export interface Genre {
  id: number;
  name: string;
}

export const GENRES: { movie: Genre[]; tv: Genre[] } = {
  movie: [
    { id: 28, name: "Action" },
    { id: 12, name: "Adventure" },
    { id: 16, name: "Animation" },
    { id: 35, name: "Comedy" },
    { id: 80, name: "Crime" },
    { id: 99, name: "Documentary" },
    { id: 18, name: "Drama" },
    { id: 10751, name: "Family" },
    { id: 14, name: "Fantasy" },
    { id: 36, name: "History" },
    { id: 27, name: "Horror" },
    { id: 10402, name: "Music" },
    { id: 9648, name: "Mystery" },
    { id: 10749, name: "Romance" },
    { id: 878, name: "Science Fiction" },
    { id: 53, name: "Thriller" },
    { id: 10752, name: "War" },
    { id: 37, name: "Western" },
  ],
  tv: [
    { id: 10759, name: "Action & Adventure" },
    { id: 16, name: "Animation" },
    { id: 35, name: "Comedy" },
    { id: 80, name: "Crime" },
    { id: 99, name: "Documentary" },
    { id: 18, name: "Drama" },
    { id: 10751, name: "Family" },
    { id: 10762, name: "Kids" },
    { id: 9648, name: "Mystery" },
    { id: 10764, name: "Reality" },
    { id: 10765, name: "Sci-Fi & Fantasy" },
    { id: 10768, name: "War & Politics" },
    { id: 37, name: "Western" },
  ],
};

export const SORT_OPTIONS = {
  movie: [
    { value: "popularity.desc", label: "Most Popular" },
    { value: "vote_average.desc", label: "Highest Rated" },
    { value: "primary_release_date.desc", label: "Newest Releases" },
    { value: "revenue.desc", label: "Box Office Hits" },
    { value: "vote_count.desc", label: "Most Voted" },
  ],
  tv: [
    { value: "popularity.desc", label: "Most Popular" },
    { value: "vote_average.desc", label: "Highest Rated" },
    { value: "first_air_date.desc", label: "Newest Releases" },
    { value: "vote_count.desc", label: "Most Voted" },
  ],
};

export const DECADES = [
  { label: "All Time", from: "", to: "" },
  { label: "2020s", from: "2020", to: "2029" },
  { label: "2010s", from: "2010", to: "2019" },
  { label: "2000s", from: "2000", to: "2009" },
  { label: "1990s", from: "1990", to: "1999" },
  { label: "1980s", from: "1980", to: "1989" },
  { label: "Classics", from: "1920", to: "1979" },
];

export const LANGUAGES = [
  { code: "all", label: "All Languages" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "zh", label: "Chinese" },
];

export const WATCH_REGIONS = [
  { code: "US", label: "United States" },
  { code: "IN", label: "India" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "JP", label: "Japan" },
];

export function getGenreName(type: "movie" | "tv", id: number): string | undefined {
  return GENRES[type].find((g) => g.id === id)?.name;
}
