import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { config } from "../api/src/config.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mappingPath = resolve(root, "api/data/letterboxd-tmdb-map.json");
const defaultOutputPath = resolve(root, "reports/production-country-audit.json");
const countryOverrides = new Map([[1124566, "Norway"]]);
const bands = [
  { tier: "super-popular", minVotes: 5000, maxVotes: 1_000_000, count: 25, pages: 8 },
  { tier: "quite-popular", minVotes: 500, maxVotes: 4999, count: 150, pages: 20 },
  { tier: "semi-popular", minVotes: 100, maxVotes: 499, count: 100, pages: 12 },
  { tier: "super-obscure", minVotes: 20, maxVotes: 99, count: 25, pages: 8 },
];

const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log(`Usage: pnpm audit:production-countries [options]

Scrapes IMDb Country of origin for every film in the production catalog and
compares it with TMDB production_countries and the app's primary-country value.

Options:
  --limit=N        Audit only the first N catalog films (useful for a smoke test)
  --workers=N      IMDb worker tabs (1 or 2; default: 2)
  --letterboxd-only Use the explicit 500-film list instead of rebuilding the 300-film core pool
  --output=PATH    JSON output path (default: reports/production-country-audit.json)
  --headless       Run Chromium without a visible window
  --no-resume      Ignore an existing audit file
  --summary        Print saved report counts and mismatches without scraping
  --recompare      Recalculate results from saved country names without scraping
  --help           Show this help

TMDB credentials are read from the project's .env (READ_ACCESS_TOKEN or KEY).
IMDb pages are read in Chrome with at most two worker tabs. If IMDb asks for a verification,
solve it in the opened window; the audit then resumes from that title.`);
  process.exit(0);
}

if (!config.readAccessToken && !config.tmdbKey) {
  throw new Error("Set READ_ACCESS_TOKEN or KEY in the project .env before running the audit.");
}

const outputPath = resolve(options.output ?? defaultOutputPath);
if (options.summary) {
  const report = JSON.parse(await readFile(outputPath, "utf8"));
  const counts = report.films.reduce((result, film) => {
    const key = film.result ?? "pending";
    result[key] = (result[key] ?? 0) + 1;
    return result;
  }, {});
  console.log(`Catalog films: ${report.films.length}`);
  console.log("Results:", counts);
  for (const film of report.films.filter((item) => item.result === "primary-country-mismatch")) {
    console.log(`- ${film.title} (${film.year}): app/TMDB ${film.appPrimaryCountry}; IMDb ${(film.imdbCountries ?? []).join(", ") || "unavailable"}`);
  }
  process.exit(0);
}
if (options.recompare) {
  const report = JSON.parse(await readFile(outputPath, "utf8"));
  report.films = report.films.map((film) => film.imdbCountries?.length
    ? { ...film, result: compareCountries(film, film.imdbCountries) }
    : film);
  report.generatedAt = new Date().toISOString();
  await writeReports(report.films);
  console.log(`Recompared ${report.films.length} saved IMDb results with normalized country aliases.`);
  process.exit(0);
}
const auditLimit = options.limit === undefined ? Infinity : Number(options.limit);
if (!(auditLimit > 0)) throw new Error("--limit must be a positive integer.");
const workerCount = Number(options.workers ?? 2);
if (!Number.isInteger(workerCount) || workerCount < 1 || workerCount > 2) throw new Error("--workers must be 1 or 2 to keep IMDb requests conservative.");

const delay = (milliseconds) => new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));

async function tmdb(path) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  if (!config.readAccessToken) url.searchParams.set("api_key", config.tmdbKey);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(url, {
      headers: config.readAccessToken ? { Authorization: `Bearer ${config.readAccessToken}`, Accept: "application/json" } : { Accept: "application/json" },
      signal: AbortSignal.timeout(20000),
    });
    if (response.ok) return response.json();
    if (response.status === 429 || response.status >= 500) {
      const retrySeconds = Number(response.headers.get("retry-after")) || 1 + attempt;
      await delay(Math.min(retrySeconds * 1000, 15000));
      continue;
    }
    throw new Error(`TMDB ${path} returned HTTP ${response.status}`);
  }
  throw new Error(`TMDB ${path} kept rate-limiting or failing after retries.`);
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index], index);
    }
  }));
  return results;
}

function countryNames(movie) {
  return (movie.production_countries ?? []).map((country) => country.name).filter(Boolean);
}

function countryMatchKey(country) {
  const aliases = new Map([
    ["czech republic", "czechia"],
    ["west germany", "germany"],
    ["hong kong sar china", "hong kong"],
    ["federal republic of yugoslavia", "yugoslavia"],
    ["korea, republic of", "south korea"],
    ["republic of korea", "south korea"],
    ["korea, democratic people's republic of", "north korea"],
    ["russian federation", "russia"],
    ["turkey", "türkiye"],
    ["united states of america", "united states"],
    ["united kingdom of great britain and northern ireland", "united kingdom"],
    ["iran, islamic republic of", "iran"],
    ["taiwan, province of china", "taiwan"],
  ]);
  const key = country.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en").replace(/[^a-z0-9]+/g, " ").trim();
  return aliases.get(key) ?? key;
}

function compareCountries(film, imdbCountries) {
  const appCountryKey = countryMatchKey(film.appPrimaryCountry);
  const countryKeys = new Set(imdbCountries.map(countryMatchKey));
  return appCountryKey === "unknown country" ? "tmdb-country-missing" : countryKeys.has(appCountryKey) ? "match" : "primary-country-mismatch";
}

async function fetchMovieDetails(id) {
  return tmdb(`/movie/${id}?append_to_response=images&include_image_language=en,null`);
}

async function buildCatalog() {
  const letterboxd = JSON.parse(await readFile(mappingPath, "utf8"));
  if (options.letterboxdOnly) {
    console.log(`Loading TMDB details for ${Number.isFinite(auditLimit) ? Math.min(auditLimit, letterboxd.length) : letterboxd.length} Letterboxd films…`);
    const entries = Number.isFinite(auditLimit) ? letterboxd.slice(0, auditLimit) : letterboxd;
    const mapped = await mapLimit(entries, 5, async (entry) => {
      try {
        return { entry, movie: await fetchMovieDetails(entry.tmdbId) };
      } catch (error) {
        return { entry, movie: { id: entry.tmdbId, title: entry.tmdbTitle, release_date: String(entry.tmdbYear), tmdbError: error.message } };
      }
    });
    return mapped.map(({ entry, movie }) => {
      const countries = countryNames(movie);
      return {
        tmdbId: movie.id,
        title: movie.title ?? entry.tmdbTitle,
        year: Number(movie.release_date?.slice(0, 4)) || entry.tmdbYear,
        imdbId: movie.imdb_id ?? null,
        tmdbCountries: countries,
        tmdbPrimaryCountry: countries[0] ?? "Unknown country",
        appPrimaryCountry: countryOverrides.get(movie.id) ?? countries[0] ?? "Unknown country",
        pools: [`letterboxd:${entry.rank}`],
        ...(movie.tmdbError ? { tmdbError: movie.tmdbError } : {}),
      };
    });
  }
  const coreFilms = [];

  for (const band of bands) {
    console.log(`Loading TMDB ${band.tier} candidates…`);
    const pageNumbers = Array.from({ length: band.pages }, (_, index) => index + 1);
    const discoveryPages = await mapLimit(pageNumbers, 4, (page) => tmdb(`/discover/movie?include_adult=false&include_video=false&language=en-US&page=${page}&primary_release_date.lte=2026-12-21&sort_by=vote_count.desc&vote_count.gte=${band.minVotes}&vote_count.lte=${band.maxVotes}&with_runtime.gte=60&with_runtime.lte=250`));
    const candidates = [...new Map(discoveryPages.flatMap((result) => result.results ?? []).map((movie) => [movie.id, movie])).values()].filter((movie) => movie.backdrop_path);
    const selected = [];

    for (let offset = 0; offset < candidates.length && selected.length < band.count; offset += 10) {
      const details = await mapLimit(candidates.slice(offset, offset + 10), 5, async (movie) => {
        try {
          return await fetchMovieDetails(movie.id);
        } catch {
          return movie;
        }
      });
      const knownTitles = new Set(coreFilms.concat(selected).map((film) => film.title.trim().toLocaleLowerCase("en")));
      for (const movie of details) {
        const genres = movie.genres?.map((genre) => genre.id) ?? movie.genre_ids ?? [];
        const hasBackdrop = (movie.images?.backdrops ?? []).some((image) => image.iso_639_1 === null && (image.aspect_ratio ?? 0) > 1.6);
        const votes = movie.vote_count ?? 0;
        if (genres.includes(10402) || genres.includes(10770) || !hasBackdrop || votes < band.minVotes || votes > band.maxVotes) continue;
        const titleKey = (movie.title ?? "").trim().toLocaleLowerCase("en");
        if (!titleKey || knownTitles.has(titleKey)) continue;
        knownTitles.add(titleKey);
        selected.push(movie);
        if (selected.length === band.count) break;
      }
    }
    if (selected.length !== band.count) throw new Error(`Could not recreate the ${band.tier} catalog band (${selected.length}/${band.count}).`);
    coreFilms.push(...selected);
  }

  const byId = new Map();
  for (const movie of coreFilms) byId.set(movie.id, { movie, pools: new Set(["core"]) });
  for (const entry of letterboxd) {
    const existing = byId.get(entry.tmdbId);
    if (existing) existing.pools.add(`letterboxd:${entry.rank}`);
    else {
      try {
        byId.set(entry.tmdbId, { movie: await fetchMovieDetails(entry.tmdbId), pools: new Set([`letterboxd:${entry.rank}`]) });
      } catch (error) {
        byId.set(entry.tmdbId, { movie: { id: entry.tmdbId, title: entry.tmdbTitle, release_date: String(entry.tmdbYear), tmdbError: error.message }, pools: new Set([`letterboxd:${entry.rank}`]) });
      }
    }
  }

  const films = [...byId.values()].map(({ movie, pools }) => {
    const countries = countryNames(movie);
    return {
      tmdbId: movie.id,
      title: movie.title ?? "Unknown title",
      year: Number(movie.release_date?.slice(0, 4)) || null,
      imdbId: movie.imdb_id ?? null,
      tmdbCountries: countries,
      tmdbPrimaryCountry: countries[0] ?? "Unknown country",
      appPrimaryCountry: countryOverrides.get(movie.id) ?? countries[0] ?? "Unknown country",
      pools: [...pools].sort(),
      ...(movie.tmdbError ? { tmdbError: movie.tmdbError } : {}),
    };
  });
  return films;
}

async function readExisting() {
  if (options.resume === false) return [];
  try {
    return JSON.parse(await readFile(outputPath, "utf8")).films ?? [];
  } catch {
    return [];
  }
}

function csvCell(value) {
  const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

async function writeReports(films) {
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), total: films.length, films }, null, 2)}\n`);
  const csvPath = outputPath.replace(/\.json$/i, ".csv");
  const columns = ["title", "year", "tmdbId", "imdbId", "tmdbPrimaryCountry", "appPrimaryCountry", "tmdbCountries", "imdbCountries", "result", "imdbUrl", "pools", "error"];
  const rows = films.map((film) => columns.map((column) => csvCell(column === "imdbUrl" ? (film.imdbId ? `https://www.imdb.com/title/${film.imdbId}/` : "") : film[column])).join(","));
  await writeFile(csvPath, `${columns.join(",")}\n${rows.join("\n")}\n`);
}

async function readImdbCountries(page, film) {
  if (!film.imdbId) return { imdbCountries: [], result: "no-imdb-id" };
  const url = `https://www.imdb.com/title/${film.imdbId}/`;
  for (let attempt = 0; ; attempt += 1) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      break;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt >= 2 || !/QUIC_PROTOCOL|ERR_NETWORK|ERR_CONNECTION|Timeout/i.test(message)) throw error;
      console.warn(`IMDb connection hiccup for ${film.title}; retrying (${attempt + 1}/2).`);
      await delay(2000 * (attempt + 1));
    }
  }
  const originLinks = page.locator('li[data-testid="title-details-origin"] a');
  try {
    await originLinks.first().waitFor({ state: "attached", timeout: 18000 });
  } catch {
    const body = (await page.locator("body").innerText().catch(() => "")).slice(0, 2500);
    if (/captcha|not a robot|verify you are|aws waf|security check/i.test(body)) {
      console.log(`IMDb verification appeared for ${film.title}. Complete it in the opened Chrome window; waiting up to 2 minutes.`);
      await originLinks.first().waitFor({ state: "attached", timeout: 120000 });
    } else {
      return { imdbCountries: [], result: "imdb-country-unavailable", error: `Country of origin row not found at ${url}` };
    }
  }
  const imdbCountries = (await originLinks.allTextContents()).map((country) => country.trim()).filter(Boolean);
  return {
    imdbCountries,
    result: compareCountries(film, imdbCountries),
  };
}

console.log("Opening Chrome with the saved IMDb audit profile…");
const browser = await chromium.launchPersistentContext(resolve(root, ".cache/imdb-audit-profile"), {
  headless: Boolean(options.headless),
  channel: "chrome",
  viewport: { width: 1365, height: 900 },
  locale: "en-US",
});
let existingFilms = [];
let toAudit = [];
try {
  const pages = browser.pages();
  while (pages.length < workerCount) pages.push(await browser.newPage());
  const previous = await readExisting();
  let catalogFilms;
  if (previous.length && options.resume !== false) {
    catalogFilms = previous;
    console.log(`Resuming with the saved ${catalogFilms.length}-film TMDB catalog…`);
  } else {
    console.log("Building the TMDB production catalog to audit…");
    catalogFilms = await buildCatalog();
  }
  const films = catalogFilms.slice(0, Number.isFinite(auditLimit) ? auditLimit : catalogFilms.length);
  const previousById = new Map(previous.map((film) => [film.tmdbId, film]));
  existingFilms = films.map((film) => ({ ...film, ...(previousById.get(film.tmdbId) ?? {}) }));
  toAudit = existingFilms.filter((film) => !["match", "primary-country-mismatch", "tmdb-country-missing", "no-imdb-id"].includes(film.result));
  console.log(`Catalog: ${catalogFilms.length} unique films; auditing ${films.length}; pending IMDb checks: ${toAudit.length} with ${workerCount} worker tab(s).`);
  let checked = 0;
  let nextIndex = 0;
  let saveQueue = Promise.resolve();
  const saveProgress = () => {
    saveQueue = saveQueue.then(() => writeReports(existingFilms));
    return saveQueue;
  };
  const worker = async (page, workerIndex) => {
    while (nextIndex < toAudit.length) {
      const film = toAudit[nextIndex];
      nextIndex += 1;
      if (film.tmdbError) {
        film.result = "tmdb-error";
        film.error = film.tmdbError;
      } else {
        try {
          Object.assign(film, await readImdbCountries(page, film));
        } catch (error) {
          film.result = "imdb-error";
          film.error = error instanceof Error ? error.message : String(error);
          console.error(`Worker ${workerIndex + 1} could not finish ${film.title}: ${film.error}`);
        }
      }
      checked += 1;
      if (checked % 5 === 0 || checked === toAudit.length) {
        await saveProgress();
        console.log(`Checked ${checked}/${toAudit.length}: ${film.title} → ${film.result}`);
      }
      await delay(1800 + Math.floor(Math.random() * 700));
    }
  };
  await Promise.all(pages.slice(0, workerCount).map((page, index) => worker(page, index)));
  await saveQueue;
  await writeReports(existingFilms);
} finally {
  await browser.close();
}

const counts = existingFilms.reduce((result, film) => {
  result[film.result ?? "pending"] = (result[film.result ?? "pending"] ?? 0) + 1;
  return result;
}, {});
const mismatches = existingFilms.filter((film) => film.result === "primary-country-mismatch");
console.log(`\nSaved ${outputPath} and ${outputPath.replace(/\.json$/i, ".csv")}`);
console.log("Result counts:", counts);
if (mismatches.length) {
  console.log("\nPrimary-country mismatches:");
  for (const film of mismatches) console.log(`- ${film.title} (${film.year}): app/TMDB ${film.appPrimaryCountry}; IMDb ${film.imdbCountries.join(", ") || "unavailable"}`);
}

function parseArgs(args) {
  const parsed = {};
  for (const arg of args) {
    if (arg === "--help") parsed.help = true;
    else if (arg === "--headless") parsed.headless = true;
    else if (arg === "--no-resume") parsed.resume = false;
    else if (arg === "--letterboxd-only") parsed.letterboxdOnly = true;
    else if (arg === "--summary") parsed.summary = true;
    else if (arg === "--recompare") parsed.recompare = true;
    else if (arg.startsWith("--workers=")) parsed.workers = arg.slice("--workers=".length);
    else if (arg.startsWith("--limit=")) parsed.limit = arg.slice("--limit=".length);
    else if (arg.startsWith("--output=")) parsed.output = arg.slice("--output=".length);
    else throw new Error(`Unknown option: ${arg}`);
  }
  return parsed;
}
