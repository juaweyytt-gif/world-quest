import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import GeoMap from '../components/GeoMap';
import { Page, PageHead, Stat, Bar, Ring } from '../components/ui';
import { COUNTRIES, CONTINENTS, TOTAL, dateKey } from '../lib/countries';
import { useProfile, studiedCount, skillAccuracy, masteryOf, streakOf, bestStreak, levelOf, Skill } from '../lib/store';
import { allQuests, questDone } from '../lib/gamify';
import { SKILL_LABEL } from '../lib/quiz';

const MCOL = { good: '#22a06b', review: '#c99a1c', none: '#3b4a63' } as const;

export default function Progress() {
  const p = useProfile(); const nav = useNavigate();
  const studied = studiedCount(p);
  const acc = (['flag', 'capital', 'location'] as Skill[]).map((s) => ({ s, ...skillAccuracy(p, s) }));
  const best = p.tests.filter((t) => t.total >= 10).reduce((a, t) => Math.max(a, Math.round((t.correct / t.total) * 100)), 0);
  const quests = allQuests(p).filter(questDone).length;
  const mastery = useMemo(() => Object.fromEntries(COUNTRIES.map((c) => [c.id, masteryOf(p, c.id)])), [p]);
  const colorOf = useMemo(() => (id: string) => MCOL[mastery[id] as keyof typeof MCOL] ?? null, [mastery]);
  const counts = { good: 0, review: 0, none: 0 }; for (const v of Object.values(mastery)) counts[v as keyof typeof counts]++;
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); const k = dateKey(d); return { k, d, xp: p.days[k]?.xp ?? 0, acc: p.days[k]?.answers ? p.days[k].correct / p.days[k].answers : null }; });
  const maxXp = Math.max(50, ...days.map((d) => d.xp));
  const lv = levelOf(p.xp);
  const hist = p.tests.slice(0, 20).reverse();

  return (
    <Page wide>
      <PageHead icon="chart" title="Мой прогресс" sub="Вся статистика обучения в одном месте" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Изучено стран" value={studied} sub={`из ${TOTAL}`} icon="check" />
        <Stat label="Осталось" value={TOTAL - studied} sub="стран впереди" icon="globe" accent="text-violet" />
        <Stat label="Мир изучен" value={`${Math.round((studied / TOTAL) * 100)}%`} sub={<Bar value={studied / TOTAL} h="h-1" />} icon="target" />
        <Stat label="Всего XP" value={p.xp.toLocaleString('ru-RU')} sub={`уровень ${lv.level} · ${lv.title}`} icon="zap" accent="text-warn" />
        <Stat label="Серия дней" value={`${streakOf(p)} 🔥`} sub={`рекорд: ${bestStreak(p)}`} icon="flame" accent="text-warn" />
        <Stat label="Квестов пройдено" value={quests} sub={`лучший тест: ${best}%`} icon="trophy" accent="text-violet" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h3 className="font-semibold">Успеваемость</h3>
          <div className="mt-4 space-y-4">
            {acc.map((a) => (
              <div key={a.s} className="flex items-center gap-4">
                <Ring value={a.pct / 100} size={56} stroke={5}><span className="text-xs font-bold">{a.pct}%</span></Ring>
                <div className="flex-1"><div className="font-medium">{SKILL_LABEL[a.s]}</div><div className="text-xs text-mute">{a.c} верно · {a.w} ошибок · знаешь {a.known} из {TOTAL}</div><Bar value={a.known / TOTAL} className="mt-2" h="h-1.5" /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Активность за 14 дней</h3><span className="text-xs text-mute">XP в день</span></div>
          <div className="mt-5 flex h-44 gap-1.5">
            {days.map((d) => (
              <div key={d.k} className="group flex flex-1 flex-col items-center gap-1.5">
                <div className="relative flex w-full flex-1 items-end">
                  <div className="w-full rounded-t-md bg-gradient-to-t from-cyan/60 to-violet/80 transition-all group-hover:brightness-125" style={{ height: `${Math.max(d.xp ? 4 : 1.5, (d.xp / maxXp) * 100)}%`, opacity: d.xp ? 1 : 0.25 }} />
                  <div className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-panel2 px-2 py-0.5 text-[10px] group-hover:block">{d.xp} XP{d.acc !== null ? ` · ${Math.round(d.acc * 100)}%` : ''}</div>
                </div>
                <span className={`text-[9px] ${d.k === dateKey() ? 'font-bold text-cyan' : 'text-mute'}`}>{d.d.getDate()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-0">
          <h3 className="font-semibold">Карта знаний</h3>
          <div className="flex flex-wrap gap-3 text-xs text-mute">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full" style={{ background: MCOL.good }} />Хорошо изучены · {counts.good}</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full" style={{ background: MCOL.review }} />Нужно повторить · {counts.review}</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full" style={{ background: MCOL.none }} />Не изучены · {counts.none}</span>
          </div>
        </div>
        <GeoMap mode="flat" colorOf={colorOf} onPick={(id) => id && nav(`/country/${id}`)} className="h-[320px] md:h-[460px]" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-semibold">Континенты</h3>
          <div className="mt-4 space-y-3">
            {CONTINENTS.map((c) => { const ids = COUNTRIES.filter((x) => x.continent === c.id).map((x) => x.id); const s = studiedCount(p, ids); const g = ids.filter((id) => mastery[id] === 'good').length; return (
              <div key={c.id}><div className="flex justify-between text-sm"><span>{c.emoji} {c.name}</span><span className="text-mute">{s}/{ids.length} · хорошо {g}</span></div>
                <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-line/50"><div style={{ width: `${(g / ids.length) * 100}%`, background: MCOL.good }} /><div style={{ width: `${((s - g > 0 ? s - g : 0) / ids.length) * 100}%`, background: MCOL.review }} /></div></div>); })}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold">Результаты тестов</h3>
          {hist.length ? (
            <svg viewBox="0 0 400 160" className="mt-4 w-full">
              {[0, 50, 100].map((y) => <g key={y}><line x1="28" x2="396" y1={140 - y * 1.25} y2={140 - y * 1.25} stroke="rgb(var(--line))" strokeDasharray="3 4" /><text x="0" y={144 - y * 1.25} fontSize="10" fill="rgb(var(--mute))">{y}%</text></g>)}
              <polyline fill="none" stroke="url(#lg)" strokeWidth="2.5" strokeLinejoin="round" points={hist.map((t, i) => `${28 + (i * 368) / Math.max(1, hist.length - 1)},${140 - (t.correct / t.total) * 125}`).join(' ')} />
              <defs><linearGradient id="lg"><stop offset="0" stopColor="rgb(var(--cyan))" /><stop offset="1" stopColor="rgb(var(--violet))" /></linearGradient></defs>
              {hist.map((t, i) => <circle key={i} cx={28 + (i * 368) / Math.max(1, hist.length - 1)} cy={140 - (t.correct / t.total) * 125} r="3.5" fill="rgb(var(--panel))" stroke="rgb(var(--cyan))" strokeWidth="2"><title>{t.title}: {Math.round((t.correct / t.total) * 100)}%</title></circle>)}
            </svg>
          ) : <p className="mt-4 text-sm text-mute">Пройди первый тест — здесь появится график.</p>}
        </div>
      </div>
    </Page>
  );
}
