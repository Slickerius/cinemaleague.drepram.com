import { chmod, readFile, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const directory = dirname(fileURLToPath(import.meta.url));
const projectEnvPath = resolve(directory, "../../.env");
const kabeEnvPath = resolve(directory, "../../../kabe/.env");
const existingText = await readFile(projectEnvPath, "utf8");
const existing = dotenv.parse(existingText);
const reference = dotenv.parse(await readFile(kabeEnvPath, "utf8"));
const databaseUrl = reference.SERVER_DATABASE_URL;
if (!databaseUrl) throw new Error("The Kabe server database URL was not found.");

const values = {};
if (!existing.DATABASE_URL) {
  const url = new URL(databaseUrl);
  url.pathname = "/cinenations";
  values.DATABASE_URL = url.toString();
}
values.REDIS_URL = existing.REDIS_URL ?? "redis://127.0.0.1:6379";
const origins = new Set((existing.APP_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean));
for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:8788", "https://cinema-nations.pages.dev", "https://cinemaleague.drepram.com", "https://cinenations.drepram.com", "https://cl.drepram.com"]) origins.add(origin);
values.APP_ORIGINS = [...origins].join(",");
values.NEXT_PUBLIC_API_BASE_URL = "https://cinemaleague.drepram.com";

let lines = existingText.split(/\r?\n/);
const changed = [];
for (const [key, value] of Object.entries(values)) {
  if (existing[key] === value) continue;
  const index = lines.findIndex((line) => line.startsWith(`${key}=`));
  const nextLine = `${key}=${JSON.stringify(value)}`;
  if (index >= 0) lines[index] = nextLine;
  else lines.push(nextLine);
  changed.push(key);
}
if (changed.length) await writeFile(projectEnvPath, `${lines.join("\n").replace(/\n+$/, "")}\n`, { mode: 0o600 });
await chmod(projectEnvPath, 0o600);
console.log(changed.length ? `Updated ${changed.join(", ")} in .env. Secret values were not printed.` : "VPS settings already exist in .env. No values were printed.");
