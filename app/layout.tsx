import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const ethiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  variable: "--font-ethiopic",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Mizan (ሚዛን) · Personal Finance",
  description: "Personal finance tracker in ETB for Ethiopian banks and mobile wallets.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#1B6B46",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${ethiopic.variable}`}>
      <body
        className="antialiased"
        style={{
          fontFamily: "var(--font-jakarta), var(--font-ethiopic), system-ui, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
