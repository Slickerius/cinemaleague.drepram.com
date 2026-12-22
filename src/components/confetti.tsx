import { useState } from "react";

const colors = ["#e9d268", "#f4f0df", "#42b878", "#7f8fb0"];

export default function Confetti() {
  const [pieces] = useState(() => Array.from({ length: 44 }, (_, index) => ({
    left: `${20 + Math.random() * 60}%`,
    background: colors[index % colors.length],
    animationDuration: `${1500 + Math.random() * 1300}ms`,
    animationDelay: `${Math.random() * 350}ms`,
    "--drift": `${(Math.random() - 0.5) * 260}px`,
    "--turn": `${Math.random() * 900}deg`,
  }) as React.CSSProperties));
  return <div className="confetti" aria-hidden="true">{pieces.map((style, index) => <i key={index} style={style} />)}</div>;
}
