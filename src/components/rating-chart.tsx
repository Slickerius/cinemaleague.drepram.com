/** A line through each rating. With `highlightLast`, the newest step is drawn on its own. */
export default function RatingChart({ ratings, highlightLast = false }: { ratings: number[]; highlightLast?: boolean }) {
  if (ratings.length < 2) return null;
  const low = Math.min(...ratings);
  const span = Math.max(...ratings) - low || 1;
  const points = ratings.map((rating, index) => `${(index / (ratings.length - 1) * 100).toFixed(1)} ${(92 - (rating - low) / span * 84).toFixed(1)}`);
  const startY = points[0].split(" ")[1];
  const line = highlightLast ? points.slice(0, -1) : points;
  return (
    <svg className="rating-chart" viewBox="0 0 100 96" preserveAspectRatio="none" role="img" aria-label={`Rating from ${ratings[0]} to ${ratings[ratings.length - 1]}`}>
      <path className="rating-chart-start" d={`M0 ${startY}H100`} />
      <path className="rating-chart-area" d={`M${points.join("L")}V96H0Z`} />
      <path d={`M${line.join("L")}`} />
      {highlightLast && <path className="rating-chart-last" d={`M${points.slice(-2).join("L")}`} />}
    </svg>
  );
}
