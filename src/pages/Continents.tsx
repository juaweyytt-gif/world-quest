import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import GeoMap from '../components/GeoMap';
import { Page, PageHead, Bar, Flag, Seg } from '../components/ui';
import { BY_ID, CONTINENTS, ContinentId, byContinent, fmtArea, fmtPop, countriesWord } from '../lib/countries';
import { useProfile, studiedCount } from '../lib/store';

export default function Continents() {
  const p = useProfile(); const nav = useNavigate();
  const [metric, setMetric] = useState<'count' | 'population' | 'area'>('count');
  const [hl, setHl] = useState<ContinentId | null>(null);
  const data = useMemo(() => CONTINENTS.map((c) => {
    const l = byContinent(c.id);
    return { c, l, n: l.length, pop: l.reduce((a, x) => a + x.population, 0), area: l.reduce((a, x) => a + x.area, 0), big: l.reduce((a, x) => (x.area > a.area ? x : a)), most: l.reduce((a, x) => (x.population > a.population ? x : a)), small: l.reduce((a, x) => (x.area < a.area ? x : a)) };
  }), []);
  const max = Math.max(...data.map((d) => (metric === 'count' ? d.n : metric === 'population' ? d.pop : d.area)));
  const colorOf = useMemo(() => (id: string) => { const c = CONTINENTS.find((x) => x.id === BY_ID[id]?.continent); if (!c) return null; return hl && hl !== c.id ? c.color + '33' : c.color + 'b0'; }, [hl]);

  return (
    <Page wide>
      <PageHead icon="map" title="Континенты" sub="Шесть частей света — сравни их и выбери, с чего начать" />
      <div className="card overflow-hidden">
        <GeoMap mode="flat" colorOf={colorOf} onPick={(id) => id && nav(`/learn/${BY_ID[id].continent}`)} className="h-[300px] md:h-[420px]" />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map(({ c, l, n, pop, area, big, most, small }) => { const s = studiedCount(p, l.map((x) => x.id)); return (
          <Link key={c.id} to={`/learn/${c.id}`} onMouseEnter={() => setHl(c.id)} onMouseLeave={() => setHl(null)} className="card group p-5 transition hover:-translate-y-1" style={{ boxShadow: hl === c.id ? `0 0 0 1px ${c.color}66, 0 12px 40px -12px ${c.color}66` : undefined }}>
            <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl text-2xl" style={{ background: c.color + '22' }}>{c.emoji}</span>
              <div className="flex-1"><div className="font-display text-lg font-bold">{c.name}</div><div className="text-xs text-mute">{n} {countriesWord(n)} · изучено {s}</div></div></div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-panel2/50 p-2.5"><div className="text-mute">Население</div><div className="font-semibold">{fmtPop(pop)}</div></div>
              <div className="rounded-xl bg-panel2/50 p-2.5"><div className="text-mute">Площадь стран</div><div className="font-semibold">{fmtArea(area)}</div></div>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {[['Крупнейшая', big], ['Самая населённая', most], ['Самая маленькая', small]].map(([l2, x]) => { const cc = x as typeof big; return <div key={l2 as string} className="flex items-center gap-2"><span className="w-32 text-mute">{l2 as string}</span><Flag c={cc} className="h-3.5 w-5" rounded="rounded-sm" /><span className="font-medium">{cc.name}</span></div>; })}
            </div>
            <Bar value={s / n} className="mt-4" h="h-1.5" />
          </Link>); })}
      </div>
      <div className="card mt-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Сравнение континентов</h3>
          <Seg value={metric} onChange={setMetric} options={[{ v: 'count', label: 'Число стран' }, { v: 'population', label: 'Население' }, { v: 'area', label: 'Площадь' }]} /></div>
        <div className="mt-5 space-y-3">
          {[...data].sort((a, b) => (metric === 'count' ? b.n - a.n : metric === 'population' ? b.pop - a.pop : b.area - a.area)).map((d) => { const v = metric === 'count' ? d.n : metric === 'population' ? d.pop : d.area; return (
            <div key={d.c.id} className="flex items-center gap-3 text-sm">
              <span className="w-40 shrink-0 truncate">{d.c.emoji} {d.c.name}</span>
              <div className="h-7 flex-1 overflow-hidden rounded-lg bg-line/30"><div className="flex h-full items-center rounded-lg px-2 text-[11px] font-semibold text-[#04121c] transition-[width] duration-700" style={{ width: `${(v / max) * 100}%`, background: d.c.color }}>{metric === 'count' ? v : metric === 'population' ? fmtPop(v) : fmtArea(v)}</div></div>
            </div>); })}
        </div>
      </div>
    </Page>
  );
}
