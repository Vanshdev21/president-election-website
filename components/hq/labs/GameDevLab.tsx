"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import LabShell, { Done } from "../LabShell";
import { useGame } from "../GameProvider";
import { sfx } from "../lib/sfx";

interface Params { gravity: number; jump: number; speed: number; gap: number; hitboxes: boolean; slowmo: boolean }
const DEFAULTS: Params = { gravity: 1, jump: 1, speed: 1, gap: 1, hitboxes: false, slowmo: false };
const W = 800, H = 300, GROUND = 250, PX = 90, PS = 28;
const BASE_G = 2200, BASE_V = 820, BASE_SPEED = 360;

interface Obs { x: number; w: number; h: number; passed: boolean }
interface World { y: number; vy: number; obs: Obs[]; next: number; score: number; state: "ready" | "run" | "dead"; t: number; maxG: number; minSpeed: number; parts: { x: number; y: number; vx: number; vy: number; life: number }[] }

const fresh = (): World => ({ y: GROUND - PS, vy: 0, obs: [], next: 1.2, score: 0, state: "ready", t: 0, maxG: 0, minSpeed: 99, parts: [] });

function NeonRunner({ mission }: { mission: string }) {
  const { complete, isDone } = useGame();
  const [p, setP] = useState<Params>(DEFAULTS);
  const [hud, setHud] = useState({ score: 0, best: 0, state: "ready" as World["state"], fps: 60 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(fresh());
  const pRef = useRef(p);
  pRef.current = p;
  const best = useRef(0);

  const check = useCallback((w: World) => {
    if (w.score >= 10) complete("g-play");
    if (w.score >= 15 && w.maxG <= 0.4) complete("g-moon");
    if (w.score >= 20 && w.minSpeed >= 1.8) complete("g-speed");
  }, [complete]);

  const action = useCallback(() => {
    const w = world.current;
    if (w.state === "ready") { w.state = "run"; w.maxG = pRef.current.gravity; w.minSpeed = pRef.current.speed; }
    if (w.state === "dead") { world.current = { ...fresh(), state: "run", maxG: pRef.current.gravity, minSpeed: pRef.current.speed }; sfx.blip(); return; }
    if (world.current.y >= GROUND - PS - 0.5) { world.current.vy = -BASE_V * pRef.current.jump; sfx.blip(); }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); action(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [action]);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr;
    ctx.scale(dpr, dpr);
    let raf = 0, last = performance.now(), frames = 0, fpsT = 0, fps = 60, hudT = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const P = pRef.current;
      let dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      frames++; fpsT += dt; hudT += dt;
      if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
      if (P.slowmo) dt *= 0.4;
      const w = world.current;

      // ---- UPDATE ----
      if (w.state === "run") {
        w.t += dt;
        w.maxG = Math.max(w.maxG, P.gravity);
        w.minSpeed = Math.min(w.minSpeed, P.speed);
        w.vy += BASE_G * P.gravity * dt;
        w.y = Math.min(GROUND - PS, w.y + w.vy * dt);
        if (w.y >= GROUND - PS) w.vy = 0;
        const speed = BASE_SPEED * P.speed;
        w.next -= dt;
        if (w.next <= 0) {
          w.obs.push({ x: W + 20, w: 18 + Math.random() * 18, h: 28 + Math.random() * 34, passed: false });
          w.next = (0.9 + Math.random() * 0.9) * P.gap;
        }
        for (const o of w.obs) {
          o.x -= speed * dt;
          if (!o.passed && o.x + o.w < PX) { o.passed = true; w.score++; sfx.key(); check(w); }
          // AABB collision (3px forgiveness)
          if (PX + 3 < o.x + o.w && PX + PS - 3 > o.x && w.y + PS - 3 > GROUND - o.h) {
            w.state = "dead";
            sfx.error();
            for (let i = 0; i < 24; i++) w.parts.push({ x: PX + PS / 2, y: w.y + PS / 2, vx: (Math.random() - 0.5) * 500, vy: (Math.random() - 0.9) * 500, life: 1 });
            best.current = Math.max(best.current, w.score);
          }
        }
        w.obs = w.obs.filter((o) => o.x > -60);
      }
      w.parts.forEach((q) => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; q.life -= dt * 1.4; });
      w.parts = w.parts.filter((q) => q.life > 0);

      // ---- DRAW ----
      ctx.fillStyle = "#04050a"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(168,85,247,.25)"; ctx.lineWidth = 1;
      const off = (w.t * BASE_SPEED * P.speed) % 40;
      for (let x = -off; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 60, H); ctx.stroke(); }
      ctx.strokeStyle = "#a855f7"; ctx.shadowColor = "#a855f7"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
      ctx.shadowColor = "#ff3b6b"; ctx.fillStyle = "#ff3b6b";
      w.obs.forEach((o) => ctx.fillRect(o.x, GROUND - o.h, o.w, o.h));
      if (w.state !== "dead" || Math.floor(now / 120) % 2) {
        ctx.shadowColor = "#22d3ee"; ctx.fillStyle = "#22d3ee";
        ctx.fillRect(PX, w.y, PS, PS);
        ctx.fillStyle = "#04050a"; ctx.shadowBlur = 0; ctx.fillRect(PX + 17, w.y + 7, 5, 5);
      }
      ctx.shadowBlur = 0;
      w.parts.forEach((q) => { ctx.fillStyle = `rgba(34,211,238,${q.life})`; ctx.fillRect(q.x, q.y, 4, 4); });
      if (P.hitboxes) {
        ctx.strokeStyle = "#facc15"; ctx.setLineDash([4, 4]);
        ctx.strokeRect(PX + 3, w.y + 3, PS - 6, PS - 6);
        w.obs.forEach((o) => ctx.strokeRect(o.x, GROUND - o.h, o.w, o.h));
        ctx.setLineDash([]);
      }
      if (w.state === "ready") {
        // predicted jump arc from the current physics
        ctx.strokeStyle = "rgba(74,222,128,.6)"; ctx.setLineDash([3, 5]); ctx.beginPath();
        const v = BASE_V * P.jump, g = BASE_G * P.gravity, sp = BASE_SPEED * P.speed, air = (2 * v) / g;
        for (let t = 0; t <= air; t += air / 30) { const x = PX + PS / 2 + sp * t, y = GROUND - PS / 2 - (v * t - 0.5 * g * t * t); if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.fillStyle = "#d7e2f0"; ctx.font = "bold 18px monospace";
      ctx.fillText(`SCORE ${w.score}`, 16, 28);
      ctx.font = "13px monospace"; ctx.fillStyle = "#7b8aa3";
      ctx.fillText(`BEST ${best.current}  ·  ${fps} FPS${P.slowmo ? "  ·  SLOW-MO" : ""}`, 16, 48);
      if (w.state !== "run") {
        ctx.fillStyle = "rgba(4,5,10,.6)"; ctx.fillRect(0, 90, W, 80);
        ctx.fillStyle = w.state === "dead" ? "#ff3b6b" : "#22d3ee"; ctx.font = "bold 24px monospace"; ctx.textAlign = "center";
        ctx.fillText(w.state === "dead" ? `GAME OVER · ${w.score}` : "PRESS SPACE / TAP TO START", W / 2, 128);
        ctx.font = "13px monospace"; ctx.fillStyle = "#d7e2f0";
        ctx.fillText(w.state === "dead" ? "space / tap to retry" : "jump the red blocks", W / 2, 152);
        ctx.textAlign = "left";
      }
      if (hudT >= 0.25) { hudT = 0; setHud({ score: w.score, best: best.current, state: w.state, fps }); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [check]);

  const v = BASE_V * p.jump, g = BASE_G * p.gravity;
  const peak = Math.round((v * v) / (2 * g)), air = ((2 * v) / g).toFixed(2), dist = Math.round(BASE_SPEED * p.speed * ((2 * v) / g));
  const slider = (k: "gravity" | "jump" | "speed" | "gap", label: string, min: number, max: number) => (
    <label>{label} <b>{p[k].toFixed(2)}×</b>
      <input type="range" min={min} max={max} step={0.05} value={p[k]} onChange={(e) => setP({ ...p, [k]: +e.target.value })} />
    </label>
  );
  const goal = mission === "g-moon" ? "Set gravity ≤ 0.40× and score 15" : mission === "g-speed" ? "Set speed ≥ 1.80× and score 20" : "Score 10";
  return (
    <>
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>neon-runner.js</span><span className="win-right">goal: {goal}</span></div>
        <div className="pad game-wrap">
          <canvas ref={canvas} className="game-canvas" style={{ aspectRatio: `${W} / ${H}` }} onPointerDown={(e) => { e.preventDefault(); action(); }} aria-label="Neon Runner game. Press space or tap to jump." role="img" />
        </div>
        <div className="pad stack">
          <div className="sliders">
            {slider("gravity", "gravity", 0.2, 2)}
            {slider("jump", "jump power", 0.4, 1.8)}
            {slider("speed", "game speed", 0.5, 2.5)}
            {slider("gap", "spawn gap", 0.6, 2)}
          </div>
          <div className="row">
            <label className="row mono" style={{ fontSize: 13 }}><input type="checkbox" checked={p.hitboxes} onChange={(e) => setP({ ...p, hitboxes: e.target.checked })} /> show hitboxes</label>
            <label className="row mono" style={{ fontSize: 13 }}><input type="checkbox" checked={p.slowmo} onChange={(e) => setP({ ...p, slowmo: e.target.checked })} /> slow-mo (0.4× time)</label>
            <button className="btn ghost sm" onClick={() => setP(DEFAULTS)}>Reset physics</button>
            <span className="muted mono" style={{ fontSize: 12 }}>last score {hud.score} · best {hud.best}</span>
          </div>
          <p className="mono" style={{ fontSize: 13 }}>jump height <b className="ok">{peak}px</b> · air time <b className="ok">{air}s</b> · jump distance <b className="ok">{dist}px</b> <span className="muted">(obstacles are 28–62px tall)</span></p>
        </div>
      </div>
      <div className="grid2">
        <div className="panel">
          <div className="win-bar"><i /><i /><i /><span>the game loop — runs ~60× per second</span></div>
          <pre className="code-peek" style={{ borderRadius: 0 }}>{`function loop(dt) {
  // 1. INPUT   space/tap → vy = -${Math.round(v)}
  // 2. UPDATE  physics
  vy += ${Math.round(g)} * dt;      // gravity
  y  += vy * dt;                // velocity
  for (o of obstacles) o.x -= ${Math.round(BASE_SPEED * p.speed)} * dt;
  // 3. COLLIDE axis-aligned boxes
  if (overlaps(player, o)) gameOver();
  // 4. DRAW    clear + paint
  requestAnimationFrame(loop);
}`}</pre>
        </div>
        <div className="panel pad stack">
          <p><b>Physics:</b> gravity changes velocity, velocity changes position — every frame. That’s Newton in two lines.</p>
          <p><b>Collision:</b> two boxes overlap when they overlap on <i>both</i> the x and y axes (AABB). Toggle hitboxes to see them.</p>
          <p><b>Level design:</b> spawn gap and speed decide difficulty. If jump distance is shorter than the gap between blocks… it’s impossible. Good games are tuned, not guessed.</p>
          <Done show={isDone(mission)} />
        </div>
      </div>
    </>
  );
}

export default function GameDevLab() {
  return <LabShell lab="gamedev" render={(id) => <NeonRunner mission={id} />} />;
}
