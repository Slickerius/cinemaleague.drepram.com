import { ArrowDownIcon, ArrowUpIcon } from "@phosphor-icons/react";
import RatingChart from "@/components/rating-chart";

export type RecentGame = { matchId: string; before: number; after: number; outcome: "win" | "draw" | "loss" };
export type ApiRating = { rating: number; games: number; wins: number; draws: number; losses: number; correct_answers: number; recent?: RecentGame[] };

const RECENT_GAMES = 12;

export default function PlayerStats({ rating }: { rating?: ApiRating }) {
  const recent = rating?.recent ?? [];
  const latest = recent[recent.length - 1];
  const change = latest ? latest.after - latest.before : 0;
  const average = rating?.games ? rating.correct_answers / rating.games : 0;
  const count = (outcome: RecentGame["outcome"]) => recent.filter((game) => game.outcome === outcome).length;
  return (
    <div className="player-stats">
      <div>
        <div className="stat-rating">
          <strong>{rating?.rating ?? "—"}</strong> Elo
          {change !== 0 && <span className={change > 0 ? "stat-up" : "stat-down"}>{change > 0 ? <ArrowUpIcon className="icon" weight="bold" aria-label="up" /> : <ArrowDownIcon className="icon" weight="bold" aria-label="down" />} {Math.abs(change)}</span>}
        </div>
        {latest && <RatingChart ratings={[recent[0].before, ...recent.map((game) => game.after)]} />}
      </div>
      <div className="stat-side">
        <div>
          {rating?.games ? (
            <div className="stat-win-rate">
              <strong>{Math.round(rating.wins / rating.games * 100)}%</strong> win rate
              <span><b className="stat-up">{rating.wins}W</b>{rating.draws > 0 && <b>{rating.draws}D</b>}<b className="stat-down">{rating.losses}L</b></span>
            </div>
          ) : null}
          <div className="stat-games" role="img" aria-label={`Latest games: ${count("win")} won, ${count("draw")} drawn, ${count("loss")} lost`}>
            {Array.from({ length: RECENT_GAMES }, (_, index) => <i key={index} className={recent[index] ? `stat-game-${recent[index].outcome}` : ""} />)}
          </div>
          {rating?.games === 0 && <p>No games yet</p>}
        </div>
        <div>
          <div className="stat-answers" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((index) => <i key={index} style={{ "--fill": `${Math.min(1, Math.max(0, average - index)) * 100}%` } as React.CSSProperties} />)}
          </div>
          <p>{rating?.games ? `${average.toFixed(1)} of 5 answers right per game` : "Five questions in every game"}</p>
        </div>
      </div>
    </div>
  );
}
