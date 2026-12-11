export const REDDIT_SEARCHES = [
  { topic: "General experiences", query: '"Urban Company" experience' },
  { topic: "Repeat use", query: '"Urban Company" "again"' },
  { topic: "Positive experiences", query: '"Urban Company" recommend' },
  { topic: "Alternatives", query: '"Urban Company" "local"' },
  { topic: "Older brand name", query: '"UrbanClap" experience' },
  { topic: "AC decisions", query: '"AC service" "Urban Company"' },
  { topic: "Cleaning decisions", query: '"deep cleaning" "Urban Company"' },
  { topic: "Household workarounds", query: '"plumber" "recommendation"' },
  { topic: "Salon experiences", query: '"Urban Company" "salon"' },
  { topic: "Service timing", query: '"AC servicing" "how often"' },
  { topic: "Neighbour recommendations", query: '"home services" "WhatsApp"' },
  { topic: "Reasons to switch", query: '"Urban Company" "alternative"' },
] as const;

export const REDDIT_COMMUNITIES = [
  "All Reddit",
  "bangalore",
  "mumbai",
  "delhi",
  "hyderabad",
  "pune",
  "Chennai",
  "india",
  "AskIndia",
] as const;

export function redditSearchUrl(query: string, community: string) {
  const url = new URL(
    community === "All Reddit"
      ? "https://www.reddit.com/search/"
      : `https://www.reddit.com/r/${encodeURIComponent(community)}/search/`,
  );
  url.searchParams.set("q", query);
  url.searchParams.set("sort", "new");
  if (community !== "All Reddit") url.searchParams.set("restrict_sr", "1");
  return url.href;
}
