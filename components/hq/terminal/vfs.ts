// Simulated, in-browser filesystem. Nothing here touches the real machine.

export type VNode = { t: "d"; c: Record<string, VNode> } | { t: "f"; body: string };

export const HOME = "/home/operator";
export const EXPLORE_DIRS = ["projects", "missions", "crypto", "robotics", "security"];

const d = (c: Record<string, VNode>): VNode => ({ t: "d", c });
const f = (body: string): VNode => ({ t: "f", body });

// base64("user: intern\npass: robots4life")
export const LEAKED_NOTES = "dXNlcjogaW50ZXJuCnBhc3M6IHJvYm90czRsaWZl";
export const TRAINING_BOX = { ip: "10.13.37.42", user: "intern", pass: "robots4life" };

export function initialFs(): VNode {
  return d({
    etc: d({ hostname: f("hackquest"), motd: f("Authorized use only. Every target in HACKQUEST is simulated.") }),
    home: d({
      operator: d({
        "README.md": f(
          "# Welcome to HACKQUEST OS\n\nYou are inside a simulated underground tech lab.\nEverything is sandboxed — explore freely.\n\nStart here:\n  ls              list files\n  cd projects     enter a folder\n  cat <file>      read a file\n  missions        see your missions\n  open hacking    jump into a lab\n  help            all commands\n",
        ),
        ".vansh": f(
          "You found the hidden file. Curiosity is the whole point.\n\nThis club should be a place where you BUILD, not just attend.\nflag: NIU{l3ss_th30ry_m0r3_bu1ld1ng}\n\n(submit it with: submit <flag>)",
        ),
        projects: d({
          "maths-unplugged.txt": f("Maths Unplugged — an educational platform with 1,000+ users.\nhttps://maths-unplugged.vercel.app/"),
          "jsverse.txt": f("JSVerse — an interactive JavaScript learning platform.\nhttps://jsverse.space/"),
          "vanshdev.txt": f("VanshDev — Vansh's personal portfolio.\nhttps://vanshdev.com/"),
          "ideas.todo": f("[ ] campus rover that maps the corridors\n[ ] club Discord bot with XP\n[ ] hackathon judging dashboard\n[ ] open-source the club website\n[ ] your idea here → echo \"[ ] idea\" > projects/mine.todo"),
        }),
        missions: d({
          "briefing.txt": f(
            "MISSION BRIEFING\n\nSix labs are online:\n  hacking     crack ciphers, sniff packets, build firewalls\n  blockchain  mine blocks, launch a coin\n  fullstack   build a site, an API, a database query\n  robotics    wire an Arduino, drive a rover\n  gamedev     bend physics in a real game\n  ai          train a neuron, design an agent\n\nRun `missions` for your list, `open <lab>` to enter.",
          ),
        }),
        crypto: d({
          "genesis.txt": f("Every blockchain starts with a genesis block.\nEach block stores the hash of the one before it.\nChange one byte and every later hash breaks.\n\nTry: hash hello   then   hash hello!"),
          "wallet.txt": f("public key  → share it, it's your address\nprivate key → NEVER share it. Whoever has it owns the coins."),
        }),
        robotics: d({
          "rover.ino": f("// Arduino rover — forward until something is close\nconst int TRIG = 9, ECHO = 10;\nvoid loop() {\n  long cm = readDistanceCm();\n  if (cm < 20) turnRight(); else forward();\n}"),
          "parts.list": f("Arduino Uno x1\nRaspberry Pi 4 x1\nESP32 x2\nHC-SR04 ultrasonic x2\nL298N motor driver x1\nLEDs + 220Ω resistors\nbreadboard + jumpers"),
        }),
        security: d({
          "README.txt": f(
            "AUTHORIZED TRAINING TARGET\n  host: training-box (" + TRAINING_BOX.ip + ")\n  scope: this simulated box only\n\nIntel: an intern stored their login in notes.b64.\nBase64 is ENCODING, not encryption — anyone can reverse it.\nTry: decode security/notes.b64",
          ),
          "notes.b64": f(LEAKED_NOTES),
          "rules.txt": f("1. Only test systems you own or have written permission to test.\n2. Never touch real Wi-Fi, CCTV, or devices that aren't yours.\n3. Report what you find. Fix what you break.\n4. Hack to learn how to defend."),
        }),
      }),
    }),
  });
}

export function resolve(cwd: string, p = ""): string {
  if (!p || p === "~") return HOME;
  let path = p.startsWith("~") ? HOME + p.slice(1) : p.startsWith("/") ? p : `${cwd}/${p}`;
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  path = "/" + out.join("/");
  return path;
}

export function get(root: VNode, abs: string): VNode | undefined {
  let n: VNode | undefined = root;
  for (const part of abs.split("/").filter(Boolean)) {
    if (!n || n.t !== "d") return undefined;
    n = n.c[part];
  }
  return n;
}

const clone = (n: VNode): VNode => JSON.parse(JSON.stringify(n));
const split = (abs: string) => {
  const parts = abs.split("/").filter(Boolean);
  return { parent: "/" + parts.slice(0, -1).join("/"), name: parts[parts.length - 1] };
};

/** Returns [newRoot, error]. */
export function put(root: VNode, abs: string, node: VNode, overwrite = true): [VNode, string | null] {
  const { parent, name } = split(abs);
  if (!name) return [root, "invalid path"];
  if (!/^[\w.\-]+$/.test(name)) return [root, `invalid name: ${name}`];
  const next = clone(root);
  const p = get(next, parent);
  if (!p) return [root, `no such directory: ${parent}`];
  if (p.t !== "d") return [root, `not a directory: ${parent}`];
  if (p.c[name] && !overwrite) return [root, `already exists: ${name}`];
  if (p.c[name] && p.c[name].t !== node.t) return [root, `${name}: is a ${p.c[name].t === "d" ? "directory" : "file"}`];
  p.c[name] = node;
  return [next, null];
}

export const mkdirNode = (): VNode => ({ t: "d", c: {} });
export const fileNode = (body: string): VNode => ({ t: "f", body });

export function list(root: VNode, abs: string, all = false): { name: string; dir: boolean }[] | null {
  const n = get(root, abs);
  if (!n || n.t !== "d") return null;
  return Object.keys(n.c)
    .filter((k) => all || !k.startsWith("."))
    .sort()
    .map((name) => ({ name, dir: n.c[name].t === "d" }));
}

export const prettyPath = (abs: string) => (abs.startsWith(HOME) ? "~" + abs.slice(HOME.length) : abs);
