import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk, Silkscreen } from "next/font/google";
import GameProvider from "../../components/hq/GameProvider";
import { Footer, HUD, MissionModal, Toasts } from "../../components/hq/Chrome";
import "./hq.css";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono" });
const ui = Space_Grotesk({ subsets: ["latin"], variable: "--f-ui" });
const px = Silkscreen({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-px" });

export const metadata: Metadata = {
  title: { default: "HACKQUEST — NIU Advanced Tech Club", template: "%s · HACKQUEST" },
  description: "An underground hacker lab in your browser: terminal, cybersecurity, blockchain, full-stack, robotics, game dev and AI missions. Built by Vansh Khubchandani — candidate for President, Advanced Tech / Robotics Club, NIU 2026.",
  openGraph: { title: "HACKQUEST — enter the lab", description: "Less theory. More building. Vote Vansh Khubchandani for President.", images: ["/poster.png"] },
};
export const viewport: Viewport = { themeColor: "#05060a", width: "device-width", initialScale: 1 };

export default function HQLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${ui.variable} ${px.variable}`}>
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
