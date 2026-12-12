

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight, Award, BarChart3, Check, Clock3, CodeXml, ExternalLink, Flame, Globe2, Home, Map, Puzzle,
  Medal, RefreshCcw, Settings, Sparkles, Star, Trophy, Volume2,
  VolumeX, X, Zap
} from "lucide-react";
import { COUNTRIES, CONTINENTS, countriesFor } from "./data/countries";
import { COMUNIDADES, PROVINCIAS } from "./data/spain";
import ZoomMap from "./components/ZoomMap";
import MemoryQuestion, { scoreMemory } from "./components/MemoryQuestion";
import { makeQuestion, describeKey } from "./questions";


const MODES = [
  { id: "country", label: "Country → capital", icon: Globe2, desc: "Choose the correct capital" },
  { id: "capital", label: "Capital → country", icon: Sparkles, desc: "Choose the correct country" },
  { id: "map", label: "Map challenge", icon: Map, desc: "Find countries on a zoomable map" },
  { id: "mixed", label: "Mixed practice", icon: Zap, desc: "All question types combined" }
];

const SPAIN_LEVELS = [
  { n: 1, title: "Comunidades y capitales", sub: "19 comunidades y ciudades autónomas", prefix: "ES1:", total: COMUNIDADES.length,
    modes: [
      { id: "es1-ccaa", label: "Comunidad → capital", icon: Globe2 },
      { id: "es1-capital", label: "Capital → comunidad", icon: ArrowLeftRight },
      { id: "es1-map", label: "Mapa", icon: Map },
      { id: "es1-mixed", label: "Mixto", icon: Zap },
    ] },
  { n: 2, title: "Comunidades y provincias", sub: "50 provincias", prefix: "ES2:", total: PROVINCIAS.length,
    modes: [
      { id: "es2-ccaa", label: "¿De qué comunidad es?", icon: ArrowLeftRight },
      { id: "es2-map", label: "Encuentra la provincia", icon: Map },
      { id: "es2-memory", label: "De memoria", icon: Puzzle },
      { id: "es2-mixed", label: "Mixto", icon: Zap },
    ] },
];
const ALL_MODES = [...MODES, ...SPAIN_LEVELS.flatMap(l => l.modes.map(m => ({ ...m, label: `Nivel ${l.n} · ${m.label}` })))];
const STUDY_OPTIONS = [...CONTINENTS.map(c => ({ ...c, count: `${countriesFor(c.id).length} countries` })),
  { id: "spain", label: "España", emoji: "🇪🇸", count: "Comunidades y provincias" }];
const worldPool = choice => countriesFor(choice === "spain" ? "europe" : choice);

function levelFor(score) {
  if (score >= 1000) return { name: "Capitals Master", icon: Trophy, next: null, floor: 1000 };
  if (score >= 500) return { name: "Geography Expert", icon: Medal, next: 1000, floor: 500 };
  if (score >= 200) return { name: "Explorer", icon: Award, next: 500, floor: 200 };
  return { name: "Beginner", icon: Star, next: 200, floor: 0 };
}

function Stat({ icon: Icon, label, value, tone }) {
  return <div className="rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-slate-200 backdrop-blur">
    <div className={`mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${tone}`}><Icon size={15}/>{label}</div>
    <div className="text-xl font-black text-slate-800">{value}</div>
  </div>;
}

export default function App() {
  const [screen, setScreen] = useState("home");
  const [mode, setMode] = useState("mixed");
  const [score, setScore] = useState(() => Number(localStorage.getItem("euScore") || 0));
  const [hits, setHits] = useState(() => Number(localStorage.getItem("euHits") || 0));
  const [fails, setFails] = useState(() => Number(localStorage.getItem("euFails") || 0));
  const [bestStreak, setBestStreak] = useState(() => Number(localStorage.getItem("euBest") || 0));
  const [streak, setStreak] = useState(0);
  const [mastery, setMastery] = useState(() => JSON.parse(localStorage.getItem("euMastery") || "{}"));
  const [sound, setSound] = useState(() => localStorage.getItem("euSound") !== "off");
  const [timed, setTimed] = useState(false);
  const [time, setTime] = useState(60);
  const [continent, setContinent] = useState(() => localStorage.getItem("euContinent") || "europe");
  const pool = useMemo(() => worldPool(continent), [continent]);
  const [question, setQuestionRaw] = useState(() => ({ ...makeQuestion("mixed", {}, "", worldPool(localStorage.getItem("euContinent") || "europe")), uid: 0 }));
  const setQuestion = q => setQuestionRaw({ ...q, uid: Math.random() });
  const [mapFull, setMapFull] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [ended, setEnded] = useState(false);
  const audioCtx = useRef(null);

  const total = hits + fails;
  const accuracy = total ? Math.round((hits / total) * 100) : 0;
  const level = levelFor(score);
  const LevelIcon = level.icon;

  useEffect(() => {
    localStorage.setItem("euScore", score); localStorage.setItem("euHits", hits);
    localStorage.setItem("euFails", fails); localStorage.setItem("euBest", bestStreak);
    localStorage.setItem("euMastery", JSON.stringify(mastery));
    localStorage.setItem("euSound", sound ? "on" : "off");
    localStorage.setItem("euContinent", continent);
  }, [score, hits, fails, bestStreak, mastery, sound, continent]);

  // Leave full-screen map when not on a map question any more
  useEffect(() => { if (screen !== "quiz" || question.type !== "map" || ended) setMapFull(false); }, [screen, question, ended]);

  useEffect(() => {
    if (!timed || screen !== "quiz" || ended || feedback) return;
    const timer = setInterval(() => setTime(t => {
      if (t <= 1) { setEnded(true); return 0; }
      return t - 1;
    }), 1000);
    return () => clearInterval(timer);
  }, [timed, screen, ended, feedback]);

  const beep = correct => {
    if (!sound) return;
    try {
      audioCtx.current ||= new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtx.current, osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(correct ? 660 : 180, ctx.currentTime);
      if (correct) osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + .12);
      gain.gain.setValueAtTime(.08, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .2);
      osc.start(); osc.stop(ctx.currentTime + .2);
    } catch {}
  };

  const start = selected => {
    setMode(selected); setQuestion(makeQuestion(selected, mastery, "", pool));
    setFeedback(null); setEnded(false); setTime(60); setStreak(0); setScreen("quiz");
  };

  const answer = chosen => {
    if (feedback || ended) return;
    let correct, bonus, memory = null;
    if (question.type === "memory") {
      memory = scoreMemory(question.memory.provinces, chosen);
      correct = !memory.bad.length && !memory.miss.length;
      bonus = memory.ok.length * 10 - (memory.bad.length + memory.miss.length) * 5 + (correct ? Math.min(streak, 5) * 2 : 0);
    } else {
      correct = question.type === "map" ? chosen === question.map.targetId : chosen === question.answer;
      bonus = correct ? 10 + Math.min(streak, 5) * 2 : -5;
    }
    beep(correct);
    setFeedback({ correct, chosen, chosenId: typeof chosen === "string" ? chosen : undefined, bonus, memory });
    setScore(s => s + bonus);
    if (correct) {
      setHits(h => h + 1); setStreak(s => { const n = s + 1; setBestStreak(b => Math.max(b, n)); return n; });
    } else {
      setFails(f => f + 1); setStreak(0);
    }
    setMastery(m => ({ ...m, [question.key]: {
      hits: (m[question.key]?.hits || 0) + (correct ? 1 : 0),
      misses: (m[question.key]?.misses || 0) + (correct ? 0 : 1)
    }}));
  };

  const next = () => {
    setQuestion(makeQuestion(mode, mastery, question.key, pool)); setFeedback(null);
  };

  const reset = () => {
    setScore(0); setHits(0); setFails(0); setStreak(0); setBestStreak(0); setMastery({});
    localStorage.removeItem("euScore"); localStorage.removeItem("euHits"); localStorage.removeItem("euFails");
    localStorage.removeItem("euBest"); localStorage.removeItem("euMastery");
  };

  const es = question.lang === "es";
  const feedbackTitle = !feedback ? "" : feedback.memory
    ? (feedback.correct ? `¡Perfecto! +${feedback.bonus}` : `${feedback.memory.ok.length} de ${question.memory.provinces.length} provincias · ${feedback.bonus > 0 ? "+" : feedback.bonus < 0 ? "−" : ""}${Math.abs(feedback.bonus)} puntos`)
    : feedback.correct
      ? (es ? `¡Correcto! +${feedback.bonus}` : feedback.bonus > 10 ? `Correct! +${feedback.bonus} streak bonus` : "Correct! +10 points")
      : (es ? "Casi. −5 puntos" : "Not quite. −5 points");
  const feedbackBox = feedback && <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className={`mt-5 rounded-2xl p-4 shadow-lg ${feedback.correct ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
              <div className="flex gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white ${feedback.correct ? "bg-emerald-500" : "bg-rose-500"}`}>{feedback.correct ? <Check/> : <X/>}</span>
                <div className="flex-1"><b className="text-lg">{feedbackTitle}</b><p className="text-sm">{question.info}</p>{question.note && <p className="mt-1 text-sm opacity-80">{question.note}</p>}</div>
              </div><button onClick={next} className={`mt-4 w-full rounded-xl px-4 py-3 font-black text-white ${feedback.correct ? "bg-emerald-600" : "bg-rose-600"}`}>{es ? "Siguiente pregunta" : "Next question"}</button>
            </motion.div>;

  const weakest = useMemo(() => Object.entries(mastery)
    .map(([key, v]) => ({ key, ...v, ...describeKey(key, COUNTRIES) }))
    .filter(c => c.title && c.misses > 0).sort((a,b) => b.misses - a.misses || a.hits - b.hits).slice(0,5), [mastery]);
  const mastered = prefix => Object.entries(mastery).filter(([k, v]) => k.startsWith(prefix) && v.hits > v.misses).length;

  return <div className="min-h-screen bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-100 text-slate-800">
    <header className="sticky top-0 z-30 border-b border-white/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <button onClick={() => setScreen("home")} className="flex items-center gap-2 text-left">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-600 text-xl shadow-lg shadow-blue-200">🌍</span>
          <span><b className="block leading-tight">Capitals Quest</b><span className="text-xs text-slate-500">Countries & capitals</span></span>
        </button>
        <div className="flex gap-2">
          <button aria-label="Progress" onClick={() => setScreen("progress")} className="rounded-xl p-2.5 hover:bg-slate-100"><BarChart3 size={21}/></button>
          <button aria-label="Settings" onClick={() => setScreen("settings")} className="rounded-xl p-2.5 hover:bg-slate-100"><Settings size={21}/></button>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-5xl p-4 pb-24 sm:p-6">
      <AnimatePresence mode="wait">
        {screen === "home" && <motion.section key="home" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
          <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 to-indigo-700 p-6 text-white shadow-xl sm:p-9">
            <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
              <div><div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-bold"><Sparkles size={15}/> Learning by playing</div>
                <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Master the world&apos;s capitals</h1>
                <p className="mt-3 max-w-xl text-blue-100">Pick Europe, Asia or Spain, practise every place, earn points and revisit what needs more work.</p>
              </div>
              <div className="grid min-w-44 grid-cols-2 gap-2 rounded-3xl bg-white/10 p-4 backdrop-blur">
                <div><div className="text-xs text-blue-200">SCORE</div><div className="text-2xl font-black">{score}</div></div>
                <div><div className="text-xs text-blue-200">ACCURACY</div><div className="text-2xl font-black">{accuracy}%</div></div>
                <div className="col-span-2 flex items-center gap-2 border-t border-white/20 pt-3"><LevelIcon size={20}/><b>{level.name}</b></div>
              </div>
            </div>
          </div>

          <h2 className="mb-3 mt-7 text-xl font-black">What do you want to study?</h2>
          <div className="grid grid-cols-2 gap-2 rounded-3xl bg-white p-2 shadow-sm ring-1 ring-slate-200 sm:grid-cols-4">
            {STUDY_OPTIONS.map(c => <button key={c.id} onClick={() => setContinent(c.id)} className={`rounded-2xl px-2 py-3 text-center font-black transition ${continent === c.id ? "bg-blue-600 text-white shadow-lg shadow-blue-200" : "text-slate-600 hover:bg-slate-50"}`}>
              <span className="block text-2xl">{c.emoji}</span>{c.label}
              <span className={`block text-xs font-bold ${continent === c.id ? "text-blue-100" : "text-slate-500"}`}>{c.count}</span>
            </button>)}
          </div>

          {continent === "spain" ? <>
          <h2 className="mb-3 mt-7 text-xl font-black">Elige nivel</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {SPAIN_LEVELS.map(l => { const done = mastered(l.prefix); return <div key={l.n} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center gap-3">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl font-black text-white ${l.n === 1 ? "bg-blue-600" : "bg-indigo-700"}`}>{l.n}</span>
                <span className="min-w-0"><b className="block text-lg leading-tight">{l.title}</b><span className="text-sm text-slate-500">{l.sub} · <b className="text-slate-700">{done}/{l.total} dominadas</b></span></span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${l.n === 1 ? "bg-blue-600" : "bg-indigo-700"}`} style={{width: `${Math.round(done / l.total * 100)}%`}}/></div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {l.modes.map(({id, label, icon: Icon}) => <button key={id} onClick={() => start(id)} className="flex min-h-12 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-left text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-blue-50 hover:ring-blue-400"><Icon size={17} className="shrink-0 text-blue-600"/>{label}</button>)}
              </div>
            </div>; })}
          </div>
          </> : <>
          <h2 className="mb-3 mt-7 text-xl font-black">Choose a challenge</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {MODES.map(({id,label,icon:Icon,desc}) => <button key={id} onClick={() => start(id)} className="group flex items-center gap-4 rounded-3xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white"><Icon size={27}/></span>
              <span className="min-w-0 flex-1"><b className="block text-lg">{label}</b><span className="text-sm text-slate-500">{desc}</span></span>
              <span className="text-xl text-slate-300">›</span>
            </button>)}
          </div>
          </>}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={Star} label="Points" value={score} tone="text-amber-600"/>
            <Stat icon={Check} label="Correct" value={hits} tone="text-emerald-600"/>
            <Stat icon={X} label="Wrong" value={fails} tone="text-rose-600"/>
            <Stat icon={Flame} label="Best streak" value={bestStreak} tone="text-orange-600"/>
          </div>
        </motion.section>}

        {screen === "quiz" && <motion.section key="quiz" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <button onClick={() => setScreen("home")} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-bold shadow-sm"><Home size={17}/> {es ? "Inicio" : "Home"}</button>
            <div className="flex gap-2">
              {timed && <span className={`flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-black ${time <= 10 ? "bg-rose-100 text-rose-700" : "bg-white"}`}><Clock3 size={17}/>{time}s</span>}
              <span className="flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-2 text-sm font-black text-amber-700"><Star size={17}/>{score}</span>
              <span className="flex items-center gap-1 rounded-xl bg-orange-100 px-3 py-2 text-sm font-black text-orange-700"><Flame size={17}/>{streak}</span>
            </div>
          </div>

          {ended ? <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-xl">
            <Trophy className="mx-auto text-amber-500" size={64}/><h2 className="mt-3 text-3xl font-black">Time is up!</h2>
            <p className="mt-2 text-slate-500">Great practice. Your progress has been saved on this device.</p>
            <div className="my-6 grid grid-cols-3 gap-2"><Stat icon={Star} label="Score" value={score} tone="text-amber-600"/><Stat icon={Check} label="Correct" value={hits} tone="text-emerald-600"/><Stat icon={Flame} label="Streak" value={bestStreak} tone="text-orange-600"/></div>
            <button onClick={() => start(mode)} className="w-full rounded-2xl bg-blue-600 px-5 py-4 font-black text-white">Play again</button>
          </div> : <div className="mx-auto max-w-3xl rounded-3xl bg-white p-5 shadow-xl sm:p-8">
            <div className="mb-2 flex items-center justify-between"><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-indigo-700">{ALL_MODES.find(m => m.id === mode)?.label}</span><span className="text-sm text-slate-500">{question.type === "memory" ? "+10 / −5 por provincia" : es ? "+10 a +20 / −5" : "+10 to +20 / −5"}</span></div>
            <p className="mt-5 text-center text-2xl font-black sm:text-3xl">{question.prompt}</p>
{question.type === "choice" && question.map && <ZoomMap {...question.map} feedback={feedback} fullscreen={false} onToggleFullscreen={() => {}}/>}
            {question.type === "choice" && <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {question.options.map(option => {
                const isRight = feedback && option === question.answer;
                const isWrong = feedback && option === feedback.chosen && !feedback.correct;
                return <button key={option} disabled={!!feedback} onClick={() => answer(option)} className={`min-h-16 rounded-2xl border-2 p-4 text-left text-lg font-bold transition ${isRight ? "border-emerald-500 bg-emerald-50 text-emerald-800" : isWrong ? "border-rose-500 bg-rose-50 text-rose-800" : "border-slate-200 hover:border-blue-500 hover:bg-blue-50"}`}>{option}{isRight && <Check className="float-right"/>}{isWrong && <X className="float-right"/>}</button>;
              })}
            </div>}
            {question.type === "map" && <ZoomMap {...question.map} feedback={feedback} onPick={answer}
              fullscreen={mapFull} onToggleFullscreen={() => setMapFull(f => !f)}
              overlayTop={<div className="max-w-[calc(100%-4.5rem)] rounded-2xl bg-white/95 px-4 py-2.5 text-center text-lg font-black shadow-lg ring-1 ring-slate-200">{question.prompt}</div>}
              overlayBottom={feedbackBox}/>}
            {question.type === "memory" && <MemoryQuestion key={question.uid} provinces={question.memory.provinces}
              result={feedback?.memory || null} onSubmit={answer} onHint={() => setScore(s => s - 3)}/>}

            {!(mapFull && question.type === "map") && <AnimatePresence>{feedbackBox}</AnimatePresence>}
          </div>}
        </motion.section>}

        {screen === "progress" && <motion.section key="progress" initial={{opacity:0}} animate={{opacity:1}}>
          <h1 className="text-3xl font-black">Your progress</h1><p className="mt-1 text-slate-500">Results are stored only on this device.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat icon={Star} label="Points" value={score} tone="text-amber-600"/><Stat icon={Check} label="Correct" value={hits} tone="text-emerald-600"/><Stat icon={BarChart3} label="Accuracy" value={`${accuracy}%`} tone="text-blue-600"/><Stat icon={Flame} label="Best streak" value={bestStreak} tone="text-orange-600"/></div>
          <div className="mt-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-600"><LevelIcon/></span><div><div className="text-sm text-slate-500">Current level</div><div className="text-xl font-black">{level.name}</div></div></div>
            {level.next && <div className="mt-4"><div className="mb-1 flex justify-between text-xs font-bold"><span>{score} points</span><span>{level.next} needed</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600" style={{width:`${Math.max(0,Math.min(100,((score-level.floor)/(level.next-level.floor))*100))}%`}}/></div></div>}
          </div>
          <div className="mt-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200"><h2 className="text-xl font-black">Needs more practice</h2><p className="mb-4 text-sm text-slate-500">Missed items appear more often in future quizzes.</p>
            {weakest.length ? <div className="space-y-2">{weakest.map(c => <div key={c.key} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><span><b>{c.title}</b><span className="block text-xs text-slate-500">{c.sub}</span></span><span className="text-sm font-bold text-rose-600">{c.misses} missed</span></div>)}</div> : <div className="rounded-xl bg-blue-50 p-4 text-blue-700">Play a quiz to build your learning profile.</div>}
          </div>
        </motion.section>}

        {screen === "settings" && <motion.section key="settings" initial={{opacity:0}} animate={{opacity:1}} className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-black">Settings</h1>
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200"><div className="flex items-center gap-3">{sound ? <Volume2 className="text-blue-600"/> : <VolumeX/>}<div><b>Sound effects</b><p className="text-sm text-slate-500">Short tones for right and wrong answers</p></div></div><button onClick={() => setSound(s=>!s)} className={`h-7 w-12 rounded-full p-1 transition ${sound ? "bg-blue-600" : "bg-slate-300"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${sound ? "translate-x-5" : ""}`}/></button></div>
            <div className="flex items-center justify-between rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200"><div className="flex items-center gap-3"><Clock3 className="text-indigo-600"/><div><b>60-second challenge</b><p className="text-sm text-slate-500">Add a countdown to every quiz</p></div></div><button onClick={() => setTimed(t=>!t)} className={`h-7 w-12 rounded-full p-1 transition ${timed ? "bg-blue-600" : "bg-slate-300"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${timed ? "translate-x-5" : ""}`}/></button></div>
            <button onClick={reset} className="flex w-full items-center gap-3 rounded-3xl bg-white p-5 text-left text-rose-600 shadow-sm ring-1 ring-rose-200"><RefreshCcw/><span><b>Reset all progress</b><span className="block text-sm text-rose-400">Delete points, results and learning history</span></span></button>
          </div>

          <h2 className="mb-3 mt-8 text-xl font-black">About</h2>
          <a href="https://github.com/mredrejo/Capitals" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white"><CodeXml size={22}/></span>
            <span className="min-w-0 flex-1"><b>Source code on GitHub</b><span className="block truncate text-sm text-slate-500">github.com/mredrejo/Capitals</span></span>
            <ExternalLink size={18} className="shrink-0 text-slate-400"/>
          </a>
          <p className="mt-3 px-2 text-xs text-slate-400">Made in Madrid in 2026 as a study aid for secondary school (ESO).</p>
        </motion.section>}
      </AnimatePresence>
    </main>

    <nav className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 gap-1 rounded-2xl border border-white/70 bg-white/90 p-1.5 shadow-2xl backdrop-blur sm:hidden">
      <button onClick={() => setScreen("home")} className={`rounded-xl p-3 ${screen==="home"?"bg-blue-600 text-white":""}`}><Home size={20}/></button>
      <button onClick={() => setScreen("progress")} className={`rounded-xl p-3 ${screen==="progress"?"bg-blue-600 text-white":""}`}><BarChart3 size={20}/></button>
      <button onClick={() => setScreen("settings")} className={`rounded-xl p-3 ${screen==="settings"?"bg-blue-600 text-white":""}`}><Settings size={20}/></button>
    </nav>
  </div>;
}
