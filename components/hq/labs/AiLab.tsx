"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import LabShell, { Done } from "../LabShell";
import { useGame } from "../GameProvider";
import { sfx } from "../lib/sfx";
import { AGENT_TOOLS, CORPUS, type Perceptron, type Pt, accuracy, checkPlan, epoch, generate, nextWordProbs, predict, trainBigram } from "./logic";

/* ------------------------------------------------------------ perceptron */
const START_PTS: Pt[] = [
  { x: -0.7, y: -0.5, c: -1 }, { x: -0.4, y: -0.8, c: -1 }, { x: -0.8, y: 0.1, c: -1 }, { x: -0.2, y: -0.4, c: -1 }, { x: -0.5, y: -0.1, c: -1 }, { x: 0.0, y: -0.75, c: -1 },
  { x: 0.5, y: 0.6, c: 1 }, { x: 0.2, y: 0.8, c: 1 }, { x: 0.8, y: 0.2, c: 1 }, { x: 0.4, y: 0.3, c: 1 }, { x: 0.7, y: 0.75, c: 1 }, { x: 0.05, y: 0.5, c: 1 },
  { x: 0.55, y: 0.5, c: -1 }, // outlier: mislabeled — makes 100% impossible until removed
];
const S = 320;
function NeuronLab() {
  const { complete, isDone } = useGame();
  const [pts, setPts] = useState<Pt[]>(START_PTS);
  const [w, setW] = useState<Perceptron>({ w1: 0.1, w2: -0.3, b: 0.05 });
  const [lr, setLr] = useState(0.1);
  const [cls, setCls] = useState<1 | -1>(1);
  const [epochs, setEpochs] = useState(0);
  const [training, setTraining] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const acc = accuracy(w, pts);
  useEffect(() => () => clearInterval(timer.current), []);
  useEffect(() => { if (acc === 1 && pts.length >= 6 && epochs > 0) complete("a-perceptron"); }, [acc, pts.length, epochs, complete]);

  useEffect(() => {
    const c = cv.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = S * dpr; c.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const step = 10;
    for (let px = 0; px < S; px += step) for (let py = 0; py < S; py += step) {
      const x = (px / S) * 2 - 1, y = 1 - (py / S) * 2;
      ctx.fillStyle = predict(w, x, y) === 1 ? "rgba(56,189,248,.13)" : "rgba(255,59,107,.11)";
      ctx.fillRect(px, py, step, step);
    }
    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.stroke();
    if (Math.abs(w.w2) > 1e-6 || Math.abs(w.w1) > 1e-6) {
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.shadowColor = "#facc15"; ctx.shadowBlur = 10; ctx.beginPath();
      if (Math.abs(w.w2) > 1e-6) { const yAt = (x: number) => -(w.w1 * x + w.b) / w.w2; ctx.moveTo(0, (1 - yAt(-1)) / 2 * S); ctx.lineTo(S, (1 - yAt(1)) / 2 * S); }
      else { const xv = -w.b / w.w1; ctx.moveTo((xv + 1) / 2 * S, 0); ctx.lineTo((xv + 1) / 2 * S, S); }
      ctx.stroke(); ctx.shadowBlur = 0; ctx.lineWidth = 1;
    }
    pts.forEach((q) => {
      const ok = predict(w, q.x, q.y) === q.c;
      ctx.beginPath(); ctx.arc((q.x + 1) / 2 * S, (1 - q.y) / 2 * S, 7, 0, Math.PI * 2);
      ctx.fillStyle = q.c === 1 ? "#38bdf8" : "#ff3b6b"; ctx.fill();
      ctx.strokeStyle = ok ? "#04050a" : "#facc15"; ctx.lineWidth = ok ? 2 : 3; ctx.stroke(); ctx.lineWidth = 1;
    });
  }, [w, pts]);

  const onClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2;
    const hit = pts.findIndex((q) => Math.hypot(q.x - x, q.y - y) < 0.07);
    if (hit >= 0) setPts(pts.filter((_, i) => i !== hit)); else setPts([...pts, { x, y, c: cls }]);
    sfx.blip();
  };
  const train = () => {
    clearInterval(timer.current);
    setTraining(true);
    let cur = w, n = 0;
    timer.current = setInterval(() => {
      cur = epoch(cur, pts, lr); n++;
      setW(cur); setEpochs((x) => x + 1); sfx.key();
      if (accuracy(cur, pts) === 1 || n >= 40) { clearInterval(timer.current); setTraining(false); }
    }, 110);
  };
  return (
    <div className="grid2">
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>perceptron — y = sign(w₁x + w₂y + b)</span></div>
        <div className="pad"><canvas ref={cv} className="plot" style={{ aspectRatio: "1" }} onPointerDown={onClick} aria-label="Scatter plot. Click empty space to add a point, click a point to remove it." role="img" /></div>
      </div>
      <div className="panel pad stack">
        <dl className="kv">
          <dt>accuracy</dt><dd className={acc === 1 ? "ok" : "warn"}>{Math.round(acc * 100)}%</dd>
          <dt>epochs</dt><dd>{epochs}</dd>
          <dt>weights</dt><dd>w₁ {w.w1.toFixed(2)} · w₂ {w.w2.toFixed(2)} · b {w.b.toFixed(2)}</dd>
        </dl>
        <label className="lbl">Learning rate {lr.toFixed(2)}<input type="range" min={0.01} max={0.5} step={0.01} value={lr} onChange={(e) => setLr(+e.target.value)} /></label>
        <div className="row"><span className="mono" style={{ fontSize: 12 }}>click adds:</span>
          <div className="seg"><button className={cls === 1 ? "on" : ""} onClick={() => setCls(1)}>● blue</button><button className={cls === -1 ? "on" : ""} onClick={() => setCls(-1)}>● red</button></div>
        </div>
        <div className="row">
          <button className="btn pri" onClick={train} disabled={training}>{training ? "Training…" : "▶ Train"}</button>
          <button className="btn ghost" onClick={() => { setW({ w1: Math.random() - 0.5, w2: Math.random() - 0.5, b: 0 }); setEpochs(0); }}>Randomise weights</button>
          <button className="btn ghost" onClick={() => { setPts(START_PTS); setEpochs(0); }}>Reset data</button>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>Yellow-ringed dots are misclassified. Each epoch nudges the weights toward fixing mistakes. A single neuron can only draw a <b>straight line</b> — stack thousands and you get deep learning.</p>
        <Done show={isDone("a-perceptron")}>100%! Data quality matters as much as the model — sometimes the fix is cleaning the data.</Done>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- language model */
function MiniLM() {
  const { complete, isDone } = useGame();
  const model = useMemo(() => trainBigram(CORPUS), []);
  const [temp, setTemp] = useState(1);
  const [start, setStart] = useState("we");
  const [out, setOut] = useState<string[]>([]);
  const [seen, setSeen] = useState({ low: false, high: false });
  const [k, setK] = useState(0);
  useEffect(() => { if (seen.low && seen.high) complete("a-lm"); }, [seen, complete]);
  const gen = () => {
    setOut(generate(model, start, temp)); setK(k + 1); sfx.blip();
    if (temp <= 0.3) setSeen((s) => ({ ...s, low: true }));
    if (temp >= 1.5) setSeen((s) => ({ ...s, high: true }));
  };
  const probs = nextWordProbs(model, start, temp).slice(0, 6);
  return (
    <div className="grid2">
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>bigram model — trained on {CORPUS.split(" ").length} words of the campaign</span></div>
        <div className="pad stack">
          <div className="row">
            <span className="mono" style={{ fontSize: 13 }}>start word</span>
            <div className="seg">{["we", "beginners", "less"].map((w) => <button key={w} className={start === w ? "on" : ""} onClick={() => setStart(w)}>{w}</button>)}</div>
          </div>
          <label className="lbl">Temperature {temp.toFixed(2)} {temp <= 0.3 ? "· predictable" : temp >= 1.5 ? "· chaotic" : ""}<input type="range" min={0} max={2} step={0.05} value={temp} onChange={(e) => setTemp(+e.target.value)} /></label>
          <button className="btn pri" onClick={gen}>✨ Generate</button>
          <div className="words" key={k}>{out.map((w, i) => <span key={i} style={{ animationDelay: `${i * 70}ms` }}>{w}</span>)}</div>
          <div className="checks"><span className={seen.low ? "on" : ""}>{seen.low ? "✔" : "·"} generated at ≤ 0.3</span><span className={seen.high ? "on" : ""}>{seen.high ? "✔" : "·"} generated at ≥ 1.5</span></div>
        </div>
      </div>
      <div className="panel pad stack">
        <p className="eyebrow">P(next word | “{start}”) at T={temp.toFixed(2)}</p>
        <div className="probs">{probs.map(([w, p]) => <div key={w}><span>{w}</span><i style={{ width: `${Math.max(2, p * 100)}%` }} /><span>{(p * 100).toFixed(0)}%</span></div>)}</div>
        <p className="muted" style={{ fontSize: 13 }}>ChatGPT-style models do the same thing — predict the next token — just with billions of parameters and much longer context instead of one previous word. Temperature reshapes the probabilities before sampling.</p>
        <Done show={isDone("a-lm")}>Now you know what “temperature” means in every AI API.</Done>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- agent */
function Agent() {
  const { complete, isDone } = useGame();
  const [plan, setPlan] = useState<string[]>([]);
  const [trace, setTrace] = useState<ReturnType<typeof checkPlan> | null>(null);
  const [shown, setShown] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const run = () => {
    const r = checkPlan(plan);
    setTrace(r); setShown(0);
    clearInterval(timer.current);
    let i = 0;
    timer.current = setInterval(() => {
      i++; setShown(i); sfx.key();
      if (i >= r.steps.length) {
        clearInterval(timer.current);
        if (r.ok) complete("a-agent"); else sfx.error();
      }
    }, 650);
  };
  const move = (i: number, d: number) => { const n = [...plan]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); setPlan(n); setTrace(null); };
  return (
    <div className="grid2">
      <div className="panel pad stack">
        <p className="eyebrow">TASK</p>
        <p style={{ fontWeight: 600 }}>“Find out how many members are in the robotics track and email that number to the club president.”</p>
        <p className="eyebrow">TOOLS</p>
        <div className="toolbox">{AGENT_TOOLS.map((t) => <button key={t.id} className="btn ghost sm" onClick={() => { setPlan([...plan, t.id]); setTrace(null); sfx.blip(); }} disabled={plan.length >= 8}>+ {t.label}</button>)}</div>
        <p className="eyebrow">PLAN</p>
        <div className="plan">
          {plan.map((id, i) => (
            <div key={i} className="plan-step">{AGENT_TOOLS.find((t) => t.id === id)!.label}
              <span className="sp">
                <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                <button className="icon-btn" disabled={i === plan.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                <button className="icon-btn" onClick={() => { setPlan(plan.filter((_, j) => j !== i)); setTrace(null); }} aria-label="Remove step">✕</button>
              </span>
            </div>
          ))}
          {!plan.length && <p className="muted mono" style={{ fontSize: 13 }}>empty — add tools in the order the agent should call them</p>}
        </div>
        <div className="row"><button className="btn pri" onClick={run} disabled={!plan.length}>▶ Run agent</button><button className="btn ghost" onClick={() => { setPlan([]); setTrace(null); }}>Clear</button></div>
      </div>
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>agent trace — think → act → observe</span></div>
        <div className="pad trace">
          {!trace && <p className="muted">Run the agent to see its reasoning loop.</p>}
          {trace?.steps.slice(0, shown).map((s, i) => (
            <div key={i} className={s.ok ? "" : "bad"}>
              <div className="t">Thought: {i === 0 ? "I should start with the data I need." : s.ok ? "That worked. Next step." : "Hmm."}</div>
              <div className="a">Action: {s.tool.label}</div>
              <div>Observation: {s.msg}</div>
            </div>
          ))}
          {trace && shown >= trace.steps.length && (
            <p className={trace.ok ? "ok" : "bad"} style={{ fontWeight: 700 }}>{trace.ok ? "✔ Task complete." : trace.steps.some((s) => !s.ok) ? "✖ The agent got stuck. Reorder or remove steps." : "✖ The plan ended before the email was sent."}</p>
          )}
          <Done show={isDone("a-agent")}>That loop is how real AI agents (with tool calling) work — the LLM just picks the next tool itself.</Done>
        </div>
      </div>
    </div>
  );
}

export default function AiLab() {
  return (
    <LabShell lab="ai" render={(id) => {
      switch (id) {
        case "a-perceptron": return <NeuronLab />;
        case "a-lm": return <MiniLM />;
        default: return <Agent />;
      }
    }} />
  );
}
