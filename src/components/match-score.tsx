import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import CountUp from "@/components/count-up";
import { pointsForAnswerAt } from "@/lib/game";

const ROUNDS = [0, 1, 2, 3, 4];

export function RoundMarks({ results, current }: { results: boolean[]; current: number }) {
  return (
    <span className="round-marks" aria-hidden="true">
      {ROUNDS.map((round) => <i key={round} className={results[round] === undefined ? (round === current ? "round-now" : "") : results[round] ? "round-right" : "round-wrong"} />)}
    </span>
  );
}

export function ScorePoints({ score, rivalScore, delay, gained, numberRef }: { score: number; rivalScore: number; delay: number; gained: boolean | null; numberRef?: RefObject<HTMLSpanElement | null> }) {
  return (
    <strong className={`score-points ${score > rivalScore ? "score-lead" : ""}`}>
      <span ref={numberRef} className={gained === null ? "" : gained ? "score-gained" : "score-missed"} style={{ animationDelay: `${delay}ms` }}><CountUp value={score} delay={delay} /></span>
    </strong>
  );
}

/** What a right answer is worth now. It stops when you answer. */
export function PointsLeft({ deadlineAt, stopped, outcome, pointsRef }: { deadlineAt: string; stopped: boolean; outcome: "right" | "wrong" | null; pointsRef: RefObject<HTMLSpanElement | null> }) {
  const [points, setPoints] = useState(() => pointsForAnswerAt(deadlineAt));
  useEffect(() => {
    if (stopped) return;
    const update = () => setPoints(pointsForAnswerAt(deadlineAt));
    update();
    const timer = window.setInterval(update, 100);
    return () => window.clearInterval(timer);
  }, [deadlineAt, stopped]);
  return <span ref={pointsRef} className={`points-left ${outcome ? `points-${outcome}` : ""}`}>+{points}</span>;
}

/** Moves the points you earned from the question to your score. */
export function FlyingPoints({ points, from, to }: { points: number; from: RefObject<HTMLSpanElement | null>; to: RefObject<HTMLSpanElement | null> }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!ref.current || !from.current || !to.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = from.current.getBoundingClientRect();
    const end = to.current.getBoundingClientRect();
    const endAt = `translate(${end.left}px, ${end.top + 8}px)`;
    const animation = ref.current.animate([
      { transform: `translate(${start.left}px, ${start.top}px)`, opacity: 1 },
      { transform: `translate(${start.left}px, ${start.top - 14}px) scale(1.5)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.6,0,.9,.5)" },
      { transform: endAt, opacity: 1, offset: 0.95 },
      { transform: `${endAt} scale(.6)`, opacity: 0 },
    ], { duration: FLIGHT_MS });
    return () => animation.cancel();
  }, [from, to]);
  return <span ref={ref} className="flying-points" aria-hidden="true">+{points}</span>;
}

export const FLIGHT_MS = 620;
