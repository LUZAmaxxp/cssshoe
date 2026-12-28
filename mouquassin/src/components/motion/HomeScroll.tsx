"use client";

import React, { useEffect, useRef } from "react";
import "./home-scroll.css";

/*
  lyzane-scroll.json v2 engine.
  One playhead, one rAF loop. All visuals derived from playhead.
*/

type EaseName = "linear" | "move" | "out";
type TrackProp = "opacity" | "y" | "x" | "clipRect" | "clipShape" | "clipRight" | "draw";
type TrackTarget = "from" | "to" | "from.a" | "from.b" | "shade" | "thread" | "to"; // includes selectors

interface Track {
  beat: "clear" | "move" | "arrive";
  target: string; // 'from' 'to' 'from.a' 'from.b' 'shade' 'thread'
  select?: string;
  prop: TrackProp | "opacity" | "y" | "x" | "clipRect" | "clipShape" | "clipRight" | "draw";
  at: [number, number];
  from: number;
  to: number;
  ease: EaseName;
  curve?: "exponential";
}

interface ThreadSpec {
  kind: "edge" | "rect" | "shape" | "line";
  on?: "to" | "from";
  side?: "top" | "right" | "bottom" | "left";
  inset?: number;
  color?: string;
  grow?: number;
  at?: number;
}

interface TransitionSpec {
  id: string;
  from: string;
  to: string;
  over: "from" | "to";
  move: string;
  rect?: string;
  shape?: string;
  split?: number;
  thread?: ThreadSpec;
  tracks: Track[];
  length: number;
  phone?: any;
}

interface ChapterSpec {
  id: string;
  start: number;
  end: number;
}

interface TimelineEntry {
  type: "chapter" | "transition";
  id: string;
  start: number;
  end: number;
}

const EASES: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  move: (t) => {
    // cubic-bezier(0.45,0,0.55,1)
    return cubic(0.45, 0, 0.55, 1, t);
  },
  out: (t) => {
    // cubic-bezier(0.22,1,0.36,1)
    return cubic(0.22, 1, 0.36, 1, t);
  },
};

function cubic(p1x: number, p1y: number, p2x: number, p2y: number, x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // find t for x
  let t = x;
  for (let i = 0; i < 5; i++) {
    const xEst = bez(t, 0, p1x, p2x, 1) - x;
    const dx = dBez(t, 0, p1x, p2x, 1);
    if (Math.abs(dx) < 1e-5) break;
    t -= xEst / dx;
    t = Math.max(0, Math.min(1, t));
  }
  return bez(t, 0, p1y, p2y, 1);
}
function bez(t: number, p0: number, p1: number, p2: number, p3: number) {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}
function dBez(t: number, p0: number, p1: number, p2: number, p3: number) {
  const mt = 1 - t;
  return 3 * mt * mt * (p1 - p0) + 6 * mt * t * (p2 - p1) + 3 * t * t * (p3 - p2);
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const TIMELINE: TimelineEntry[] = [
  { type: "chapter", id: "hero", start: 0, end: 1.2 },
  { type: "transition", id: "hero-arrivals", start: 1.2, end: 2.7 },
  { type: "chapter", id: "arrivals", start: 2.7, end: 3.6 },
  { type: "transition", id: "arrivals-parts", start: 3.6, end: 5.1 },
  { type: "chapter", id: "parts", start: 5.1, end: 9.3 },
  { type: "transition", id: "parts-made", start: 9.3, end: 10.8 },
  { type: "chapter", id: "made", start: 10.8, end: 11.7 },
  { type: "transition", id: "made-categories", start: 11.7, end: 13.2 },
  { type: "chapter", id: "categories", start: 13.2, end: 14.1 },
  { type: "transition", id: "categories-craft", start: 14.1, end: 15.6 },
  { type: "chapter", id: "craft", start: 15.6, end: 16.5 },
];
const TOTAL_SCREENS = 16.5;

const TRANSITIONS: TransitionSpec[] = [
  {
    id: "hero-arrivals",
    from: "hero",
    to: "arrivals",
    over: "to",
    move: "rise",
    thread: { kind: "edge", on: "to", side: "top", inset: 14, color: "#7d6238" },
    length: 1.5,
    tracks: [
      { beat:"clear", target:"from", select:".lzh-cta", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"move", target:"shade", prop:"opacity", at:[0.2,0.8], from:0, to:0.5, ease:"move" },
      { beat:"move", target:"to", prop:"y", at:[0.2,0.8], from:100, to:0, ease:"move" },
      { beat:"arrive", target:"to", select:".lza-top", prop:"opacity", at:[0.8,1], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lza-top", prop:"y", at:[0.8,1], from:2, to:0, ease:"out" },
    ],
  },
  {
    id: "arrivals-parts",
    from: "arrivals",
    to: "parts",
    over: "to",
    move: "frame",
    rect: ".lza-t:first-child",
    thread: { kind: "rect", inset: 14, color: "#7d6238" },
    length: 1.5,
    tracks: [
      { beat:"clear", target:"from", select:".lza-top", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"clear", target:"from", select:".lza-t:not(:first-child)", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"clear", target:"from", select:".lza-t:first-child > *", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"clear", target:"to", prop:"opacity", at:[0.1,0.2], from:0, to:1, ease:"linear" },
      { beat:"move", target:"to", prop:"clipRect", at:[0.2,0.8], from:0, to:1, ease:"move" },
      { beat:"move", target:"to", select:".lzp-frame", prop:"opacity", at:[0.55,0.8], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lzp-text", prop:"opacity", at:[0.8,1], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lzp-text", prop:"y", at:[0.8,1], from:2, to:0, ease:"out" },
    ],
  },
  {
    id: "parts-made",
    from: "parts",
    to: "made",
    over: "to",
    move: "sole",
    shape: "sole",
    thread: { kind:"shape", grow:1.06, color:"#7d6238" },
    length: 1.5,
    tracks: [
      { beat:"clear", target:"from", select:".lzp-text", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"clear", target:"from", select:".lzp-frame", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"move", target:"to", prop:"clipShape", at:[0.2,0.8], from:0.012, to:1, ease:"move", curve:"exponential" },
      { beat:"move", target:"to", select:".lzl-box", prop:"opacity", at:[0.55,0.8], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lzl-in", prop:"opacity", at:[0.8,1], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lzl-in", prop:"y", at:[0.8,1], from:2, to:0, ease:"out" },
    ],
  },
  {
    id: "made-categories",
    from: "made",
    to: "categories",
    over: "from",
    move: "seam",
    split: 53.85,
    thread: { kind:"line", at:53.85, color:"#c9a876" },
    length: 1.5,
    tracks: [
      { beat:"clear", target:"from", select:".lzl-in", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"clear", target:"from", select:".lzl-box", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"clear", target:"thread", prop:"draw", at:[0,0.2], from:0, to:1, ease:"move" },
      { beat:"move", target:"thread", prop:"opacity", at:[0.2,0.28], from:1, to:0, ease:"linear" },
      { beat:"move", target:"from.a", prop:"x", at:[0.2,0.8], from:0, to:-54.5, ease:"move" },
      { beat:"move", target:"from.b", prop:"x", at:[0.2,0.8], from:0, to:47, ease:"move" },
      { beat:"arrive", target:"to", select:".lzc-list h2, .lzc-list a > span, .lzc-list a[data-on=true] svg", prop:"opacity", at:[0.8,1], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lzc-list h2, .lzc-list a > span, .lzc-list a[data-on=true] svg", prop:"y", at:[0.8,1], from:2, to:0, ease:"out" },
    ],
  },
  {
    id: "categories-craft",
    from: "categories",
    to: "craft",
    over: "to",
    move: "draw across",
    thread: { kind:"edge", on:"to", side:"right", inset:14, color:"#c9a876" },
    length: 1.5,
    tracks: [
      { beat:"clear", target:"from", select:".lzc-list h2, .lzc-list a > span, .lzc-list a[data-on=true] svg", prop:"opacity", at:[0,0.2], from:1, to:0, ease:"linear" },
      { beat:"move", target:"to", prop:"clipRight", at:[0.2,0.8], from:100, to:0, ease:"move" },
      { beat:"arrive", target:"to", select:".lzf-t", prop:"opacity", at:[0.8,1], from:0, to:1, ease:"linear" },
      { beat:"arrive", target:"to", select:".lzf-t", prop:"y", at:[0.8,1], from:2, to:0, ease:"out" },
    ],
  },
];

const T_BY_ID = new Map(TRANSITIONS.map((t) => [t.id, t]));

function valueOf(track: Track, t: number) {
  const [a, b] = track.at;
  if (t <= a) return track.from;
  if (t >= b) return track.to;
  const p = (t - a) / (b - a);
  const e = EASES[track.ease](clamp(p, 0, 1));
  if (track.curve === "exponential") {
    const from = track.from;
    const to = track.to;
    if (from === 0) return lerp(from, to, e);
    // value = from * (to/from)^e
    return from * Math.pow(to / from, e);
  }
  return lerp(track.from, track.to, e);
}

function findEntry(playhead: number): { entry: TimelineEntry; t: number } {
  for (const e of TIMELINE) {
    if (playhead >= e.start && playhead <= e.end) {
      const t = e.end === e.start ? 1 : clamp((playhead - e.start) / (e.end - e.start), 0, 1);
      return { entry: e, t };
    }
  }
  const last = TIMELINE[TIMELINE.length - 1];
  return { entry: last, t: 1 };
}

type SectionEls = {
  id: string;
  el: HTMLElement;
};

function qAll(root: HTMLElement, sel: string): HTMLElement[] {
  try { return Array.from(root.querySelectorAll<HTMLElement>(sel)); } catch { return []; }
}

function setVis(el: HTMLElement, on: boolean) {
  el.style.visibility = on ? "visible" : "hidden";
  el.style.pointerEvents = on ? "auto" : "none";
  (el as any).inert = !on;
  if (!on) el.setAttribute("aria-hidden", "true");
  else el.removeAttribute("aria-hidden");
}

function markAnim(el: HTMLElement) {
  if (!el.dataset.hsAnim) el.dataset.hsAnim = "1";
}
function clearInline(el: HTMLElement) {
  el.style.opacity = "";
  el.style.transform = "";
  el.style.clipPath = "";
  el.style.willChange = "";
  el.style.zIndex = "";
  if (el.dataset.hsAnim) delete el.dataset.hsAnim;
}
function clearTree(root: HTMLElement) {
  clearInline(root);
  root.querySelectorAll<HTMLElement>("[data-hs-anim]").forEach((n) => {
    n.style.opacity = "";
    n.style.transform = "";
    n.style.clipPath = "";
    n.style.willChange = "";
    delete n.dataset.hsAnim;
  });
}

function solePath(scale: number, cx: number, cy: number, rotateDeg: number) {
  // path in normalized coords, centered at (0,-0.2), inner 0.5, rotate 24deg
  // M0 -1.25C.45 -1.25 .62 -.7 .6 -.15C.58 .35 .38 .6 .36 1C.34 1.4 .42 1.6 .38 1.95C.34 2.3 -.3 2.3 -.36 1.95C-.42 1.55 -.36 1.35 -.42 .95C-.48 .5 -.68 .25 -.66 -.25C-.62 -.85 -.4 -1.25 0 -1.25Z
  const pts: Array<[number, number]> = [
    [0,-1.25],
    [0.45,-1.25],[0.62,-0.7],[0.6,-0.15],
    [0.58,0.35],[0.38,0.6],[0.36,1],
    [0.34,1.4],[0.42,1.6],[0.38,1.95],
    [0.34,2.3],[-0.3,2.3],[-0.36,1.95],
    [-0.42,1.55],[-0.36,1.35],[-0.42,0.95],
    [-0.48,0.5],[-0.68,0.25],[-0.66,-0.25],
    [-0.62,-0.85],[-0.4,-1.25],[0,-1.25],
  ];
  const rad = (rotateDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const map = ([x,y]:[number,number]) => {
    const dx = (x - 0) * scale;
    const dy = (y - (-0.2)) * scale; // center at 0,-0.2
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return [cx + rx, cy + ry] as [number,number];
  };
  const m = map(pts[0]);
  let d = `M ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  let i = 1;
  while (i < pts.length) {
    const c1 = map(pts[i++]);
    const c2 = map(pts[i++]);
    const c3 = map(pts[i++]);
    d += ` C ${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${c3[0].toFixed(2)} ${c3[1].toFixed(2)}`;
  }
  d += " Z";
  return d;
}

export default function HomeScroll({ children }: { children: React.ReactNode }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const track = trackRef.current!;
    const stage = stageRef.current!;
    if (!track || !stage) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 560px)").matches;
    if (reduce || small) {
      // no stage, no clock: show all
      track.style.height = "auto";
      stage.style.position = "relative";
      stage.style.height = "auto";
      stage.style.overflow = "visible";
      const secs = Array.from(stage.querySelectorAll<HTMLElement>("[data-hs-section]"));
      secs.forEach((s) => { s.style.position = "relative"; s.style.visibility = "visible"; s.style.pointerEvents = "auto"; s.style.height = "auto"; });
      return;
    }

    const secs: SectionEls[] = Array.from(stage.querySelectorAll<HTMLElement>("[data-hs-section]")).map((el) => ({
      id: el.dataset.hsSection || "",
      el,
    }));
    const byId = new Map(secs.map((s) => [s.id, s.el]));

    // helpers for split
    let splitClone: HTMLElement | null = null;
    let splitFor: string | null = null;
    function ensureSplit(fromEl: HTMLElement, splitPct: number) {
      if (splitClone && splitFor === fromEl.dataset.hsSection) return splitClone;
      removeSplit();
      splitClone = fromEl.cloneNode(true) as HTMLElement;
      splitClone.setAttribute("data-hs-split", "1");
      splitClone.style.position = "absolute";
      splitClone.style.inset = "0";
      splitClone.style.pointerEvents = "none";
      splitClone.setAttribute("aria-hidden", "true");
      (splitClone as any).inert = true;
      // remove ids
      splitClone.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));
      fromEl.parentElement?.appendChild(splitClone);
      splitFor = fromEl.dataset.hsSection || null;
      return splitClone;
    }
    function removeSplit() {
      if (splitClone) { splitClone.remove(); splitClone = null; splitFor = null; }
    }

    // thread element
    let threadEl: HTMLElement | null = null;
    let threadPath: SVGPathElement | null = null;
    let threadMode: string | null = null;
    function removeThread() {
      if (threadEl) { threadEl.remove(); threadEl = null; threadPath = null; threadMode = null; }
    }
    function ensureThread(kind: string) {
      if (threadEl && threadMode === kind) return threadEl;
      removeThread();
      threadMode = kind;
      if (kind === "shape") {
        const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
        svg.setAttribute("class","hs-thread");
        svg.style.position="absolute"; svg.style.inset="0"; svg.style.width="100%"; svg.style.height="100%"; svg.style.overflow="visible";
        const p = document.createElementNS("http://www.w3.org/2000/svg","path");
        p.setAttribute("fill","none");
        p.setAttribute("stroke","#7d6238");
        p.setAttribute("stroke-width","2.5");
        p.setAttribute("stroke-dasharray","14 9");
        p.setAttribute("stroke-linecap","square");
        svg.appendChild(p);
        stage.appendChild(svg);
        threadEl = svg as any;
        threadPath = p;
        return threadEl;
      }
      const d = document.createElement("div");
      d.className = "hs-thread";
      d.style.border = "0";
      d.style.borderTop = "2.5px dashed #7d6238"; // default
      stage.appendChild(d);
      threadEl = d;
      return d;
    }

    // shade
    let shadeEl: HTMLElement | null = null;
    function ensureShade() {
      if (shadeEl) return shadeEl;
      shadeEl = document.createElement("div");
      shadeEl.className = "hs-shade";
      stage.appendChild(shadeEl);
      return shadeEl;
    }
    function removeShade() { if (shadeEl) { shadeEl.remove(); shadeEl = null; } }

    function resetSection(id: string) {
      const el = byId.get(id);
      if (!el) return;
      clearTree(el);
    }

    function resetAll() {
      secs.forEach(s => { resetSection(s.id); setVis(s.el, false); s.el.style.zIndex=""; });
      removeSplit(); removeThread(); removeShade();
    }

    function setOnly(ids: string[]) {
      const set = new Set(ids);
      secs.forEach(s => setVis(s.el, set.has(s.id)));
    }

    function getRectInStage(el: HTMLElement) {
      const sr = stage.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { left: r.left - sr.left, top: r.top - sr.top, width: r.width, height: r.height, sr };
    }

    // clipRect helper
    function applyClipRect(toEl: HTMLElement, rectSel: string, p: number) {
      // p 0 = rect of element, 1 = whole stage
      markAnim(toEl);
      const target = rectSel ? toEl.ownerDocument.querySelector<HTMLElement>(rectSel) : null;
      const sr = stage.getBoundingClientRect();
      const rr = target ? target.getBoundingClientRect() : toEl.getBoundingClientRect();
      const left = rr.left - sr.left;
      const top = rr.top - sr.top;
      const right = sr.width - (left + rr.width);
      const bottom = sr.height - (top + rr.height);
      // at p=0 -> inset to rect; p=1 -> inset 0
      const insetTop = lerp(top, 0, p);
      const insetRight = lerp(right, 0, p);
      const insetBottom = lerp(bottom, 0, p);
      const insetLeft = lerp(left, 0, p);
      toEl.style.clipPath = `inset(${insetTop}px ${insetRight}px ${insetBottom}px ${insetLeft}px round 0px)`;
    }

    function applyClipShape(toEl: HTMLElement, value: number) {
      markAnim(toEl);
      if (value >= 1) { toEl.style.clipPath = "none"; return; }
      if (value <= 0.0001) { toEl.style.clipPath = "inset(50% 50% 50% 50%)"; return; }
      const sr = stage.getBoundingClientRect();
      const cx = sr.width * 0.5;
      const cy = sr.height * 0.5;
      // sizePx = value * (half of stage diagonal) / inner
      const halfDiag = Math.sqrt(sr.width*sr.width + sr.height*sr.height) / 2;
      const inner = 0.5;
      const scale = value * (halfDiag / inner);
      toEl.style.clipPath = `path('${solePath(scale, cx, cy, 24)}')`;
    }

    function applySplit(fromEl: HTMLElement, splitPct: number, xA: number, xB: number) {
      const clone = ensureSplit(fromEl, splitPct);
      markAnim(fromEl); markAnim(clone);
      fromEl.style.clipPath = `inset(0 ${100 - splitPct}% 0 0)`;
      clone.style.clipPath = `inset(0 0 0 ${splitPct}%)`;
      fromEl.style.transform = `translate3d(${xA}%,0,0)`;
      clone.style.transform = `translate3d(${xB}%,0,0)`;
      setVis(clone, true);
      clone.style.zIndex = fromEl.style.zIndex;
    }

    function renderThread(spec: ThreadSpec, tr: TransitionSpec, t: number, drawVal: number, opacityVal: number, fromEl: HTMLElement, toEl: HTMLElement) {
      const el = ensureThread(spec.kind);
      if (!el) return;
      el.style.opacity = String(opacityVal);
      const sr = stage.getBoundingClientRect();
      const inset = spec.inset ?? 14;
      if (spec.kind === "line") {
        const at = spec.at ?? 50;
        const x = sr.width * (at / 100);
        (el as HTMLElement).style.left = `${x - 1.25}px`;
        (el as HTMLElement).style.top = "0px";
        (el as HTMLElement).style.width = "2.5px";
        (el as HTMLElement).style.height = `${sr.height}px`;
        (el as HTMLElement).style.borderTop = "0";
        (el as HTMLElement).style.borderLeft = `2.5px dashed ${spec.color || "#c9a876"}`;
        (el as HTMLElement).style.background = "none";
        // draw
        (el as HTMLElement).style.clipPath = `inset(${(1-drawVal)*100}% 0 0 0)`;
      } else if (spec.kind === "edge") {
        const onEl = spec.on === "from" ? fromEl : toEl;
        const r = onEl.getBoundingClientRect();
        const sr2 = stage.getBoundingClientRect();
        const rr = { left: r.left-sr2.left, top:r.top-sr2.top, width:r.width, height:r.height };
        const side = spec.side || "top";
        if (side === "top" || side === "bottom") {
          (el as HTMLElement).style.left = `${rr.left + inset}px`;
          (el as HTMLElement).style.width = `${Math.max(0, rr.width - inset*2)}px`;
          (el as HTMLElement).style.height = "0px";
          (el as HTMLElement).style.top = side === "top" ? `${rr.top + inset}px` : `${rr.top + rr.height - inset}px`;
          (el as HTMLElement).style.borderLeft = "0";
          (el as HTMLElement).style.borderTop = `2.5px dashed ${spec.color || "#7d6238"}`;
        } else {
          // right or left
          (el as HTMLElement).style.top = `${rr.top + inset}px`;
          (el as HTMLElement).style.height = `${Math.max(0, rr.height - inset*2)}px`;
          (el as HTMLElement).style.width = "0px";
          (el as HTMLElement).style.left = side === "left" ? `${rr.left + inset}px` : `${rr.left + rr.width - inset}px`;
          (el as HTMLElement).style.borderTop = "0";
          (el as HTMLElement).style.borderLeft = `2.5px dashed ${spec.color || "#7d6238"}`;
        }
        (el as HTMLElement).style.clipPath = "";
      } else if (spec.kind === "rect") {
        // rect thread: just inside opening frame
        // render as SVG rect
        if (threadPath) {
          // draw rect path around current clipRect
        }
      } else if (spec.kind === "shape") {
        // handled via threadPath
        if (threadPath) {
          threadPath.setAttribute("stroke", spec.color || "#7d6238");
          // shape follows same clipShape as to
          // find clipShape value from tracks
          let v = 0;
          for (const trk of tr.tracks) if (trk.prop === "clipShape") v = valueOf(trk, t);
          // apply with grow
          const grow = spec.grow ?? 1;
          const sr2b = stage.getBoundingClientRect();
          const cx = sr2b.width * 0.5;
          const cy = sr2b.height * 0.5;
          const halfDiag = Math.sqrt(sr2b.width*sr2b.width + sr2b.height*sr2b.height) / 2;
          const inner = 0.5;
          const scale = (v * grow) * (halfDiag / inner);
          threadPath.setAttribute("d", solePath(scale, cx, cy, 24));
          (el as HTMLElement).style.opacity = String(opacityVal);
          (el as HTMLElement).style.clipPath = "";
        }
      }
    }

    function applyTrack(track: Track, t: number, tr: TransitionSpec, fromEl: HTMLElement, toEl: HTMLElement, threadSpec: ThreadSpec | undefined) {
      const v = valueOf(track, t);
      const targetRoot = track.target === "from" || track.target === "from.a" || track.target === "from.b" ? fromEl : toEl;
      const roots = ((): HTMLElement[] => {
        if (track.target === "shade") return [];
        if (track.target === "thread") return [];
        if (track.target === "from.b") return splitClone ? [splitClone] : [];
        if (track.target === "from.a") return [fromEl];
        if (track.target === "from") return [fromEl];
        if (track.target === "to") return [toEl];
        return [targetRoot];
      })();
      if (track.target === "shade") {
        const shade = ensureShade();
        if (track.prop === "opacity") shade.style.opacity = String(v);
        return;
      }
      if (track.target === "thread") {
        // handled in renderTransition pass
        return;
      }
      for (const root of roots) {
        const targets = track.select ? qAll(root, track.select) : [root];
        for (const el of targets) {
          markAnim(el);
          if (track.prop === "opacity") {
            el.style.opacity = String(v);
          } else if (track.prop === "y") {
            // percent of stage height
            el.style.transform = `translate3d(0, ${v}%, 0)`;
            el.style.willChange = "transform, opacity";
          } else if (track.prop === "x") {
            el.style.transform = `translate3d(${v}%, 0, 0)`;
            el.style.willChange = "transform, opacity";
          } else if (track.prop === "clipRect") {
            applyClipRect(el as HTMLElement, tr.rect || "", v);
          } else if (track.prop === "clipShape") {
            applyClipShape(el as HTMLElement, v);
          } else if (track.prop === "clipRight") {
            el.style.clipPath = `inset(0 ${v}% 0 0)`;
          }
        }
      }
    }

    function renderTransition(tr: TransitionSpec, t: number) {
      const fromEl = byId.get(tr.from);
      const toEl = byId.get(tr.to);
      if (!fromEl || !toEl) return;
      setOnly([tr.from, tr.to]);
      // z
      if (tr.over === "to") { fromEl.style.zIndex = "1"; toEl.style.zIndex = "2"; markAnim(fromEl); markAnim(toEl); }
      else { fromEl.style.zIndex = "2"; toEl.style.zIndex = "1"; markAnim(fromEl); markAnim(toEl); }

      // defaults
      // make sure to is visible in move
      if (t < 0.001) {
        // at start
        toEl.style.opacity = tr.tracks.some(trk=>trk.target==="to" && !trk.select && trk.prop==="opacity") ? "" : "1";
      }

      // pre-clean split if not needed
      if (!tr.split) removeSplit();
      // pre-clean shade
      if (!tr.tracks.some(x=>x.target==="shade")) removeShade();

      // apply split base if split exists
      if (tr.split) {
        // compute x for a/b from tracks
        let xa = 0, xb = 0;
        for (const trk of tr.tracks) {
          if (trk.target === "from.a" && trk.prop === "x") xa = valueOf(trk, t);
          if (trk.target === "from.b" && trk.prop === "x") xb = valueOf(trk, t);
        }
        applySplit(fromEl, tr.split, xa, xb);
      }

      for (const track of tr.tracks) {
        // skip split x tracks handled above (but still safe)
        if (tr.split && (track.target === "from.a" || track.target === "from.b") && track.prop === "x") continue;
        applyTrack(track, t, tr, fromEl, toEl, tr.thread);
      }

      // thread
      if (tr.thread) {
        let drawVal = 1;
        let opVal = 1;
        let hasDraw = false, hasOp = false;
        for (const trk of tr.tracks) {
          if (trk.target === "thread" && trk.prop === "draw") { drawVal = valueOf(trk, t); hasDraw = true; }
          if (trk.target === "thread" && trk.prop === "opacity") { opVal = valueOf(trk, t); hasOp = true; }
        }
        // for edge/shape kinds without explicit track, keep visible during move
        if (!hasDraw) drawVal = 1;
        if (!hasOp) opVal = 1;
        if (tr.thread.kind === "edge" || tr.thread.kind === "shape") {
          // visible during move; fade with opacity tracks if any
          opVal = hasOp ? opVal : (t >= 0.2 && t <= 1 ? 1 : 0);
        }
        renderThread(tr.thread, tr, t, drawVal, opVal, fromEl, toEl);
      } else {
        removeThread();
      }
    }

    function renderChapter(ch: {id:string,start:number,end:number}) {
      removeSplit(); removeThread(); removeShade();
      setOnly([ch.id]);
      const el = byId.get(ch.id);
      if (el) { el.style.zIndex = "2"; }
      // chapter-specific hooks
      const p = clamp((playhead - ch.start) / Math.max(0.0001, ch.end - ch.start), 0, 1);
      if (ch.id === "hero") {
        const local = p;
        const turnP = clamp((local - 0.1) / (0.8 - 0.1), 0, 1);
        const lamp = (el as any)?.__hsLamp;
        if (lamp && typeof lamp.setP === "function") {
          lamp.setP(turnP);
        } else {
          // fallback: basic transform
          const img = el?.querySelector<HTMLElement>("[data-shot]");
          if (img) { markAnim(img); img.style.transform = `translate3d(0, ${60 * turnP}%, 0)`; }
          const word = el?.querySelector<HTMLElement>("[data-word]");
          if (word) { markAnim(word); const wop = clamp(1 - (turnP / 0.12), 0, 1); word.style.opacity = String(wop); }
        }
      }
      if (ch.id === "parts") {
        const local = p;
        // spec: at [0.04,0.96]
        const apartP = clamp((local - 0.04) / (0.96 - 0.04), 0, 1);
        const apart = (el as any)?.__hsApart;
        if (apart && typeof apart.setP === "function") {
          apart.setP(apartP);
        }
      }
    }

    // CLOCK
    let playhead = 0;
    let target = 0;
    let raf = 0;
    let lastTs = 0;
    let settleTimer: number | null = null;
    let settling = false;
    let settleFrom = 0;
    let settleTo = 0;
    let settleStart = 0;

    function currentEntry(ph: number) { return findEntry(ph); }


    let lastEntryKey = "";
    function renderAt(ph: number) {
      const { entry, t } = currentEntry(ph);
      const key = entry.type + ":" + entry.id;
      if (key !== lastEntryKey) {
        resetAll();
        lastEntryKey = key;
      } else {
        // light cleanup: for transitions we still need to update; remove stale thread/split/shade if not used
        // but don't wipe chapter engine styles every frame
      }
      if (entry.type === "transition") {
        // clear previous frame's dynamic styles for the two involved sections
        const tr = T_BY_ID.get(entry.id);
        if (tr) {
          const fromEl = byId.get(tr.from);
          const toEl = byId.get(tr.to);
          [fromEl,toEl].forEach((el)=>{ if(!el) return; clearTree(el); });
          if (!tr.split) removeSplit();
          if (!tr.tracks.some(x=>x.target==="shade")) removeShade();
          if (!tr.thread) removeThread();
          renderTransition(tr, t);
        }
      } else {
        renderChapter({id: entry.id, start: entry.start, end: entry.end});
      }

    }

    function stopSettle() { settling = false; }

    function maybeSettle() {
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (pointerDown) return;
        const { entry, t } = currentEntry(playhead);
        if (entry.type !== "transition") return;
        if (Math.abs(target - playhead) > 0.0005) return;
        settling = true;
        settleFrom = playhead;
        settleTo = t >= 0.5 ? entry.end : entry.start;
        settleStart = performance.now();
        requestTick();
      }, 180);
    }

    let pointerDown = false;

    function computeTarget() {
      const rect = track.getBoundingClientRect();
      const st = window.scrollY;
      const top = rect.top + st;
      const stageH = stage.getBoundingClientRect().height || window.innerHeight;
      const raw = (st - top) / stageH;
      return clamp(raw, 0, TOTAL_SCREENS);
    }

    function requestTick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function tick(ts: number) {
      raf = 0;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (settling) {
        const dur = 0.9;
        const p = clamp((performance.now() - settleStart) / (dur * 1000), 0, 1);
        const e = EASES.move(p);
        playhead = lerp(settleFrom, settleTo, e);
        target = playhead;
        // sync scroll to playhead
        const rect = track.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const stageH = stage.getBoundingClientRect().height || window.innerHeight;
        const desired = top + playhead * stageH;
        window.scrollTo(0, desired);
        renderAt(playhead);
        if (p < 1) { requestTick(); return; }
        settling = false;
        lastTs = 0;
        return;
      }

      target = computeTarget();
      const { entry } = currentEntry(playhead);
      const maxSpeed = entry.type === "transition" ? 1.0 : 2.0;
      const diff = target - playhead;
      const step = diff * (1 - Math.exp(-dt / 0.16));
      const limit = maxSpeed * dt;
      const clamped = clamp(step, -limit, limit);
      playhead += clamped;
      if (Math.abs(target - playhead) < 0.0005) {
        playhead = target;
      }
      renderAt(playhead);

      if (Math.abs(target - playhead) >= 0.0005) {
        requestTick();
      } else {
        lastTs = 0;
        maybeSettle();
      }
    }

    function onScroll() {
      if (settling) { /* settle scroll sync will call render */ }
      target = computeTarget();
      requestTick();
      if (!settling) maybeSettle();
    }
    function onWheel() { stopSettle(); }
    function onTouchStart() { pointerDown = true; stopSettle(); }
    function onTouchEnd() { pointerDown = false; maybeSettle(); }
    function onKey() { stopSettle(); }
    function onPointerDown() { pointerDown = true; stopSettle(); }
    function onPointerUp() { pointerDown = false; maybeSettle(); }
    function onResize() {
      // keep same entry and t -> recompute scroll position
      // simple: just re-render on next scroll
      requestTick();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("resize", onResize);

    // initial
    target = computeTarget();
    playhead = target; // jump on load/reload
    renderAt(playhead);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
      if (settleTimer) window.clearTimeout(settleTimer);
      removeSplit(); removeThread(); removeShade();
    };
  }, []);

  return (
    <div data-scroll-track ref={trackRef}>
      <div data-scroll-stage ref={stageRef}>
        {children}
      </div>
    </div>
  );
}
