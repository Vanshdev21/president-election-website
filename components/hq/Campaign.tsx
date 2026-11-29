"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CAMPAIGN, CONFIG, MISSIONS, PLAYABLE_LABS } from "./data";
import { useGame } from "./GameProvider";

export default function Campaign() {
  const { s, ready, markInformed } = useGame();
  useEffect(() => { if (ready) markInformed(); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = Object.keys(s.completed).length;
  return (
    <div className="page">
      <section className="camp-hero">
        <p className="eyebrow" style={{ ["--lc" as string]: "var(--green)" }}>&gt; whoami --candidate</p>
        <h1 className="camp-name glitch-sm" data-text={CAMPAIGN.name}>{CAMPAIGN.name}</h1>
        <div className="camp-pos"><span>{CAMPAIGN.position}</span><span>{CAMPAIGN.club}</span><span>{CAMPAIGN.uni}</span></div>
        <p className="slogan">“{CAMPAIGN.slogan}”</p>
        <div className="camp-msg">{CAMPAIGN.message.map((m) => <p key={m}>{m}</p>)}</div>
        {ready && done > 0 && (
          <p className="tag" style={{ marginTop: 18, color: "var(--green)", borderColor: "var(--green)" }}>
            You’ve already completed {done}/{MISSIONS.length} missions in HACKQUEST — that’s the kind of club this would be.
          </p>
        )}
      </section>

      <h2 className="sec">What I actually want to do as President</h2>
      <div className="plan-list">{CAMPAIGN.plan.map((p, i) => <div key={p} className="plan-item" style={{ animationDelay: `${i * 60}ms` }}><span>{p}</span></div>)}</div>

      <h2 className="sec">Things I’ve built</h2>
      <div className="projects">
        {CAMPAIGN.projects.map((p) => (
          <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="proj" style={{ ["--pc" as string]: p.accent }}>
            <div className="proj-shot" aria-hidden>
              <div className="bar"><i /><i /><i /><span>{p.url.replace(/^https:\/\//, "")}</span></div>
              <div className="sk"><i /><i /><i /></div>
              <span className="big">{p.name}</span>
            </div>
            <div className="proj-body"><b>{p.name} ↗</b><span>{p.desc}</span><small>{p.tag}</small></div>
          </a>
        ))}
      </div>

      <div className="panel pad" style={{ marginTop: 26 }}>
        <p style={{ fontSize: 18 }}>“{CAMPAIGN.closing}”</p>
        <p className="mono muted" style={{ marginTop: 8 }}>— Vansh</p>
      </div>

      <section className="final">
        <h2>YOU’VE EXPLORED THE LAB.<span>NOW LET’S BUILD SOMETHING REAL.</span></h2>
        <div className="mono" style={{ display: "grid", gap: 4 }}>
          <b style={{ fontSize: 20, color: "#fff" }}>{CAMPAIGN.name}</b>
          <span className="muted">CANDIDATE FOR PRESIDENT</span>
          <span className="muted">{CAMPAIGN.club}</span>
        </div>
        <div className="row" style={{ justifyContent: "center" }}>
          <a className="btn pri" href={CONFIG.GITHUB} target="_blank" rel="noreferrer">⌥ See my GitHub ↗</a>
          {CONFIG.VOTE_URL ? <a className="btn" href={CONFIG.VOTE_URL} target="_blank" rel="noreferrer">Official voting link ↗</a> : null}
        </div>
        <p className="muted" style={{ maxWidth: 560 }}>
          {CONFIG.VOTE_URL ? "Use the official link above to vote." : "Voting happens through NIU’s official election process."} If you want a club where you build real things — vote <b style={{ color: "#fff" }}>Vansh Khubchandani</b> for President.
        </p>
        <div className="lab-tiles" style={{ width: "min(640px, 100%)", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          {PLAYABLE_LABS.map((l) => <Link key={l.id} href={l.path} className="lab-tile" style={{ ["--lc" as string]: l.color }}><b>{l.code}</b><span>{l.name}</span></Link>)}
        </div>
      </section>
    </div>
  );
}
