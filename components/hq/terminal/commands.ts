// HACKQUEST command engine. Pure functions over a simulated world — never runs real shell commands.
import { CAMPAIGN, LABS, MISSIONS, PLAYABLE_LABS, TOOLS, FLAGS, ACHIEVEMENTS, rankFor } from "../data";
import { sha256 } from "../lib/sha256";
import type { GameState, FlagResult } from "../state";
import { EXPLORE_DIRS, HOME, TRAINING_BOX, type VNode, fileNode, get, list, mkdirNode, prettyPath, put, resolve } from "./vfs";

export interface Line { text: string; cls?: string; delay?: number; replace?: boolean }

export interface Session {
  cwd: string;
  remote: boolean;
  pending: null | { kind: "password"; host: string; tries: number };
  history: string[];
  visitedDirs: string[];
}

export interface Api {
  game: GameState;
  fs: VNode;
  setFs(fs: VNode): void;
  complete(id: string): void;
  submitFlag(t: string): FlagResult;
  setCodename(n: string): void;
  navigate(path: string): void;
  addBuild(name: string): void;
  setSound(b: boolean): void;
  setAmbient(b: boolean): void;
}

export interface Result { lines: Line[]; sess: Session; clear?: boolean }

export const newSession = (): Session => ({ cwd: HOME, remote: false, pending: null, history: [], visitedDirs: [] });

const L = (text: string, cls?: string, delay?: number): Line => ({ text, cls, delay });
const err = (t: string) => L(t, "r");

export const HELP: Record<string, string> = {
  help: "help [cmd] — list commands or explain one",
  clear: "clear — wipe the screen (Ctrl+L)",
  whoami: "whoami — your codename and rank",
  ls: "ls [-a] [path] — list files (-a shows hidden)",
  cd: "cd <path> — change directory (.. goes up, ~ is home)",
  pwd: "pwd — print working directory",
  cat: "cat <file> — print a file",
  mkdir: "mkdir <dir> — create a directory",
  touch: "touch <file> — create an empty file",
  echo: "echo <text> [> file] — print text, or write it to a file",
  profile: "profile — XP, rank, streak and progress",
  missions: "missions [lab] — your missions and their status",
  inventory: "inventory — tools you've unlocked",
  status: "status — system and lab status",
  scan: "scan — scan the simulated lab network",
  hash: "hash <text> — SHA-256 of some text",
  decode: "decode <file|text> — decode Base64",
  connect: "connect <ip> — log in to a simulated host",
  build: "build [target] — build a project from your tools",
  open: "open <lab> — enter a lab (hacking, blockchain, fullstack, robotics, gamedev, ai)",
  submit: "submit <flag> — submit a CTF flag NIU{...}",
  codename: "codename <name> — change your codename",
  sound: "sound on|off — sound effects; ambient on|off for background hum",
  history: "history — commands you've typed",
  vansh: "vansh — the candidate behind this lab",
  qr: "qr — QR codes for every game",
  neofetch: "neofetch — system info, hacker style",
};
export const COMMANDS = [...Object.keys(HELP), "ambient", "dashboard", "exit", "date", "uname", "sudo", "vote", "play"];

const BUILDS: Record<string, { tool?: string; what: string }> = {
  portfolio: { what: "Personal portfolio site (every builder needs one)" },
  website: { tool: "html-kit", what: "Static website with your own HTML + CSS" },
  api: { tool: "api-forge", what: "REST API with GET/POST endpoints" },
  rover: { tool: "rover-firmware", what: "Rover firmware → maze-solving robot" },
  miner: { tool: "mining-rig", what: "Proof-of-work block miner" },
  game: { tool: "game-engine", what: "60fps arcade game" },
  agent: { tool: "neural-core", what: "Tool-using AI agent" },
};

const HOSTS = [
  { ip: "10.13.37.1", name: "gateway", ports: "443/https", note: "" },
  { ip: "10.13.37.10", name: "web-server", ports: "80/http 443/https", note: "" },
  { ip: "10.13.37.20", name: "db-server", ports: "3306/mysql", note: "should NOT face the internet" },
  { ip: TRAINING_BOX.ip, name: "TRAINING-BOX", ports: "22/ssh", note: "← authorized target" },
  { ip: "10.13.37.77", name: "cctv-sim", ports: "23/telnet 554/rtsp", note: "telnet = plaintext! (fix it in the Hacking Lab)" },
];

function lev(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
export function suggest(cmd: string): string | null {
  let best: string | null = null, bd = 3;
  for (const c of COMMANDS) { const x = lev(cmd, c); if (x < bd) { bd = x; best = c; } }
  return best;
}

function b64decode(s: string): string | null {
  try {
    const clean = s.trim();
    if (!/^[A-Za-z0-9+/=\s]+$/.test(clean)) return null;
    const bin = atob(clean.replace(/\s/g, ""));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

function bar(pct: number, width = 24) {
  const n = Math.round(pct * width);
  return "█".repeat(n) + "░".repeat(width - n);
}

/** Splits a command line into args, respecting "double" and 'single' quotes. */
export function tokenize(input: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

export function prompt(s: Session, codename: string) {
  if (s.pending) return "password: ";
  if (s.remote) return `${TRAINING_BOX.user}@training-box:~$ `;
  return `${codename}@hackquest:${prettyPath(s.cwd)}$ `;
}

export function run(input: string, sess0: Session, api: Api): Result {
  const raw = input.trim();
  let sess: Session = { ...sess0, history: raw && !sess0.pending ? [...sess0.history, raw].slice(-100) : sess0.history };

  // --- password prompt for connect ---
  if (sess.pending) {
    const p = sess.pending;
    if (raw === TRAINING_BOX.pass) {
      api.complete("t-breach");
      return {
        sess: { ...sess, pending: null, remote: true },
        lines: [
          L("Authenticating...", "m", 300),
          L(`Welcome to training-box (Ubuntu 24.04 · simulated)`, "g", 400),
          L(`Last login: from 10.13.37.5`, "m"),
          L("Type `ls`, `cat flag.txt`, then `exit`.", "c"),
        ],
      };
    }
    const tries = p.tries + 1;
    if (tries >= 3) return { sess: { ...sess, pending: null }, lines: [err("Permission denied (3 failed attempts). Connection closed."), L("Hint: the password is in ~/security/notes.b64 — decode it.", "m")] };
    return { sess: { ...sess, pending: { ...p, tries } }, lines: [err("Permission denied, please try again.")] };
  }

  if (!raw) return { sess, lines: [] };
  const [cmd0, ...args] = tokenize(raw);
  const cmd = cmd0.toLowerCase();

  // --- remote shell on the training box ---
  if (sess.remote) {
    const files: Record<string, string> = {
      "flag.txt": "NIU{t3rm1nal_0p3rat0r}",
      "note.txt": "If you're reading this, you got in by decoding a Base64 'password file'.\nLesson: encoding ≠ encryption. Use a password manager.",
    };
    switch (cmd) {
      case "ls": return { sess, lines: [L(Object.keys(files).join("   "), "c")] };
      case "cat": return { sess, lines: files[args[0]] ? files[args[0]].split("\n").map((t) => L(t, args[0] === "flag.txt" ? "y" : undefined)) : [err(`cat: ${args[0] || ""}: No such file`)] };
      case "whoami": return { sess, lines: [L(TRAINING_BOX.user)] };
      case "pwd": return { sess, lines: [L("/home/intern")] };
      case "submit": break;
      case "clear": return { sess, lines: [], clear: true };
      case "exit": case "logout": return { sess: { ...sess, remote: false }, lines: [L("Connection to training-box closed.", "m")] };
      case "help": return { sess, lines: [L("remote commands: ls, cat <file>, whoami, pwd, submit <flag>, exit", "c")] };
      default: return { sess, lines: [err(`${cmd}: command not available on training-box (try ls, cat, exit)`)] };
    }
  }

  const fs = api.fs;
  const g = api.game;
  const lines: Line[] = [];
  const out = (t: string, c?: string, delay?: number) => lines.push(L(t, c, delay));
  if (COMMANDS.includes(cmd)) api.complete("t-hello");

  switch (cmd) {
    case "help": {
      if (args[0]) { out(HELP[args[0]] || `no help for ${args[0]}`, HELP[args[0]] ? "c" : "r"); break; }
      out("HACKQUEST OS — available commands", "p");
      const groups: [string, string[]][] = [
        ["files", ["ls", "cd", "pwd", "cat", "mkdir", "touch", "echo"]],
        ["game", ["profile", "missions", "inventory", "status", "submit", "codename", "build"]],
        ["hacking", ["scan", "connect", "hash", "decode"]],
        ["navigate", ["open", "vansh", "qr", "neofetch", "sound", "history", "clear"]],
      ];
      groups.forEach(([gname, cmds]) => { out(""); out(`  ${gname}`, "m"); cmds.forEach((c) => out(`    ${HELP[c]}`)); });
      out("");
      out("Tip: Tab autocompletes, ↑/↓ browse history.", "m");
      break;
    }
    case "whoami": {
      const r = rankFor(g.xp);
      out(`${g.codename} — LEVEL ${r.level} ${r.title} (${g.xp} XP)`, "c");
      break;
    }
    case "pwd": out(sess.cwd); break;
    case "ls": {
      const all = args.includes("-a") || args.includes("-la") || args.includes("-al");
      const target = resolve(sess.cwd, args.find((a) => !a.startsWith("-")));
      const items = list(fs, target, all);
      if (!items) { const n = get(fs, target); if (n?.t === "f") out(args.find((a) => !a.startsWith("-"))!); else out(`ls: cannot access '${target}': No such file or directory`, "r"); break; }
      if (!items.length) { out("(empty)", "m"); break; }
      out(items.map((i) => (i.dir ? i.name + "/" : i.name)).join("   "), "c");
      break;
    }
    case "cd": {
      const target = resolve(sess.cwd, args[0]);
      const n = get(fs, target);
      if (!n) { out(`cd: no such directory: ${args[0]}`, "r"); break; }
      if (n.t !== "d") { out(`cd: not a directory: ${args[0]}`, "r"); break; }
      sess = { ...sess, cwd: target };
      const sub = target.startsWith(HOME + "/") ? target.slice(HOME.length + 1).split("/")[0] : "";
      if (EXPLORE_DIRS.includes(sub) && !sess.visitedDirs.includes(sub)) {
        sess.visitedDirs = [...sess.visitedDirs, sub];
        const left = EXPLORE_DIRS.filter((x) => !sess.visitedDirs.includes(x));
        if (!left.length) api.complete("t-explore");
        else if (!g.completed["t-explore"]) out(`[map] ${sess.visitedDirs.length}/5 folders explored`, "m");
      }
      break;
    }
    case "cat": {
      if (!args[0]) { out("usage: cat <file>", "r"); break; }
      const n = get(fs, resolve(sess.cwd, args[0]));
      if (!n) out(`cat: ${args[0]}: No such file`, "r");
      else if (n.t === "d") out(`cat: ${args[0]}: Is a directory`, "r");
      else n.body.split("\n").forEach((t) => out(t, t.includes("NIU{") ? "y" : undefined));
      break;
    }
    case "mkdir": case "touch": {
      if (!args[0]) { out(`usage: ${cmd} <name>`, "r"); break; }
      const abs = resolve(sess.cwd, args[0]);
      if (cmd === "touch" && get(fs, abs)?.t === "f") break;
      const [next, e] = put(fs, abs, cmd === "mkdir" ? mkdirNode() : fileNode(""), false);
      if (e) out(`${cmd}: ${e}`, "r"); else { api.setFs(next); out(`${cmd === "mkdir" ? "created directory" : "created file"} ${prettyPath(abs)}`, "g"); }
      break;
    }
    case "echo": {
      const gt = args.indexOf(">");
      if (gt >= 0) {
        const file = args[gt + 1];
        if (!file) { out("echo: missing file after >", "r"); break; }
        const abs = resolve(sess.cwd, file);
        const [next, e] = put(fs, abs, fileNode(args.slice(0, gt).join(" ")));
        if (e) out(`echo: ${e}`, "r"); else { api.setFs(next); out(`wrote ${prettyPath(abs)}`, "g"); }
      } else out(args.join(" "));
      break;
    }
    case "profile": {
      const r = rankFor(g.xp);
      const done = Object.keys(g.completed).length;
      out(`┌─ ${g.codename}`, "p");
      out(`│ rank     LEVEL ${r.level} · ${r.title}`);
      out(`│ xp       ${g.xp}${r.next ? ` / ${r.next.xp}` : " (max rank)"}  ${bar(r.pct)}`, "c");
      out(`│ missions ${done}/${MISSIONS.length}  (${Math.round((done / MISSIONS.length) * 100)}%)`);
      out(`│ flags    ${Object.keys(g.flags).length}/${FLAGS.length}`);
      out(`│ badges   ${Object.keys(g.achievements).length}/${Object.keys(ACHIEVEMENTS).length}`);
      out(`│ streak   ${g.streak.count} day${g.streak.count === 1 ? "" : "s"}`);
      out("└─ set a codename: codename <name>", "m");
      break;
    }
    case "missions": {
      const labs = args[0] ? LABS.filter((l) => l.id === args[0].toLowerCase()) : LABS;
      if (!labs.length) { out(`unknown lab: ${args[0]}`, "r"); break; }
      labs.forEach((lab) => {
        out("");
        out(`[${lab.code}] ${lab.name}${lab.id !== "terminal" ? `  → open ${lab.id}` : ""}`, "p");
        MISSIONS.filter((m) => m.lab === lab.id).forEach((m) => {
          const done = g.completed[m.id];
          const open = (m.requires || []).every((x) => g.completed[x]);
          out(`  ${done ? "✔" : open ? "○" : "🔒"} ${m.title.padEnd(30)} ${m.difficulty.padEnd(12)} +${m.xp}xp`, done ? "g" : open ? undefined : "m");
        });
      });
      break;
    }
    case "inventory": {
      if (!g.tools.length) { out("inventory empty — complete lab missions to unlock tools.", "m"); break; }
      g.tools.forEach((t) => out(`  ⚙ ${TOOLS[t]?.name.padEnd(16)} ${TOOLS[t]?.desc}`, "c"));
      break;
    }
    case "status": {
      out("SYSTEM STATUS", "p");
      out(`  network      10.13.37.0/24 (simulated)  ● online`, "g");
      PLAYABLE_LABS.forEach((l) => {
        const ms = MISSIONS.filter((m) => m.lab === l.id);
        const d = ms.filter((m) => g.completed[m.id]).length;
        out(`  ${l.id.padEnd(12)} ${bar(d / ms.length, 12)} ${d}/${ms.length}`, d === ms.length ? "g" : undefined);
      });
      out(`  sound        ${g.sound ? "on" : "off"} · ambient ${g.ambient ? "on" : "off"}`, "m");
      break;
    }
    case "scan": {
      out("Starting scan of 10.13.37.0/24 (simulated training network)...", "m");
      for (let i = 1; i <= 10; i++) lines.push({ text: `[${bar(i / 10, 20)}] ${i * 10}%`, cls: "c", delay: 90, replace: i > 1 });
      out("HOST            NAME           OPEN PORTS", "p", 120);
      HOSTS.forEach((h) => out(`${h.ip.padEnd(16)}${h.name.padEnd(15)}${h.ports}  ${h.note}`, h.name === "TRAINING-BOX" ? "y" : undefined, 140));
      out(`5 hosts up. Next: read ~/security/README.txt, then connect ${TRAINING_BOX.ip}`, "g", 100);
      api.complete("t-scan");
      break;
    }
    case "hash": {
      if (!args.length) { out("usage: hash <text>", "r"); break; }
      const text = args.join(" ");
      out(`sha256("${text}")`, "m");
      out(sha256(text), "c");
      break;
    }
    case "decode": {
      if (!args[0]) { out("usage: decode <file|base64>", "r"); break; }
      const n = get(fs, resolve(sess.cwd, args[0]));
      const src = n?.t === "f" ? n.body : args.join(" ");
      const dec = b64decode(src);
      if (dec === null) out("decode: input is not valid Base64", "r");
      else { out("Base64 decoded:", "m"); dec.split("\n").forEach((t) => out(t, "y")); }
      break;
    }
    case "connect": case "ssh": {
      const host = (args.find((a) => /\d+\.\d+\.\d+\.\d+/.test(a)) || args[0] || "").replace(/^.*@/, "");
      if (!host) { out("usage: connect <ip>", "r"); break; }
      if (host === TRAINING_BOX.ip) {
        out(`Connecting to ${host}:22 as ${TRAINING_BOX.user}...`, "m", 250);
        sess = { ...sess, pending: { kind: "password", host, tries: 0 } };
      } else if (host === "10.13.37.77") {
        out("Connected to cctv-sim on 23/telnet — credentials would cross the network in PLAINTEXT.", "y", 250);
        out("Out of scope for this exercise. Lock it down in the Hacking Lab → Firewall Architect.", "m");
      } else if (HOSTS.some((h) => h.ip === host)) out(`connect: ${host}: connection refused (not in scope)`, "r");
      else out(`connect: ${host}: no route to host (only the simulated 10.13.37.0/24 exists here)`, "r");
      break;
    }
    case "build": {
      if (!args[0]) {
        out("BUILD TARGETS", "p");
        Object.entries(BUILDS).forEach(([k, b]) => {
          const ok = !b.tool || g.tools.includes(b.tool);
          out(`  ${ok ? "●" : "○"} ${k.padEnd(10)} ${b.what}${b.tool && !ok ? `  [needs ${TOOLS[b.tool].name}]` : ""}${g.builds.includes(k) ? "  ✔ built" : ""}`, ok ? undefined : "m");
        });
        out("usage: build <target>", "m");
        break;
      }
      const t = args[0].toLowerCase();
      const b = BUILDS[t];
      if (!b) { out(`build: unknown target '${t}'. Run \`build\` to list targets.`, "r"); break; }
      if (b.tool && !g.tools.includes(b.tool)) { out(`build: missing tool ${TOOLS[b.tool].name}. Earn it in the labs (missions).`, "r"); break; }
      out(`→ building ${t}...`, "m");
      ["resolving dependencies", "compiling", "running tests", "packaging"].forEach((s, i) => lines.push({ text: `[${bar((i + 1) / 4, 16)}] ${s}`, cls: "c", delay: 260, replace: i > 0 }));
      out(`✔ ${t} built: ${b.what}`, "g", 200);
      if (t === "portfolio") out("Vansh's plan: help every member build a portfolio that actually helps in internships.", "p");
      api.addBuild(t);
      api.complete("t-build");
      break;
    }
    case "open": case "play": case "dashboard": {
      const name = (cmd === "dashboard" ? "missions" : args[0] || "").toLowerCase();
      const lab = PLAYABLE_LABS.find((l) => l.id === name || l.code.toLowerCase() === name);
      const pages: Record<string, string> = { missions: "/missions", "mission-control": "/missions", vansh: "/vansh", qr: "/qr", campaign: "/campaign" };
      const path = lab?.path || pages[name];
      if (!path) { out(`usage: open <${PLAYABLE_LABS.map((l) => l.id).join("|")}|missions|vansh|qr>`, "r"); break; }
      out(`Opening ${lab ? lab.name : name}...`, "g");
      api.navigate(path);
      break;
    }
    case "vansh": case "vote": {
      out(CAMPAIGN.name, "p");
      out(`${CAMPAIGN.position} · ${CAMPAIGN.club} · ${CAMPAIGN.uni}`, "m");
      out(`"${CAMPAIGN.slogan}"`, "y");
      CAMPAIGN.plan.slice(0, 4).forEach((p) => out("  • " + p));
      out("  ...", "m");
      out("Run `open vansh` for the full plan + projects.", "c");
      break;
    }
    case "qr": out("Opening QR codes...", "g"); api.navigate("/qr"); break;
    case "submit": {
      if (!args[0]) { out("usage: submit NIU{...}", "r"); break; }
      const r = api.submitFlag(args.join(" "));
      if (r.status === "ok") out(`⚑ FLAG ACCEPTED +${r.xp} XP`, "g");
      else if (r.status === "dup") out("You already captured that flag.", "y");
      else out("✖ invalid flag", "r");
      break;
    }
    case "codename": {
      const n = args.join("_").replace(/[^\w\-]/g, "").slice(0, 20);
      if (!n) { out("usage: codename <name>  (letters, numbers, _ and -)", "r"); break; }
      api.setCodename(n);
      out(`codename set: ${n}`, "g");
      break;
    }
    case "sound": case "ambient": {
      const v = (args[0] || "").toLowerCase();
      if (v !== "on" && v !== "off") { out(`usage: ${cmd} on|off`, "r"); break; }
      if (cmd === "sound") api.setSound(v === "on"); else api.setAmbient(v === "on");
      out(`${cmd} ${v}`, "g");
      break;
    }
    case "history": sess.history.forEach((h, i) => out(`${String(i + 1).padStart(4)}  ${h}`, "m")); break;
    case "date": out(new Date().toString()); break;
    case "uname": out("HackQuestOS 1.0.0 sandbox-x86_64 (simulated)"); break;
    case "neofetch": {
      const r = rankFor(g.xp);
      const art = ["   ▄█▀▀▀█▄  ", "  ██  >_ ██ ", "  ██▄▄▄▄██  ", "   ▀█▄▄█▀   "];
      const info = [`${g.codename}@hackquest`, `OS: HACKQUEST OS v1.0`, `Rank: L${r.level} ${r.title}`, `XP: ${g.xp}  Flags: ${Object.keys(g.flags).length}/${FLAGS.length}`];
      art.forEach((a, i) => out(a + "  " + info[i], i === 0 ? "p" : "c"));
      break;
    }
    case "sudo": out("Nice try. Ethical hackers ask permission first. 😉", "y"); break;
    case "exit": out("There is no exit. Only build.", "p"); break;
    case "clear": return { sess, lines: [], clear: true };
    default: {
      const s = suggest(cmd);
      out(`command not found: ${cmd}${s ? ` — did you mean \`${s}\`?` : ""}  (type help)`, "r");
    }
  }
  return { sess, lines };
}

/** Tab completion: returns the completed input, or candidates to show. */
export function complete(input: string, sess: Session, fs: VNode): { value: string; options: string[] } {
  const parts = input.split(" ");
  if (parts.length === 1) {
    const opts = COMMANDS.filter((c) => c.startsWith(parts[0].toLowerCase())).sort();
    if (opts.length === 1) return { value: opts[0] + " ", options: [] };
    return { value: input, options: opts };
  }
  const cmd = parts[0].toLowerCase();
  const last = parts[parts.length - 1];
  let opts: string[] = [];
  let prefix = "";
  if (cmd === "open" || cmd === "play" || cmd === "missions") {
    opts = [...PLAYABLE_LABS.map((l) => l.id), ...(cmd === "missions" ? ["terminal"] : ["missions", "vansh", "qr"])].filter((x) => x.startsWith(last));
  } else if (cmd === "build") {
    opts = Object.keys(BUILDS).filter((x) => x.startsWith(last));
  } else {
    const slash = last.lastIndexOf("/");
    prefix = slash >= 0 ? last.slice(0, slash + 1) : "";
    const base = last.slice(slash + 1);
    const dir = resolve(sess.cwd, prefix || ".");
    const items = list(fs, dir, base.startsWith(".")) || [];
    opts = items.filter((i) => i.name.startsWith(base)).map((i) => i.name + (i.dir ? "/" : ""));
  }
  if (opts.length === 1) {
    parts[parts.length - 1] = prefix + opts[0];
    return { value: parts.join(" ") + (opts[0].endsWith("/") ? "" : " "), options: [] };
  }
  return { value: input, options: opts };
}
