import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GeoMap from '../components/GeoMap';
import CountryInfo from '../components/CountryInfo';
import { Flag, Icon, Ring, Seg } from '../components/ui';
import { BY_ID, TOTAL, searchCountries, CONT, dateKey } from '../lib/countries';
import { useProfile, studiedCount, markSeen, addXp } from '../lib/store';
import { act } from '../lib/actions';
import { dailyQuestion } from '../lib/gamify';

function Search({ onPick }: { onPick: (id: string) => void }) {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [i, setI] = useState(0);
  const res = useMemo(() => searchCountries(q, 7), [q]);
  const ref = useRef<HTMLInputElement>(null);
  const choose = (id: string) => { onPick(id); setQ(''); setOpen(false); ref.current?.blur(); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <div className="relative w-full max-w-md">
      <div className="flex items-center gap-2 rounded-2xl border border-line/70 bg-panel/85 px-4 shadow-card backdrop-blur-xl transition focus-within:border-cyan/60 focus-within:shadow-glow">
        <Icon name="search" className="h-4 w-4 text-mute" />
        <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setI(0); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') setI((x) => Math.min(x + 1, res.length - 1)); if (e.key === 'ArrowUp') setI((x) => Math.max(x - 1, 0)); if (e.key === 'Enter' && res[i]) choose(res[i].id); if (e.key === 'Escape') ref.current?.blur(); }}
          placeholder="Найти страну или столицу…" className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-mute/80" />
        <kbd className="hidden rounded-md border border-line px-1.5 text-[10px] text-mute sm:block">/</kbd>
      </div>
      {open && q && (
        <div className="card absolute inset-x-0 top-full z-20 mt-2 overflow-hidden p-1.5 animate-pop">
          {res.length ? res.map((c, k) => (
            <button key={c.id} onMouseDown={() => choose(c.id)} onMouseEnter={() => setI(k)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm ${k === i ? 'bg-panel2' : ''}`}>
              <Flag c={c} className="h-5 w-7" rounded="rounded" /><span className="flex-1 font-medium">{c.name}</span><span className="text-xs text-mute">{c.capital}</span>
            </button>
          )) : <div className="px-3 py-3 text-sm text-mute">Ничего не найдено</div>}
        </div>
      )}
    </div>
  );
}

export function DailyQuestion({ inline }: { inline?: boolean }) {
  const p = useProfile(); const key = dateKey(); const q = useMemo(() => dailyQuestion(key), [key]);
  const done = p.dailyQ[key] !== undefined; const [open, setOpen] = useState(!!inline); const [pick, setPick] = useState<string | null>(null);
  const answer = (o: string) => { if (done) return; setPick(o); const ok = o === q.answer; act((pp) => { pp.dailyQ[key] = ok; if (ok) addXp(pp, 25); else addXp(pp, 3); }); };
  if (!open) return (
    <button onClick={() => setOpen(true)} className="card flex items-center gap-3 px-4 py-3 text-left transition hover:border-cyan/50">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-warn/15 text-warn"><Icon name="sparkle" className="h-5 w-5" /></div>
      <div><div className="text-sm font-semibold">Вопрос дня</div><div className="text-xs text-mute">{done ? (p.dailyQ[key] ? 'Отвечено верно · +25 XP' : 'Попробуй завтра снова') : '+25 XP за верный ответ'}</div></div>
    </button>
  );
  return (
    <div className={`card p-4 animate-pop ${inline ? "w-full" : "w-[min(360px,calc(100vw-2rem))]"}`}>
      <div className="flex items-center justify-between"><span className="label">Вопрос дня</span>{!inline && <button onClick={() => setOpen(false)} className="text-mute hover:text-ink"><Icon name="x" className="h-4 w-4" /></button>}</div>
      {q.type === 'flag' && <Flag c={q.country} className="mx-auto mt-3 h-20 w-28" />}
      <p className="mt-3 text-sm font-semibold">{q.prompt}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {q.options.map((o) => {
          const show = done || pick; const ok = o === q.answer;
          return <button key={o} disabled={!!show} onClick={() => answer(o)} className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${show && ok ? 'border-good bg-good/15 text-good' : show && pick === o ? 'border-bad bg-bad/15 text-bad' : 'border-line bg-panel2/60 hover:border-cyan/60'}`}>{o}</button>;
        })}
      </div>
      {(done || pick) && <p className="mt-3 text-xs text-mute">{q.explain}</p>}
    </div>
  );
}

export default function Home() {
  const p = useProfile();
  const [params, setParams] = useSearchParams();
  const [mode, setMode] = useState<'globe' | 'flat'>(p.settings.mapMode);
  const [sel, setSel] = useState<string | null>(params.get('c'));
  const [fk, setFk] = useState(0);
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => { const r = () => setMobile(window.innerWidth < 768); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);
  useEffect(() => { if (sel) act((pp) => markSeen(pp, sel)); }, []);
  const studied = studiedCount(p);
  const select = useCallback((id: string | null, focus = false) => {
    setSel(id); if (focus) setFk((x) => x + 1);
    if (id) { act((pp) => markSeen(pp, id)); setParams({ c: id }, { replace: true }); } else setParams({}, { replace: true });
  }, []);
  const colorOf = useCallback((id: string) => (p.countries[id]?.studied ? (document.documentElement.dataset.theme === 'light' ? '#bfeee3' : '#1b5a5a') : null), [p.countries]);
  const changeMode = (m: 'globe' | 'flat') => { setMode(m); act((pp) => { pp.settings.mapMode = m; }); };

  return (
    <div className="absolute inset-0">
      <GeoMap mode={mode} selected={sel} focus={sel} focusKey={fk} onPick={(id) => select(id)} autoRotate={p.settings.autoRotate} colorOf={colorOf} shiftY={mobile && sel ? 0.3 : 0} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-3 p-3 sm:p-4 md:flex-row md:items-start md:justify-between">
        <div className="pointer-events-auto order-2 md:order-1"><Seg value={mode} onChange={changeMode} options={[{ v: 'globe', label: '🌐 3D-глобус' }, { v: 'flat', label: '🗺️ Карта мира' }]} /></div>
        <div className="pointer-events-auto order-1 flex w-full justify-center md:order-2 md:absolute md:left-1/2 md:top-4 md:w-auto md:-translate-x-1/2"><Search onPick={(id) => select(id, true)} /></div>
        <Link to="/progress" className="pointer-events-auto order-3 hidden items-center gap-3 rounded-2xl border border-line/70 bg-panel/85 py-2 pl-2 pr-4 shadow-card backdrop-blur-xl transition hover:border-cyan/50 md:flex">
          <Ring value={studied / TOTAL} size={46} stroke={5}><span className="text-[10px] font-bold">{Math.round((studied / TOTAL) * 100)}%</span></Ring>
          <div><div className="text-sm font-bold">{studied} <span className="font-medium text-mute">из {TOTAL}</span></div><div className="text-[11px] text-mute">изучено · осталось {TOTAL - studied}</div></div>
        </Link>
      </div>

      <div className="absolute bottom-4 left-4 z-10 hidden flex-col gap-2 md:flex">
        <DailyQuestion />
        <div className="flex items-center gap-3 rounded-xl border border-line/60 bg-panel/70 px-3 py-2 text-[11px] text-mute backdrop-blur">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#1b5a5a]" />изучена</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-violet" />выбрана</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-cyan" />микрогосударство</span>
        </div>
      </div>
      {/* мобильная плашка статистики */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 md:hidden">
        <Link to="/progress" className="chip bg-panel/90 backdrop-blur"><Icon name="chart" className="h-3.5 w-3.5 text-cyan" />{studied}/{TOTAL} изучено</Link>
      </div>

      {sel && BY_ID[sel] && (
        <div className="absolute inset-x-3 bottom-3 z-20 max-h-[58%] overflow-y-auto md:inset-x-auto md:bottom-auto md:right-4 md:top-20 md:max-h-[calc(100%-6rem)] md:w-[360px]">
          <CountryInfo key={sel} id={sel} onClose={() => select(null)} />
          <div className="mt-2 hidden text-center text-[11px] text-mute md:block">{CONT[BY_ID[sel].continent].emoji} {BY_ID[sel].subregion}</div>
        </div>
      )}
    </div>
  );
}
