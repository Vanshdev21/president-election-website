import type { Metadata, Viewport } from "next";
import GameProvider from "../../components/hq/GameProvider";
import { Footer, HUD, MissionModal, Toasts } from "../../components/hq/Chrome";
import "./hq.css";


export const metadata: Metadata = {
  title: { default: "HACKQUEST — NIU Advanced Tech Club", template: "%s · HACKQUEST" },
  description: "An underground hacker lab in your browser: terminal, cybersecurity, blockchain, full-stack, robotics, game dev and AI missions. Built by Vansh Khubchandani — candidate for President, Advanced Tech / Robotics Club, NIU 2026.",
  openGraph: { title: "HACKQUEST — enter the lab", description: "Less theory. More building. Vote Vansh Khubchandani for President.", images: ["/poster.png"] },
};
export const viewport: Viewport = { themeColor: "#05060a", width: "device-width", initialScale: 1 };

export default function HQLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" />
      </head>
      <body className="hq">
        <GameProvider>
          <HUD />
          {children}
          <Footer />
          <MissionModal />
          <Toasts />
        </GameProvider>
        <div className="scan" aria-hidden />
      </body>
    </html>
  );
}
