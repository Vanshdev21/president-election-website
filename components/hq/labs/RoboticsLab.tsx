"use client";

import { useEffect, useRef, useState } from "react";
import LabShell, { Done } from "../LabShell";
import { useGame } from "../GameProvider";
import { sfx } from "../lib/sfx";
import { MAZES, type Frame, findCell, parseRobot, simulateRobot } from "./logic";
import { CodeEditor } from "./FullstackLab";

/* -------------------------------------------------------------- circuit */
type Pin = "D13" | "5V" | "GND" | "R1" | "R2" | "A" | "K";
const PINS: Record<Pin, { x: number; y: number; label: string }> = {
  "5V": { x: 176, y: 70, label: "5V" }, D13: { x: 176, y: 130, label: "D13" }, GND: { x: 176, y: 190, label: "GND" },
  R1: { x: 330, y: 70, label: "R ①" }, R2: { x: 450, y: 70, label: "R ②" },
  A: { x: 400, y: 190, label: "LED + (long leg)" }, K: { x: 520, y: 190, label: "LED − (short leg)" },
};

function evaluate(wires: [Pin, Pin][]): { ok: boolean; msg: string } {
  const parent: Record<string, string> = {};
  const find = (x: string): string => (parent[x] && parent[x] !== x ? (parent[x] = find(parent[x])) : x);
  (Object.keys(PINS) as Pin[]).forEach((p) => (parent[p] = p));
  wires.forEach(([a, b]) => (parent[find(a)] = find(b)));
  const same = (a: Pin, b: Pin) => find(a) === find(b);
  if (!wires.length) return { ok: false, msg: "No wires yet. Click a pin, then another pin, to connect them." };
  if (same("D13", "GND") || same("5V", "GND")) return { ok: false, msg: "⚡ Short circuit! Power is wired straight to ground. In real life: hot wires, dead board." };
  if (same("R1", "R2")) return { ok: false, msg: "Both resistor legs are on the same wire — the resistor is bypassed." };
  if (same("A", "K")) return { ok: false, msg: "LED legs are connected together — current skips the LED." };
  const usesPin = (p: Pin) => (["R1", "R2", "A", "K"] as Pin[]).some((x) => same(p, x));
  if (usesPin("5V")) return { ok: false, msg: "LED is on the 5V pin — it would just stay on. Use D13 so the code can blink it." };
  const forward = (src: Pin, a: Pin, k: Pin, gnd: Pin) => same(src, a) && same(k, gnd);
  const viaR = (from: Pin, to: Pin) => (same(from, "R1") && same("R2", to)) || (same(from, "R2") && same("R1", to));
  if (same("D13", "A") && same("K", "GND")) return { ok: false, msg: "💥 No resistor! Too much current — the LED burns out. Put the resistor in series." };
  if (same("D13", "K") || (viaR("D13", "K"))) {
    if (same("A", "GND") || viaR("A", "GND")) return { ok: false, msg: "LED is backwards — it only lets current flow from + (anode) to − (cathode)." };
  }
  if (viaR("D13", "A") && same("K", "GND")) return { ok: true, msg: "Pin 13 → resistor → LED → GND. Perfect series circuit." };
  if (forward("D13", "A", "K", "K") && viaR("K", "GND")) return { ok: true, msg: "Resistor on the cathode side works too — it just has to be in series." };
  return { ok: false, msg: "The circuit isn't complete. Current must flow: D13 → … → LED + → LED − → … → GND." };
}

function Circuit() {
  const { complete, isDone } = useGame();
  const [wires, setWires] = useState<[Pin, Pin][]>([]);
  const [sel, setSel] = useState<Pin | null>(null);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const click = (p: Pin) => {
    sfx.blip();
    if (!sel) { setSel(p); return; }
    if (sel !== p && !wires.some(([a, b]) => (a === sel && b === p) || (a === p && b === sel))) setWires([...wires, [sel, p]]);
    setSel(null); setResult(null);
  };
  const upload = () => { const r = evaluate(wires); setResult(r); if (r.ok) complete("r-circuit"); else sfx.error(); };
  const on = !!result?.ok;
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>breadboard — click pin → pin to wire, click a wire to remove it</span></div>
      <div className="pad">
        <svg className="board" viewBox="0 0 600 250" role="img" aria-label="Arduino, resistor and LED with connectable pins">
          <rect x="20" y="40" width="140" height="180" rx="12" fill="#0b3b5c" stroke="#22d3ee" />
          {[70, 130, 190].map((y) => <rect key={y} x="160" y={y - 3} width="16" height="6" fill="#7b8aa3" />)}
          <text x="40" y="66" style={{ fontWeight: 700 }}>ARDUINO</text><text x="40" y="82" fill="#7b8aa3">UNO</text>
          <rect x="350" y="62" width="80" height="16" rx="6" fill="#d6b07a" />
          {[362, 378, 394, 410].map((x, i) => <rect key={x} x={x} y="62" width="5" height="16" fill={["#a0522d", "#000", "#a0522d", "#d4af37"][i]} />)}
          <text x="390" y="52" textAnchor="middle" fill="#7b8aa3">220Ω resistor</text>
          <circle cx="460" cy="160" r="20" fill={on ? "#ff3b6b" : "#3a1520"} style={{ filter: on ? "drop-shadow(0 0 16px #ff3b6b)" : undefined, animation: on ? "blinkLed 1s steps(1) infinite" : undefined }} />
          <text x="460" y="128" textAnchor="middle" fill="#7b8aa3">LED</text>
          {wires.map(([a, b], i) => (
            <path key={i} d={`M${PINS[a].x} ${PINS[a].y} C ${(PINS[a].x + PINS[b].x) / 2} ${PINS[a].y + 40}, ${(PINS[a].x + PINS[b].x) / 2} ${PINS[b].y - 40}, ${PINS[b].x} ${PINS[b].y}`}
              stroke={on ? "#4ade80" : "#facc15"} strokeWidth={4} fill="none" strokeLinecap="round" style={{ cursor: "pointer", strokeDasharray: on ? "6 10" : undefined, animation: on ? "flow 0.6s linear infinite" : undefined }}
              onClick={() => { setWires(wires.filter((_, j) => j !== i)); setResult(null); }}>
              <title>Remove wire {a}–{b}</title>
            </path>
          ))}
          {(Object.keys(PINS) as Pin[]).map((p) => (
            <g key={p} className={`pin ${sel === p ? "sel" : ""}`} onClick={() => click(p)} role="button" tabIndex={0} aria-label={`Pin ${PINS[p].label}`} onKeyDown={(e) => e.key === "Enter" && click(p)}>
              <circle cx={PINS[p].x} cy={PINS[p].y} r={18} fill="transparent" />
              <circle cx={PINS[p].x} cy={PINS[p].y} r={7} fill={sel === p ? "#facc15" : "#22d3ee"} stroke="#04050a" strokeWidth={2} style={{ pointerEvents: "none" }} />
              <text x={PINS[p].x + (p === "5V" || p === "D13" || p === "GND" ? -30 : 0)} y={PINS[p].y + (p === "A" || p === "K" ? 26 : -12)} textAnchor={p === "5V" || p === "D13" || p === "GND" ? "end" : "middle"}>{PINS[p].label}</text>
            </g>
          ))}
        </svg>
        <style>{`@keyframes blinkLed{50%{fill:#3a1520;filter:none}} @keyframes flow{to{stroke-dashoffset:-16}}`}</style>
        <pre className="code-peek" style={{ marginTop: 10 }}>{`void setup() { pinMode(13, OUTPUT); }\nvoid loop() {\n  digitalWrite(13, HIGH); delay(500);\n  digitalWrite(13, LOW);  delay(500);\n}`}</pre>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn pri" onClick={upload}>⬆ Upload sketch</button>
          <button className="btn ghost" onClick={() => { setWires([]); setResult(null); setSel(null); }}>Clear wires</button>
          {sel && <span className="warn mono">selected {PINS[sel].label} → click another pin</span>}
        </div>
        {result && <p className={result.ok ? "ok" : "bad"} style={{ marginTop: 10 }}>{result.msg}</p>}
        <Done show={isDone("r-circuit")}>It blinks! The resistor limits current: (5V − 2V LED) ÷ 220Ω ≈ 14 mA.</Done>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- sensor */
function Sensor() {
  const { complete, isDone } = useGame();
  const [d, setD] = useState(60);
  const [ans, setAns] = useState("");
  const [msg, setMsg] = useState("");
  const echo = Math.round((2 * d) / 0.0343);
  const submit = () => {
    const v = parseFloat(ans);
    if (Math.abs(v - 20) <= 1) { complete("r-sensor"); setMsg(""); } else { sfx.error(); setMsg("Not quite. distance = time × 0.0343 ÷ 2"); }
  };
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>HC-SR04 ultrasonic sensor</span></div>
      <div className="pad stack">
        <svg viewBox="0 0 600 120" className="board" role="img" aria-label={`Obstacle ${d} centimetres away`}>
          <rect x="20" y="35" width="60" height="50" rx="6" fill="#0b3b5c" stroke="#22d3ee" />
          <circle cx="40" cy="60" r="10" fill="#10141f" stroke="#7b8aa3" /><circle cx="62" cy="60" r="10" fill="#10141f" stroke="#7b8aa3" />
          <rect x={90 + d * 2.4} y="20" width="16" height="80" fill="#ff3b6b" rx="3" />
          <circle key={"p" + d} cx="80" cy="60" r="6" fill="#38bdf8" style={{ animation: "ping 1.4s ease-in-out infinite", ["--dx" as string]: `${d * 2.4 + 2}px` }} />
          <text x="300" y="112" textAnchor="middle">{d} cm · echo {echo} µs</text>
        </svg>
        <style>{`@keyframes ping{0%{transform:translateX(0);opacity:1}48%{transform:translateX(var(--dx));opacity:1}52%{transform:translateX(var(--dx));opacity:.7}100%{transform:translateX(0);opacity:.2}}`}</style>
        <label className="lbl">Move the obstacle: {d} cm<input type="range" min={5} max={200} value={d} onChange={(e) => setD(+e.target.value)} /></label>
        <p className="mono" style={{ fontSize: 13 }}>distance = (echo_time_µs × 0.0343) ÷ 2 → ({echo} × 0.0343) ÷ 2 = {((echo * 0.0343) / 2).toFixed(1)} cm</p>
        <p style={{ fontWeight: 600 }}>Your rover’s sensor reports an echo of <span className="warn">1166 µs</span>. How far is the wall, in cm?</p>
        <div className="row"><input className="input" style={{ width: 140 }} inputMode="decimal" value={ans} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} aria-label="Distance in cm" /><span className="mono">cm</span><button className="btn" onClick={submit}>Submit</button></div>
        {msg && <p className="bad">{msg}</p>}
        <Done show={isDone("r-sensor")}>20 cm — close enough that the rover should turn. That’s the logic in rover.ino.</Done>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- maze */
const C = 44;
function Maze({ idx }: { idx: number }) {
  const { complete, isDone } = useGame();
  const def = MAZES[idx];
  const [code, setCode] = useState(def.starter);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [angle, setAngle] = useState(0);
  const [trail, setTrail] = useState<string[]>([]);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = findCell(def.maze, "S");
  const cur = frame || { x: start.x, y: start.y, dir: 0, line: 0 };

  const reset = () => { clearTimeout(timer.current); setFrame(null); setAngle(0); setTrail([]); setStatus(null); setRunning(false); };
  const runCode = () => {
    reset();
    let parsed: ReturnType<typeof parseRobot>;
    try { parsed = parseRobot(code); } catch (e) { setStatus({ ok: false, msg: (e as Error).message }); sfx.error(); return; }
    const frames = simulateRobot(def.maze, parsed.ops);
    setRunning(true);
    let i = 0, ang = 0, prevDir = 0;
    const tick = () => {
      const f = frames[i];
      const turn = ((f.dir - prevDir + 4) % 4);
      ang += turn === 1 ? 90 : turn === 3 ? -90 : 0;
      prevDir = f.dir;
      setFrame(f); setAngle(ang); setTrail((t) => [...t, `${f.x},${f.y}`]);
      if (i > 0) sfx.key();
      i++;
      if (f.event === "goal") {
        setRunning(false);
        if (def.maxLines && parsed.codeLines > def.maxLines) { setStatus({ ok: false, msg: `Reached the goal, but used ${parsed.codeLines} lines (max ${def.maxLines}). Use repeat() to shorten it.` }); sfx.error(); return; }
        setStatus({ ok: true, msg: `🏁 Goal reached in ${frames.length - 1} moves with ${parsed.codeLines} lines of code.` });
        complete(def.id);
        return;
      }
      if (f.event === "crash") { setRunning(false); setStatus({ ok: false, msg: `💥 Crashed into a wall (line ${f.line}).` }); sfx.error(); return; }
      if (f.event === "stop" || i >= frames.length) { setRunning(false); setStatus({ ok: false, msg: "Program finished but the rover isn’t at the goal yet." }); return; }
      timer.current = setTimeout(tick, 230);
    };
    tick();
  };
  const W = def.maze[0].length, H = def.maze.length;
  return (
    <div className="grid2">
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>rover.js</span>{def.maxLines && <span className="win-right warn">max {def.maxLines} lines</span>}</div>
        <CodeEditor value={code} onChange={setCode} label="Rover program" minLines={10} />
        <div className="pad row">
          <button className="btn pri" onClick={runCode} disabled={running}>▶ Run</button>
          <button className="btn ghost" onClick={reset}>Reset</button>
          <span className="muted mono" style={{ fontSize: 12 }}>robot.forward(n) · robot.turnLeft() · robot.turnRight() · robot.stop() · repeat(n) {"{ … }"}</span>
        </div>
      </div>
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>arena{frame ? ` — line ${frame.line || "-"}` : ""}</span></div>
        <div className="pad stack">
          <svg viewBox={`0 0 ${W * C} ${H * C}`} className="board" role="img" aria-label="Maze with rover and goal">
            {def.maze.map((row, y) => row.split("").map((ch, x) => (
              <rect key={`${x}-${y}`} x={x * C + 1} y={y * C + 1} width={C - 2} height={C - 2} rx={5}
                fill={ch === "#" ? "#151b29" : ch === "G" ? "rgba(250,204,21,.22)" : trail.includes(`${x},${y}`) ? "rgba(74,222,128,.22)" : "rgba(74,222,128,.05)"}
                stroke={ch === "G" ? "#facc15" : ch === "#" ? "rgba(34,211,238,.12)" : "none"} />
            )))}
            <text x={findCell(def.maze, "G").x * C + C / 2} y={findCell(def.maze, "G").y * C + C / 2 + 7} textAnchor="middle" style={{ fontSize: 20 }}>🏁</text>
            <g style={{ transform: `translate(${cur.x * C + C / 2}px, ${cur.y * C + C / 2}px) rotate(${angle}deg)`, transition: "transform .22s linear" }}>
              <rect x={-14} y={-11} width={28} height={22} rx={5} fill={frame?.event === "crash" ? "#ff3b6b" : "#4ade80"} />
              <rect x={-12} y={-15} width={8} height={4} rx={2} fill="#d7e2f0" /><rect x={4} y={-15} width={8} height={4} rx={2} fill="#d7e2f0" />
              <rect x={-12} y={11} width={8} height={4} rx={2} fill="#d7e2f0" /><rect x={4} y={11} width={8} height={4} rx={2} fill="#d7e2f0" />
              <path d="M6 -6 L14 0 L6 6 Z" fill="#04050a" />
            </g>
          </svg>
          {status && <p className={status.ok ? "ok" : "bad"} style={{ fontWeight: 600 }}>{status.msg}</p>}
          <Done show={isDone(def.id)} />
        </div>
      </div>
    </div>
  );
}

export default function RoboticsLab() {
  return (
    <LabShell lab="robotics" render={(id) => {
      switch (id) {
        case "r-circuit": return <Circuit />;
        case "r-sensor": return <Sensor />;
        case "r-maze1": return <Maze idx={0} />;
        case "r-maze2": return <Maze idx={1} />;
        default: return <Maze idx={2} />;
      }
    }} />
  );
}
