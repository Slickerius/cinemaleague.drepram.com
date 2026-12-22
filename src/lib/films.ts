import letterboxdMap from "@/lib/letterboxd-tmdb-map.json";
import imdbCountryOriginMap from "../../api/data/imdb-country-origin.json";

export type Film = {
  id: number;
  title: string;
  year: number;
  director: string;
  country: string;
  language: string;
  backdropPath: string;
  voteAverage: number;
  voteCount: number;
  letterboxdViewers?: number;
  popularityTier: "super-popular" | "quite-popular" | "semi-popular" | "super-obscure";
  corePool: boolean;
  letterboxdRank?: number;
  source: "tmdb" | "sample";
};

type LetterboxdMapping = { rank: number; year: number; title: string; tmdbId: number; tmdbTitle: string; tmdbYear: number; confidence: string };
const letterboxdFilms = letterboxdMap as LetterboxdMapping[];
const imdbCountryOrigins = imdbCountryOriginMap as Record<string, string>;

const popularityBands = [
  { tier: "super-popular", minVotes: 5000, maxVotes: 1_000_000, count: 25, pages: 8 },
  { tier: "quite-popular", minVotes: 500, maxVotes: 4999, count: 150, pages: 20 },
  { tier: "semi-popular", minVotes: 100, maxVotes: 499, count: 100, pages: 12 },
  { tier: "super-obscure", minVotes: 20, maxVotes: 99, count: 25, pages: 8 },
] as const;

const imageBase = "https://image.tmdb.org/t/p/w1280";

export const sampleFilms: Film[] = [
  { id: 496243, title: "Parasite", year: 2019, director: "Bong Joon-ho", country: imdbCountryOrigins["496243"] ?? "South Korea", language: "Korean", backdropPath: "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg", voteAverage: 8.5, voteCount: 19000, popularityTier: "super-popular", corePool: false, source: "sample" },
  { id: 843, title: "In the Mood for Love", year: 2000, director: "Wong Kar-wai", country: imdbCountryOrigins["843"] ?? "Hong Kong", language: "Cantonese", backdropPath: "/ffQFnAUm2Uu4RU0nijpjPRf9TBT.jpg", voteAverage: 8.1, voteCount: 3000, popularityTier: "quite-popular", corePool: false, source: "sample" },
  { id: 655, title: "Paris, Texas", year: 1984, director: "Wim Wenders", country: imdbCountryOrigins["655"] ?? "West Germany / France", language: "English", backdropPath: "/fWrq3u16gaBJ6nYNWcR3XaOhQPq.jpg", voteAverage: 8.1, voteCount: 1500, popularityTier: "quite-popular", corePool: false, source: "sample" },
  { id: 60243, title: "A Separation", year: 2011, director: "Asghar Farhadi", country: imdbCountryOrigins["60243"] ?? "Iran", language: "Persian", backdropPath: "/vSQ2FK4LzevXeHeXvEHb7t4I0SW.jpg", voteAverage: 8.0, voteCount: 500, popularityTier: "quite-popular", corePool: false, source: "sample" },
];

type TmdbMovie = {
  id: number;
  title: string;
  release_date?: string;
  original_language?: string;
  backdrop_path?: string | null;
  poster_path?: string | null;
  vote_average?: number;
  popularity?: number;
  vote_count?: number;
  production_countries?: { name: string }[];
  genres?: { id: number }[];
  genre_ids?: number[];
  credits?: { crew?: { job: string; name: string }[] };
  images?: { backdrops?: { file_path: string; iso_639_1: string | null; vote_count?: number; vote_average?: number; aspect_ratio?: number }[] };
};

const languageNames: Record<string, string> = {
  en: "English", ko: "Korean", ja: "Japanese", hi: "Hindi", fr: "French", de: "German", it: "Italian", es: "Spanish", zh: "Chinese", pt: "Portuguese", ru: "Russian", th: "Thai", id: "Indonesian", sv: "Swedish", da: "Danish", fa: "Persian",
};

async function tmdb<T>(path: string): Promise<T> {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  const token = process.env.READ_ACCESS_TOKEN;
  const key = process.env.KEY;
  if (!token && key) url.searchParams.set("api_key", key);
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}`, Accept: "application/json" } : { Accept: "application/json" },
    next: { revalidate: 21600 },
  });
  if (!response.ok) throw new Error(`TMDB returned ${response.status}`);
  return response.json() as Promise<T>;
}

function mapMovie(movie: TmdbMovie, source: Film["source"], options: { corePool?: boolean; letterboxdRank?: number; allowBackdropFallback?: boolean; allowSpecialGenres?: boolean } = {}): Film | null {
  const genreIds = movie.genres?.map((genre) => genre.id) ?? movie.genre_ids ?? [];
  if (!options.allowSpecialGenres && (genreIds.includes(10402) || genreIds.includes(10770))) return null;
  const backdrops = movie.images?.backdrops ?? [];
  const still = backdrops
    .filter((image) => image.iso_639_1 === null && image.aspect_ratio && image.aspect_ratio > 1.6)
    .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))[0];
  const backdropPath = still?.file_path ?? (options.allowBackdropFallback ? movie.backdrop_path ?? movie.poster_path : undefined);
  if (!backdropPath) return null;
  const director = movie.credits?.crew?.find((person) => person.job === "Director")?.name ?? "Unknown director";
  const releaseYear = Number(movie.release_date?.slice(0, 4));
  return {
    id: movie.id,
    title: movie.title,
    year: Number.isFinite(releaseYear) && releaseYear > 1800 ? releaseYear : 2000,
    director,
    country: imdbCountryOrigins[String(movie.id)] ?? movie.production_countries?.[0]?.name ?? "Unknown country",
    language: languageNames[movie.original_language ?? ""] ?? (movie.original_language?.toUpperCase() || "Unknown"),
    backdropPath,
    voteAverage: movie.vote_average ?? 0,
    voteCount: movie.vote_count ?? 0,
    popularityTier: popularityBands.find((band) => (movie.vote_count ?? 0) >= band.minVotes && (movie.vote_count ?? 0) <= band.maxVotes)?.tier ?? "super-obscure",
    corePool: options.corePool ?? true,
    ...(options.letterboxdRank === undefined ? {} : { letterboxdRank: options.letterboxdRank }),
    source,
  };
}

export async function getFilmPool(): Promise<{ films: Film[]; source: "tmdb" | "sample" }> {
  if (!process.env.READ_ACCESS_TOKEN && !process.env.KEY) return { films: sampleFilms, source: "sample" };
  try {
    const candidateGroups = await Promise.all(popularityBands.map(async (band) => {
      const discoveries = await Promise.all(Array.from({ length: band.pages }, (_, index) => {
        const page = index + 1;
        return tmdb<{ results: TmdbMovie[] }>(`/discover/movie?include_adult=false&include_video=false&language=en-US&page=${page}&primary_release_date.lte=2026-12-21&sort_by=vote_count.desc&vote_count.gte=${band.minVotes}&vote_count.lte=${band.maxVotes}&with_runtime.gte=60&with_runtime.lte=250`);
      }));
      return { band, candidates: [...new Map(discoveries.flatMap((result) => result.results).map((movie) => [movie.id, movie])).values()].filter((movie) => movie.backdrop_path) };
    }));
    const films: Film[] = [];
    for (const { band, candidates } of candidateGroups) {
      const usable: Film[] = [];
      for (let index = 0; index < candidates.length && usable.length < band.count; index += 10) {
        const batch = await Promise.all(candidates.slice(index, index + 10).map(async (movie) => {
          try {
            return await tmdb<TmdbMovie>(`/movie/${movie.id}?append_to_response=credits,images&include_image_language=en,null`);
          } catch {
            return movie;
          }
        }));
        const knownTitles = new Set([...films, ...usable].map((film) => film.title.trim().toLocaleLowerCase("en")));
        for (const movie of batch) {
          const film = mapMovie(movie, "tmdb", { corePool: true });
          if (!film || film.popularityTier !== band.tier) continue;
          const key = film.title.trim().toLocaleLowerCase("en");
          if (knownTitles.has(key)) continue;
          knownTitles.add(key);
          usable.push(film);
        }
      }
      if (usable.length < band.count) throw new Error(`TMDB returned only ${usable.length}/${band.count} films for ${band.tier}`);
      films.push(...usable.slice(0, band.count));
    }
    if (films.length !== 300 || new Set(films.map((film) => film.id)).size !== 300) throw new Error("The balanced core pool did not return 300 films.");

    const filmsById = new Map(films.map((film) => [film.id, film]));
    const detailsById = new Map<number, TmdbMovie>();
    for (let index = 0; index < letterboxdFilms.length; index += 10) {
      const chunk = letterboxdFilms.slice(index, index + 10).filter((entry) => !filmsById.has(entry.tmdbId));
      const details = await Promise.all(chunk.map(async (entry) => {
        try {
          return { entry, movie: await tmdb<TmdbMovie>(`/movie/${entry.tmdbId}?append_to_response=credits,images&include_image_language=en,null`) };
        } catch {
          return { entry, movie: null };
        }
      }));
      for (const result of details) if (result.movie) detailsById.set(result.entry.tmdbId, result.movie);
    }
    for (const entry of letterboxdFilms) {
      const existing = filmsById.get(entry.tmdbId);
      if (existing) {
        existing.letterboxdRank = entry.rank;
        continue;
      }
      const movie = detailsById.get(entry.tmdbId);
      if (!movie) throw new Error(`TMDB detail missing for Letterboxd #${entry.rank}: ${entry.title}`);
      const film = mapMovie(movie, "tmdb", { corePool: false, letterboxdRank: entry.rank, allowBackdropFallback: true, allowSpecialGenres: true });
      if (!film) throw new Error(`TMDB film metadata missing for Letterboxd #${entry.rank}: ${entry.title}`);
      filmsById.set(film.id, film);
    }
    const combined = [...filmsById.values()];
    if (new Set(combined.map((film) => film.id)).size === combined.length && combined.filter((film) => film.letterboxdRank !== undefined).length === 500) return { films: combined, source: "tmdb" };
  } catch (error) {
    console.error("TMDB film-pool build failed:", error instanceof Error ? error.message : String(error));
  }
  return { films: sampleFilms, source: "sample" };
}

export function backdropUrl(path: string, size = "w1280") {
  return `${imageBase.replace("w1280", size)}${path}`;
}
