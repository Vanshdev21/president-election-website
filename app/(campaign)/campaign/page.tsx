import Effects from "../../../components/Effects";
import { Icon } from "../../../components/Icon";
import {
  BOOT,
  CANDIDATE,
  EXPLORE,
  MISSING,
  PERKS,
  ROADMAP,
  ROTATING,
  STATS,
  TICKER,
} from "../../../components/content";

export default function Home() {
  const fullName = `${CANDIDATE.first} ${CANDIDATE.last}`;
  const ticker = [...TICKER, ...TICKER];
  // Hello
  return (
    <>
      {/* ===== global FX layers ===== */}
      <div className="boot" data-fx="boot">
        <pre>
          {BOOT.map((l, i) => (
            <div
              key={i}
              className="boot-line"
              style={{ animationDelay: `${0.25 + i * 0.4}s` }}
            >
              {l.startsWith("[WARN]") ? (
                <span style={{ color: "#ff3b5c" }}>{l}</span>
              ) : (
                <span>
                  <span className="ok">{l.slice(0, 6)}</span>
                  {l.slice(6)}
                </span>
              )}
            </div>
          ))}
        </pre>
      </div>
      <canvas className="matrix" data-fx="matrix" />
      <div className="cursor-glow" data-fx="cursor" />
      <div className="progress" data-fx="progress" />
      <div className="scanlines" />
      <div className="noise" />

      {/* ===== nav ===== */}
      <nav className="nav">
        <div className="wrap">
          <a href="#top" className="brand">
            <b>{CANDIDATE.uni}</b>
            <span>
              CLUB
              <br />
              ELECTIONS 2026
            </span>
          </a>
          <div className="nav-links">
            <a href="#problem">problem</a>
            <a href="#mission">mission</a>
            <a href="#explore">explore</a>
            <a href="#shell">terminal</a>
          </div>
          <a href="#vote" className="btn sm" data-fx="magnetic">
            Vote Vansh ↗
          </a>
        </div>
      </nav>

      <main id="top">
        {/* ===== HERO ===== */}
        <header className="hero">
          <div className="grid-floor" />
          <div className="orb a" />
          <div className="orb b" />
          <div className="orb c" />
          <div className="hand-note left">
            Learn.
            <br />
            Build.
            <br />
            Hack.
            <br />
            Create.
            <br />
            Repeat. ↘
          </div>
          <div className="hand-note right">
            Not just a Club,
            <br />a Real Tech Lab.
          </div>

          <div className="wrap hero-grid">
            <div className="hero-head">
              <div className="tag-row reveal">
                <span className="chip">
                  <i className="dot" /> CAMPAIGN LIVE
                </span>
                <span className="chip">{CANDIDATE.club}</span>
              </div>

              <div className="vote-for reveal d1">
                VOTE FOR <span className="crown">♛</span>
              </div>

              <h1 className="name reveal d2">
                <span className="glitch" data-text={CANDIDATE.first}>
                  {CANDIDATE.first}
                </span>
                <br />
                <span className="row">
                  <span className="brk">&lt;</span>
                  <span className="glitch" data-text={CANDIDATE.last}>
                    {CANDIDATE.last}
                  </span>
                  <span className="brk">/&gt;</span>
                </span>
              </h1>
            </div>
            <div>
              <div className="for-pres reveal d3">
                <span className="hl">{CANDIDATE.role}</span>
                <small>Advanced Tech Club</small>
              </div>

              <p className="hero-sub reveal d4">
                We&apos;re here to{" "}
                <span
                  className="rotator"
                  data-fx="rotator"
                  data-words={ROTATING.join("|")}
                />{" "}
                <br />A club where you don&apos;t just <b>attend</b> tech — you{" "}
                <b>build</b> it. And the first thing we build is the case for a
                <b> real tech lab</b>.
              </p>

              <div className="hero-cta reveal d5">
                <a href="#vote" className="btn" data-fx="magnetic">
                  ⚡ Cast your vote
                </a>
                <a href="#problem" className="btn ghost" data-fx="magnetic">
                  See the problem →
                </a>
              </div>

              <div
                className="countdown reveal d5"
                data-fx="countdown"
                data-target={CANDIDATE.campaignEnds}
              >
                <span className="lbl">campaign ends in</span>
                {["days", "hrs", "min", "sec"].map((u) => (
                  <div className="cd-box" key={u}>
                    <b>00</b>
                    <small>{u}</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="holo reveal d3">
              <div className="holo-ring" />
              <div className="holo-ring r2" />
              <div className="float" style={{ position: "relative" }}>
                <div className="term">
                  <div className="term-bar">
                    <i />
                    <i />
                    <i />
                    <span>vansh@atc-niu: ~/campaign</span>
                  </div>
                  <div className="term-body" data-fx="heroTerm" />
                </div>
                <div className="btc">₿</div>
                <div className="cam">
                  <span className="dot" /> REC • lab_cam_01: NO SIGNAL
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="marquee">
          <div className="marquee-track">
            {ticker.map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>
        <div className="marquee alt">
          <div className="marquee-track">
            {ticker.map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>

        {/* ===== THE PROBLEM ===== */}
        <section id="problem" className="problem">
          <div className="wrap">
            <div className="alert-bar reveal">
              ⚠ SYSTEM ALERT — critical issue detected on campus
            </div>
            <div className="eyebrow reveal">the_problem.md</div>
            <h2 className="h2 reveal d1">
              We have a Tech Club.
              <br />
              We don&apos;t have a <span className="strike">Tech Lab</span>.
            </h2>
            <p className="lead reveal d2">
              Everything on this campaign — hacking, robotics, crypto, AI —
              needs a place to actually be <b>built</b>. Right now there
              isn&apos;t one. You can&apos;t learn robotics from a PPT, and you
              can&apos;t learn security without a safe network to break.
              <b> I will raise this, officially, from day one.</b>
            </p>

            <div className="problem-grid">
              <div className="term scanner reveal" data-fx="scanner">
                <div className="term-bar">
                  <i />
                  <i />
                  <i />
                  <span>lab-finder — scanning campus</span>
                </div>
                <div className="term-body">
                  <div data-out />
                </div>
              </div>

              <div className="missing">
                {MISSING.map((m, i) => (
                  <div className={`miss reveal d${i + 1}`} key={m.title}>
                    <div className="x">✕</div>
                    <div>
                      <h4>{m.title}</h4>
                      <p>{m.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="quote reveal">
              &ldquo;Not just a Club — <span>a Real Tech Lab.</span>&rdquo;
              <small>— the one promise this campaign is built around</small>
            </p>
          </div>
        </section>

        {/* ===== MISSION ===== */}
        <section id="mission" className="mission">
          <div className="wrap">
            <div className="eyebrow reveal">mission: LAB_INIT()</div>
            <h2 className="h2 reveal d1">
              The plan to get us <em>a lab</em>.
            </h2>
            <p className="lead reveal d2">
              Complaining is easy. Here&apos;s the step-by-step — the same way
              we&apos;d ship any project.
            </p>

            <div className="road">
              {ROADMAP.map((s, i) => (
                <div className={`step reveal d${(i % 3) + 1}`} key={s.title}>
                  <div className="num">0{i + 1}</div>
                  <div className="card neon">
                    <h3>
                      {s.title} <code>{s.tag}</code>
                    </h3>
                    <p>{s.text}</p>
                    {s.kit && (
                      <div className="kit">
                        {s.kit.map((k) => (
                          <span key={k}>{k}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== EXPLORE ===== */}
        <section id="explore">
          <div className="wrap">
            <div className="eyebrow reveal">&gt; what_we&apos;ll_explore</div>
            <h2 className="h2 reveal d1">
              Six tracks. <em>Zero boring lectures.</em>
            </h2>
            <p className="lead reveal d2">
              Pick a rabbit hole. Go deep. Ship something. Then pick another
              one.
            </p>

            <div className="explore-grid">
              {EXPLORE.map((x, i) => (
                <div className={`reveal d${(i % 3) + 1}`} key={x.title}>
                  <article className="card neon tilt xcard" data-fx="tilt">
                    <div className="glare" />
                    <span className="idx">0{i + 1}</span>
                    <div className="icon">
                      <Icon name={x.icon} />
                    </div>
                    <h3>{x.title}</h3>
                    <p>{x.text}</p>
                    <div className="tags">
                      {x.tags.map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                    </div>
                  </article>
                </div>
              ))}
            </div>

            <div className="stats">
              {STATS.map((s, i) => (
                <div className={`card stat reveal d${i + 1}`} key={s.label}>
                  <b>{s.value}</b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>

            <div className="perks reveal">
              {PERKS.map((p) => (
                <div className="perk" key={p.title}>
                  <div className="icon">
                    <Icon name={p.icon} />
                  </div>
                  <h4>{p.title}</h4>
                  <p>{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== INTERACTIVE SHELL ===== */}
        <section id="shell">
          <div className="wrap">
            <div className="eyebrow reveal">try_it_yourself.sh</div>
            <h2 className="h2 reveal d1">
              Talk to the <em>campaign</em>.
            </h2>
            <p className="lead reveal d2">
              A real terminal. Type a command (or tap one below). Hidden easter
              eggs included.
            </p>
            <div className="term shell reveal d2" data-fx="shell">
              <div className="term-bar">
                <i />
                <i />
                <i />
                <span>guest@atc-niu — vansh-os</span>
              </div>
              <div className="term-body">
                <div data-out />
                <form>
                  <span className="p">guest@atc-niu</span>:
                  <span className="c">~</span>$
                  <input
                    aria-label="terminal input"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="type help"
                  />
                </form>
              </div>
            </div>
            <div className="hint-row reveal d3">
              {[
                "help",
                "whoami",
                "manifesto",
                "lab",
                "explore",
                "sudo make-lab",
                "vote",
              ].map((c) => (
                <button key={c} data-cmd={c}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FINAL CTA ===== */}
        <section id="vote" className="final">
          <div className="wrap">
            <div
              className="eyebrow reveal"
              style={{ justifyContent: "center" }}
            >
              final_commit
            </div>
            <h2 className="big reveal d1">
              Turn curiosity<span className="c">into creations</span>
            </h2>
            <p className="lead reveal d2">
              Vote <b>{fullName}</b> for President of the Advanced Tech Club /
              Robotics — and let&apos;s build the lab this club deserves.
            </p>
            <button className="btn xl reveal d3" data-fx="vote magnetic">
              ⚡ I&apos;m voting Vansh
            </button>
            <div className="voted" data-fx="voted" />
            <div className="poster-peek reveal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/poster.png"
                alt="Vote Vansh Khubchandani for President — Advanced Tech Club campaign poster"
              />
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <span>
            &lt;/&gt; built by the campaign, for the club —{" "}
            <b>NIU Club Elections 2026</b>
          </span>
          <span>Learn. Build. Hack. Create. Repeat.</span>
        </div>
      </footer>

      <Effects />
    </>
  );
}
