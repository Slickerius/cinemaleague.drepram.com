import CountryFlag from "@/components/country-flag";

export type BoardEntry = { rank: number; id: string; country: string; rating: number; games: number; wins: number; draws: number; losses: number };

/** How far a country is from the next place, or how far ahead it is in first place. */
function Chase({ entries, index }: { entries: BoardEntry[]; index: number }) {
  const { rating } = entries[index];
  const first = index === 0;
  const rival = first ? entries[1] : entries[index - 1];
  if (!rival) return null;
  const points = first ? rating - rival.rating : rival.rating - rating + 1;
  // The bar runs from the place below to the place above.
  const floor = entries[index + 1]?.rating ?? rating - 16;
  const progress = Math.max(6, (rating - floor) / (rival.rating + 1 - floor) * 100);
  return (
    <span className="chase">
      {!first && <span className="chase-bar" style={{ "--fill": `${progress}%` } as React.CSSProperties} />}
      {points} {first ? "ahead of" : "to pass"} <CountryFlag country={rival.country} />
    </span>
  );
}

export default function CountryRankings({ entries, country, emptyMessage }: { entries: BoardEntry[]; country: string; emptyMessage: string }) {
  if (entries.length === 0) return <p className="leaderboard-empty">{emptyMessage}</p>;
  return (
    <div className="rankings">
      {entries.map((entry, index) => (
        <div className={`ranking ${index < 3 ? `podium podium-${index + 1}` : ""} ${entry.country === country ? "ranking-yours" : ""}`} key={entry.id}>
          <b>{index + 1}</b>
          <CountryFlag country={entry.country} className="leaderboard-country-flag" />
          <strong>{entry.country}</strong>
          {entry.country === country && <Chase entries={entries} index={index} />}
          <span className="ranking-rating">{entry.rating}</span>
          {index > 2 && <span className="ranking-games">{entry.games}</span>}
        </div>
      ))}
      {entries.length > 3 && <div className="rankings-head"><span>Rating</span><span>Games</span></div>}
    </div>
  );
}
