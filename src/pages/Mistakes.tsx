import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Page, PageHead, Flag, Icon, Empty, Seg } from '../components/ui';
import { BY_ID, CONT, fmtPop } from '../lib/countries';
import { useProfile, MistakeCat, weakness } from '../lib/store';
import { act } from '../lib/actions';
import { typeForMistake } from '../lib/quiz';
import { startQuiz } from './Quiz';

const CATS: { v: MistakeCat; label: string; icon: string; color: string }[] = [
  { v: 'flag', label: 'Не помню флаг', icon: '🚩', color: 'text-cyan' },
  { v: 'capital', label: 'Не помню столицу', icon: '🏛️', color: 'text-warn' },
  { v: 'location', label: 'Не знаю расположение', icon: '📍', color: 'text-violet' },
  { v: 'similar', label: 'Путаю похожие страны', icon: '👯', color: 'text-bad' },
];

export default function Mistakes() {
  const p = useProfile(); const nav = useNavigate();
  const [cat, setCat] = useState<'all' | MistakeCat>('all');
  const [showResolved, setShowResolved] = useState(false);
  const active = p.mistakes.filter((m) => !m.resolved);
  const list = useMemo(() => p.mistakes.filter((m) => (showResolved ? !!m.resolved : !m.resolved) && (cat === 'all' || m.cat === cat))
    .sort((a, b) => weakness(p, b.country) - weakness(p, a.country) || b.at - a.at), [p, cat, showResolved]);
  const repeat = (items = active.filter((m) => cat === 'all' || m.cat === cat)) => {
    // интервальное повторение: самые «трудные» — первыми и чаще
    const sorted = [...items].sort((a, b) => b.count - a.count || weakness(p, b.country) - weakness(p, a.country));
    const fixed = sorted.flatMap((m) => (m.count >= 3 ? [m, m] : [m])).map((m) => ({ country: m.country, type: typeForMistake(m.cat, m.country) }));
    startQuiz(nav, { title: 'Повторение ошибок', kind: 'mistakes', types: [], pool: [], fixed, count: Math.min(30, fixed.length), difficulty: 'medium', adaptive: false, input: 'choice', timer: 0, mapRegion: 'auto' });
  };

  return (
    <Page>
      <PageHead icon="alert" title="Мои ошибки" sub="Все неправильные ответы сохраняются автоматически. Исправь их — и они уйдут в архив."
        right={active.length > 0 && <button className="btn-primary" onClick={() => repeat()}><Icon name="refresh" className="h-4 w-4" />Повторить ошибки</button>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {CATS.map((c) => { const n = active.filter((m) => m.cat === c.v).length; return (
          <button key={c.v} onClick={() => setCat(cat === c.v ? 'all' : c.v)} className={`card p-4 text-left transition hover:-translate-y-0.5 ${cat === c.v ? 'ring-1 ring-cyan/60' : ''}`}>
            <div className="text-2xl">{c.icon}</div><div className="mt-2 font-display text-2xl font-bold">{n}</div><div className="text-xs text-mute">{c.label}</div>
          </button>); })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Seg value={showResolved ? 'r' : 'a'} onChange={(v) => setShowResolved(v === 'r')} options={[{ v: 'a', label: `Актуальные · ${active.length}` }, { v: 'r', label: `Исправленные · ${p.mistakes.length - active.length}` }]} />
        {cat !== 'all' && <button className="chip hover:text-ink" onClick={() => setCat('all')}>✕ {CATS.find((c) => c.v === cat)!.label}</button>}
      </div>
      <div className="mt-4 space-y-2">
        {list.length === 0 && <Empty icon={showResolved ? 'check' : 'sparkle'} title={showResolved ? 'Пока ничего не исправлено' : 'Ошибок нет'} text={showResolved ? 'Ответь правильно на вопрос, где ошибался раньше, — и ошибка перейдёт сюда.' : 'Пройди тест — все неверные ответы появятся здесь с разбором.'} action={<Link to="/tests" className="btn-primary">К тестам</Link>} />}
        {list.map((m) => { const c = BY_ID[m.country]; const ci = CATS.find((x) => x.v === m.cat)!; return (
          <div key={m.key} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <Link to={`/country/${c.id}`} className="flex items-center gap-3 sm:w-56"><Flag c={c} className="h-10 w-14" /><div><div className="font-semibold">{c.name}</div><div className={`text-xs ${ci.color}`}>{ci.icon} {ci.label}</div></div></Link>
            <div className="grid flex-1 grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-good/10 px-3 py-2"><div className="text-[11px] text-mute">Правильно</div><div className="font-semibold text-good">{m.correct}</div></div>
              <div className="rounded-xl bg-bad/10 px-3 py-2"><div className="text-[11px] text-mute">Твой ответ</div><div className="font-semibold text-bad">{m.answer}</div></div>
              <div className="col-span-2 text-xs text-mute">Справка: столица — {c.capital}, {CONT[c.continent].name}, {c.subregion}, население {fmtPop(c.population)}. {m.count > 1 && <b className="text-warn">Ошибка повторялась {m.count} раза.</b>}</div>
            </div>
            <div className="flex gap-2 sm:flex-col">
              {!m.resolved && <button className="btn-ghost px-3 py-2 text-xs" onClick={() => repeat([m])}>Проверить</button>}
              <button className="btn-ghost px-3 py-2 text-xs" onClick={() => act((pp) => { pp.mistakes = pp.mistakes.filter((x) => x.key !== m.key); })}>Удалить</button>
            </div>
          </div>); })}
      </div>
    </Page>
  );
}
