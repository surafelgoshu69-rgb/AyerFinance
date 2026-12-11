import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mizan (ሚዛን) · Personal Finance",
    short_name: "Mizan",
    description: "Track ETB finances across CBE, telebirr, BOA, Awash, and Dashen.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F9F8",
    theme_color: "#1B6B46",
    icons: [
      { src: "/api/icon?size=192", sizes: "192x192", type: "image/png" },
      { src: "/api/icon?size=512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
