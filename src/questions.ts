import type { Country } from "./data/countries";
import { COMUNIDADES, PROVINCIAS, MULTIPROVINCIALES, capitalText, comunidadDe, conArticulo, deComunidad } from "./data/spain";
import { WORLD, SPAIN_CCAA, SPAIN_PROV, type GeoSource, type MapItem } from "./components/mapSources";

export type Mastery = Record<string, { hits: number; misses: number }>;

export interface Question {
  /** Key used to store how well this item is known. */
  key: string;
  type: "choice" | "map" | "memory";
  lang: "en" | "es";
  prompt: string;
  options?: string[];
  answer?: string;
  map?: {
    source: GeoSource; items: MapItem[]; targetId: string;
    interactive: boolean; showDots: boolean; highlight?: string[]; hint?: string;
  };
  memory?: { comunidad: string; provinces: string[] };
  /** Shown after answering. */
  info: string;
  note?: string;
}

export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/**
 * Balanced rotation: every item is asked once before any item repeats
 * (hits + misses = times asked); among those, the ones with more mistakes first.
 */
function balanced<T>(items: T[], key: (t: T) => string, mastery: Mastery, previous: string): T {
  const attempts = (t: T) => { const s = mastery[key(t)]; return s ? s.hits + s.misses : 0; };
  const fewest = Math.min(...items.map(attempts));
  let candidates = items.filter(t => attempts(t) === fewest);
  const withoutPrevious = candidates.filter(t => key(t) !== previous);
  if (withoutPrevious.length) candidates = withoutPrevious;
  const mostMisses = Math.max(...candidates.map(t => mastery[key(t)]?.misses || 0));
  return pick(candidates.filter(t => (mastery[key(t)]?.misses || 0) === mostMisses));
}

const wrongOptions = (all: string[], answer: string, n = 3) => shuffle(all.filter(x => x !== answer)).slice(0, n);

// ───────────────────────── Europe / Asia ─────────────────────────
function worldQuestion(mode: string, mastery: Mastery, previous: string, pool: Country[]): Question {
  const item = balanced(pool, c => c.country, mastery, previous);
  const actual = mode === "mixed" ? pick(["country", "capital", "map"]) : mode;
  const base = { key: item.country, lang: "en" as const, info: `${item.country} — ${item.capital} · ${item.region}` };
  if (actual === "map") {
    return {
      ...base, type: "map", prompt: `Find ${item.country} on the map`,
      map: {
        source: WORLD, targetId: item.country, interactive: true, showDots: true,
        hint: "Pinch or + to zoom · tap a dot or a country",
        items: pool.map(c => ({ id: c.country, label: c.country, points: [[c.lon, c.lat]], offset: c.offset, shapes: [c.country] })),
      },
    };
  }
  const wantsCapital = actual === "country";
  const answer = wantsCapital ? item.capital : item.country;
  const all = pool.map(c => wantsCapital ? c.capital : c.country);
  return {
    ...base, type: "choice", answer,
    prompt: wantsCapital ? `What is the capital of ${item.country}?` : `${item.capital} is the capital of…`,
    options: shuffle([answer, ...wrongOptions(all, answer)]),
  };
}

// ───────────────────────── España ─────────────────────────
const atlasOf = (prov: string) => PROVINCIAS.find(p => p.name === prov)!.atlas;
const CCAA_ITEMS: MapItem[] = COMUNIDADES.map(c => ({ id: c.name, label: c.name, points: c.points, shapes: [c.atlas] }));
const CCAA_AS_PROVINCES: MapItem[] = COMUNIDADES.map(c => ({ id: c.name, label: c.name, shapes: c.provinces.map(atlasOf) }));
const PROV_ITEMS: MapItem[] = PROVINCIAS.map(p => ({ id: p.name, label: p.name, shapes: [p.atlas] }));
/** Ceuta and Melilla are left out of the text questions (their capital is the city itself). */
const CCAA_TEXT = COMUNIDADES.filter(c => c.provinces.length > 0);

function spain1(sub: string, mastery: Mastery, previous: string): Question {
  const actual = sub === "mixed" ? pick(["ccaa", "capital", "map"]) : sub;
  const pool = actual === "map" ? COMUNIDADES : CCAA_TEXT;
  const c = balanced(pool, x => "ES1:" + x.name, mastery, previous);
  const base = { key: "ES1:" + c.name, lang: "es" as const, info: `${c.name} — ${capitalText(c)}`, note: c.note };
  if (actual === "map") {
    return {
      ...base, type: "map", prompt: `¿Dónde ${c.art === "las" ? "están" : "está"} ${conArticulo(c)}?`,
      map: { source: SPAIN_CCAA, items: CCAA_ITEMS, targetId: c.name, interactive: true, showDots: true, hint: "Toca la comunidad o su capital" },
    };
  }
  if (actual === "ccaa") {
    const answer = capitalText(c);
    return {
      ...base, type: "choice", answer, prompt: `¿Cuál es la capital ${deComunidad(c)}?`,
      options: shuffle([answer, ...wrongOptions(CCAA_TEXT.map(capitalText), answer)]),
    };
  }
  return {
    ...base, type: "choice", answer: c.name, prompt: `${pick(c.capitals)} es la capital de…`,
    options: shuffle([c.name, ...wrongOptions(CCAA_TEXT.map(x => x.name), c.name)]),
  };
}

function spain2(sub: string, mastery: Mastery, previous: string): Question {
  const actual = sub === "mixed" ? pick(["ccaa", "map", "memory"]) : sub;
  if (actual === "memory") {
    const c = balanced(MULTIPROVINCIALES, x => "ESM:" + x.name, mastery, previous);
    return {
      key: "ESM:" + c.name, lang: "es", type: "memory", prompt: `Marca las provincias ${deComunidad(c)}`,
      memory: { comunidad: c.name, provinces: c.provinces },
      info: `${c.name}: ${c.provinces.join(", ")}`,
    };
  }
  // Single-province comunidades (Madrid → Comunidad de Madrid…) would give the answer away.
  const pool = actual === "ccaa" ? PROVINCIAS.filter(p => comunidadDe(p.name).provinces.length > 1) : PROVINCIAS;
  const p = balanced(pool, x => "ES2:" + x.name, mastery, previous);
  const c = comunidadDe(p.name);
  const base = { key: "ES2:" + p.name, lang: "es" as const, info: `${p.name} es una provincia ${deComunidad(c)}` };
  if (actual === "map") {
    return {
      ...base, type: "map", prompt: `¿Dónde está la provincia de ${p.name}?`,
      map: { source: SPAIN_PROV, items: PROV_ITEMS, targetId: p.name, interactive: true, showDots: false, hint: "Toca la provincia · pellizca para ampliar" },
    };
  }
  return {
    ...base, type: "choice", answer: c.name, prompt: `¿A qué comunidad pertenece la provincia de ${p.name}?`,
    options: shuffle([c.name, ...wrongOptions(CCAA_TEXT.map(x => x.name), c.name)]),
    map: { source: SPAIN_PROV, items: CCAA_AS_PROVINCES, targetId: c.name, interactive: false, showDots: false, highlight: [p.atlas] },
  };
}

export function makeQuestion(mode: string, mastery: Mastery, previous: string, pool: Country[]): Question {
  if (mode.startsWith("es1-")) return spain1(mode.slice(4), mastery, previous);
  if (mode.startsWith("es2-")) return spain2(mode.slice(4), mastery, previous);
  return worldQuestion(mode, mastery, previous, pool);
}

/** Readable name + detail for a stored mastery key (used in "Needs more practice"). */
export function describeKey(key: string, countries: Country[]): { title: string; sub: string } | null {
  if (key.startsWith("ES1:")) {
    const c = COMUNIDADES.find(x => x.name === key.slice(4));
    return c ? { title: c.name, sub: capitalText(c) } : null;
  }
  if (key.startsWith("ES2:")) {
    const p = PROVINCIAS.find(x => x.name === key.slice(4));
    return p ? { title: `Provincia de ${p.name}`, sub: p.comunidad } : null;
  }
  if (key.startsWith("ESM:")) { const c = COMUNIDADES.find(x => x.name === key.slice(4)); return c ? { title: `Provincias ${deComunidad(c)}`, sub: "De memoria" } : null; }
  const c = countries.find(x => x.country === key);
  return c ? { title: c.country, sub: c.capital } : null;
}
