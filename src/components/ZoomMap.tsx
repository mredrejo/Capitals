import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Maximize2, Minimize2, Minus, Plus, RotateCcw } from "lucide-react";
import type { GeoSource, MapItem } from "./mapSources";

type Transform = { k: number; x: number; y: number };
const IDENTITY: Transform = { k: 1, x: 0, y: 0 };
const MAX_ZOOM = 24;
const DOT_R = 5;        // dot radius in screen pixels (stays the same at any zoom)
const HIT_R = 16;       // how close (screen pixels) a tap must be to count as tapping a dot
const TAP_SLOP = 8;     // finger movement (px) allowed before a tap becomes a drag

const FILL = { land: "#e2e8f0", active: "#d1fae5", target: "#34d399", wrong: "#fda4af", highlight: "#fbbf24" };

interface Props {
  source: GeoSource;
  items: MapItem[];
  targetId: string;
  feedback: { correct: boolean; chosenId?: string } | null;
  onPick?: (id: string) => void;
  /** false = the map only shows things (answers are given with buttons). */
  interactive?: boolean;
  showDots?: boolean;
  /** Shape names painted in amber (e.g. the province the question is about). */
  highlight?: string[];
  hint?: string;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  /** Shown on top of the map in fullscreen (the question). */
  overlayTop?: ReactNode;
  /** Shown at the bottom of the map in fullscreen (the feedback + Next button). */
  overlayBottom?: ReactNode;
}

export default function ZoomMap({
  source, items, targetId, feedback, onPick, interactive = true, showDots = true, highlight,
  hint, fullscreen, onToggleFullscreen, overlayTop, overlayBottom,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [data, setData] = useState<{ key: string; value: any } | null>(null);
  const [t, setT] = useState<Transform>(IDENTITY);
  const tRef = useRef(t);
  tRef.current = t;
  const anim = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    source.load().then(value => { if (alive) setData({ key: source.key, value }); });
    return () => { alive = false; };
  }, [source]);

  // Track the container size so the map always fills it (portrait phone, landscape, fullscreen…)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { w, h } = size;

  // ───────── geometry ─────────
  const itemsKey = source.key + "|" + items.map(i => i.id).join("|");
  const built = useMemo(() => {
    if (!w || !h || !data || data.key !== source.key) return null;
    return source.build(data.value, w, h, items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, data, itemsKey]);

  /** shape name → item id */
  const shapeOwner = useMemo(() => {
    const m = new Map<string, string>();
    items.forEach(i => i.shapes.forEach(s => m.set(s, i.id)));
    return m;
  }, [itemsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const dots = useMemo(() => {
    if (!built || !showDots) return [];
    return items.flatMap(i => (i.points || []).map((p, n) => {
      const [x, y] = built.project(p);
      return { id: i.id, key: i.id + n, x, y, dx: i.offset?.[0] ?? 0, dy: i.offset?.[1] ?? 0 };
    }));
  }, [built, showDots, itemsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Where an item "is" on screen (its dots, or the middle of its shapes). */
  const anchors = useCallback((id: string): [number, number][] => {
    if (!built) return [];
    const ds = dots.filter(d => d.id === id).map(d => [d.x, d.y] as [number, number]);
    if (ds.length) return ds;
    const item = items.find(i => i.id === id);
    const cs = (item?.shapes || []).map(s => built.centroid(s)).filter(Boolean) as [number, number][];
    if (!cs.length) return [];
    return [[cs.reduce((a, c) => a + c[0], 0) / cs.length, cs.reduce((a, c) => a + c[1], 0) / cs.length]];
  }, [built, dots, items]);

  // ───────── transform helpers ─────────
  const clamp = useCallback((n: Transform): Transform => {
    const k = Math.min(MAX_ZOOM, Math.max(1, n.k));
    return {
      k,
      x: Math.min(0, Math.max(w - w * k, n.x)),
      y: Math.min(0, Math.max(h - h * k, n.y)),
    };
  }, [w, h]);

  const stopAnim = () => { if (anim.current) cancelAnimationFrame(anim.current); anim.current = null; };

  const animateTo = useCallback((goal: Transform, ms = 550) => {
    stopAnim();
    const from = tRef.current, to = clamp(goal), start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms), e = 1 - Math.pow(1 - p, 3);
      const k = from.k * Math.pow(to.k / from.k, e); // geometric zoom feels even
      setT({ k, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
      anim.current = p < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  }, [clamp]);

  const zoomAround = useCallback((factor: number, px: number, py: number, animated = false) => {
    const cur = tRef.current;
    const k = Math.min(MAX_ZOOM, Math.max(1, cur.k * factor));
    const next = { k, x: px - ((px - cur.x) / cur.k) * k, y: py - ((py - cur.y) / cur.k) * k };
    if (animated) animateTo(next, 300); else setT(clamp(next));
  }, [animateTo, clamp]);

  // Re-fit when the container size or the set of places changes
  useEffect(() => { stopAnim(); setT(IDENTITY); }, [w, h, itemsKey]);

  // New question → zoom back out to the whole map
  useEffect(() => { if (tRef.current.k > 1) animateTo(IDENTITY, 450); }, [targetId]); // eslint-disable-line react-hooks/exhaustive-deps

  // After answering → fly to the right answer (and the wrong pick, if any)
  useEffect(() => {
    if (!feedback || !built) return;
    const ps = [...anchors(targetId), ...(!feedback.correct && feedback.chosenId ? anchors(feedback.chosenId) : [])];
    if (!ps.length) return;
    const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
    let k = Math.min(w * 0.55 / (spanX || 1), h * 0.55 / (spanY || 1), 6);
    if (spanX < 1 && spanY < 1) k = Math.max(tRef.current.k, 3);
    animateTo({ k, x: w / 2 - cx * k, y: h / 2 - cy * k }, 700);
  }, [feedback]); // eslint-disable-line react-hooks/exhaustive-deps

  // ───────── gestures: drag to pan, pinch / wheel to zoom, tap to answer ─────────
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, startX: 0, startY: 0, multi: false });

  const local = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const handleTap = (e: PointerEvent) => {
    if (feedback || !interactive || !onPick) return;
    const p = local(e), cur = tRef.current;
    // 1) nearest dot within reach
    let best: string | null = null, bestD = HIT_R;
    for (const d of dots) {
      const sx = d.x * cur.k + cur.x + d.dx, sy = d.y * cur.k + cur.y + d.dy;
      const dist = Math.hypot(sx - p.x, sy - p.y);
      if (dist < bestD) { bestD = dist; best = d.id; }
    }
    if (best) return onPick(best);
    // 2) otherwise, the shape that was tapped
    const name = (e.target as Element)?.closest?.("[data-shape]")?.getAttribute("data-shape");
    const id = name ? shapeOwner.get(name) : undefined;
    if (id) onPick(id);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    stopAnim();
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 1) gesture.current = { moved: false, startX: e.clientX, startY: e.clientY, multi: false };
    else gesture.current.multi = true;
  };

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const ps = pointers.current;
      if (!ps.has(e.pointerId)) return;
      const prev = [...ps.values()];
      const prevMine = ps.get(e.pointerId)!;
      const now = local(e);
      ps.set(e.pointerId, now);
      const g = gesture.current;
      if (!g.moved && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > TAP_SLOP) g.moved = true;
      if (!g.moved && !g.multi) return;
      const cur = tRef.current;
      if (ps.size === 1) {
        setT(clamp({ k: cur.k, x: cur.x + now.x - prevMine.x, y: cur.y + now.y - prevMine.y }));
      } else if (ps.size >= 2) {
        const [a0, b0] = prev, [a1, b1] = [...ps.values()];
        const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y) || 1, d1 = Math.hypot(a1.x - b1.x, a1.y - b1.y);
        const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }, m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
        const k = Math.min(MAX_ZOOM, Math.max(1, cur.k * d1 / d0));
        const cx = (m0.x - cur.x) / cur.k, cy = (m0.y - cur.y) / cur.k;
        setT(clamp({ k, x: m1.x - cx * k, y: m1.y - cy * k }));
      }
    };
    const up = (e: PointerEvent) => {
      const ps = pointers.current;
      if (!ps.has(e.pointerId)) return;
      ps.delete(e.pointerId);
      const g = gesture.current;
      if (e.type === "pointerup" && ps.size === 0 && !g.moved && !g.multi) handleTap(e);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  });

  // Mouse wheel / trackpad zoom (needs a non-passive listener to stop page scrolling)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnim();
      const p = local(e);
      zoomAround(Math.exp(-e.deltaY * 0.0025), p.x, p.y);
    };
    svg.addEventListener("wheel", wheel, { passive: false });
    return () => svg.removeEventListener("wheel", wheel);
  }, [zoomAround]);

  // Fullscreen: lock page scroll and allow Esc to close
  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onToggleFullscreen(); };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", key); };
  }, [fullscreen, onToggleFullscreen]);

  // ───────── drawing ─────────
  const chosenId = feedback && !feedback.correct ? feedback.chosenId : undefined;
  const hl = useMemo(() => new Set(highlight || []), [highlight]);
  const land = useMemo(() => {
    if (!built) return null;
    return built.shapes.map(s => {
      const owner = shapeOwner.get(s.name);
      let fill = owner ? FILL.active : FILL.land;
      if (feedback && owner === targetId) fill = FILL.target;
      else if (chosenId && owner === chosenId) fill = FILL.wrong;
      else if (hl.has(s.name)) fill = FILL.highlight;
      return <path key={s.name} d={s.d} data-shape={owner ? s.name : undefined} fill={fill}
        stroke={owner ? built.shapeStroke ?? "#94a3b8" : "#ffffff"} strokeWidth={owner ? built.shapeStrokeWidth ?? 0.7 : 0.7}
        vectorEffect="non-scaling-stroke" strokeLinejoin="round" />;
    });
  }, [built, shapeOwner, feedback, targetId, chosenId, hl]);

  const underlays = useMemo(() => built?.underlays?.map((o, i) =>
    <path key={i} d={o.d} fill={o.fill ?? "none"} stroke={o.stroke} strokeWidth={o.width} strokeDasharray={o.dash}
      vectorEffect="non-scaling-stroke" style={{ pointerEvents: "none" }} />), [built]);

  const overlays = useMemo(() => built?.overlays?.map((o, i) =>
    <path key={i} d={o.d} fill="none" stroke={o.stroke} strokeWidth={o.width} strokeDasharray={o.dash}
      vectorEffect="non-scaling-stroke" strokeLinejoin="round" style={{ pointerEvents: "none" }} />), [built]);

  const k = t.k;
  const labelFor = (id: string, color: string) => {
    const a = anchors(id)[0];
    const item = items.find(i => i.id === id);
    if (!a || !item) return null;
    const d = dots.find(x => x.id === id);
    const ox = d ? d.dx : 0, oy = d ? d.dy : 0;
    return <text key={id} x={a[0] + (ox + 10) / k} y={a[1] + (oy + 4) / k} fontSize={13 / k} fontWeight={800} fill={color}
      stroke="white" strokeWidth={3 / k} paintOrder="stroke" style={{ pointerEvents: "none" }}>{item.label}</text>;
  };

  const btn = "grid h-11 w-11 place-items-center rounded-xl bg-white/95 text-slate-700 shadow-md ring-1 ring-slate-200 active:scale-95";

  return (
    <div className={fullscreen
      ? "fixed inset-0 z-50 bg-sky-100"
      : `relative mt-6 -mx-5 overflow-hidden border-y border-blue-200 bg-sky-100 sm:mx-0 sm:rounded-3xl sm:border ${interactive ? "h-[62vh] min-h-[320px] sm:h-auto sm:aspect-[4/3]" : "h-[38vh] min-h-[240px] sm:h-auto sm:aspect-[16/9]"}`}>
      <div ref={wrapRef} className="absolute inset-0">
        <svg ref={svgRef} width={w} height={h} className="block select-none" style={{ touchAction: "none", cursor: "grab" }}
          onPointerDown={onPointerDown} onContextMenu={e => e.preventDefault()}>
          <g transform={`translate(${t.x},${t.y}) scale(${k})`}>
            {underlays}
            {land}
            {overlays}
            {dots.map(d => {
              const isTarget = feedback && d.id === targetId;
              const isWrong = chosenId && d.id === chosenId;
              const r = (isTarget || isWrong ? DOT_R * 1.6 : DOT_R) / k;
              const cx = d.x + d.dx / k, cy = d.y + d.dy / k;
              return <g key={d.key} style={{ pointerEvents: "none" }}>
                {(d.dx || d.dy) ? <line x1={d.x} y1={d.y} x2={cx} y2={cy} stroke="#2563eb" strokeWidth={1.2 / k} /> : null}
                <circle cx={cx} cy={cy} r={r} fill={isTarget ? "#10b981" : isWrong ? "#f43f5e" : "#2563eb"} stroke="white" strokeWidth={1.6 / k} />
              </g>;
            })}
            {feedback && labelFor(targetId, "#047857")}
            {chosenId && labelFor(chosenId, "#be123c")}
          </g>
        </svg>
      </div>

      {!built && <div className="absolute inset-0 grid place-items-center text-blue-600"><Loader2 className="animate-spin" size={32} /></div>}

      {/* zoom controls */}
      <div className={`absolute right-3 flex flex-col gap-2 ${fullscreen ? "top-24" : "top-3"}`}>
        <button aria-label="Zoom in" className={btn} onClick={() => zoomAround(2, w / 2, h / 2, true)}><Plus size={22} /></button>
        <button aria-label="Zoom out" className={btn} onClick={() => zoomAround(0.5, w / 2, h / 2, true)}><Minus size={22} /></button>
        <button aria-label="Reset view" className={btn} onClick={() => animateTo(IDENTITY, 400)}><RotateCcw size={19} /></button>
        {interactive && <button aria-label={fullscreen ? "Exit full screen" : "Full screen"} className={btn} onClick={onToggleFullscreen}>
          {fullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>}
      </div>

      {!feedback && !fullscreen && hint && (
        <div className="pointer-events-none absolute bottom-3 left-3 max-w-[70%] rounded-xl bg-white/90 px-3 py-2 text-xs text-slate-500 shadow">{hint}</div>
      )}

      {fullscreen && overlayTop && <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center">{overlayTop}</div>}
      {fullscreen && overlayBottom && <div className="absolute inset-x-3 bottom-3 mx-auto max-w-xl">{overlayBottom}</div>}
    </div>
  );
}
