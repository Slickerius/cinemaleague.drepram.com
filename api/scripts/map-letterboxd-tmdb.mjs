import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { config } from "../src/config.mjs";

const listPath = new URL("../../src/lib/letterboxd-top-500.tsv", import.meta.url);
const outputPath = new URL("../../src/lib/letterboxd-tmdb-map.json", import.meta.url);
const apiOutputPath = new URL("../data/letterboxd-tmdb-map.json", import.meta.url);
const manualMatches = new Map([[85, 896], [122, 212162], [176, 83761], [223, 44012], [337, 81]]);
const rows = (await readFile(listPath, "utf8")).trim().split(/\r?\n/).map((line) => {
  const [rank, year, ...titleParts] = line.split("\t");
  return { rank: Number(rank), year: Number(year), title: titleParts.join("\t").replaceAll("&amp;", "&").replaceAll("&quot;", "\"").replaceAll("&#39;", "'") };
});

if (rows.length !== 500 || new Set(rows.map((row) => row.rank)).size !== 500) throw new Error(`Expected 500 unique Letterboxd rows; found ${rows.length}`);

function normalize(value) {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");
}

function editDistance(a, b) {
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= b.length; column += 1) {
      const old = previous[column];
      previous[column] = Math.min(previous[column] + 1, previous[column - 1] + 1, diagonal + Number(a[row - 1] !== b[column - 1]));
      diagonal = old;
    }
  }
  return previous[b.length];
}

async function searchMovie(item) {
  const manualId = manualMatches.get(item.rank);
  if (manualId) return { ...item, tmdbId: manualId, confidence: "manual-reviewed" };
  const url = new URL("https://api.themoviedb.org/3/search/movie");
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("language", "en-US");
  url.searchParams.set("page", "1");
  url.searchParams.set("query", item.title);
  url.searchParams.set("year", String(item.year));
  if (!config.readAccessToken && config.tmdbKey) url.searchParams.set("api_key", config.tmdbKey);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(url, {
      headers: config.readAccessToken ? { Authorization: `Bearer ${config.readAccessToken}`, Accept: "application/json" } : { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      continue;
    }
    if (!response.ok) throw new Error(`TMDB search failed for Letterboxd #${item.rank}: ${response.status}`);
    const { results = [] } = await response.json();
    const wanted = normalize(item.title);
    const candidates = results.map((movie) => {
      const names = [movie.title, movie.original_title].filter(Boolean).map(normalize);
      const releaseYear = Number(movie.release_date?.slice(0, 4));
      const exactTitle = names.includes(wanted);
      const bestDistance = Math.min(...names.map((name) => editDistance(wanted, name)));
      const yearDistance = Number.isFinite(releaseYear) ? Math.abs(releaseYear - item.year) : 50;
      const confidence = exactTitle ? (yearDistance === 0 ? "exact" : yearDistance <= 1 ? "title-year-near" : "title-only") : bestDistance <= 2 && yearDistance <= 1 ? "fuzzy-title-year" : "unmatched";
      return { movie, releaseYear, exactTitle, bestDistance, yearDistance, confidence };
    }).sort((a, b) => Number(b.exactTitle) - Number(a.exactTitle) || a.yearDistance - b.yearDistance || a.bestDistance - b.bestDistance || (b.movie.popularity ?? 0) - (a.movie.popularity ?? 0));
    const best = candidates[0];
    if (!best || best.confidence === "unmatched") return { ...item, tmdbId: null, confidence: "unmatched" };
    return { ...item, tmdbId: best.movie.id, tmdbTitle: best.movie.title, tmdbYear: best.releaseYear, confidence: best.confidence };
  }
  throw new Error(`TMDB rate limit persisted for Letterboxd #${item.rank}`);
}

if (!config.readAccessToken && !config.tmdbKey) throw new Error("Set READ_ACCESS_TOKEN or KEY before mapping the list.");
const mapped = [];
for (let index = 0; index < rows.length; index += 8) {
  mapped.push(...await Promise.all(rows.slice(index, index + 8).map(searchMovie)));
  if (index % 80 === 0) console.log(`Mapped ${Math.min(index + 8, rows.length)}/${rows.length}`);
  await new Promise((resolve) => setTimeout(resolve, 200));
}

const unmatched = mapped.filter((item) => !item.tmdbId);
const duplicateIds = mapped.filter((item) => item.tmdbId).reduce((counts, item) => counts.set(item.tmdbId, (counts.get(item.tmdbId) ?? 0) + 1), new Map());
const duplicates = [...duplicateIds].filter(([, count]) => count > 1);
console.log(`Matched ${mapped.length - unmatched.length}/500; duplicate TMDB IDs: ${duplicates.length}.`);
if (unmatched.length) console.log("Unmatched:", JSON.stringify(unmatched.map(({ rank, title, year }) => ({ rank, title, year }))));
if (unmatched.length || duplicates.length) throw new Error("Resolve all Letterboxd-to-TMDB mapping conflicts before building the catalogue.");
const json = `${JSON.stringify(mapped, null, 2)}\n`;
await mkdir(dirname(new URL(outputPath).pathname), { recursive: true });
await mkdir(dirname(new URL(apiOutputPath).pathname), { recursive: true });
await writeFile(outputPath, json);
await writeFile(apiOutputPath, json);
console.log(`Wrote ${mapped.length} verified mappings.`);
