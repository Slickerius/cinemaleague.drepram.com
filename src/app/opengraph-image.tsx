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
        <svg width="48" height="48" viewBox="0 0 256 256">
          <path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM184,56h32V72H184ZM72,200H40V184H72ZM72,72H40V56H72Zm48,128H88V184h32Zm0-128H88V56h32Zm48,128H136V184h32Zm0-128H136V56h32Zm48,128H184V184h32v16Z" fill="#f4f0df" />
          <circle cx="128" cy="128" r="44" fill="#e9d268" stroke="#252d40" strokeWidth="4" />
          <path transform="translate(73.856 73.856) scale(.423)" d="M216,128a87.62,87.62,0,0,1-6.4,32.94l-44.7-27.49a15.92,15.92,0,0,0-6.24-2.23l-22.82-3.08a16.11,16.11,0,0,0-16,7.86h-8.72l-3.8-7.86a15.91,15.91,0,0,0-11-8.67l-8-1.73L96.14,104h16.71a16.06,16.06,0,0,0,7.73-2l12.25-6.76a16.62,16.62,0,0,0,3-2.14l26.91-24.34A15.93,15.93,0,0,0,166,49.1l-.36-.65A88.11,88.11,0,0,1,216,128ZM40,128a87.53,87.53,0,0,1,8.54-37.8l11.34,30.27a16,16,0,0,0,11.62,10l21.43,4.61L96.74,143a16.09,16.09,0,0,0,14.4,9h1.48l-7.23,16.23a16,16,0,0,0,2.86,17.37l.14.14L128,205.94l-1.94,10A88.11,88.11,0,0,1,40,128Z" fill="#252d40" />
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
