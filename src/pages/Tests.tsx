import { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Page, PageHead, Icon, Seg, Bar, Modal, Flag } from '../components/ui';
import { COUNTRIES, CONTINENTS, ContinentId, searchCountries, TOTAL } from '../lib/countries';
import { useProfile, skillAccuracy, weakness, Skill } from '../lib/store';
import { act } from '../lib/actions';
import { MODES, QuizConfig, Difficulty, QType, SKILL_LABEL } from '../lib/quiz';
import { startQuiz } from './Quiz';

const SKILL_ICON: Record<Skill, string> = { flag: 'flag', location: 'pin', capital: 'city' };
const SKILL_GRAD: Record<Skill, string> = { flag: 'from-cyan to-teal', location: 'from-violet to-cyan', capital: 'from-warn to-violet' };

export function CountryPicker({ open, onClose, value, onChange }: { open: boolean; onClose: () => void; value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState('');
  const list = q ? searchCountries(q, 40) : COUNTRIES;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="flex items-center justify-between"><h3 className="font-display text-lg font-bold">Выбор стран</h3><button onClick={onClose} className="text-mute hover:text-ink"><Icon name="x" /></button></div>
      <input className="input mt-4" placeholder="Поиск…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <div className="mt-3 flex flex-wrap gap-2">
        {CONTINENTS.map((c) => { const ids = COUNTRIES.filter((x) => x.continent === c.id).map((x) => x.id); const all = ids.every((i) => value.includes(i)); return <button key={c.id} onClick={() => onChange(all ? value.filter((v) => !ids.includes(v)) : [...new Set([...value, ...ids])])} className={`chip ${all ? '!border-cyan !text-ink' : ''}`}>{c.emoji} {c.name}</button>; })}
        <button className="chip" onClick={() => onChange([])}>Очистить</button>
      </div>
      <div className="mt-3 grid max-h-[46vh] grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
        {list.map((c) => (
          <label key={c.id} className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-panel2 ${value.includes(c.id) ? 'bg-cyan/10' : ''}`}>
            <input type="checkbox" checked={value.includes(c.id)} onChange={() => toggle(c.id)} className="accent-cyan" />
            <Flag c={c} className="h-4 w-6" rounded="rounded-sm" /> {c.name}
          </label>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between"><span className="text-sm text-mute">Выбрано: {value.length}</span><button className="btn-primary" onClick={onClose}>Готово</button></div>
    </Modal>
  );
}

export default function Tests() {
  const p = useProfile(); const nav = useNavigate();
  const [tab, setTab] = useState<Skill>('flag');
  const [conts, setConts] = useState<ContinentId[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [pick, setPick] = useState(false);
  const s = p.settings;
  const [timed, setTimed] = useState(false);
  const set = (fn: (x: typeof s) => void) => act((pp) => fn(pp.settings));

  const pool = useMemo(() => picked.length ? picked : conts.length ? COUNTRIES.filter((c) => conts.includes(c.continent)).map((c) => c.id) : COUNTRIES.map((c) => c.id), [picked, conts]);
  const scopeLabel = picked.length ? `${picked.length} выбранных стран` : conts.length ? conts.map((c) => CONTINENTS.find((x) => x.id === c)!.name).join(', ') : 'Весь мир';
  const base = (title: string, types: QType[], extra: Partial<QuizConfig> = {}): QuizConfig => ({ title, kind: 'practice', types, pool, count: Math.min(s.defaultCount, pool.length * types.length), difficulty: s.difficulty, adaptive: true, input: 'choice', timer: timed ? s.timer : 0, ...extra });
  const weakPool = useMemo(() => COUNTRIES.map((c) => ({ id: c.id, w: weakness(p, c.id) })).filter((x) => x.w > 0).sort((a, b) => b.w - a.w).slice(0, 30).map((x) => x.id), [p]);
  const activeMistakes = p.mistakes.filter((m) => !m.resolved).length;

  return (
    <Page>
      <PageHead icon="test" title="Тесты" sub="Флаги, расположение и столицы — три независимых направления" />

      <div className="grid gap-3 md:grid-cols-3">
        {(['flag', 'location', 'capital'] as Skill[]).map((sk) => { const a = skillAccuracy(p, sk); return (
          <button key={sk} onClick={() => setTab(sk)} className={`card p-4 text-left transition hover:-translate-y-0.5 ${tab === sk ? 'ring-1 ring-cyan/50' : ''}`}>
            <div className="flex items-center gap-3"><div className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${SKILL_GRAD[sk]} text-[#04121c]`}><Icon name={SKILL_ICON[sk]} /></div>
              <div className="flex-1"><div className="font-semibold">{SKILL_LABEL[sk]}</div><div className="text-xs text-mute">точность {a.pct}% · {a.total} ответов</div></div>
              <div className="text-right"><div className="font-display text-lg font-bold">{a.known}</div><div className="text-[10px] text-mute">из {TOTAL}</div></div></div>
            <Bar value={a.known / TOTAL} className="mt-3" h="h-1.5" color={SKILL_GRAD[sk]} />
          </button>); })}
      </div>

      <div className="card mt-4 grid gap-4 p-4 md:grid-cols-2 lg:grid-cols-4">
        <div><div className="label mb-2">Вопросов</div><Seg value={String(s.defaultCount)} onChange={(v) => set((x) => { x.defaultCount = +v; })} options={[10, 20, 50, 100].map((n) => ({ v: String(n), label: n }))} /></div>
        <div><div className="label mb-2">Сложность</div><Seg value={s.difficulty} onChange={(v: Difficulty) => set((x) => { x.difficulty = v; })} options={[{ v: 'easy', label: 'Лёгкая' }, { v: 'medium', label: 'Средняя' }, { v: 'hard', label: 'Сложная' }]} /></div>
        <div><div className="label mb-2">Режим</div><Seg value={timed ? 't' : 'p'} onChange={(v) => setTimed(v === 't')} options={[{ v: 'p', label: 'Тренировка' }, { v: 't', label: `На время · ${s.timer}с` }]} /></div>
        <div><div className="label mb-2">Охват</div><button onClick={() => setPick(true)} className="btn-ghost w-full justify-between py-2 text-xs"><span className="truncate">{scopeLabel}</span><Icon name="settings" className="h-4 w-4" /></button></div>
        <div className="flex flex-wrap gap-2 md:col-span-2 lg:col-span-4">
          {CONTINENTS.map((c) => { const on = conts.includes(c.id); return <button key={c.id} onClick={() => { setPicked([]); setConts(on ? conts.filter((x) => x !== c.id) : [...conts, c.id]); }} className={`chip transition ${on ? '!border-cyan/70 bg-cyan/10 !text-ink' : 'hover:text-ink'}`}>{c.emoji} {c.name}</button>; })}
          {(conts.length > 0 || picked.length > 0) && <button className="chip hover:text-ink" onClick={() => { setConts([]); setPicked([]); }}>✕ весь мир</button>}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <Seg value={tab} onChange={setTab} options={[{ v: 'flag', label: '🚩 Флаги' }, { v: 'location', label: '📍 Расположение' }, { v: 'capital', label: '🏛️ Столицы' }]} />
      </div>
      <div key={tab} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODES[tab].map((m, i) => (
          <button key={m.id} style={{ animationDelay: `${i * 40}ms` }} onClick={() => startQuiz(nav, base(m.title, m.types, { pool: m.all ? COUNTRIES.map((c) => c.id) : pool, count: m.all ? TOTAL : Math.min(s.defaultCount, pool.length * m.types.length), input: m.input || 'choice', noHints: m.noHints, mapRegion: m.region === 'auto' ? 'auto' : null, difficulty: m.noHints ? 'hard' : s.difficulty }))}
            className="card group flex items-start gap-4 p-5 text-left transition-all animate-fadeUp hover:-translate-y-1 hover:border-cyan/50 hover:shadow-glow">
            <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${SKILL_GRAD[tab]} text-[#04121c]`}><Icon name={m.icon} /></div>
            <div className="flex-1"><div className="font-semibold">{m.title}</div><div className="mt-0.5 text-sm text-mute">{m.text}</div>
              <div className="mt-2 text-[11px] text-mute">{m.all ? `${TOTAL} вопросов · весь мир` : `${Math.min(s.defaultCount, pool.length * m.types.length)} вопросов · ${scopeLabel}`}</div></div>
            <Icon name="play" className="h-4 w-4 text-mute transition group-hover:text-cyan" />
          </button>
        ))}
      </div>
      {tab === 'capital' && (
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="label mr-1 self-center">Быстрый старт:</span>
          {[...CONTINENTS.filter((c) => !c.id.includes('america')).map((c) => ({ l: `Столицы ${c.gen}`, ids: COUNTRIES.filter((x) => x.continent === c.id).map((x) => x.id) })), { l: 'Столицы Америки', ids: COUNTRIES.filter((x) => x.continent.includes('america')).map((x) => x.id) }, { l: 'Все столицы мира', ids: COUNTRIES.map((x) => x.id) }].map((x) => (
            <button key={x.l} className="chip hover:border-cyan/60 hover:text-ink" onClick={() => startQuiz(nav, base(x.l, ['country2capital', 'capital2country'], { pool: x.ids, count: x.ids.length === TOTAL ? TOTAL : Math.min(Math.max(s.defaultCount, x.ids.length), x.ids.length) }))}>{x.l}</button>
          ))}
        </div>
      )}

      <h2 className="mb-3 mt-10 font-display text-lg font-bold">Особые режимы</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 font-semibold"><Icon name="shuffle" className="h-5 w-5 text-cyan" />Случайный тест</div>
          <p className="mt-1 text-sm text-mute">Флаги, карта и столицы вперемешку</p>
          <div className="mt-3 grid grid-cols-4 gap-1.5">{[10, 20, 50, 100].map((n) => <button key={n} className="btn-ghost px-0 py-2 text-xs" onClick={() => startQuiz(nav, base(`Случайный тест · ${n}`, ['flag2country', 'country2flag', 'map', 'country2capital', 'capital2country', 'neighbors'], { kind: 'random', count: n, pool: picked.length || conts.length ? pool : COUNTRIES.map((c) => c.id) }))}>{n}</button>)}</div>
        </div>
        <button disabled={!weakPool.length} onClick={() => startQuiz(nav, base('Слабые места', ['flag2country', 'map', 'country2capital'], { kind: 'weak', pool: weakPool, count: Math.min(20, weakPool.length * 3), adaptive: false }))} className="card p-5 text-left transition hover:border-warn/50 disabled:opacity-50">
          <div className="flex items-center gap-2 font-semibold"><Icon name="target" className="h-5 w-5 text-warn" />Слабые места</div>
          <p className="mt-1 text-sm text-mute">{weakPool.length ? `Страны, где ты ошибаешься чаще всего (${weakPool.length})` : 'Появится после первых ошибок'}</p>
        </button>
        <Link to="/mistakes" className="card p-5 transition hover:border-bad/50">
          <div className="flex items-center gap-2 font-semibold"><Icon name="alert" className="h-5 w-5 text-bad" />Мои ошибки</div>
          <p className="mt-1 text-sm text-mute">{activeMistakes ? `${activeMistakes} неисправленных ошибок — повтори их` : 'Ошибок нет — так держать!'}</p>
        </Link>
        <Link to="/quests" className="card p-5 transition hover:border-violet/50">
          <div className="flex items-center gap-2 font-semibold"><Icon name="trophy" className="h-5 w-5 text-violet" />Итоговые экзамены</div>
          <p className="mt-1 text-sm text-mute">Сдай экзамен по континенту и получи сертификат</p>
        </Link>
      </div>

      {p.tests.length > 0 && (
        <div className="card mt-8 p-5">
          <h3 className="font-semibold">Последние тесты</h3>
          <div className="mt-3 divide-y divide-line/50 text-sm">
            {p.tests.slice(0, 6).map((t, i) => <div key={i} className="flex items-center gap-3 py-2"><span className="flex-1 truncate">{t.title}</span><span className="text-xs text-mute">{new Date(t.at).toLocaleDateString('ru-RU')}</span><span className={`w-14 text-right font-semibold ${t.correct / t.total >= 0.8 ? 'text-good' : t.correct / t.total >= 0.5 ? 'text-warn' : 'text-bad'}`}>{Math.round((t.correct / t.total) * 100)}%</span></div>)}
          </div>
        </div>
      )}
      <CountryPicker open={pick} onClose={() => setPick(false)} value={picked} onChange={(v) => { setPicked(v); }} />
    </Page>
  );
}
