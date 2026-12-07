import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import GeoMap from '../components/GeoMap';
import { Page, Bar, Flag, Icon, Ring, Seg } from '../components/ui';
import { STATUS_CLS, STATUS_LABEL } from '../components/CountryInfo';
import { CONT, ContinentId, byContinent, countriesWord, fmtPop } from '../lib/countries';
import { useProfile, countryStatus, studiedCount, Status } from '../lib/store';
import { startQuiz } from './Quiz';

export default function ContinentPage() {
  const { cid } = useParams(); const p = useProfile(); const nav = useNavigate();
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [hov, setHov] = useState<string | null>(null);
  const cont = CONT[cid as ContinentId];
  const list = useMemo(() => (cont ? byContinent(cont.id) : []), [cid]);
  const ids = list.map((c) => c.id);
  const restrict = useMemo(() => new Set(ids), [cid]);
  const colorOf = useMemo(() => (id: string) => { const s = countryStatus(p, id); return s === 'learned' ? '#1f7a5c' : s === 'learning' ? '#7a6420' : null; }, [p]);
  if (!cont) return <Navigate to="/learn" replace />;
  const s = studiedCount(p, ids); const pct = s / ids.length;
  const shown = list.filter((c) => filter === 'all' || countryStatus(p, c.id) === filter);
  const notStudied = ids.filter((id) => !p.countries[id]?.studied);
  const pop = list.reduce((a, c) => a + c.population, 0);

  return (
    <Page wide>
      <Link to="/learn" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink"><Icon name="back" className="h-4 w-4" />Обучение</Link>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card relative overflow-hidden">
          <GeoMap mode="flat" region={cont.id} restrictTo={restrict} colorOf={colorOf} selected={hov} onPick={(id) => id && nav(`/country/${id}`)} className="h-[340px] md:h-[440px]" />
          <div className="pointer-events-none absolute left-4 top-4 flex gap-3 rounded-xl bg-panel/80 px-3 py-2 text-[11px] text-mute backdrop-blur">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#1f7a5c]" />изучена</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#7a6420]" />изучается</span>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="card p-6">
            <div className="flex items-center gap-3"><span className="text-4xl">{cont.emoji}</span><div><h1 className="h1">{cont.name}</h1><div className="text-sm text-mute">{ids.length} {countriesWord(ids.length)} · {fmtPop(pop)} человек</div></div></div>
            <div className="mt-6 flex items-center gap-5">
              <Ring value={pct} size={86} stroke={8}><span className="font-display text-lg font-bold">{Math.round(pct * 100)}%</span></Ring>
              <div className="flex-1 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-mute">Изучено</span><b>{s}</b></div>
                <div className="flex justify-between"><span className="text-mute">Изучается</span><b>{ids.filter((id) => countryStatus(p, id) === 'learning').length}</b></div>
                <div className="flex justify-between"><span className="text-mute">Не изучено</span><b>{ids.filter((id) => countryStatus(p, id) === 'new').length}</b></div>
              </div>
            </div>
            <Bar value={pct} className="mt-5" />
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button className="btn-primary col-span-2" onClick={() => nav('/flashcards', { state: { ids: notStudied.length ? notStudied : ids, title: `Изучение: ${cont.name}`, all: !notStudied.length } })}><Icon name="play" className="h-4 w-4" />{notStudied.length ? 'Начать изучение' : 'Повторить континент'}</button>
              <button className="btn-ghost text-xs" onClick={() => startQuiz(nav, { title: `Флаги ${cont.gen}`, kind: 'practice', types: ['flag2country', 'country2flag'], pool: ids, count: Math.min(20, ids.length), difficulty: 'medium', adaptive: true, input: 'choice', timer: 0 })}>Тест: флаги</button>
              <button className="btn-ghost text-xs" onClick={() => startQuiz(nav, { title: `Карта ${cont.gen}`, kind: 'practice', types: ['map'], pool: ids, count: Math.min(20, ids.length), difficulty: 'medium', adaptive: true, input: 'choice', timer: 0, mapRegion: cont.id })}>Тест: карта</button>
              <button className="btn-ghost col-span-2 text-xs" onClick={() => startQuiz(nav, { title: `Столицы ${cont.gen}`, kind: 'practice', types: ['country2capital', 'capital2country'], pool: ids, count: Math.min(20, ids.length), difficulty: 'medium', adaptive: true, input: 'choice', timer: 0 })}>Тест: столицы</button>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Страны {cont.gen}</h2>
        <Seg value={filter} onChange={setFilter} options={[{ v: 'all', label: 'Все' }, { v: 'new', label: 'Не изучены' }, { v: 'learning', label: 'Изучаются' }, { v: 'learned', label: 'Изучены' }]} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((c) => { const st = countryStatus(p, c.id); return (
          <Link key={c.id} to={`/country/${c.id}`} onMouseEnter={() => setHov(c.id)} onMouseLeave={() => setHov(null)} className="card flex items-center gap-3 p-3 transition hover:-translate-y-0.5 hover:border-cyan/50">
            <Flag c={c} className="h-9 w-12" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{c.name}</div><div className="truncate text-xs text-mute">{c.capital}</div></div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_CLS[st]}`}>{STATUS_LABEL[st]}</span>
          </Link>); })}
      </div>
      {!shown.length && <p className="py-10 text-center text-mute">В этой категории пока нет стран.</p>}
    </Page>
  );
}
