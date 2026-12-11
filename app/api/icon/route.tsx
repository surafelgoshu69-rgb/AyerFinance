import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const sizeParam = Number(req.nextUrl.searchParams.get("size") || "192");
  const size = sizeParam === 512 ? 512 : 192;
  const svgSize = Math.round(size * 0.54);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #1B6B46 0%, #26895B 100%)",
          borderRadius: size === 512 ? "0px" : "40px",
        }}
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z" />
          <path d="M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z" />
          <path d="M8 21h8" />
        </svg>
      </div>
    ),
    { width: size, height: size }
  );
}
