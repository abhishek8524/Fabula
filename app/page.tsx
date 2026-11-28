"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Board, FabulaState, Link, MapNode, Panel, Stage, Step } from "../lib/types";

const TYPES: { key: Board["type"]; label: string; ic: string; tint: string }[] = [
  { key: "storyboard", label: "Storyboard", ic: "🎬", tint: "var(--s-peach)" },
  { key: "map", label: "Problem map", ic: "🧩", tint: "var(--s-pink)" },
  { key: "steps", label: "Steps", ic: "✏️", tint: "var(--s-blue)" },
  { key: "flow", label: "Flow", ic: "🧭", tint: "var(--s-mint)" },
];
const typeInfo = (t: Board["type"]) => TYPES.find((x) => x.key === t)!;

const isFresh = (i: { createdAt: number }) => Date.now() - i.createdAt < 2200;

// Deterministic small tilt per item so the board feels hand-placed but doesn't jitter.
function tilt(id: string, max = 2.4) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (((h % 1000) / 1000) * 2 - 1) * max;
}
const rotStyle = (id: string, max?: number) => ({ ["--r" as any]: `${tilt(id, max).toFixed(2)}deg` }) as React.CSSProperties;

async function post(action: string, args: Record<string, unknown> = {}) {
  await fetch("/api/board", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, args }) });
}
const demo = (name: string) => fetch(`/api/demo?name=${name}`, { method: "POST" });

export default function Page() {
  const [state, setState] = useState<FabulaState>({ board: null, history: [] });
  const [connected, setConnected] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [, force] = useState(0);

  useEffect(() => {
    const es = new EventSource("/api/stream");
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (e) => setState(JSON.parse(e.data));
    return () => es.close();
  }, []);

  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 700);
    return () => clearInterval(t);
  }, []);

  // Keep the newest item in view (so it never hides under the dock).
  const lastAt = state.lastEvent?.at;
  useEffect(() => {
    const t = setTimeout(() => {
      const all = document.querySelectorAll(".viewport .fresh");
      const el = all[all.length - 1] as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }, 120);
    return () => clearTimeout(t);
  }, [lastAt]);

  const b = state.board;
  const ev = state.lastEvent;
  const talking = !!ev && Date.now() - ev.at < 3000;

  return (
    <>
      {/* Top-left document chip */}
      <div className="doc glass">
        <div className="appicon">f</div>
        <span className="name">Fabula</span>
        {b && (
          <>
            <span className="crumb">/</span>
            <span className="title">{b.title}</span>
          </>
        )}
      </div>

      {/* Freeform-style toolbar: shows which kind of board Fabula picked */}
      <div className="toolbar glass">
        {TYPES.map((t) => (
          <div key={t.key} className={`tool ${b?.type === t.key ? "on" : ""}`} title={`Fabula picks "${t.label}" automatically`}>
            <span className="ic">{t.ic}</span>
            {t.label}
          </div>
        ))}
        <div className="sep" />
        <div className="live">
          <div className={`dot ${connected ? "on" : ""}`} />
          {connected ? "Live" : "Connecting…"}
        </div>
      </div>

      {/* Canvas */}
      <main className="viewport">
        <div className="board" style={{ transform: `scale(${zoom})` }}>
          {!b ? (
            <Empty />
          ) : (
            <>
              <div className="headline">
                <span className="kicker">
                  {typeInfo(b.type).ic} {typeInfo(b.type).label}
                </span>
                <h1>{b.title}</h1>
                {b.summary && <span className="scribble">{b.summary}</span>}
              </div>
              {b.type === "storyboard" && <Storyboard board={b} />}
              {b.type === "map" && <ProblemMap board={b} zoom={zoom} />}
              {b.type === "steps" && <Notebook board={b} />}
              {b.type === "flow" && <Flow board={b} zoom={zoom} />}
            </>
          )}
        </div>
      </main>

      {/* Inspector */}
      <aside className="inspector glass">
        <section>
          <h3>What&apos;s missing</h3>
          {b && b.gaps.length > 0 ? (
            b.gaps.map((g) => (
              <div key={g.id} className={`gapnote ${g.resolved ? "done" : ""} ${isFresh(g) ? "fresh" : ""}`} style={rotStyle(g.id, 1.6)}>
                {g.text}
              </div>
            ))
          ) : (
            <div className="hint">Fabula pins questions here when your explanation skips something.</div>
          )}
        </section>

        {state.history.length > 0 && (
          <section>
            <h3>Boards</h3>
            <div className="boards">
              {state.history.map((h) => (
                <button key={h.id} className={`bthumb ${b?.id === h.id ? "on" : ""}`} onClick={() => post("switch_board", { ref: h.id })}>
                  <div className="mini" style={{ background: typeInfo(h.type).tint }}>{typeInfo(h.type).ic}</div>
                  <div>
                    <div className="t">{h.title}</div>
                    <small>{typeInfo(h.type).label}</small>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3>Demo deck</h3>
          <div className="chips">
            <button className="chipbtn" onClick={() => demo("story")}>🎬 Story</button>
            <button className="chipbtn" onClick={() => demo("business")}>🧩 Business</button>
            <button className="chipbtn" onClick={() => demo("math")}>✏️ Maths</button>
            <button className="chipbtn" onClick={() => demo("flow")}>🧭 Plan</button>
            <button className="chipbtn ghost" onClick={() => post("undo")}>↶ Undo</button>
            <button className="chipbtn ghost" onClick={() => post("reset")}>Clear</button>
          </div>
        </section>
      </aside>

      {/* Notability-style recording dock */}
      <div className="dock glass">
        <div className={`mic ${talking ? "" : "idle"}`}>🎙</div>
        <div className={`wave ${talking ? "on" : ""}`}>
          {Array.from({ length: 7 }).map((_, i) => <i key={i} />)}
        </div>
        {talking && ev ? (
          <div className="msg" dangerouslySetInnerHTML={{ __html: describeEvent(ev.action, ev.label) }} />
        ) : (
          <div className="msg idle">Talk to VoiceOS — Fabula is listening for your story</div>
        )}
      </div>

      {/* Zoom */}
      <div className="zoom glass">
        <button onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}>−</button>
        <span onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(2)))}>+</button>
      </div>
    </>
  );
}

function esc(s = "") {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

function describeEvent(action: string, label?: string) {
  const l = `<b>${esc(label)}</b>`;
  switch (action) {
    case "start_board": return `New board · ${l}`;
    case "add_panel": return `Scene added · ${l}`;
    case "add_node": return `Pinned · ${l}`;
    case "update_node": return `Updated · ${l}`;
    case "add_stage": return `Stage added · ${l}`;
    case "add_step": return `Step written · ${l}`;
    case "connect": return `Connected · ${l}`;
    case "set_answer": return `Answer · ${l}`;
    case "flag_gap": return `Something&apos;s missing · ${l}`;
    case "resolve_gap": return `Gap resolved · ${l}`;
    case "switch_board": return `Opened · ${l}`;
    case "remove_item": return `Removed · ${l}`;
    case "set_summary": return `Summary updated`;
    case "reset": return `Fresh canvas`;
    default: return esc(action);
  }
}

/* ---------------- Empty: Keynote title slide + vision board ---------------- */

function Empty() {
  const ex = [
    { id: "ex-a", bg: "var(--s-yellow)", k: "Movie → Storyboard", t: "“Let me tell you the plot of my favourite movie…”", e: "🎬" },
    { id: "ex-b", bg: "var(--s-pink)", k: "Business → Problem map", t: "“Our café loses customers after 2 PM because…”", e: "🧩" },
    { id: "ex-c", bg: "var(--s-blue)", k: "Maths → Steps", t: "“Two trains are 300 km apart, one goes 70…”", e: "✏️" },
    { id: "ex-d", bg: "var(--s-mint)", k: "Plan → Flow", t: "“Here’s how we launch the hackathon…”", e: "🧭" },
  ];
  return (
    <div className="hero">
      <div className="note">
        just talk.
        <svg width="90" height="60" viewBox="0 0 90 60">
          <path d="M80 6 C 60 10, 30 22, 14 48" fill="none" stroke="#1f3b73" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8 38 L14 50 L26 44" fill="none" stroke="#1f3b73" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h1>
        Say it <span className="m">messy.</span>
        <br />
        See it clearly.
      </h1>
      <p className="lead">Explain anything out loud. Fabula picks the right board — storyboard, problem map, worked steps or a plan — draws it live, and pins what you missed.</p>
      <div className="examples">
        {ex.map((x) => (
          <div key={x.id} className="ex" style={{ ...rotStyle(x.id, 3), background: x.bg }}>
            <small>{x.k}</small>
            <div>{x.t}</div>
            <span className="big">{x.e}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Storyboard: polaroid wall ---------------- */

const TAPES = ["", "pink", "blue", "mint"];

function Storyboard({ board }: { board: Board }) {
  const panels = board.items.filter((i): i is Panel => i.kind === "panel");
  return (
    <div className="wall">
      {panels.map((p, idx) => (
        <div key={p.id} className={`polaroid mood-${p.mood ?? "none"} ${isFresh(p) ? "fresh" : ""}`} style={rotStyle(p.id, 3)}>
          <span className={`tape ${TAPES[idx % TAPES.length]}`} />
          <div className="photo">
            <span className="shotno">{idx + 1}</span>
            {p.emoji ?? "🎬"}
          </div>
          <h4>{p.title}</h4>
          <p>{p.caption}</p>
          {p.characters && p.characters.length > 0 && (
            <div className="stickers">{p.characters.map((c) => <span key={c} className="sticker">{c}</span>)}</div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Hand-drawn ink arrows ---------------- */

type InkPath = { id: string; d: string; head: string; lx: number; ly: number; label?: string };

function useInk(deps: unknown[], zoom: number, mode: "map" | "flow") {
  const ref = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<InkPath[]>([]);
  const linksRef = useRef<Link[]>([]);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const measure = useCallback(() => {
    const root = ref.current;
    if (!root) return;
    const z = zoomRef.current || 1;
    const box = root.getBoundingClientRect();
    const rectOf = (id: string) => {
      const el = root.querySelector(`[data-id="${id}"]`) as HTMLElement | null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: (r.left - box.left) / z, y: (r.top - box.top) / z, w: r.width / z, h: r.height / z };
    };
    const out: InkPath[] = [];
    for (const l of linksRef.current) {
      const a = rectOf(l.from);
      const c = rectOf(l.to);
      if (!a || !c) continue;
      const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
      const cc = { x: c.x + c.w / 2, y: c.y + c.h / 2 };
      const sameRow = a.y < c.y + c.h && c.y < a.y + a.h;
      const horizontal = mode === "flow" ? sameRow : Math.abs(cc.x - ac.x) > Math.abs(cc.y - ac.y);
      const pad = 10;
      let x1: number, y1: number, x2: number, y2: number, c1x: number, c1y: number, c2x: number, c2y: number;
      if (horizontal) {
        const right = cc.x > ac.x;
        x1 = right ? a.x + a.w + pad : a.x - pad; y1 = ac.y;
        x2 = right ? c.x - pad : c.x + c.w + pad; y2 = cc.y;
        const mx = (x1 + x2) / 2;
        c1x = mx; c1y = y1 + (y2 - y1) * 0.1 - 8; c2x = mx; c2y = y2;
      } else {
        const down = cc.y > ac.y;
        x1 = ac.x; y1 = down ? a.y + a.h + pad : a.y - pad;
        x2 = cc.x; y2 = down ? c.y - pad : c.y + c.h + pad;
        const my = (y1 + y2) / 2;
        c1x = x1 + 12; c1y = my; c2x = x2; c2y = my;
      }
      const d = `M${x1.toFixed(1)},${y1.toFixed(1)} C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
      // arrowhead from the final tangent
      let dx = x2 - c2x, dy = y2 - c2y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const L = 13, A = 0.5;
      const hx1 = x2 - L * (dx * Math.cos(A) - dy * Math.sin(A));
      const hy1 = y2 - L * (dy * Math.cos(A) + dx * Math.sin(A));
      const hx2 = x2 - L * (dx * Math.cos(-A) - dy * Math.sin(-A));
      const hy2 = y2 - L * (dy * Math.cos(-A) + dx * Math.sin(-A));
      const head = `M${hx1.toFixed(1)},${hy1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} L${hx2.toFixed(1)},${hy2.toFixed(1)}`;
      out.push({ id: l.id, d, head, lx: (x1 + x2) / 2, ly: (y1 + y2) / 2 - 10, label: l.label });
    }
    setPaths(out);
  }, [mode]);

  useLayoutEffect(() => {
    measure();
    const t = setTimeout(measure, 650);
    const iv = setInterval(measure, 1000);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, zoom]);

  const layer = (
    <svg className="ink">
      {paths.map((p) => (
        <g key={p.id}>
          <path className="line" d={p.d} />
          <path className="head" d={p.head} />
          {p.label && (
            <text x={p.lx} y={p.ly} textAnchor="middle">
              {p.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );

  return { ref, layer, setLinks: (l: Link[]) => (linksRef.current = l) };
}

/* ---------------- Problem map: sticky notes ---------------- */

const ROLE_TAG: Record<MapNode["role"], string> = {
  problem: "Problem", cause: "Cause", effect: "Effect", fix: "Fix", actor: "Who", idea: "Idea",
};

function Sticky({ n }: { n: MapNode }) {
  return (
    <div data-id={n.id} className={`sticky role-${n.role} ${isFresh(n) ? "fresh" : ""}`} style={rotStyle(n.id, n.role === "problem" ? 1.2 : 2.6)}>
      <span className="tag">{ROLE_TAG[n.role]}</span>
      <div className="lbl">{n.label}</div>
      {n.detail && <div className="det">{n.detail}</div>}
    </div>
  );
}

function ProblemMap({ board, zoom }: { board: Board; zoom: number }) {
  const nodes = board.items.filter((i): i is MapNode => i.kind === "node");
  const by = (r: MapNode["role"][]) => nodes.filter((n) => r.includes(n.role));
  const { ref, layer, setLinks } = useInk([board.updatedAt, board.items.length, board.links.length], zoom, "map");
  setLinks(board.links);

  return (
    <div className="canvas" ref={ref}>
      {layer}
      <div className="cols">
        <div>
          <div className="colhead">why it happens</div>
          <div className="stack">{by(["cause", "actor", "idea"]).map((n) => <Sticky key={n.id} n={n} />)}</div>
        </div>
        <div>
          <div className="colhead">the problem</div>
          <div className="stack">{by(["problem"]).map((n) => <Sticky key={n.id} n={n} />)}</div>
        </div>
        <div>
          <div className="colhead">what it causes</div>
          <div className="stack">{by(["effect"]).map((n) => <Sticky key={n.id} n={n} />)}</div>
        </div>
      </div>
      {by(["fix"]).length > 0 && (
        <div className="fixrow">
          <div className="colhead">ideas to fix it</div>
          <div className="stack">{by(["fix"]).map((n) => <Sticky key={n.id} n={n} />)}</div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Flow: index cards ---------------- */

const BANDS = ["#0a84ff", "#ff9f0a", "#30d158", "#bf5af2", "#ff375f", "#64d2ff"];

function Flow({ board, zoom }: { board: Board; zoom: number }) {
  const stages = board.items.filter((i): i is Stage => i.kind === "stage");
  const { ref, layer, setLinks } = useInk([board.updatedAt, board.items.length, board.links.length], zoom, "flow");
  setLinks(board.links);
  return (
    <div className="canvas" ref={ref}>
      {layer}
      <div className="flow">
        {stages.map((s, idx) => (
          <div key={s.id} data-id={s.id} className={`icard ${isFresh(s) ? "fresh" : ""}`} style={rotStyle(s.id, 1.8)}>
            <div className="band" style={{ background: BANDS[idx % BANDS.length] }} />
            <div className="in">
              <div className="no">Stage {idx + 1}</div>
              <div className="lbl">{s.label}</div>
              {s.detail && <div className="det">{s.detail}</div>}
              {s.owner && <span className="owner">{s.owner}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Steps: Notability notebook ---------------- */

function Notebook({ board }: { board: Board }) {
  const steps = board.items.filter((i): i is Step => i.kind === "step");
  return (
    <div className="notebook">
      {steps.map((s, idx) => (
        <div key={s.id} className={`nstep ${isFresh(s) ? "fresh" : ""}`}>
          <div className="circ">{idx + 1}</div>
          <div>
            <h4>{s.title}</h4>
            {s.math && <div className="math">{s.math}</div>}
            {s.explanation && <p>{s.explanation}</p>}
          </div>
        </div>
      ))}
      {board.answer && (
        <div className="answerline">
          <small>Answer</small>
          <span className="hl">{board.answer}</span>
        </div>
      )}
    </div>
  );
}
