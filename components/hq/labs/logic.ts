// Pure simulation engines for the labs. No DOM, no eval — unit-testable.

/* =============================== CYBER =============================== */
export const caesar = (text: string, shift: number) =>
  text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((((ch.charCodeAt(0) - base + shift) % 26) + 26) % 26) + base);
  });

const COMMON = ["password", "123456", "12345678", "qwerty", "letmein", "admin", "iloveyou", "welcome", "monkey", "dragon", "abc123", "football", "111111", "niu123", "password1"];

export interface PwReport { score: 0 | 1 | 2 | 3 | 4; entropy: number; crack: string; checks: { label: string; ok: boolean }[]; warning?: string }

export function analyzePassword(pw: string): PwReport {
  const has = { lower: /[a-z]/.test(pw), upper: /[A-Z]/.test(pw), digit: /\d/.test(pw), symbol: /[^A-Za-z0-9]/.test(pw) };
  const pool = (has.lower ? 26 : 0) + (has.upper ? 26 : 0) + (has.digit ? 10 : 0) + (has.symbol ? 33 : 0);
  let entropy = pw.length ? pw.length * Math.log2(Math.max(pool, 1)) : 0;
  let warning: string | undefined;
  const lower = pw.toLowerCase();
  if (COMMON.some((c) => lower.includes(c))) { entropy = Math.min(entropy, 12); warning = "Contains a very common password — attackers try these first."; }
  if (/(.)\1\1/.test(pw)) { entropy *= 0.8; warning ??= "Repeated characters (aaa) make it easier to guess."; }
  if (/(abc|bcd|cde|123|234|345|456|567|678|789|qwe|asd)/i.test(pw)) { entropy *= 0.85; warning ??= "Keyboard/number sequences are guessed early."; }
  const score = (entropy >= 80 && pw.length >= 12 ? 4 : entropy >= 60 ? 3 : entropy >= 36 ? 2 : entropy >= 24 ? 1 : 0) as PwReport["score"];
  const seconds = Math.pow(2, entropy) / 1e10 / 2; // 10 billion guesses/sec, offline attack
  return {
    score, entropy: Math.round(entropy), crack: humanTime(seconds), warning,
    checks: [
      { label: "12+ characters", ok: pw.length >= 12 },
      { label: "lowercase", ok: has.lower }, { label: "UPPERCASE", ok: has.upper },
      { label: "number", ok: has.digit }, { label: "symbol", ok: has.symbol },
      { label: "not a common password", ok: !COMMON.some((c) => lower.includes(c)) && pw.length > 0 },
    ],
  };
}

export function humanTime(s: number): string {
  if (!isFinite(s) || s > 3.15e7 * 1e9) return "longer than the universe has existed";
  const units: [number, string][] = [[3.15e7 * 1e6, "million years"], [3.15e7 * 1000, "thousand years"], [3.15e7, "years"], [86400, "days"], [3600, "hours"], [60, "minutes"], [1, "seconds"]];
  for (const [u, name] of units) if (s >= u) return `${Math.round(s / u).toLocaleString()} ${name}`;
  return "instantly";
}

export function hashType(h: string) {
  const x = h.trim();
  if (!/^[0-9a-f]+$/i.test(x)) return "not hex";
  return ({ 32: "MD5", 40: "SHA-1", 64: "SHA-256", 128: "SHA-512" } as Record<number, string>)[x.length] || "unknown";
}

// ---- firewall ----
export type Src = "internet" | "lan";
export type Host = "web" | "db" | "cctv";
export interface Rule { action: "ALLOW" | "DENY"; src: "any" | Src; dst: "any" | Host; port: string }
export interface FwTest { src: Src; dst: Host; port: string; expect: "ALLOW" | "DENY"; why: string }

export const FW_HOSTS: Record<Host, { ip: string; label: string; ports: string[] }> = {
  web: { ip: "10.13.37.10", label: "Web server", ports: ["80", "443"] },
  db: { ip: "10.13.37.20", label: "Database", ports: ["3306"] },
  cctv: { ip: "10.13.37.77", label: "CCTV camera", ports: ["23", "554"] },
};
export const FW_PORTS = ["any", "80", "443", "3306", "23", "554"];
export const FW_TESTS: FwTest[] = [
  { src: "internet", dst: "web", port: "443", expect: "ALLOW", why: "Visitors must reach the site over HTTPS." },
  { src: "internet", dst: "web", port: "80", expect: "ALLOW", why: "HTTP is allowed (it redirects to HTTPS)." },
  { src: "internet", dst: "db", port: "3306", expect: "DENY", why: "Databases must never face the internet." },
  { src: "lan", dst: "db", port: "3306", expect: "ALLOW", why: "Lab machines need the database." },
  { src: "internet", dst: "cctv", port: "554", expect: "DENY", why: "A public camera stream is a privacy breach." },
  { src: "lan", dst: "cctv", port: "554", expect: "ALLOW", why: "Security staff watch the stream from the LAN." },
  { src: "lan", dst: "cctv", port: "23", expect: "DENY", why: "Telnet sends passwords in plaintext — block it everywhere." },
];

export function firewall(rules: Rule[], policy: "ALLOW" | "DENY", t: { src: Src; dst: Host; port: string }): { verdict: "ALLOW" | "DENY"; rule: number } {
  const i = rules.findIndex((r) => (r.src === "any" || r.src === t.src) && (r.dst === "any" || r.dst === t.dst) && (r.port === "any" || r.port === t.port));
  return i >= 0 ? { verdict: rules[i].action, rule: i } : { verdict: policy, rule: -1 };
}

/* ============================== DATABASE ============================== */
export type Row = Record<string, string | number>;
export const MEMBERS: Row[] = [
  { id: 1, name: "Aarav", track: "robotics", year: 1, xp: 320 },
  { id: 2, name: "Diya", track: "ai", year: 2, xp: 540 },
  { id: 3, name: "Kabir", track: "security", year: 3, xp: 610 },
  { id: 4, name: "Meera", track: "robotics", year: 2, xp: 480 },
  { id: 5, name: "Rohan", track: "web3", year: 1, xp: 150 },
  { id: 6, name: "Sara", track: "fullstack", year: 1, xp: 275 },
  { id: 7, name: "Ishaan", track: "robotics", year: 3, xp: 705 },
  { id: 8, name: "Tara", track: "ai", year: 1, xp: 390 },
  { id: 9, name: "Neil", track: "fullstack", year: 2, xp: 220 },
  { id: 10, name: "Zoya", track: "robotics", year: 1, xp: 455 },
];

export interface SqlResult { cols: string[]; rows: (string | number)[][] }

/** A tiny, safe SQL subset: SELECT cols|*|COUNT(*) FROM t [WHERE a op v [AND …]] [ORDER BY c [ASC|DESC]] [LIMIT n] */
export function runSql(sql: string, tables: Record<string, Row[]>): SqlResult {
  const q = sql.trim().replace(/;\s*$/, "");
  const m = q.match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+?))?(?:\s+order\s+by\s+(\w+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?$/i);
  if (!m) throw new Error("Syntax error. Expected: SELECT … FROM members [WHERE …] [ORDER BY …] [LIMIT n]");
  const [, colsRaw, table, where, orderCol, orderDir, limit] = m;
  const data = tables[table.toLowerCase()];
  if (!data) throw new Error(`Unknown table '${table}'. Try: members`);
  const allCols = Object.keys(data[0]);
  const checkCol = (c: string) => { if (!allCols.includes(c)) throw new Error(`Unknown column '${c}'. Columns: ${allCols.join(", ")}`); return c; };

  let rows = data.slice();
  if (where) {
    const conds = where.split(/\s+and\s+/i).map((c) => {
      const cm = c.trim().match(/^(\w+)\s*(=|!=|<>|>=|<=|>|<)\s*('(?:[^']*)'|"(?:[^"]*)"|-?\d+(?:\.\d+)?)$/);
      if (!cm) throw new Error(`Can't read condition: ${c.trim()}`);
      const col = checkCol(cm[1].toLowerCase());
      const v: string | number = /^['"]/.test(cm[3]) ? cm[3].slice(1, -1) : Number(cm[3]);
      return { col, op: cm[2], v };
    });
    rows = rows.filter((r) => conds.every(({ col, op, v }) => {
      const a = r[col];
      const x = typeof a === "string" && typeof v === "string" ? a.toLowerCase() : a;
      const y = typeof a === "string" && typeof v === "string" ? v.toLowerCase() : v;
      switch (op) {
        case "=": return x === y;
        case "!=": case "<>": return x !== y;
        case ">": return x > y;
        case "<": return x < y;
        case ">=": return x >= y;
        default: return x <= y;
      }
    }));
  }
  if (orderCol) {
    const c = checkCol(orderCol.toLowerCase());
    const dir = (orderDir || "asc").toLowerCase() === "desc" ? -1 : 1;
    rows.sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * dir);
  }
  if (limit) rows = rows.slice(0, Number(limit));
  if (/^count\(\*\)$/i.test(colsRaw.trim())) return { cols: ["count"], rows: [[rows.length]] };
  const cols = colsRaw.trim() === "*" ? allCols : colsRaw.split(",").map((c) => checkCol(c.trim().toLowerCase()));
  return { cols, rows: rows.map((r) => cols.map((c) => r[c])) };
}

/* =============================== ROBOT =============================== */
export type Dir = 0 | 1 | 2 | 3; // 0=east 1=south 2=west 3=north
export interface Frame { x: number; y: number; dir: Dir; line: number; event?: "crash" | "goal" | "stop" }
export interface Op { kind: "forward" | "turnLeft" | "turnRight" | "stop"; n: number; line: number }

export function parseRobot(src: string): { ops: Op[]; codeLines: number } {
  const lines = src.split("\n");
  let codeLines = 0;
  type Block = { ops: Op[]; times: number };
  const stack: Block[] = [{ ops: [], times: 1 }];
  lines.forEach((raw, i) => {
    const ln = i + 1;
    const line = raw.replace(/\/\/.*$/, "").trim().replace(/;$/, "");
    if (!line) return;
    if (line !== "}" && line !== "{") codeLines++;
    if (line === "{") return;
    if (line === "}") {
      if (stack.length < 2) throw new Error(`Line ${ln}: unexpected }`);
      const b = stack.pop()!;
      for (let k = 0; k < b.times; k++) stack[stack.length - 1].ops.push(...b.ops);
      return;
    }
    const rep = line.match(/^repeat\s*\(\s*(\d+)\s*\)\s*\{?$/);
    if (rep) {
      const times = Number(rep[1]);
      if (times < 1 || times > 50) throw new Error(`Line ${ln}: repeat count must be 1–50`);
      stack.push({ ops: [], times });
      return;
    }
    const cmd = line.match(/^robot\.(forward|turnLeft|turnRight|stop)\s*\(\s*(\d*)\s*\)$/);
    if (!cmd) throw new Error(`Line ${ln}: I don't understand "${line}". Try robot.forward(2), robot.turnLeft(), robot.turnRight(), robot.stop(), repeat(n) { … }`);
    const kind = cmd[1] as Op["kind"];
    const n = cmd[2] ? Number(cmd[2]) : 1;
    if (kind !== "forward" && cmd[2]) throw new Error(`Line ${ln}: ${kind}() takes no number`);
    if (n < 1 || n > 20) throw new Error(`Line ${ln}: forward() steps must be 1–20`);
    stack[stack.length - 1].ops.push({ kind, n, line: ln });
  });
  if (stack.length > 1) throw new Error("Missing } to close a repeat block");
  const ops = stack[0].ops;
  if (ops.length > 400) throw new Error("Program too long (max 400 steps)");
  return { ops, codeLines };
}

export function findCell(maze: string[], ch: string) {
  for (let y = 0; y < maze.length; y++) { const x = maze[y].indexOf(ch); if (x >= 0) return { x, y }; }
  return { x: 0, y: 0 };
}

export function simulateRobot(maze: string[], ops: Op[]): Frame[] {
  const s = findCell(maze, "S");
  let f: Frame = { x: s.x, y: s.y, dir: 0, line: 0 };
  const frames: Frame[] = [f];
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (const op of ops) {
    if (op.kind === "stop") { frames.push({ ...f, line: op.line, event: "stop" }); return frames; }
    if (op.kind === "turnLeft" || op.kind === "turnRight") {
      f = { ...f, dir: (((f.dir + (op.kind === "turnRight" ? 1 : 3)) % 4) as Dir), line: op.line };
      frames.push(f);
      continue;
    }
    for (let k = 0; k < op.n; k++) {
      const nx = f.x + D[f.dir][0], ny = f.y + D[f.dir][1];
      const cell = maze[ny]?.[nx];
      if (!cell || cell === "#") { frames.push({ ...f, line: op.line, event: "crash" }); return frames; }
      f = { x: nx, y: ny, dir: f.dir, line: op.line };
      if (cell === "G") { frames.push({ ...f, event: "goal" }); return frames; }
      frames.push(f);
    }
  }
  return frames;
}

export const MAZES: { id: string; maze: string[]; maxLines?: number; starter: string }[] = [
  { id: "r-maze1", maze: ["#######", "#S..#G#", "###.#.#", "###...#", "#######"],
    starter: "// Rover starts facing east (→)\nrobot.forward(2)\nrobot.turnRight()\n" },
  { id: "r-maze2", maze: ["#########", "#S....#G#", "#####.#.#", "#.....#.#", "#.#####.#", "#.......#", "#########"],
    starter: "robot.forward(4)\n" },
  { id: "r-maze3", maxLines: 6, maze: ["#########", "#S..#####", "###.#...#", "###...#.#", "#####.#.#", "#####...#", "#######.#", "#######G#", "#########"],
    starter: "// Solve in 6 lines or fewer\nrepeat(3) {\n  robot.forward(2)\n}\n" },
];

/* ================================ AI ================================ */
export interface Pt { x: number; y: number; c: 1 | -1 }
export interface Perceptron { w1: number; w2: number; b: number }
export const predict = (p: Perceptron, x: number, y: number): 1 | -1 => (p.w1 * x + p.w2 * y + p.b >= 0 ? 1 : -1);
export function epoch(p: Perceptron, pts: Pt[], lr: number): Perceptron {
  let { w1, w2, b } = p;
  for (const q of pts) {
    const err = q.c - predict({ w1, w2, b }, q.x, q.y);
    if (err !== 0) { w1 += lr * err * q.x; w2 += lr * err * q.y; b += lr * err; }
  }
  return { w1, w2, b };
}
export const accuracy = (p: Perceptron, pts: Pt[]) => (pts.length ? pts.filter((q) => predict(p, q.x, q.y) === q.c).length / pts.length : 0);

export const CORPUS = `we build real projects every week . we learn by building not by watching slides . we build robots and we build websites . we explore ai and we build ai agents . we learn ethical hacking and we secure networks . we explore blockchain and we build crypto projects . we organise hackathons and we ship projects . we contribute to github and we build portfolios . beginners learn programming and beginners build websites . less theory more building .`;

export function trainBigram(text: string) {
  const words = text.split(/\s+/).filter(Boolean);
  const m: Record<string, Record<string, number>> = {};
  for (let i = 0; i < words.length - 1; i++) {
    (m[words[i]] ||= {})[words[i + 1]] = (m[words[i]]?.[words[i + 1]] || 0) + 1;
  }
  return m;
}

export function nextWordProbs(model: Record<string, Record<string, number>>, word: string, temp: number): [string, number][] {
  const opts = Object.entries(model[word] || {});
  if (!opts.length) return [];
  if (temp <= 0.05) {
    const max = Math.max(...opts.map(([, c]) => c));
    const best = opts.filter(([, c]) => c === max).sort();
    return best.map(([w]) => [w, 1 / best.length]);
  }
  const ws = opts.map(([w, c]) => [w, Math.pow(c, 1 / temp)] as [string, number]);
  const z = ws.reduce((a, [, v]) => a + v, 0);
  return ws.map(([w, v]) => [w, v / z] as [string, number]).sort((a, b) => b[1] - a[1]);
}

export function generate(model: Record<string, Record<string, number>>, start: string, temp: number, len = 14, rnd = Math.random): string[] {
  const out = [start];
  let w = start;
  for (let i = 0; i < len; i++) {
    const probs = nextWordProbs(model, w, temp);
    if (!probs.length) break;
    let r = rnd(), pick = probs[probs.length - 1][0];
    for (const [cand, p] of probs) { if ((r -= p) <= 0) { pick = cand; break; } }
    out.push(pick);
    w = pick;
    if (pick === "." && i > 6) break;
  }
  return out;
}

export interface AgentTool { id: string; label: string; needs: string[]; gives: string; observe: string; distractor?: boolean }
export const AGENT_TOOLS: AgentTool[] = [
  { id: "read_members", label: "read_members()", needs: [], gives: "members", observe: `Loaded ${MEMBERS.length} member records from the club database.` },
  { id: "filter_track", label: "filter(track='robotics')", needs: ["members"], gives: "robotics", observe: `Kept ${MEMBERS.filter((m) => m.track === "robotics").length} members in the robotics track.` },
  { id: "count", label: "count()", needs: ["robotics"], gives: "count", observe: `count = ${MEMBERS.filter((m) => m.track === "robotics").length}` },
  { id: "draft_email", label: "draft_email(to='president')", needs: ["count"], gives: "email", observe: `Drafted: "Hi Vansh — we have ${MEMBERS.filter((m) => m.track === "robotics").length} robotics members ready for the rover build."` },
  { id: "send_email", label: "send_email()", needs: ["email"], gives: "sent", observe: "Email sent ✔ (simulated — nothing left your browser)." },
  { id: "web_search", label: "web_search('robots')", needs: [], gives: "noise", observe: "Found 2,140,000 results about robots. None about our club.", distractor: true },
  { id: "generate_image", label: "generate_image('robot')", needs: [], gives: "image", observe: "Generated a cool robot picture. Doesn't answer the task.", distractor: true },
];

export function checkPlan(plan: string[]): { ok: boolean; steps: { tool: AgentTool; ok: boolean; msg: string }[] } {
  const have = new Set<string>();
  const steps: { tool: AgentTool; ok: boolean; msg: string }[] = [];
  let ok = true;
  for (const id of plan) {
    const tool = AGENT_TOOLS.find((t) => t.id === id)!;
    const missing = tool.needs.filter((n) => !have.has(n));
    if (missing.length) { ok = false; steps.push({ tool, ok: false, msg: `Error: needs ${missing.join(", ")} — not available yet.` }); break; }
    if (tool.distractor) { ok = false; steps.push({ tool, ok: false, msg: tool.observe + " (wasted step — agents should be efficient)" }); continue; }
    have.add(tool.gives);
    steps.push({ tool, ok: true, msg: tool.observe });
  }
  if (!have.has("sent")) ok = false;
  return { ok, steps };
}
