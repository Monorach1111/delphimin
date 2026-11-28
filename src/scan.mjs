import { mkdir, writeFile } from "node:fs/promises";

const feedUrl = process.env.MARKETS_FEED_URL;
const maxMarkets = Number(process.env.MAX_MARKETS_PER_RUN ?? 20);

if (!feedUrl) {
  console.error("MARKETS_FEED_URL is required.");
  process.exit(1);
}

function getQuestion(market) {
  return market.question ?? market.title ?? market.name ?? market.description ?? "";
}

function getAddress(market) {
  return market.marketAddress ?? market.market_address ?? market.address ?? market.id ?? "";
}

function getProbability(market) {
  const raw = market.probability ?? market.yesProbability ?? market.yes_probability ?? market.yesPrice;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return n > 1 && n <= 100 ? n / 100 : n;
}

async function fetchGdeltArticles(query) {
  const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
  url.searchParams.set("query", query);
  url.searchParams.set("mode", "ArtList");
  url.searchParams.set("format", "json");
  url.searchParams.set("sort", "DateDesc");
  url.searchParams.set("maxrecords", "10");

  const response = await fetch(url, { headers: { "User-Agent": "DelphiSentinelAI/0.1 (evidence research)" } });
  if (!response.ok) throw new Error(`GDELT returned HTTP ${response.status}`);
  const data = await response.json();
  return (data.articles ?? []).map((a) => ({
    title: a.title,
    url: a.url,
    domain: a.domain,
    publishedAt: a.seendate,
    language: a.language,
    sourceCountry: a.sourceCountry
  })).filter((a) => a.title && a.url && /^https?:\/\//i.test(a.url));
}

async function main() {
  const response = await fetch(feedUrl, { headers: { "Accept": "application/json" } });
  if (!response.ok) throw new Error(`Market feed returned HTTP ${response.status}`);
  const payload = await response.json();
  const markets = Array.isArray(payload) ? payload : (payload.markets ?? payload.data ?? []);
  if (!Array.isArray(markets)) throw new Error("Unrecognized market feed: expected an array or { markets: [] }.");

  const candidates = [];
  for (const market of markets.slice(0, maxMarkets)) {
    const question = String(getQuestion(market)).trim();
    const address = String(getAddress(market)).trim();
    const probability = getProbability(market);
    if (!question || !address || !/^0x[a-fA-F0-9]{40}$/.test(address)) continue;
    if (probability !== null && (probability < 0.2 || probability > 0.8)) continue;

    try {
      const articles = await fetchGdeltArticles(question);
      candidates.push({
        marketAddress: address,
        question,
        probability,
        articles,
        scannedAt: new Date().toISOString(),
        note: "DISCOVERY ONLY: every source and factual claim requires human/automated verification before submission."
      });
    } catch (error) {
      console.warn(`Search failed for market: ${question}`, error.message);
    }
  }

  await mkdir("data", { recursive: true });
  await writeFile("data/candidates.json", JSON.stringify({
    generatedAt: new Date().toISOString(),
    marketCount: markets.length,
    candidateCount: candidates.length,
    candidates
  }, null, 2));

  console.log(JSON.stringify({
    marketCount: markets.length,
    candidateCount: candidates.length,
    mode: "discovery-only",
    output: "data/candidates.json"
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
