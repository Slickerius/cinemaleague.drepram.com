import { chmod, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import dotenv from "dotenv";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const canonicalApiUrl = "https://cinemaleague.drepram.com";
const canonicalOrigins = ["https://cinemaleague.drepram.com", "https://cinenations.drepram.com", "https://cl.drepram.com"];

for (const filename of [".env", ".env.local"]) {
  const path = resolve(projectRoot, filename);
  let text;
  try {
    text = await readFile(path, "utf8");
  } catch {
    continue;
  }
  const parsed = dotenv.parse(text);
  const origins = new Set((parsed.APP_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean));
  for (const origin of canonicalOrigins) origins.add(origin);
  const values = {
    NEXT_PUBLIC_API_BASE_URL: canonicalApiUrl,
    APP_ORIGINS: [...origins].join(","),
  };
  const lines = text.split(/\r?\n/);
  for (const [key, value] of Object.entries(values)) {
    const index = lines.findIndex((line) => line.startsWith(`${key}=`));
    const next = `${key}=${JSON.stringify(value)}`;
    if (index < 0) lines.push(next);
    else if (parsed[key] !== value) lines[index] = next;
  }
  await writeFile(path, `${lines.join("\n").replace(/\n+$/, "")}\n`, { mode: 0o600 });
  await chmod(path, 0o600);
  console.log(`Updated canonical URL and allowed origins in ${filename} without printing secrets.`);
}
