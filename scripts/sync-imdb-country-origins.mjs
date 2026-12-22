import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const reportPath = resolve(root, "reports/production-country-audit.json");
const mapPath = resolve(root, "api/data/imdb-country-origin.json");
const report = JSON.parse(await readFile(reportPath, "utf8"));
const countryOrigins = Object.fromEntries(
  report.films
    .filter((film) => Number.isInteger(film.tmdbId) && film.imdbCountries?.[0])
    .sort((a, b) => a.tmdbId - b.tmdbId)
    .map((film) => [String(film.tmdbId), film.imdbCountries[0]]),
);

if (Object.keys(countryOrigins).length < report.films.length - 1) {
  throw new Error(`IMDb country coverage unexpectedly low: ${Object.keys(countryOrigins).length}/${report.films.length}.`);
}

await writeFile(mapPath, `${JSON.stringify(countryOrigins, null, 2)}\n`);
console.log(`Saved ${Object.keys(countryOrigins).length} IMDb country-of-origin values to ${mapPath}.`);
