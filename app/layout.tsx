import type { Metadata, Viewport } from "next";
import { Silkscreen, JetBrains_Mono, Space_Grotesk, Caveat } from "next/font/google";
import "./globals.css";

const pixel = Silkscreen({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-pixel" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono" });
const body = Space_Grotesk({ subsets: ["latin"], variable: "--f-body" });
const hand = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--f-hand" });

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
    <html lang="en" className={`${pixel.variable} ${mono.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
