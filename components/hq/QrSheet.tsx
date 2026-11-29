"use client";

import { useEffect, useMemo, useState } from "react";
import { CAMPAIGN, CONFIG, PLAYABLE_LABS } from "./data";
import { qrSvg } from "./lib/qr";

const EXTRA = [
  { id: "terminal", name: "HACKQUEST Terminal", code: "TTY", path: "/", color: "#22d3ee", tagline: "Boot in, scan the network, breach the training box." },
  { id: "vansh", name: "Why Vote Vansh", code: "VOTE", path: "/vansh", color: "#a855f7", tagline: "The plan, the projects, the person." },
];

export default function QrSheet() {
  const [base, setBase] = useState(CONFIG.SITE_URL);
  useEffect(() => { if (!CONFIG.SITE_URL) setBase(window.location.origin); }, []);
  const clean = base.trim().replace(/\/+$/, "");
  const local = /localhost|127\.0\.0\.1|\[::1\]/.test(clean);
  const cards = useMemo(() => [...PLAYABLE_LABS, ...EXTRA].map((l) => {
    const url = `${clean}${l.path}${l.path.includes("?") ? "&" : "?"}src=qr`;
    let svg = "";
    try { svg = clean ? qrSvg(url) : ""; } catch { svg = ""; }
    return { ...l, url, svg };
  }), [clean]);

  const download = (name: string, svg: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = `hackquest-${name}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="page">
      <div className="no-print stack" style={{ marginBottom: 20 }}>
        <p className="eyebrow">QR CODES — one per game</p>
        <h1 style={{ font: "700 clamp(26px,4vw,40px) var(--px)" }}>Scan. Play. Vote.</h1>
        <p className="muted">Print these and stick them around campus. Each code opens one game directly; every game ends with Vansh’s plan for that topic.</p>
        <label className="lbl" style={{ maxWidth: 560 }}>Site URL used in the codes
          <input className="input" value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://your-site.vercel.app" />
        </label>
        {local && <p className="warn">⚠ This is a local address — phones can’t open it. Paste your deployed URL (e.g. https://….vercel.app) before printing.</p>}
        <div className="row"><button className="btn pri" onClick={() => window.print()}>🖨 Print sheet</button></div>
      </div>
      <div className="qr-grid">
        {cards.map((c) => (
          <div key={c.id} className="qr-card" style={{ ["--lc" as string]: c.color }}>
            <h3>{c.name}</h3>
            {c.svg ? <div className="qr" dangerouslySetInnerHTML={{ __html: c.svg }} role="img" aria-label={`QR code for ${c.url}`} /> : <p className="bad">Enter a site URL</p>}
            <p>{c.tagline}</p>
            <span className="vote-line">VOTE {CAMPAIGN.name.split(" ")[0]} FOR PRESIDENT</span>
            <code>{c.url}</code>
            {c.svg && <button className="btn ghost sm no-print" onClick={() => download(c.id, c.svg)}>⬇ SVG</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
