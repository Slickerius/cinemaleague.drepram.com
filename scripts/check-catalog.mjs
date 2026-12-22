import { readFile } from "node:fs/promises";

const mapping = JSON.parse(await readFile(new URL("../api/data/letterboxd-tmdb-map.json", import.meta.url), "utf8"));
const source = (await readFile(new URL("../src/lib/letterboxd-top-500.tsv", import.meta.url), "utf8"))
  .trim()
  .split(/\r?\n/)
  .map((line) => Number(line.split("\t", 1)[0]));
const ranks = new Set(mapping.map((item) => item.rank));
const tmdbIds = new Set(mapping.map((item) => item.tmdbId));

if (
  source.length !== 500 || mapping.length !== 500 || ranks.size !== 500 || tmdbIds.size !== 500 ||
  source.some((rank, index) => rank !== index + 1 || !ranks.has(rank)) ||
  mapping.some((item) => !Number.isInteger(item.tmdbId) || item.tmdbId <= 0)
) {
  throw new Error("The Letterboxd source and TMDB mapping must have matching, unique ranks and film IDs.");
}

console.log("Letterboxd-to-TMDB source mapping validated.");
