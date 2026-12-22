import countries from "world-countries";

export const countryNames = new Set(countries.map((country) => country.name.common));

const nameByCode = new Map(countries.map((country) => [country.cca2.toUpperCase(), country.name.common]));

export function countryFromIsoCode(value) {
  if (typeof value !== "string") return null;
  return nameByCode.get(value.trim().toUpperCase()) ?? null;
}

export function countryFromRequestIp(request) {
  return countryFromIsoCode(request.headers["cf-ipcountry"]) ?? "Indonesia";
}
