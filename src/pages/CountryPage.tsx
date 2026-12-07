import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import GeoMap from '../components/GeoMap';
import { Page, Flag, Icon, Seg } from '../components/ui';
import { InfoRow, STATUS_CLS, STATUS_LABEL } from '../components/CountryInfo';
import { BY_ID, CONT, byContinent, fmtArea, fmtPop, fmtNum } from '../lib/countries';
import { useProfile, countryStatus, markSeen, markStudied, SkillStat } from '../lib/store';
import { act } from '../lib/actions';
import { startQuiz } from './Quiz';

export default function CountryPage() {
  const { id = '' } = useParams(); const p = useProfile(); const nav = useNavigate();
  const c = BY_ID[id];
  const [mode, setMode] = useState<'globe' | 'flat'>('globe');
  useEffect(() => { if (c) act((pp) => markSeen(pp, id)); }, [id]);
  if (!c) return <Navigate to="/learn" replace />;
  const st = countryStatus(p, id);
  const sibs = byContinent(c.continent); const i = sibs.findIndex((x) => x.id === id);
  const prev = sibs[(i - 1 + sibs.length) % sibs.length], next = sibs[(i + 1) % sibs.length];
  const sk = p.countries[id]?.skills || {};
  const skillRow = (label: string, s?: SkillStat) => (
    <div className="flex items-center justify-between rounded-xl bg-panel2/50 px-3 py-2 text-sm"><span>{label}</span>
      <span className={s ? (s.streak > 0 ? 'text-good' : 'text-bad') : 'text-mute'}>{s ? `${s.c} ✓ · ${s.w} ✗` : 'ещё не проверялось'}</span></div>
  );
  return (
    <Page>
      <div className="mb-4 flex items-center justify-between">
        <Link to={`/learn/${c.continent}`} className="inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink"><Icon name="back" className="h-4 w-4" />{CONT[c.continent].name}</Link>
        <div className="flex gap-2">
          <Link to={`/country/${prev.id}`} className="chip hover:text-ink">← {prev.name}</Link>
          <Link to={`/country/${next.id}`} className="chip hover:text-ink">{next.name} →</Link>
        </div>
      </div>
      <div key={id} className="grid gap-4 animate-fadeUp lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="grid place-items-center bg-gradient-to-br from-panel2 to-panel p-8"><Flag c={c} className="h-44 w-64 md:h-52 md:w-72" rounded="rounded-xl" /></div>
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_CLS[st]}`}>{STATUS_LABEL[st]}</span>{c.partial && <span className="rounded-full bg-violet/20 px-2 py-0.5 text-[11px] font-bold text-violet">частично признанное государство</span>}</div>
              <h1 className="mt-2 font-display text-3xl font-bold">{c.name}</h1>
              <div className="text-sm text-mute">{c.official}</div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <InfoRow icon="city" label="Столица" value={c.capital} />
                <InfoRow icon="map" label="Континент" value={`${CONT[c.continent].emoji} ${CONT[c.continent].name}`} />
                <InfoRow icon="users" label={`Население (${c.popYear})`} value={fmtNum(c.population)} />
                <InfoRow icon="area" label="Площадь" value={fmtArea(c.area)} />
                <InfoRow icon="lang" label="Языки" value={c.languages.join(', ') || '—'} />
                <InfoRow icon="coin" label="Валюта" value={c.currencies.join(', ') || '—'} />
              </div>
              {c.capitalNote && <p className="mt-3 rounded-xl border border-line/60 p-3 text-xs text-mute">ℹ️ {c.capitalNote}</p>}
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button className="btn-primary" onClick={() => nav('/flashcards', { state: { ids: [id], all: true, title: c.name } })}><Icon name="layers" className="h-4 w-4" />Карточка</button>
                <button className="btn-ghost" disabled={st === 'learned'} onClick={() => act((pp) => { if (markStudied(pp, id)) {/* +20 XP */} })}><Icon name="check" className="h-4 w-4" />{st === 'learned' ? 'Изучена' : 'Я изучил(а)'}</button>
                <button className="btn-ghost text-xs" onClick={() => startQuiz(nav, { title: `Соседи: ${c.name}`, kind: 'practice', types: ['flag2country', 'map', 'country2capital'], pool: [id, ...c.borders], count: Math.min(12, (c.borders.length + 1) * 3), difficulty: 'medium', adaptive: false, input: 'choice', timer: 0, mapRegion: c.continent })}>Тест: страна и соседи</button>
                <Link to={`/?c=${id}`} className="btn-ghost text-xs">Показать на глобусе</Link>
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between p-4 pb-0"><h3 className="font-semibold">Расположение на карте</h3><Seg value={mode} onChange={setMode} options={[{ v: 'globe', label: 'Глобус' }, { v: 'flat', label: 'Карта' }]} /></div>
            <GeoMap mode={mode} region={mode === 'flat' ? c.continent : null} selected={id} focus={id} onPick={(x) => x && x !== id && nav(`/country/${x}`)} className="h-[340px]" />
          </div>
          <div className="card p-5">
            <h3 className="font-semibold">Интересные географические факты</h3>
            <ul className="mt-3 space-y-2">{c.facts.map((f, k) => <li key={k} className="flex gap-3 rounded-xl bg-panel2/50 p-3 text-sm"><span>{['🌍', '📐', '👥', '🧭', '🏔️', '🌊'][k % 6]}</span>{f}</li>)}</ul>
            <div className="mt-3 text-xs text-mute">Регион: {c.subregion} · Плотность населения: {fmtNum(c.population / c.area)} чел./км² · {fmtPop(c.population)} жителей</div>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold">Соседние государства {c.borders.length > 0 && <span className="text-mute">· {c.borders.length}</span>}</h3>
            {c.borders.length ? (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{c.borders.map((b) => <Link key={b} to={`/country/${b}`} className="flex items-center gap-2 rounded-xl bg-panel2/50 p-2 text-sm transition hover:bg-panel2"><Flag c={b} className="h-5 w-7" rounded="rounded" /><span className="truncate">{BY_ID[b].name}</span></Link>)}</div>
            ) : <p className="mt-2 text-sm text-mute">Нет сухопутных границ — со всех сторон море.</p>}
          </div>
          <div className="card p-5">
            <h3 className="font-semibold">Твои знания</h3>
            <div className="mt-3 space-y-2">{skillRow('Флаг', sk.flag)}{skillRow('Столица', sk.capital)}{skillRow('Расположение', sk.location)}</div>
          </div>
        </div>
      </div>
    </Page>
  );
}
