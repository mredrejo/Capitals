import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { Loader2, Maximize2, Minimize2, Minus, Plus, RotateCcw } from "lucide-react";
import type { Country } from "../data/countries";

// ───────────────────────── map data (loaded only when the map is first shown) ─────────────────────────
type GeoFeature = { type: "Feature"; properties: { name: string }; geometry: any };
let worldPromise: Promise<GeoFeature[]> | null = null;
function loadWorld() {
  worldPromise ||= import("../data/world.json").then((m: any) => {
    const topo = m.default;
    return (feature(topo, topo.objects.countries) as any).features as GeoFeature[];
  });
  return worldPromise;
}

type Transform = { k: number; x: number; y: number };
const IDENTITY: Transform = { k: 1, x: 0, y: 0 };
const MAX_ZOOM = 24;
const DOT_R = 5;        // dot radius in screen pixels (stays the same at any zoom)
const HIT_R = 16;       // how close (screen pixels) a tap must be to count as tapping a dot
const TAP_SLOP = 8;     // finger movement (px) allowed before a tap becomes a drag

interface Props {
  pool: Country[];
  target: Country;
  feedback: { correct: boolean; chosen: any } | null;
  onPick: (c: Country) => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  /** Shown on top of the map in fullscreen (the question). */
  overlayTop?: ReactNode;
  /** Shown at the bottom of the map in fullscreen (the feedback + Next button). */
  overlayBottom?: ReactNode;
}

export default function ZoomMap({ pool, target, feedback, onPick, fullscreen, onToggleFullscreen, overlayTop, overlayBottom }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [features, setFeatures] = useState<GeoFeature[] | null>(null);
  const [t, setT] = useState<Transform>(IDENTITY);
  const tRef = useRef(t);
  tRef.current = t;
  const anim = useRef<number | null>(null);

  useEffect(() => { loadWorld().then(setFeatures); }, []);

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

  // ───────── projection: fitted to the capitals of the selected continent(s) ─────────
  const poolKey = pool.map(c => c.country).join("|");
  const projection = useMemo(() => {
    if (!w || !h) return null;
    const lons = pool.map(c => c.lon), lats = pool.map(c => c.lat);
    const [x0, x1, y0, y1] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
    const pad = Math.min(w, h) * 0.04;
    return geoAzimuthalEqualArea()
      .rotate([-(x0 + x1) / 2, -(y0 + y1) / 2])
      .clipAngle(100)
      .fitExtent([[pad, pad], [w - pad, h - pad]], {
        type: "MultiPoint",
        coordinates: [[x0 - 2, y0 - 2], [x1 + 2, y1 + 3], [x0 - 2, y1 + 3], [x1 + 2, y0 - 2], ...pool.map(c => [c.lon, c.lat])],
      } as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, poolKey]);

  const poolNames = useMemo(() => new Set(pool.map(c => c.country)), [poolKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const shapes = useMemo(() => {
    if (!projection || !features) return [];
    const path = geoPath(projection);
    return features.map(f => ({ name: f.properties.name, d: path(f) || "" })).filter(s => s.d);
  }, [projection, features]);

  const dots = useMemo(() => {
    if (!projection) return [];
    return pool.map(c => {
      const p = projection([c.lon, c.lat]) || [0, 0];
      return { c, x: p[0], y: p[1], dx: c.offset?.[0] ?? 0, dy: c.offset?.[1] ?? 0 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projection, poolKey]);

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
      // interpolate zoom geometrically so it feels even
      const k = from.k * Math.pow(to.k / from.k, e);
      setT({ k, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
      anim.current = p < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  }, [clamp]);

  const zoomAround = useCallback((factor: number, px: number, py: number, animated = false) => {
    const cur = tRef.current;
    const k = Math.min(MAX_ZOOM, Math.max(1, cur.k * factor));
    const next = { k, x: px - ((px - cur.x) / cur.k) * k, y: py - ((py - cur.y) / cur.k) * k };
    animated ? animateTo(next, 300) : setT(clamp(next));
  }, [animateTo, clamp]);

  // Re-fit when the container size or continent changes
  useEffect(() => { stopAnim(); setT(IDENTITY); }, [w, h, poolKey]);

  // New question → zoom back out to the whole map
  useEffect(() => { if (tRef.current.k > 1) animateTo(IDENTITY, 450); }, [target.country]); // eslint-disable-line react-hooks/exhaustive-deps

  // After answering → fly to the correct capital (and the wrong pick, if any)
  useEffect(() => {
    if (!feedback || !projection) return;
    const pts = [dots.find(d => d.c.country === target.country)];
    if (!feedback.correct && feedback.chosen) pts.push(dots.find(d => d.c.country === feedback.chosen.country));
    const ps = pts.filter(Boolean) as typeof dots;
    if (!ps.length) return;
    const xs = ps.map(p => p.x), ys = ps.map(p => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
    let k = Math.min(w * 0.55 / (spanX || 1), h * 0.55 / (spanY || 1), 6);
    if (ps.length === 1) k = Math.max(tRef.current.k, 3);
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
    if (feedback) return;
    const p = local(e), cur = tRef.current;
    // 1) nearest capital dot within reach
    let best: (typeof dots)[number] | null = null, bestD = HIT_R;
    for (const d of dots) {
      const sx = (d.x * cur.k + cur.x) + d.dx, sy = (d.y * cur.k + cur.y) + d.dy;
      const dist = Math.hypot(sx - p.x, sy - p.y);
      if (dist < bestD) { bestD = dist; best = d; }
    }
    if (best) return onPick(best.c);
    // 2) otherwise, the country shape that was tapped
    const name = (e.target as Element)?.closest?.("[data-country]")?.getAttribute("data-country");
    const c = name ? pool.find(x => x.country === name) : null;
    if (c) onPick(c);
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
  const chosenName = feedback?.chosen?.country;
  const land = useMemo(() => shapes.map(s => {
    const active = poolNames.has(s.name);
    let fill = active ? "#d1fae5" : "#e2e8f0";
    if (feedback && s.name === target.country) fill = "#34d399";
    else if (feedback && !feedback.correct && s.name === chosenName) fill = "#fda4af";
    return <path key={s.name} d={s.d} data-country={active ? s.name : undefined} fill={fill}
      stroke={active ? "#94a3b8" : "#ffffff"} strokeWidth={0.7} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />;
  }), [shapes, poolNames, feedback, target.country, chosenName]);

  const k = t.k;
  const label = (d: (typeof dots)[number], color: string) => (
    <text x={d.x + (d.dx + 10) / k} y={d.y + (d.dy + 4) / k} fontSize={13 / k} fontWeight={800} fill={color}
      stroke="white" strokeWidth={3 / k} paintOrder="stroke" style={{ pointerEvents: "none" }}>
      {d.c.country}
    </text>
  );

  const btn = "grid h-11 w-11 place-items-center rounded-xl bg-white/95 text-slate-700 shadow-md ring-1 ring-slate-200 active:scale-95";

  return (
    <div className={fullscreen
      ? "fixed inset-0 z-50 bg-sky-100"
      : "relative mt-6 -mx-5 h-[62vh] min-h-[320px] overflow-hidden border-y border-blue-200 bg-sky-100 sm:mx-0 sm:h-auto sm:aspect-[4/3] sm:rounded-3xl sm:border"}>
      <div ref={wrapRef} className="absolute inset-0">
        <svg ref={svgRef} width={w} height={h} className="block select-none" style={{ touchAction: "none", cursor: "grab" }}
          onPointerDown={onPointerDown} onContextMenu={e => e.preventDefault()}>
          <g transform={`translate(${t.x},${t.y}) scale(${k})`}>
            {land}
            {dots.map(d => {
              const isTarget = feedback && d.c.country === target.country;
              const isWrong = feedback && !feedback.correct && d.c.country === chosenName;
              const r = (isTarget || isWrong ? DOT_R * 1.6 : DOT_R) / k;
              const cx = d.x + d.dx / k, cy = d.y + d.dy / k;
              return <g key={d.c.country} style={{ pointerEvents: "none" }}>
                {(d.dx || d.dy) ? <line x1={d.x} y1={d.y} x2={cx} y2={cy} stroke="#2563eb" strokeWidth={1.2 / k} /> : null}
                <circle cx={cx} cy={cy} r={r} fill={isTarget ? "#10b981" : isWrong ? "#f43f5e" : "#2563eb"} stroke="white" strokeWidth={1.6 / k} />
              </g>;
            })}
            {feedback && dots.filter(d => d.c.country === target.country).map(d => <g key="t">{label(d, "#047857")}</g>)}
            {feedback && !feedback.correct && dots.filter(d => d.c.country === chosenName).map(d => <g key="w">{label(d, "#be123c")}</g>)}
          </g>
        </svg>
      </div>

      {!features && <div className="absolute inset-0 grid place-items-center text-blue-600"><Loader2 className="animate-spin" size={32} /></div>}

      {/* zoom controls */}
      <div className={`absolute right-3 flex flex-col gap-2 ${fullscreen ? "top-24" : "top-3"}`}>
        <button aria-label="Zoom in" className={btn} onClick={() => zoomAround(2, w / 2, h / 2, true)}><Plus size={22} /></button>
        <button aria-label="Zoom out" className={btn} onClick={() => zoomAround(0.5, w / 2, h / 2, true)}><Minus size={22} /></button>
        <button aria-label="Reset view" className={btn} onClick={() => animateTo(IDENTITY, 400)}><RotateCcw size={19} /></button>
        <button aria-label={fullscreen ? "Exit full screen" : "Full screen"} className={btn} onClick={onToggleFullscreen}>
          {fullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>
      </div>

      {!feedback && !fullscreen && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-white/90 px-3 py-2 text-xs text-slate-500 shadow">
          Pinch or <b>+</b> to zoom · tap a dot or a country
        </div>
      )}

      {fullscreen && overlayTop && <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center">{overlayTop}</div>}
      {fullscreen && overlayBottom && <div className="absolute inset-x-3 bottom-3 mx-auto max-w-xl">{overlayBottom}</div>}
    </div>
  );
}
