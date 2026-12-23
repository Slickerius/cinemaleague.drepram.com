import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Cinema League — a worldwide country-vs-country film quiz";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default async function OpenGraphImage() {
  const [displayFont, sansFont] = await Promise.all([
    readFile(join(process.cwd(), "node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff")),
    readFile(join(process.cwd(), "node_modules/@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff")),
  ]);

  return new ImageResponse(
    <div style={{ width: 1200, height: 630, display: "flex", background: "radial-gradient(ellipse at 50% 0%, #39445e 0%, #252d40 46%, #171d2b 100%)" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 1064, height: 540, margin: "52px 68px 38px", color: "#f4f0df", fontFamily: "DM Sans" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 25, fontWeight: 700, letterSpacing: "-1px" }}>
        <svg width="48" height="48" viewBox="0 0 40 40">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="none" stroke="#f4f0df" strokeWidth="1.6" />
          <path d="M10 11h20l-2.2 5H7.8z" fill="none" stroke="#e9d268" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="m14 11-2 5m9-5-2 5m9-5-2 5" stroke="#e9d268" strokeWidth="1.3" />
          <circle cx="20" cy="24" r="8" fill="none" stroke="#f4f0df" strokeWidth="1.5" />
          <path d="M12 24h16M20 16c-2.4 2.2-3.5 4.9-3.5 8s1.1 5.8 3.5 8m0-16c2.4 2.2 3.5 4.9 3.5 8s-1.1 5.8-3.5 8" fill="none" stroke="#f4f0df" strokeWidth="1.2" />
        </svg>
        <span>Cinema League</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28, marginTop: -4 }}>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Young Serif", fontSize: 76, lineHeight: 1.08, letterSpacing: "-2px" }}>
          Which country
          <span>knows cinema best?</span>
        </div>
        <div style={{ color: "#e9d268", fontSize: 19, fontWeight: 700, letterSpacing: "3px" }}>FIVE FILM QUESTIONS · ONE RIVAL</div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", width: 1064, marginTop: 12, paddingTop: 15, borderTop: "1px solid rgba(244,240,223,.24)", color: "#e9d268", fontSize: 16, fontWeight: 700, letterSpacing: "1px" }}>
        cinemaleague.drepram.com
      </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "DM Sans", data: sansFont, weight: 700, style: "normal" },
        { name: "Young Serif", data: displayFont, weight: 400, style: "normal" },
      ],
    },
  );
}
