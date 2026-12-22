import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../.env") });

const modes = new Set(["mainstream", "arthouse", "world", "cinephile", "mixed", "deep-cuts"]);

export const config = {
  host: process.env.API_HOST ?? "0.0.0.0",
  port: Number(process.env.API_PORT ?? 4100),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "https://cinema-nations.pages.dev",
  databaseUrl: process.env.DATABASE_URL ?? "postgres://cinenations:cinenations@127.0.0.1:5432/cinenations",
  redisUrl: process.env.REDIS_URL ?? "redis://127.0.0.1:6379",
  readAccessToken: process.env.READ_ACCESS_TOKEN ?? "",
  tmdbKey: process.env.KEY ?? "",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI ?? "https://cinemaleague.drepram.com/v1/auth/google/callback",
  origins: (process.env.APP_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000,http://127.0.0.1:8788,https://cinema-nations.pages.dev,https://cinemaleague.drepram.com,https://cinenations.drepram.com,https://cl.drepram.com")
    .split(",").map((origin) => origin.trim()).filter(Boolean),
  modes,
  catalogTtlSeconds: Number(process.env.CATALOG_TTL_SECONDS ?? 21600),
  catalogStaleSeconds: Number(process.env.CATALOG_STALE_SECONDS ?? 604800),
  tmdbBurst: Number(process.env.TMDB_BURST ?? 10),
  tmdbRatePerSecond: Number(process.env.TMDB_RATE_PER_SECOND ?? 4),
};
