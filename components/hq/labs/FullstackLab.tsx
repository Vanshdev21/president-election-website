"use client";

import { useEffect, useMemo, useState } from "react";
import LabShell, { Done } from "../LabShell";
import { useGame } from "../GameProvider";
import { sfx } from "../lib/sfx";
import { MEMBERS, type SqlResult, runSql } from "./logic";

/* --------------------------------------------------------------- editor */
export function CodeEditor({ value, onChange, label, minLines = 8 }: { value: string; onChange: (v: string) => void; label: string; minLines?: number }) {
  const lines = Math.max(minLines, value.split("\n").length);
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      const t = e.currentTarget, s = t.selectionStart, en = t.selectionEnd;
      onChange(value.slice(0, s) + "  " + value.slice(en));
      requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
    }
  };
  return (
    <div className="editor">
      <div className="gutter" aria-hidden>{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</div>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} rows={lines} spellCheck={false} aria-label={label}
        autoCapitalize="off" autoCorrect="off" />
    </div>
  );
}

/* ------------------------------------------- sandboxed JS (Web Worker) */
interface WorkerOut { results?: { name: string; pass: boolean; got: string; expect: string }[]; logs: string[]; error?: string; extra?: unknown }

const PRELUDE = `
const __logs = [];
const __fmt = (a) => a.map((x) => typeof x === "object" ? JSON.stringify(x) : String(x)).join(" ");
const console = { log: (...a) => __logs.push(__fmt(a)), error: (...a) => __logs.push("[error] " + __fmt(a)), warn: (...a) => __logs.push("[warn] " + __fmt(a)) };
const __eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
`;

/** Runs code in a throwaway Web Worker (no DOM, no page access) with a 2s timeout. */
function runInWorker(source: string, offset = PRELUDE.split("\n").length, timeout = 2000): Promise<WorkerOut> {
  return new Promise((resolve) => {
    let url = "";
    let w: Worker;
    try {
      url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
      w = new Worker(url);
    } catch (e) {
      resolve({ logs: [], error: "Couldn't start the sandbox: " + String(e) });
      return;
    }
    const done = (o: WorkerOut) => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(url); resolve(o); };
    const t = setTimeout(() => done({ logs: [], error: "⏱ Timed out after 2s — is there an infinite loop?" }), timeout);
    w.onmessage = (e) => done(e.data as WorkerOut);
    w.onerror = (e) => { e.preventDefault(); done({ logs: [], error: `${e.message || "Error"}${e.lineno ? ` (line ${Math.max(1, e.lineno - offset)})` : ""}` }); };
  });
}

/* --------------------------------------------------------------- website */
const START_HTML = `<h1>Hello, NIU!</h1>
<!-- add a paragraph and a button below -->
`;
const START_CSS = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}
h1 { color: #7c3aed; }
`;
function Website() {
  const { complete, isDone } = useGame();
  const [html, setHtml] = useState(START_HTML);
  const [css, setCss] = useState(START_CSS);
  const [tab, setTab] = useState<"html" | "css">("html");
  const [doc, setDoc] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDoc(`<!doctype html><html><head><meta charset="utf-8"><!-- build log: NIU{v13w_s0urc3} --><style>${css.replace(/<\/style/gi, "")}</style></head><body>${html}</body></html>`), 250);
    return () => clearTimeout(t);
  }, [html, css]);
  const checks = useMemo(() => {
    if (typeof window === "undefined") return { h1: false, p: false, button: false, bg: false };
    const d = new DOMParser().parseFromString(html, "text/html"); // parsing only — scripts never run
    const bg = /body\s*\{[^}]*background(-color)?\s*:\s*(?!\s*(white|#fff\b|#ffffff\b|transparent))[^;}]+/i.test(css);
    return { h1: !!d.querySelector("h1")?.textContent?.trim(), p: !!d.querySelector("p")?.textContent?.trim(), button: !!d.querySelector("button"), bg };
  }, [html, css]);
  const all = Object.values(checks).every(Boolean);
  useEffect(() => { if (all) complete("f-website"); }, [all, complete]);
  return (
    <div className="grid2">
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span className="seg" style={{ marginLeft: 8 }}>
          <button className={tab === "html" ? "on" : ""} onClick={() => setTab("html")}>index.html</button>
          <button className={tab === "css" ? "on" : ""} onClick={() => setTab("css")}>style.css</button>
        </span></div>
        {tab === "html" ? <CodeEditor value={html} onChange={setHtml} label="HTML editor" /> : <CodeEditor value={css} onChange={setCss} label="CSS editor" />}
        <div className="pad checks">
          {([["h1", "<h1> heading"], ["p", "<p> paragraph"], ["button", "<button>"], ["bg", "body background colour"]] as const).map(([k, l]) => <span key={k} className={checks[k] ? "on" : ""}>{checks[k] ? "✔" : "·"} {l}</span>)}
        </div>
      </div>
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>preview — live (scripts disabled)</span></div>
        <iframe className="preview" sandbox="" srcDoc={doc} title="Website preview" />
        <div className="pad"><Done show={isDone("f-website")}>You shipped a website! HTML = structure, CSS = style. Next: JavaScript = behaviour.</Done></div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- fix js */
const BUGGY = `// 🐞 Four bugs. Make every test pass.
function sum(numbers) {
  let total = 0;
  for (let i = 0; i <= numbers.length; i++) {
    total += numbers[i];
  }
  return total;
}

function isEven(n) {
  return n % 2 === 1;
}

function average(numbers) {
  return sum(numbers) / numbers.lenght;
}

function greet(name) {
  return "Hello, " + Name + "!";
}

console.log("sum of [1,2,3] is", sum([1, 2, 3]));
`;
const JS_TESTS: [string, string][] = [["sum([1, 2, 3])", "6"], ["isEven(4)", "true"], ["isEven(7)", "false"], ["average([2, 4, 6])", "4"], ['greet("Vansh")', '"Hello, Vansh!"']];

function TestRun({ out }: { out: WorkerOut | null }) {
  if (!out) return null;
  return (
    <>
      {out.error && <div className="err-banner">{out.error}</div>}
      {out.results && (
        <div className="pad tests">
          {out.results.map((r) => (
            <div key={r.name} className={`test ${r.pass ? "pass" : "fail"}`}><span>{r.pass ? "✔" : "✖"}</span><span>{r.name}</span><span>{r.pass || !r.expect ? r.got : `got ${r.got}, expected ${r.expect}`}</span></div>
          ))}
        </div>
      )}
      {out.logs.length > 0 && <div className="console">{out.logs.map((l, i) => <div key={i}>&gt; {l}</div>)}</div>}
    </>
  );
}

function FixJs() {
  const { complete, isDone } = useGame();
  const [code, setCode] = useState(BUGGY);
  const [out, setOut] = useState<WorkerOut | null>(null);
  const [running, setRunning] = useState(false);
  const run = async () => {
    setRunning(true);
    const tests = JS_TESTS.map(([expr, exp]) => `[${JSON.stringify(expr)}, () => (${expr}), ${exp}]`).join(",\n");
    const src = `${PRELUDE}\n${code}\n;const __t = [${tests}];
const results = __t.map(([name, fn, expect]) => { try { const got = fn(); return { name, pass: __eq(got, expect), got: JSON.stringify(got), expect: JSON.stringify(expect) }; } catch (e) { return { name, pass: false, got: String(e.message || e), expect: JSON.stringify(expect) }; } });
postMessage({ results, logs: __logs });`;
    const r = await runInWorker(src);
    setOut(r);
    setRunning(false);
    if (r.results?.every((x) => x.pass)) complete("f-fixjs"); else sfx.error();
  };
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>buggy.js — runs in an isolated Web Worker</span><span className="win-right"><button className="btn sm" onClick={() => void run()} disabled={running}>{running ? "Running…" : "▶ Run tests"}</button></span></div>
      <CodeEditor value={code} onChange={setCode} label="JavaScript editor" />
      <TestRun out={out} />
      <div className="pad"><Done show={isDone("f-fixjs")}>All green. Debugging = reading the error, forming a guess, testing it.</Done></div>
    </div>
  );
}

/* ------------------------------------------------------------------- api */
const API_START = `// In-memory "database"
const members = [
  { id: 1, name: "Aarav", track: "robotics" },
  { id: 2, name: "Diya", track: "ai" },
];

// ✅ GET all members (already works)
app.get("/api/members", (req, res) => {
  res.json(members);
});

// TODO: return the member with this id (200), or 404 if not found
app.get("/api/members/:id", (req, res) => {
  res.status(501).json({ error: "Not implemented" });
});

// TODO: add a member from req.body, give it the next id, respond 201
app.post("/api/members", (req, res) => {
  res.status(501).json({ error: "Not implemented" });
});
`;
const SERVER = `
const __routes = [];
const app = { get: (p, h) => __routes.push(["GET", p, h]), post: (p, h) => __routes.push(["POST", p, h]) };
function __req(method, url, body) {
  const path = url.split("?")[0];
  for (const [m, p, h] of __routes) {
    if (m !== method) continue;
    const a = p.split("/"), b = path.split("/");
    if (a.length !== b.length) continue;
    const params = {}; let ok = true;
    a.forEach((seg, i) => { if (seg.startsWith(":")) params[seg.slice(1)] = decodeURIComponent(b[i]); else if (seg !== b[i]) ok = false; });
    if (!ok) continue;
    const res = { statusCode: 200, body: undefined, status(c) { this.statusCode = c; return this; }, json(d) { this.body = d; return this; }, send(d) { this.body = d; return this; } };
    try { h({ method, url, path, params, body: body ? JSON.parse(JSON.stringify(body)) : undefined, query: {} }, res); } catch (e) { return { status: 500, body: { error: String(e.message || e) } }; }
    return { status: res.statusCode, body: res.body };
  }
  return { status: 404, body: { error: "No route for " + method + " " + path } };
}
`;
const API_TESTS = [
  { m: "GET", u: "/api/members", check: "r.status === 200 && Array.isArray(r.body) && r.body.length === 2", label: "GET /api/members → 200, 2 members" },
  { m: "GET", u: "/api/members/2", check: 'r.status === 200 && r.body && r.body.name === "Diya"', label: "GET /api/members/2 → 200, Diya" },
  { m: "GET", u: "/api/members/99", check: "r.status === 404", label: "GET /api/members/99 → 404" },
  { m: "POST", u: "/api/members", b: { name: "Vansh", track: "robotics" }, check: 'r.status === 201 && r.body && r.body.id === 3 && r.body.name === "Vansh"', label: "POST /api/members → 201, id 3" },
  { m: "GET", u: "/api/members", check: "r.status === 200 && r.body.length === 3", label: "GET /api/members → now 3 members" },
];

function Api() {
  const { complete, isDone } = useGame();
  const [code, setCode] = useState(API_START);
  const [out, setOut] = useState<WorkerOut | null>(null);
  const [running, setRunning] = useState(false);
  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("/api/members/1");
  const [body, setBody] = useState('{ "name": "Riya", "track": "web3" }');
  const [resp, setResp] = useState<{ status: number; body: unknown; k: number } | null>(null);

  const runTests = async () => {
    setRunning(true);
    const tests = API_TESTS.map((t) => `[${JSON.stringify(t.label)}, ${JSON.stringify(t.m)}, ${JSON.stringify(t.u)}, ${JSON.stringify(t.b ?? null)}, (r) => (${t.check})]`).join(",\n");
    const head = `${PRELUDE}${SERVER}\n`;
    const src = `${head}${code}\n;const results = [${tests}].map(([name, m, u, b, chk]) => { const r = __req(m, u, b); let pass = false; try { pass = !!chk(r); } catch (e) { pass = false; } return { name, pass, got: r.status + " " + JSON.stringify(r.body), expect: "" }; });
postMessage({ results, logs: __logs });`;
    const r = await runInWorker(src, head.split("\n").length - 1);
    setOut(r);
    setRunning(false);
    if (r.results?.every((x) => x.pass)) complete("f-api"); else sfx.error();
  };
  const send = async () => {
    let parsed: unknown;
    if (method === "POST") { try { parsed = JSON.parse(body); } catch { setResp({ status: 400, body: { error: "Request body is not valid JSON" }, k: Date.now() }); return; } }
    const head = `${PRELUDE}${SERVER}\n`;
    const r = await runInWorker(`${head}${code}\n;postMessage({ logs: __logs, extra: __req(${JSON.stringify(method)}, ${JSON.stringify(url)}, ${JSON.stringify(parsed ?? null)}) });`, head.split("\n").length - 1);
    if (r.error) setResp({ status: 500, body: { error: r.error }, k: Date.now() });
    else { const x = r.extra as { status: number; body: unknown }; setResp({ ...x, k: Date.now() }); }
    sfx.blip();
  };
  return (
    <>
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>server.js — Express-style, sandboxed</span><span className="win-right"><button className="btn sm" onClick={() => void runTests()} disabled={running}>{running ? "Running…" : "▶ Run API tests"}</button></span></div>
        <CodeEditor value={code} onChange={setCode} label="Server code editor" />
        <TestRun out={out} />
      </div>
      <div className="panel">
        <div className="win-bar"><i /><i /><i /><span>request tester — frontend ⇄ backend</span></div>
        <div className="pad stack">
          <div className="row">
            <select className="select" style={{ width: 100 }} value={method} onChange={(e) => setMethod(e.target.value)} aria-label="HTTP method"><option>GET</option><option>POST</option></select>
            <input className="input" style={{ flex: 1 }} value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Request path" />
            <button className="btn" onClick={() => void send()}>Send</button>
          </div>
          {method === "POST" && <textarea className="textarea" style={{ minHeight: 60 }} value={body} onChange={(e) => setBody(e.target.value)} aria-label="JSON body" />}
          <div className="http">
            <div className="node">🖥 Frontend<br /><span className="muted">fetch("{url}")</span></div>
            <div className="wirebox">{resp && <><i key={"a" + resp.k} /><i key={"b" + resp.k} className="back" /></>}</div>
            <div className="node">⚙ Backend<br /><span className="muted">app.{method.toLowerCase()}(…)</span></div>
          </div>
          {resp && <div className="payload" style={{ borderRadius: 8 }}><span className={resp.status < 300 ? "ok" : "bad"}>HTTP {resp.status}</span>{"\n"}{JSON.stringify(resp.body, null, 2)}</div>}
          <p className="muted" style={{ fontSize: 12 }}>The in-memory database resets on every request in this sandbox — real servers keep data in a database (next mission).</p>
        </div>
      </div>
      <Done show={isDone("f-api")}>Your API works! This is exactly how a React frontend talks to a Node backend.</Done>
    </>
  );
}

/* -------------------------------------------------------------------- db */
const QUESTIONS = [
  { q: "List the names of every member in the robotics track.", check: (r: SqlResult) => r.cols.includes("name") && r.rows.length === 4 && ["Aarav", "Meera", "Ishaan", "Zoya"].every((n) => r.rows.some((row) => row[r.cols.indexOf("name")] === n)) },
  { q: "Who has the most XP? Return exactly one row.", check: (r: SqlResult) => r.rows.length === 1 && r.rows[0].includes("Ishaan") },
  { q: "How many members are in year 1? Use COUNT(*).", check: (r: SqlResult) => r.cols[0] === "count" && r.rows[0]?.[0] === 5 },
];
function Db() {
  const { complete, isDone } = useGame();
  const [qi, setQi] = useState(0);
  const [sql, setSql] = useState("SELECT * FROM members LIMIT 3");
  const [res, setRes] = useState<SqlResult | null>(null);
  const [err, setErr] = useState("");
  const [solved, setSolved] = useState<boolean[]>([false, false, false]);
  useEffect(() => { if (solved.every(Boolean)) complete("f-db"); }, [solved, complete]);
  const run = () => {
    try {
      const r = runSql(sql, { members: MEMBERS });
      setRes(r); setErr("");
      if (QUESTIONS[qi].check(r) && !solved[qi]) {
        const n = [...solved]; n[qi] = true; setSolved(n); sfx.success();
        const nextQ = n.findIndex((x) => !x);
        if (nextQ >= 0) setTimeout(() => setQi(nextQ), 700);
      }
    } catch (e) { setErr((e as Error).message); setRes(null); sfx.error(); }
  };
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>club.db — table: members (id, name, track, year, xp)</span></div>
      <div className="pad stack">
        <div className="filters">{QUESTIONS.map((q, i) => <button key={i} className={`btn sm ${qi === i ? "" : "ghost"}`} onClick={() => setQi(i)}>{solved[i] ? "✔" : "○"} Q{i + 1}</button>)}</div>
        <p style={{ fontWeight: 600 }}>{QUESTIONS[qi].q}</p>
        <textarea className="textarea mono" style={{ minHeight: 80 }} value={sql} onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } }} aria-label="SQL query" spellCheck={false} />
        <div className="row"><button className="btn" onClick={run}>▶ Run query</button><span className="muted mono" style={{ fontSize: 12 }}>Ctrl/⌘ + Enter</span></div>
        {err && <div className="err-banner">{err}</div>}
        {res && (
          <div className="scroll scroll-y">
            <table className="tbl"><thead><tr>{res.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>{res.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{String(v)}</td>)}</tr>)}{!res.rows.length && <tr><td className="muted">0 rows</td></tr>}</tbody></table>
          </div>
        )}
        <Done show={isDone("f-db")}>Database connected. Every app you use runs queries like these.</Done>
      </div>
    </div>
  );
}

export default function FullstackLab() {
  return (
    <LabShell lab="fullstack" render={(id) => {
      switch (id) {
        case "f-website": return <Website />;
        case "f-fixjs": return <FixJs />;
        case "f-api": return <Api />;
        default: return <Db />;
      }
    }} />
  );
}
