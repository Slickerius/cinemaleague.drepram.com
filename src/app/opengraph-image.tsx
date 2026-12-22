import { ImageResponse } from "next/og";

export const alt = "Cinema League — Which country knows cinema best?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "58px 70px", color: "#f4f0df", background: "radial-gradient(circle at 78% 26%, #3b4560 0, #252d40 38%, #171d2b 100%)", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 25, fontWeight: 700, letterSpacing: "-1px" }}>
        <svg width="54" height="54" viewBox="0 0 64 64" style={{ display: "flex" }}>
          <rect x="3" y="3" width="58" height="58" rx="16" fill="none" stroke="#f4f0df" strokeWidth="2" />
          <path d="M15 15h34l-4 9H11z" fill="none" stroke="#e9d268" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="32" cy="41" r="14" fill="none" stroke="#f4f0df" strokeWidth="2.5" />
          <path d="M18 41h28M32 27c-4 4-6 8-6 14s2 10 6 14m0-28c4 4 6 8 6 14s-2 10-6 14" fill="none" stroke="#f4f0df" strokeWidth="2" />
        </svg>
        <span>Cinema League</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 960 }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 77, lineHeight: 1.02, fontWeight: 700, letterSpacing: -5 }}>Which country<span>knows cinema best?</span></div>
        <div style={{ display: "flex", alignItems: "center", gap: 13, color: "#e9d268", fontSize: 30 }}>
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: 4 }}>A WORLDWIDE CINEMA DUEL</span>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid rgba(244,240,223,.24)", paddingTop: 18, fontSize: 18, color: "#e9d268", fontWeight: 700 }}>
        <span>CINEMALEAGUE.DREPRAM.COM</span>
      </div>
    </div>,
    size,
  );
}
