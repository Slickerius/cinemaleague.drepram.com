import countries from "world-countries";

const countryCodes = new Map(countries.map((item) => [item.name.common, item.cca2.toLowerCase()]));
const countryFlagEmojis = new Map(countries.map((item) => [item.cca2.toLowerCase(), item.flag]));
const historicalFlagCodes: Record<string, string> = {
  "East Germany": "de",
  "West Germany": "de",
  "Hong Kong SAR China": "hk",
};

export default function CountryFlag({ country, className = "" }: { country: string; className?: string }) {
  if (!country) return null;
  const code = historicalFlagCodes[country] ?? countryCodes.get(country) ?? "un";
  return <span className={`fi fi-${code} country-flag-svg ${className}`} role="img" aria-label={`${country} flag`} />;
}

export function countryFlagEmoji(country: string) {
  const code = historicalFlagCodes[country] ?? countryCodes.get(country);
  return code ? countryFlagEmojis.get(code) ?? "" : "";
}
