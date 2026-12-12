import { useState } from "react";
import { Check, Lightbulb, Plus, X } from "lucide-react";
import { PROVINCIAS, comunidadDe, deComunidad } from "../data/spain";

export interface MemoryResult { ok: string[]; bad: string[]; miss: string[] }

export function scoreMemory(correct: string[], selected: string[]): MemoryResult {
  return {
    ok: selected.filter(p => correct.includes(p)),
    bad: selected.filter(p => !correct.includes(p)),
    miss: correct.filter(p => !selected.includes(p)),
  };
}

interface Props {
  provinces: string[];
  result: MemoryResult | null;
  onSubmit: (selected: string[]) => void;
  onHint: () => void;
}

/** "De memoria": pick every province of a comunidad from the full alphabetical list. */
export default function MemoryQuestion({ provinces, result, onSubmit, onHint }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [hinted, setHinted] = useState(false);
  const toggle = (p: string) => setSelected(s => s.includes(p) ? s.filter(x => x !== p) : [...s, p]);

  const style = (p: string) => {
    if (result) {
      if (result.ok.includes(p)) return "bg-emerald-500 text-white";
      if (result.bad.includes(p)) return "bg-rose-600 text-white";
      if (result.miss.includes(p)) return "bg-amber-50 text-amber-800 ring-2 ring-inset ring-amber-500";
      return "bg-slate-50 text-slate-400 ring-1 ring-inset ring-slate-200";
    }
    return selected.includes(p)
      ? "bg-blue-600 text-white shadow-md shadow-blue-200"
      : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:ring-blue-400";
  };
  const icon = (p: string) => {
    if (result) {
      if (result.ok.includes(p)) return <Check size={13} strokeWidth={3} />;
      if (result.bad.includes(p)) return <X size={13} strokeWidth={3} />;
      if (result.miss.includes(p)) return <Plus size={13} strokeWidth={3} />;
      return null;
    }
    return selected.includes(p) ? <Check size={13} strokeWidth={3} /> : null;
  };

  return <div className="mt-4">
    <div className="flex items-center justify-center gap-3 text-sm text-slate-500">
      {result ? <span className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs font-bold text-slate-600">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-500" />Bien</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-amber-50 ring-2 ring-inset ring-amber-500" />Te faltó</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-rose-600" />No es de esta comunidad</span>
      </span> : hinted
        ? <span className="font-bold text-amber-700">Tiene {provinces.length} provincias</span>
        : <>
          <span>No te decimos cuántas son.</span>
          <button onClick={() => { setHinted(true); onHint(); }} className="flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-black text-amber-800">
            <Lightbulb size={14} /> Pista −3
          </button>
        </>}
    </div>

    <div className="mt-4 flex flex-wrap gap-1.5">
      {PROVINCIAS.map(({ name }) =>
        <button key={name} disabled={!!result} aria-pressed={selected.includes(name)} onClick={() => toggle(name)}
          className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-bold transition ${style(name)}`}>
          {icon(name)}{name}
        </button>)}
    </div>

    {result && result.bad.length > 0 && <p className="mt-3 text-sm text-slate-600">
      {result.bad.map(p => `${p} es ${deComunidad(comunidadDe(p))}`).join(" · ")}
    </p>}

    {!result && <button onClick={() => onSubmit(selected)} disabled={!selected.length}
      className="mt-5 w-full rounded-2xl bg-blue-600 px-5 py-3.5 font-black text-white transition disabled:bg-slate-300">
      Comprobar{selected.length ? ` · ${selected.length} marcada${selected.length > 1 ? "s" : ""}` : ""}
    </button>}
  </div>;
}
