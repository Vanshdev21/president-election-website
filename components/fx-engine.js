// Framework-agnostic animation + interaction layer.
// Every effect hooks onto elements via data-fx="..." and returns a cleanup fn.
// Used by the Next.js <Effects/> client component (and works in plain HTML too).

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

/* ---------------- matrix rain ---------------- */
function matrix(canvas) {
  const ctx = canvas.getContext("2d");
  const chars = "アイウエオカキクケコサシスセソ01</>{}#$ABCDEF0123456789₿Ξ";
  const size = 16;
  let cols = [], raf, w, h;
  const resize = () => {
    w = canvas.width = innerWidth; h = canvas.height = innerHeight;
    cols = Array(Math.ceil(w / size)).fill(0).map(() => Math.random() * -h / size);
  };
  resize(); addEventListener("resize", resize);
  let last = 0;
  const draw = (t) => {
    raf = requestAnimationFrame(draw);
    if (t - last < 50) return; last = t;
    ctx.fillStyle = "rgba(6,4,12,0.12)"; ctx.fillRect(0, 0, w, h);
    ctx.font = `${size}px monospace`;
    cols.forEach((y, i) => {
      const ch = chars[(Math.random() * chars.length) | 0];
      const r = Math.random();
      ctx.fillStyle = r > 0.975 ? "#ffffff" : r > 0.5 ? "#a855f7" : "#22d3ee";
      ctx.fillText(ch, i * size, y * size);
      cols[i] = y * size > h && Math.random() > 0.975 ? 0 : y + 1;
    });
  };
  raf = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); };
}

/* ---------------- cursor glow ---------------- */
function cursor(el) {
  if (matchMedia("(pointer: coarse)").matches) { el.style.display = "none"; return () => {}; }
  let x = innerWidth / 2, y = innerHeight / 3, tx = x, ty = y, raf;
  const move = (e) => { tx = e.clientX; ty = e.clientY; };
  const loop = () => { x += (tx - x) * 0.12; y += (ty - y) * 0.12; el.style.transform = `translate(${x - 260}px, ${y - 260}px)`; raf = requestAnimationFrame(loop); };
  addEventListener("pointermove", move); loop();
  return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
}

/* ---------------- scroll progress ---------------- */
function progress(el) {
  const on = () => { const m = document.documentElement.scrollHeight - innerHeight; el.style.transform = `scaleX(${m > 0 ? scrollY / m : 0})`; };
  addEventListener("scroll", on, { passive: true }); on();
  return () => removeEventListener("scroll", on);
}

/* ---------------- reveal on scroll ---------------- */
function reveal(root) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
  root.querySelectorAll(".reveal, .strike").forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* ---------------- 3D tilt cards ---------------- */
function tilt(el) {
  const move = (e) => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 14}deg) rotateY(${(px - 0.5) * 14}deg) translateY(-6px)`;
    el.style.setProperty("--mx", px * 100 + "%"); el.style.setProperty("--my", py * 100 + "%");
  };
  const leave = () => { el.style.transform = ""; };
  el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
  return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
}

/* ---------------- magnetic buttons ---------------- */
function magnetic(el) {
  const move = (e) => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`; };
  const leave = () => { el.style.transform = ""; };
  el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
  return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
}

/* ---------------- rotating word ---------------- */
function rotator(el) {
  const words = (el.dataset.words || "").split("|");
  let i = 0, alive = true;
  (async () => {
    while (alive) {
      const w = words[i++ % words.length];
      for (let k = 1; k <= w.length && alive; k++) { el.textContent = w.slice(0, k); await sleep(80); }
      await sleep(1300);
      for (let k = w.length; k >= 0 && alive; k--) { el.textContent = w.slice(0, k); await sleep(35); }
      await sleep(200);
    }
  })();
  return () => { alive = false; };
}

/* ---------------- hero terminal typewriter ---------------- */
const HERO_LINES = [
  ["> ", "building...", ""], ["> ", "hacking...", ""], ["> ", "deploying...", ""], ["> ", "creating...", ""],
  ["$ ", "whoami", "c"], ["", "vansh_khubchandani // candidate: president", "p"],
  ["$ ", "cat problems.txt", "c"], ["", "ERR: tech_lab not found on campus", "r"],
  ["$ ", "./fix --raise-it --build-it", "c"], ["", "✔ mission accepted. vote vansh.", ""],
];
function heroTerm(el) {
  let alive = true;
  (async () => {
    while (alive) {
      el.innerHTML = "";
      for (const [pre, txt, cls] of HERO_LINES) {
        if (!alive) return;
        const line = document.createElement("div");
        line.innerHTML = `<span class="p">${esc(pre)}</span><span class="${cls}"></span><span class="caret"></span>`;
        el.appendChild(line);
        const span = line.children[1];
        for (let k = 1; k <= txt.length && alive; k++) { span.textContent = txt.slice(0, k); await sleep(pre.startsWith("$") ? 45 : 28); }
        await sleep(260);
        line.lastChild.remove();
      }
      const end = document.createElement("div"); end.innerHTML = `<span class="p">&gt; </span><span class="caret"></span>`; el.appendChild(end);
      await sleep(3800);
    }
  })();
  return () => { alive = false; };
}

/* ---------------- countdown ---------------- */
function countdown(el) {
  const target = new Date(el.dataset.target).getTime();
  const boxes = el.querySelectorAll("b");
  const tick = () => {
    let d = Math.max(0, target - Date.now());
    const parts = [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60];
    boxes.forEach((b, i) => (b.textContent = String(parts[i]).padStart(2, "0")));
  };
  tick(); const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}

/* ---------------- lab scanner (the problem) ---------------- */
function scanner(el) {
  const out = el.querySelector("[data-out]");
  let alive = true, started = false;
  const run = async () => {
    const add = (html) => { const d = document.createElement("div"); d.innerHTML = html; out.appendChild(d); return d; };
    add(`<span class="p">$</span> <span class="c">./find-lab --campus NIU --type tech</span>`); await sleep(500);
    const bar = add(`<div class="scan-bar"><i></i></div>`).querySelector("i");
    const spots = ["block_A", "block_B", "library", "seminar_hall", "cafeteria (just in case)", "hostel drawers"];
    for (let i = 0; i < spots.length && alive; i++) {
      const l = add(`<span class="m">scanning ${spots[i]}...</span>`);
      bar.style.width = ((i + 1) / spots.length) * 100 + "%";
      await sleep(420);
      l.innerHTML += i === spots.length - 1 ? ` <span class="o">found: 1 arduino, 3 jumper wires</span>` : ` <span class="r">✗ no lab</span>`;
    }
    await sleep(400);
    add(`<div class="e404">ERROR 404<small>TECH_LAB NOT FOUND</small></div>`);
    el.classList.add("shake");
    await sleep(900);
    add(`<br><span class="p">&gt;</span> <span class="c">suggested fix:</span> elect someone who'll raise it.`);
    add(`<span class="p">&gt;</span> <span class="">vote --for vansh</span> <span class="caret"></span>`);
  };
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && !started) { started = true; run(); } }, { threshold: 0.4 });
  io.observe(el);
  return () => { alive = false; io.disconnect(); };
}

/* ---------------- confetti burst ---------------- */
export function burst(x, y, n = 70) {
  const colors = ["#a855f7", "#22d3ee", "#4ade80", "#f7931a", "#ff2bd6", "#ffffff"];
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.className = "burst";
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 320;
    p.style.left = x + "px"; p.style.top = y + "px";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--tx", Math.cos(a) * d + "px");
    p.style.setProperty("--ty", Math.sin(a) * d + 160 * Math.random() + "px");
    p.style.setProperty("--r", Math.random() * 720 + "deg");
    if (i % 3 === 0) p.style.borderRadius = "50%";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
}

function vote(el) {
  const msg = document.querySelector("[data-fx=voted]");
  const msgs = ["✔ vote intent registered. now make it official at the booth.", "✔ +1 for a real tech lab.", "✔ curiosity → creations. see you at the ballot.", "✔ bring a friend. bring two."];
  let n = 0;
  const click = (e) => {
    const r = el.getBoundingClientRect();
    burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
    if (msg) msg.textContent = msgs[n++ % msgs.length];
  };
  el.addEventListener("click", click);
  return () => el.removeEventListener("click", click);
}

/* ---------------- interactive shell ---------------- */
const CMDS = {
  help: () => `available commands:
  <span class="c">whoami</span>       who is this guy?
  <span class="c">manifesto</span>    the plan, in 5 lines
  <span class="c">lab</span>          the problem we're fixing
  <span class="c">explore</span>      what we'll learn & build
  <span class="c">perks</span>        why join the club
  <span class="c">ls</span>           look around
  <span class="c">vote</span>         you know what to do
  <span class="c">clear</span>        wipe the screen
  <span class="m">(there may be a few hidden ones…)</span>`,
  whoami: () => `<span class="p">VANSH KHUBCHANDANI</span>
candidate → President, Advanced Tech Club / Robotics @ NIU
cleared interview round ✔  |  campaign: live ✔
motto: <span class="c">Learn. Build. Hack. Create. Repeat.</span>`,
  manifesto: () => `<span class="o">01</span> raise the tech-lab demand formally, with student signatures
<span class="o">02</span> run build nights & workshops with what we have — prove demand
<span class="o">03</span> write a costed lab spec: kits, soldering bench, cyber range, GPU box
<span class="o">04</span> pitch alumni, sponsors & industry to co-fund it
<span class="o">05</span> open student-run lab hours + a club-built booking system`,
  lab: () => `scanning campus for a dedicated tech lab...
<span class="r">0 found.</span>
we have a tech club. we don't have a tech lab.
<span class="c">that's the problem. that's the mission.</span>`,
  explore: () => `→ how programming languages work
→ build your own projects & tools
→ ethereum / crypto — create your own cryptocurrency
→ ethical hacking (wi-fi, networks, cctv)
→ hardware hacking with arduino & raspberry pi
→ ai, robotics & real-world builds`,
  perks: () => `[✓] hands-on learning   [✓] real projects   [✓] hackathons & buildathons
[✓] open source contribution   [✓] industry & expert mentorship`,
  ls: () => `<span class="c">projects/  hackathons/  robots/  crypto/  ai_models/</span>  <span class="r">lab/ (404)</span>`,
  vote: () => { burst(innerWidth / 2, innerHeight / 2, 90); return `<span class="p">✔ VOTE VANSH FOR PRESIDENT.</span> see you at the ballot.`; },
  "sudo make-lab": () => `[sudo] password for students: ********
<span class="r">permission denied: requires admin approval.</span>
→ which is exactly why you need a president who'll go ask for it.`,
  sudo: () => `usage: sudo make-lab`,
  hack: () => `nice try. ethical hackers ask permission first 😉`,
  coffee: () => `☕ brewing... every great build runs on caffeine.`,
  "rm -rf /": () => `<span class="r">absolutely not.</span>`,
  exit: () => `there is no exit. only build.`,
  date: () => new Date().toString(),
};

function shell(el) {
  const out = el.querySelector("[data-out]");
  const form = el.querySelector("form");
  const input = el.querySelector("input");
  const body = el.querySelector(".term-body");
  const hist = []; let hi = 0;
  const print = (html) => { const d = document.createElement("div"); d.className = "line"; d.innerHTML = html; out.appendChild(d); body.scrollTop = body.scrollHeight; };
  const exec = (raw) => {
    const cmd = raw.trim().toLowerCase();
    print(`<span class="p">guest@atc-niu</span>:<span class="c">~</span>$ ${esc(raw)}`);
    if (!cmd) return;
    hist.push(raw); hi = hist.length;
    if (cmd === "clear") { out.innerHTML = ""; return; }
    const fn = CMDS[cmd];
    print(fn ? fn() : `<span class="r">command not found: ${esc(cmd)}</span> — try <span class="c">help</span>`);
  };
  print(`welcome to <span class="p">vansh-os v2026</span> — type <span class="c">help</span> to begin.`);
  const submit = (e) => { e.preventDefault(); exec(input.value); input.value = ""; };
  const key = (e) => {
    if (e.key === "ArrowUp" && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
    if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; }
  };
  const focus = () => input.focus({ preventScroll: true });
  const chips = [...el.querySelectorAll("[data-cmd]")].map((b) => { const f = () => exec(b.dataset.cmd); b.addEventListener("click", f); return [b, f]; });
  form.addEventListener("submit", submit); input.addEventListener("keydown", key); body.addEventListener("click", focus);
  return () => { form.removeEventListener("submit", submit); input.removeEventListener("keydown", key); body.removeEventListener("click", focus); chips.forEach(([b, f]) => b.removeEventListener("click", f)); };
}

/* ---------------- boot screen ---------------- */
function boot(el) {
  const t = setTimeout(() => el.remove(), 3200);
  return () => clearTimeout(t);
}

const FX = { matrix, cursor, progress, tilt, magnetic, rotator, heroTerm, countdown, scanner, vote, shell, boot };

export function initEffects(root = document) {
  const cleanups = [reveal(root)];
  root.querySelectorAll("[data-fx]").forEach((el) => {
    el.dataset.fx.split(" ").forEach((name) => { if (FX[name]) cleanups.push(FX[name](el)); });
  });
  return () => cleanups.forEach((c) => c && c());
}
