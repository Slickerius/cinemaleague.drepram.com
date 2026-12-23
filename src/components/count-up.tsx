import { useEffect, useRef, useState } from "react";

/** Counts from the number on screen to `value`. The first render shows `from`. */
export default function CountUp({ value, from = value, delay = 0, duration = 600 }: { value: number; from?: number; delay?: number; duration?: number }) {
  const [shown, setShown] = useState(from);
  const shownRef = useRef(from);

  useEffect(() => {
    const start = shownRef.current;
    if (start === value) return;
    const show = (next: number) => {
      shownRef.current = next;
      setShown(next);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return show(value);
    const startedAt = performance.now() + delay;
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - startedAt) / duration);
      show(Math.round(start + (value - start) * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, delay, duration]);

  return <>{shown}</>;
}
