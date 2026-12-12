import { geoAzimuthalEqualArea, geoConicConformal, geoPath, GeoProjection } from "d3-geo";
import { feature, mesh } from "topojson-client";

/** A thing that can be asked about on the map: a country, a comunidad, a provincia… */
export interface MapItem {
  id: string;
  label: string;
  /** Dots to draw ([lon, lat]); Canarias has two capitals. */
  points?: [number, number][];
  /** On-screen nudge (px) for a dot that would sit on top of another one. */
  offset?: [number, number];
  /** Names of the map shapes that belong to this item (tapping them picks it). */
  shapes: string[];
}

type Path = { d: string; fill?: string; stroke?: string; width?: number; dash?: string };

export interface Built {
  shapes: { name: string; d: string }[];
  underlays?: Path[];
  overlays?: { d: string; stroke: string; width: number; dash?: string }[];
  shapeStroke?: string;
  shapeStrokeWidth?: number;
  project: (p: [number, number]) => [number, number];
  centroid: (name: string) => [number, number] | null;
}

export interface GeoSource {
  key: string;
  load: () => Promise<any>;
  build: (data: any, w: number, h: number, items: MapItem[]) => Built;
}

type Feature = { type: "Feature"; properties: { name: string }; geometry: any };
const r1 = (n: number) => Math.round(n * 10) / 10;

// ───────────────────────── world (Europe / Asia) ─────────────────────────
let worldP: Promise<Feature[]> | null = null;
const loadWorld = () => (worldP ||= import("../data/world.json").then((m: any) => {
  const topo = m.default;
  return (feature(topo, topo.objects.countries) as any).features as Feature[];
}));

export const WORLD: GeoSource = {
  key: "world",
  load: loadWorld,
  build(features: Feature[], w, h, items) {
    const pts = items.flatMap(i => i.points || []);
    const lons = pts.map(p => p[0]), lats = pts.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
    const pad = Math.min(w, h) * 0.04;
    const proj = geoAzimuthalEqualArea()
      .rotate([-(x0 + x1) / 2, -(y0 + y1) / 2])
      .clipAngle(100)
      .fitExtent([[pad, pad], [w - pad, h - pad]], {
        type: "MultiPoint",
        coordinates: [[x0 - 2, y0 - 2], [x1 + 2, y1 + 3], [x0 - 2, y1 + 3], [x1 + 2, y0 - 2], ...pts],
      } as any);
    const path = geoPath(proj);
    const shapes = features.map(f => ({ name: f.properties.name, d: path(f) || "" })).filter(s => s.d);
    const byName = new Map(features.map(f => [f.properties.name, f]));
    return {
      shapes,
      project: p => (proj(p) || [0, 0]) as [number, number],
      centroid: name => { const f = byName.get(name); return f ? path.centroid(f) as [number, number] : null; },
    };
  },
};

// ───────────────────────── Spain (Canarias in an inset) ─────────────────────────
let spainP: Promise<{ topo: any; world: Feature[] }> | null = null;
const loadSpain = () => (spainP ||= Promise.all([import("../data/spain.json"), loadWorld()])
  .then(([m, world]: any) => ({ topo: m.default, world })));

const CANARIAS = new Set(["Canarias", "Las Palmas", "Santa Cruz de Tenerife"]);
const NEIGHBOURS = new Set(["Portugal", "France", "Andorra", "Morocco", "Algeria"]);

function spainSource(level: "ccaa" | "prov"): GeoSource {
  return {
    key: "spain-" + level,
    load: loadSpain,
    build({ topo, world }, w, h) {
      const ccaa = (feature(topo, topo.objects.autonomous_regions) as any).features as Feature[];
      const feats = level === "ccaa" ? ccaa : (feature(topo, topo.objects.provinces) as any).features as Feature[];
      const mainland = { type: "FeatureCollection", features: ccaa.filter(f => !CANARIAS.has(f.properties.name)) };
      const islands = { type: "FeatureCollection", features: ccaa.filter(f => CANARIAS.has(f.properties.name)) };
      const pad = Math.min(w, h) * 0.04;

      const pm: GeoProjection = geoConicConformal().parallels([36, 43]).rotate([3.5, 0])
        .fitExtent([[pad, pad], [w - pad, h - pad]], mainland as any);
      const [[bx0, by0], [bx1, by1]] = geoPath(pm).bounds(mainland as any);
      // Canarias: a box at the bottom-left of the peninsula, in the Atlantic
      const bw = (bx1 - bx0) * 0.3, bh = bw * 0.5;
      const box = { x0: Math.max(2, bx0 - (bx1 - bx0) * 0.04), y1: Math.min(h - 2, by1 + (by1 - by0) * 0.02) };
      const pc: GeoProjection = geoConicConformal().parallels([27, 29]).rotate([16, 0])
        .fitExtent([[box.x0 + 6, box.y1 - bh + 6], [box.x0 + bw - 6, box.y1 - 6]], islands as any);

      const isCan = (name: string) => CANARIAS.has(name);
      const pathM = geoPath(pm), pathC = geoPath(pc);
      const clean = (d: string | null) => (d || "").replace(/-?\d+\.\d{2,}/g, m => String(r1(+m)));
      const pathFor = (f: Feature) => clean((isCan(f.properties.name) ? pathC : pathM)(f));

      const shapes = feats.map(f => ({ name: f.properties.name, d: pathFor(f) })).filter(s => s.d);
      const byName = new Map(feats.map(f => [f.properties.name, f]));
      const neighbours = (world as Feature[]).filter(f => NEIGHBOURS.has(f.properties.name));

      return {
        shapes,
        shapeStroke: level === "ccaa" ? "#64748b" : "#94a3b8",
        shapeStrokeWidth: level === "ccaa" ? 0.8 : 0.5,
        underlays: [
          ...neighbours.map(f => ({ d: clean(pathM(f)), fill: "#e2e8f0", stroke: "#ffffff", width: 0.7 })),
          { d: `M${box.x0},${box.y1 - bh}h${bw}v${bh}h${-bw}z`, fill: "#e0f2fe", stroke: "#94a3b8", width: 1, dash: "4 3" },
        ],
        overlays: level === "prov"
          ? [{ d: clean(pathM(mesh(topo, topo.objects.autonomous_regions, (a: any, b: any) => a !== b) as any)), stroke: "#334155", width: 1.5 }]
          : [],
        project: p => ((p[1] < 30 && p[0] < -12 ? pc : pm)(p) || [0, 0]) as [number, number],
        centroid: name => {
          const f = byName.get(name);
          return f ? (isCan(name) ? pathC : pathM).centroid(f) as [number, number] : null;
        },
      };
    },
  };
}

export const SPAIN_CCAA = spainSource("ccaa");
export const SPAIN_PROV = spainSource("prov");
