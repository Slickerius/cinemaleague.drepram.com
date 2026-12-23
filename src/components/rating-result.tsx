import { ArrowDownIcon, ArrowUpIcon, TrophyIcon } from "@phosphor-icons/react";
import CountUp from "@/components/count-up";
import RatingChart from "@/components/rating-chart";

export type RatingChange = { before: number; after: number; delta: number; isBest: boolean };

/** The rating after a ranked match. `history` holds the ratings before this match, oldest first. */
export default function RatingResult({ change, history, leftMatch }: { change: RatingChange; history: number[]; leftMatch: boolean }) {
  const { before, after, delta, isBest } = change;
  const message = leftMatch ? "Your Elo loss was doubled for leaving the match."
    : isBest ? "Your best rating yet"
      : delta > 0 ? "Climbing"
        : delta < 0 ? "Win the next one to get it back"
          : "No change this time";
  return (
    <div className={`rating-result ${delta < 0 ? "rating-lost" : ""}`}>
      <div className="rating-total">
        <strong aria-label={`Your Elo: ${after}`}><CountUp value={after} from={before} duration={900} /></strong>
        {delta !== 0 && <span className="rating-change">{delta > 0 ? <ArrowUpIcon className="icon" weight="bold" aria-label="up" /> : <ArrowDownIcon className="icon" weight="bold" aria-label="down" />}{Math.abs(delta)}</span>}
      </div>
      <p>{isBest && !leftMatch && <TrophyIcon className="icon" weight="fill" aria-hidden="true" />}{message}</p>
      <RatingChart ratings={[...(history.length ? history : [before]), after]} highlightLast />
    </div>
  );
}
