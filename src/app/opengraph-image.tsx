import { ImageResponse } from "next/og";
import { SITE_CONFIG } from "@/lib/site-config";

export const alt = SITE_CONFIG.brandName;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#FAF7F2",
          color: "#1C2321",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: 28,
            color: "#C84B31",
            fontWeight: 700,
          }}
        >
          <span>{SITE_CONFIG.slogan} • {SITE_CONFIG.location}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.1 }}>
            {SITE_CONFIG.brandName}
          </div>
          <div style={{ fontSize: 32, color: "#4A524F", maxWidth: 920 }}>
            {SITE_CONFIG.tagline}
          </div>
        </div>
        <div style={{ fontSize: 24, color: "#2D6A4F", fontWeight: 600 }}>
          Desktops • Laptops • Accessories • End-to-End Service &amp; Support
        </div>
      </div>
    ),
    { ...size }
  );
}
