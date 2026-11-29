import type { Metadata, Viewport } from "next";
import "./globals.css";


export const metadata: Metadata = {
  title: "Vote VANSH KHUBCHANDANI — President, Advanced Tech Club | NIU 2026",
  description:
    "Learn. Build. Hack. Create. Repeat. Vansh Khubchandani for President of the Advanced Tech Club / Robotics at NIU — and the fight for a real tech lab.",
  openGraph: {
    title: "Vote VANSH for President — Advanced Tech Club, NIU",
    description: "Not just a club, a real tech lab. Turn curiosity into creations.",
    images: ["/poster.png"],
  },
};

export const viewport: Viewport = { themeColor: "#06040c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=JetBrains+Mono:wght@400;500;700&family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;700;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
