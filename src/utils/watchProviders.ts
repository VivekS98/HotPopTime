const PROVIDER_SEARCH_BUILDERS: Array<{
  match: RegExp;
  build: (encodedTitle: string) => string;
}> = [
  { match: /netflix/i, build: (q) => `https://www.netflix.com/search?q=${q}` },
  { match: /amazon prime|prime video/i, build: (q) => `https://www.primevideo.com/search?phrase=${q}` },
  { match: /amazon video/i, build: (q) => `https://www.amazon.com/s?k=${q}&i=instant-video` },
  { match: /jiohotstar|hotstar/i, build: (q) => `https://www.hotstar.com/in/explore?search_query=${q}` },
  { match: /disney/i, build: (q) => `https://www.disneyplus.com/search?q=${q}` },
  { match: /apple tv|itunes/i, build: (q) => `https://tv.apple.com/search?term=${q}` },
  { match: /\bmax\b|hbo/i, build: (q) => `https://play.max.com/search?q=${q}` },
  { match: /hulu/i, build: (q) => `https://www.hulu.com/search?q=${q}` },
  { match: /paramount/i, build: (q) => `https://www.paramountplus.com/search/?q=${q}` },
  { match: /peacock/i, build: (q) => `https://www.peacocktv.com/search?q=${q}` },
  { match: /youtube/i, build: (q) => `https://www.youtube.com/results?search_query=${q}` },
  { match: /google play/i, build: (q) => `https://play.google.com/store/search?q=${q}&c=movies` },
  { match: /crunchyroll/i, build: (q) => `https://www.crunchyroll.com/search?q=${q}` },
  { match: /fandango|vudu/i, build: (q) => `https://www.vudu.com/content/movies/search?searchString=${q}` },
  { match: /microsoft/i, build: (q) => `https://www.microsoft.com/en-us/search/shop/movies?q=${q}` },
  { match: /mubi/i, build: (q) => `https://mubi.com/en/search?query=${q}` },
  { match: /tubi/i, build: (q) => `https://tubitv.com/search/${q}` },
  { match: /pluto/i, build: (q) => `https://pluto.tv/search/details?query=${q}` },
  { match: /plex/i, build: (q) => `https://watch.plex.tv/search?q=${q}` },
  { match: /roku/i, build: (q) => `https://therokuchannel.roku.com/search/${q}` },
  { match: /starz/i, build: (q) => `https://www.starz.com/us/en/search?q=${q}` },
  { match: /mgm/i, build: (q) => `https://www.mgmplus.com/search?q=${q}` },
  { match: /amc/i, build: (q) => `https://www.amcplus.com/search?q=${q}` },
  { match: /shudder/i, build: (q) => `https://www.shudder.com/search?q=${q}` },
  { match: /criterion/i, build: (q) => `https://www.criterionchannel.com/search?q=${q}` },
  { match: /zee5/i, build: (q) => `https://www.zee5.com/search?q=${q}` },
  { match: /sonyliv|sony liv/i, build: (q) => `https://www.sonyliv.com/search?q=${q}` },
  { match: /jiocinema/i, build: (q) => `https://www.jiocinema.com/search/${q}` },
  { match: /lionsgate/i, build: (q) => `https://www.lionsgateplay.com/search?q=${q}` },
  { match: /sun nxt/i, build: (q) => `https://www.sunnxt.com/search?q=${q}` },
  { match: /\baha\b/i, build: (q) => `https://www.aha.video/search?q=${q}` },
  { match: /bbc iplayer/i, build: (q) => `https://www.bbc.co.uk/iplayer/search?q=${q}` },
  { match: /itvx/i, build: (q) => `https://www.itv.com/watch?q=${q}` },
  { match: /rakuten/i, build: (q) => `https://www.rakuten.tv/uk/search?q=${q}` },
  { match: /crave/i, build: (q) => `https://www.crave.ca/en/search?q=${q}` },
  { match: /stan/i, build: (q) => `https://www.stan.com.au/search?q=${q}` },
  { match: /binge/i, build: (q) => `https://binge.com.au/search?q=${q}` },
];

export function getWatchProviderUrl(
  providerName: string,
  title: string,
  fallbackLink?: string
): string {
  const encoded = encodeURIComponent(title);
  for (const entry of PROVIDER_SEARCH_BUILDERS) {
    if (entry.match.test(providerName)) {
      return entry.build(encoded);
    }
  }
  if (fallbackLink) return fallbackLink;
  return `https://www.google.com/search?q=${encodeURIComponent(
    `watch ${title} on ${providerName}`
  )}`;
}
