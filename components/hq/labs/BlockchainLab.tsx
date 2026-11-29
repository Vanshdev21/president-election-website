"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import LabShell, { Done } from "../LabShell";
import { useGame } from "../GameProvider";
import { sha256 } from "../lib/sha256";
import { sfx } from "../lib/sfx";

const DIFF = "000";
interface RawBlock { nonce: number; data: string }
interface Block extends RawBlock { i: number; prev: string; hash: string; ok: boolean }

const GENESIS = "Genesis — NIU Advanced Tech Club\nmsg: TklVe2NoNDFuXzBmXzdydTU3fQ==";
const START: RawBlock[] = [
  { nonce: 0, data: GENESIS },
  { nonce: 0, data: "Aarav → Meera : 5 NIU" },
  { nonce: 0, data: "Meera → Ishaan : 2 NIU" },
  { nonce: 0, data: "Ishaan → Zoya : 1 NIU" },
];

const hashBlock = (i: number, prev: string, b: RawBlock) => sha256(`${i}|${prev}|${b.data}|${b.nonce}`);

function link(raw: RawBlock[]): Block[] {
  const out: Block[] = [];
  raw.forEach((b, i) => {
    const prev = i ? out[i - 1].hash : "0".repeat(64);
    const hash = hashBlock(i, prev, b);
    out.push({ ...b, i, prev, hash, ok: hash.startsWith(DIFF) && (i === 0 || out[i - 1].ok) });
  });
  return out;
}

/** Finds a valid nonce without freezing the page: ~3000 hashes per frame. */
function mine(i: number, prev: string, data: string, onTick: (n: number, h: string) => void): Promise<number> {
  return new Promise((resolve) => {
    let n = 0;
    const step = () => {
      for (let k = 0; k < 3000; k++, n++) {
        const h = hashBlock(i, prev, { nonce: n, data });
        if (h.startsWith(DIFF)) { onTick(n, h); resolve(n); return; }
      }
      onTick(n, hashBlock(i, prev, { nonce: n, data }));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function Hash({ h }: { h: string }) {
  const lead = h.match(/^0*/)![0].length;
  return <code><b style={{ color: "var(--green)" }}>{h.slice(0, lead)}</b>{h.slice(lead)}</code>;
}

/* ------------------------------------------------------------- avalanche */
function Avalanche() {
  const { complete, isDone } = useGame();
  const [t, setT] = useState("hello");
  const [tries, setTries] = useState(0);
  const h = sha256(t);
  useEffect(() => { if (h.startsWith("0")) complete("b-hash"); }, [h, complete]);
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>sha256 — live</span><span className="win-right">tries: {tries}</span></div>
      <div className="pad stack">
        <input className="input" value={t} onChange={(e) => { setT(e.target.value); setTries(tries + 1); sfx.key(); }} aria-label="Input to hash" />
        <p className="big-out" style={{ fontSize: 16, color: h.startsWith("0") ? "var(--green)" : "var(--cyan)" }}><Hash h={h} /></p>
        <p className="muted">Each character you type completely scrambles the hash. There is no shortcut to a hash that starts with 0 — you just keep trying. That brute-force guessing is <b>proof of work</b>.</p>
        <Done show={isDone("b-hash")}>Found one! A miner does this millions of times a second, aiming for many leading zeros.</Done>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- chain viewer */
function ChainView({ raw, setRaw, onEdit, editable = true, canAutoMine = false }: {
  raw: RawBlock[]; setRaw: (r: RawBlock[]) => void; onEdit?: (i: number) => void; editable?: boolean; canAutoMine?: boolean;
}) {
  const chain = useMemo(() => link(raw), [raw]);
  const [miningIdx, setMiningIdx] = useState<number | null>(null);
  const [live, setLive] = useState<{ n: number; h: string } | null>(null);
  const rawRef = useRef(raw);
  rawRef.current = raw;

  const mineAt = async (i: number) => {
    const cur = link(rawRef.current);
    setMiningIdx(i);
    const n = await mine(i, cur[i].prev, cur[i].data, (nn, hh) => setLive({ n: nn, h: hh }));
    const next = rawRef.current.map((b, j) => (j === i ? { ...b, nonce: n } : b));
    rawRef.current = next;
    setRaw(next);
    setMiningIdx(null);
    setLive(null);
    sfx.blip();
  };
  const mineAll = async () => { for (let i = 0; i < rawRef.current.length; i++) if (!link(rawRef.current)[i].ok) await mineAt(i); };

  const valid = chain.every((b) => b.ok);
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>chain — difficulty {DIFF}…</span>
        <span className="win-right"><b className={valid ? "ok" : "bad"}>{valid ? "● CHAIN VALID" : "● CHAIN INVALID"}</b></span></div>
      <div className="pad">
        <div className="chain">
          {chain.map((b, i) => (
            <div key={i} style={{ display: "contents" }}>
              {i > 0 && <div className={`link ${b.ok ? "" : "bad"}`} aria-hidden />}
              <div className={`block ${miningIdx === i ? "mining" : b.ok ? "" : "bad"}`}>
                <h4><span>BLOCK #{i}</span><span>{b.ok ? "✔" : "✖"}</span></h4>
                <div className="f">nonce<code>{miningIdx === i && live ? live.n : b.nonce}</code></div>
                <label className="f">data
                  <textarea className="input" value={b.data} disabled={!editable || miningIdx !== null}
                    onChange={(e) => { setRaw(raw.map((x, j) => (j === i ? { ...x, data: e.target.value } : x))); onEdit?.(i); }} />
                </label>
                <div className="f">prev<code>{b.prev.slice(0, 20)}…</code></div>
                <div className="f">hash{miningIdx === i && live ? <code style={{ color: "var(--yellow)" }}>{live.h}</code> : <Hash h={b.hash} />}</div>
                <button className="btn sm" disabled={miningIdx !== null || b.hash.startsWith(DIFF)} onClick={() => void mineAt(i)}>{miningIdx === i ? "Mining…" : b.hash.startsWith(DIFF) ? "Mined" : "⛏ Mine"}</button>
              </div>
            </div>
          ))}
        </div>
        {canAutoMine && <button className="btn ghost sm" disabled={miningIdx !== null || valid} onClick={() => void mineAll()}>⛏ Mine every invalid block</button>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- token lab */
interface Tx { from: string; to: string; amt: number; kind: "deploy" | "transfer"; mined: boolean }
const WALLETS = { you: "0xYOU…c0de", alice: "0xA11CE…7e5", bob: "0xB0B…42a" };

function TokenLab({ raw, setRaw }: { raw: RawBlock[]; setRaw: (r: RawBlock[]) => void }) {
  const { complete, isDone } = useGame();
  const [name, setName] = useState("BuildCoin");
  const [sym, setSym] = useState("BLD");
  const [supply, setSupply] = useState(1000);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [to, setTo] = useState<"alice" | "bob">("alice");
  const [amt, setAmt] = useState(50);
  const [mining, setMining] = useState(false);
  const [err, setErr] = useState("");
  const deployed = txs.some((t) => t.kind === "deploy");
  const bal = (w: string) => txs.filter((t) => t.mined).reduce((a, t) => a + (t.to === w ? t.amt : 0) - (t.from === w ? t.amt : 0), 0);
  const pending = txs.filter((t) => !t.mined);
  const pendingOut = pending.filter((t) => t.from === "you").reduce((a, t) => a + t.amt, 0);

  const deploy = () => {
    if (!/^[A-Z]{2,5}$/.test(sym)) { setErr("Symbol: 2–5 capital letters."); return; }
    if (supply < 1 || supply > 1e9) { setErr("Supply: 1 to 1,000,000,000."); return; }
    setErr(""); setTxs([{ from: "mint", to: "you", amt: supply, kind: "deploy", mined: false }]); sfx.blip();
  };
  const send = () => {
    const avail = bal("you") - pendingOut;
    if (amt <= 0) { setErr("Amount must be positive."); return; }
    if (amt > avail) { setErr(`Insufficient balance: you have ${avail} ${sym} available (deploy must be mined first).`); sfx.error(); return; }
    setErr(""); setTxs([...txs, { from: "you", to, amt, kind: "transfer", mined: false }]); sfx.blip();
  };
  const minePending = async () => {
    if (!pending.length) return;
    setMining(true);
    const data = pending.map((t) => (t.kind === "deploy" ? `DEPLOY ${name} (${sym}) supply ${t.amt} → ${WALLETS.you}` : `${WALLETS.you} → ${WALLETS[t.to as "alice" | "bob"]} : ${t.amt} ${sym}`)).join("\n");
    const cur = link(raw);
    const i = raw.length;
    const prev = cur[i - 1].hash;
    const n = await mine(i, prev, data, () => {});
    setRaw([...raw, { nonce: n, data }]);
    const next = txs.map((t) => ({ ...t, mined: true }));
    setTxs(next);
    setMining(false);
    sfx.success();
    if (next.some((t) => t.kind === "transfer")) complete("b-token");
  };

  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>token-factory — simulated chain, no real money</span></div>
      <div className="pad stack">
        {!deployed ? (
          <>
            <div className="grid2">
              <label className="lbl">Coin name<input className="input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} /></label>
              <label className="lbl">Symbol<input className="input" value={sym} maxLength={5} onChange={(e) => setSym(e.target.value.toUpperCase())} /></label>
              <label className="lbl">Total supply<input className="input" type="number" value={supply} onChange={(e) => setSupply(+e.target.value)} /></label>
            </div>
            <button className="btn pri" onClick={deploy}>🚀 Deploy {sym || "coin"}</button>
          </>
        ) : (
          <>
            <dl className="kv">
              {(["you", "alice", "bob"] as const).map((w) => <Fragment key={w}><dt>{w} {WALLETS[w]}</dt><dd>{bal(w)} {sym}</dd></Fragment>)}
            </dl>
            <div className="row">
              <span className="mono">send</span>
              <input className="input" type="number" style={{ width: 110 }} value={amt} onChange={(e) => setAmt(+e.target.value)} aria-label="Amount" />
              <span className="mono">{sym} to</span>
              <div className="seg">{(["alice", "bob"] as const).map((w) => <button key={w} className={to === w ? "on" : ""} onClick={() => setTo(w)}>{w}</button>)}</div>
              <button className="btn" onClick={send}>Sign &amp; broadcast</button>
            </div>
          </>
        )}
        {err && <p className="bad">{err}</p>}
        <div>
          <p className="eyebrow" style={{ marginBottom: 6 }}>MEMPOOL · {pending.length} pending</p>
          <div className="mempool">{pending.length ? pending.map((t, i) => <span key={i} className="tx">{t.kind === "deploy" ? `DEPLOY ${sym} ×${t.amt}` : `you → ${t.to} ${t.amt} ${sym}`}</span>) : <span className="muted mono" style={{ fontSize: 12 }}>empty — transactions wait here until a miner includes them</span>}</div>
        </div>
        <button className="btn" disabled={!pending.length || mining} onClick={() => void minePending()}>{mining ? "⛏ Mining block…" : "⛏ Mine pending transactions into a block"}</button>
        <Done show={isDone("b-token")}>Your coin is live on the (simulated) chain! Real tokens are smart contracts — e.g. ERC-20 in Solidity.</Done>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ keys */
const b2h = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
function Keys() {
  const { complete, isDone } = useGame();
  const [kp, setKp] = useState<CryptoKeyPair | null>(null);
  const [pub, setPub] = useState("");
  const [msg, setMsg] = useState("I vote for less theory, more building.");
  const [sig, setSig] = useState<ArrayBuffer | null>(null);
  const [signedMsg, setSignedMsg] = useState("");
  const [result, setResult] = useState<null | boolean>(null);
  const [seen, setSeen] = useState({ good: false, bad: false });
  const supported = typeof window !== "undefined" && !!window.crypto?.subtle;
  useEffect(() => { if (seen.good && seen.bad) complete("b-keys"); }, [seen, complete]);

  const gen = async () => {
    const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
    setKp(k); setPub(b2h(await crypto.subtle.exportKey("raw", k.publicKey))); setSig(null); setResult(null); sfx.blip();
  };
  const sign = async () => {
    if (!kp) return;
    setSig(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kp.privateKey, new TextEncoder().encode(msg)));
    setSignedMsg(msg); setResult(null); sfx.blip();
  };
  const verify = async () => {
    if (!kp || !sig) return;
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, kp.publicKey, sig, new TextEncoder().encode(msg));
    setResult(ok);
    if (ok) { sfx.success(); setSeen((s) => ({ ...s, good: true })); } else { sfx.error(); if (msg !== signedMsg) setSeen((s) => ({ ...s, bad: true })); }
  };
  if (!supported) return <div className="err-banner">Your browser only allows Web Crypto on secure (https) pages. Open the deployed https site to try real signatures.</div>;
  const address = pub ? "0x" + sha256(pub).slice(-40) : "";
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>wallet — real ECDSA P-256 in your browser (Ethereum uses secp256k1)</span></div>
      <div className="pad stack">
        <button className="btn pri" onClick={() => void gen()}>{kp ? "↻ New wallet" : "Generate wallet"}</button>
        {kp && (
          <>
            <dl className="kv">
              <dt>private key</dt><dd className="bad">🔒 kept inside the browser — never shown, never shared</dd>
              <dt>public key</dt><dd>{pub.slice(0, 42)}…</dd>
              <dt>address</dt><dd className="ok">{address}</dd>
            </dl>
            <label className="lbl">Message<textarea className="textarea" style={{ minHeight: 70 }} value={msg} onChange={(e) => { setMsg(e.target.value); setResult(null); }} /></label>
            <div className="row">
              <button className="btn" onClick={() => void sign()}>✍ Sign with private key</button>
              <button className="btn" disabled={!sig} onClick={() => void verify()}>🔍 Verify with public key</button>
            </div>
            {sig && <p className="hash">signature: {b2h(sig).slice(0, 64)}…</p>}
            {result !== null && <p className={result ? "ok" : "bad"} style={{ fontWeight: 700 }}>{result ? "✔ VALID — signed by this wallet, message untouched." : "✖ INVALID — the message was changed after signing (or signed by someone else)."}</p>}
            <div className="checks"><span className={seen.good ? "on" : ""}>{seen.good ? "✔" : "·"} verified a valid signature</span><span className={seen.bad ? "on" : ""}>{seen.bad ? "✔" : "·"} caught a tampered message</span></div>
          </>
        )}
        <Done show={isDone("b-keys")}>That’s how blockchains know a transaction really came from you.</Done>
      </div>
    </div>
  );
}

export default function BlockchainLab() {
  const { complete, isDone } = useGame();
  const [raw, setRaw] = useState<RawBlock[]>(START);
  const [broke, setBroke] = useState(false);
  const chain = useMemo(() => link(raw), [raw]);
  const allOk = chain.every((b) => b.ok);
  useEffect(() => { if (allOk) complete("b-mine"); }, [allOk, complete]);
  useEffect(() => { if (broke && allOk) complete("b-tamper"); }, [broke, allOk, complete]);
  const onEdit = () => { if (allOk && isDone("b-mine")) setBroke(true); };

  return (
    <LabShell lab="blockchain" render={(id) => {
      switch (id) {
        case "b-hash": return <Avalanche />;
        case "b-mine": return (<><ChainView raw={raw.slice(0, 4)} setRaw={(r) => setRaw([...r, ...raw.slice(4)])} /><Done show={isDone("b-mine")}>Chain valid. Each block’s hash depends on the previous one — that’s the “chain”. (Read the genesis block closely 👀)</Done></>);
        case "b-tamper": return (
          <>
            {!allOk && !broke && <div className="err-banner">The chain isn’t fully mined in this session. Use “Mine every invalid block” first, then tamper.</div>}
            {broke && !allOk && <div className="err-banner">Tampering detected! Every block after your edit is now invalid. An attacker would have to re-mine ALL of them faster than the whole network. Re-mine to repair.</div>}
            <ChainView raw={raw} setRaw={setRaw} onEdit={onEdit} canAutoMine />
            <Done show={isDone("b-tamper")}>Repaired. On a real network you’d need over 50% of all mining power to pull this off.</Done>
          </>
        );
        case "b-token": return (<><TokenLab raw={raw} setRaw={setRaw} /><ChainView raw={raw} setRaw={setRaw} editable={false} canAutoMine /></>);
        default: return <Keys />;
      }
    }} />
  );
}
