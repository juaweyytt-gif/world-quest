import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import GeoMap, { Mark } from '../components/GeoMap';
import { Bar, Flag, Icon, Ring } from '../components/ui';
import { BY_ID, CONT, CONTINENTS, ContinentId, byContinent, fmtPop, matchCapital, matchCountry } from '../lib/countries';
import { useProfile, recordAnswer, addMistake, today, ProfileData, Skill, countryName, addXp } from '../lib/store';
import { act } from '../lib/actions';
import { buildQuestions, makeOptions, QuizConfig, Question, TYPE_SKILL, TYPE_LABEL, SKILL_LABEL, mistakeCat, TEXT_OK, DIFF_LABEL } from '../lib/quiz';

interface Ans { q: Question; ok: boolean; answer: string; answerId?: string | null; ms: number; hint: boolean }
const LEVELS = ['easy', 'medium', 'hard'] as const;

export function startQuiz(nav: ReturnType<typeof useNavigate>, cfg: QuizConfig) { nav('/quiz', { state: { cfg, nonce: Date.now() } }); }

function explain(q: Question) {
  const c = BY_ID[q.country];
  switch (TYPE_SKILL[q.type]) {
    case 'flag': return `Это флаг страны ${c.name} (${CONT[c.continent].name}). Столица — ${c.capital}.`;
    case 'capital': return `${c.capital} — столица страны ${c.name}. ${c.capitalNote || `Население страны — ${fmtPop(c.population)}.`}`;
    default: return `${c.name} — ${c.subregion || CONT[c.continent].name}. Соседи: ${c.borders.map((b) => BY_ID[b].name).join(', ') || 'нет сухопутных границ'}.`;
  }
}
function promptOf(q: Question) {
  const c = BY_ID[q.country];
  switch (q.type) {
    case 'flag2country': return 'Какой стране принадлежит этот флаг?';
    case 'country2flag': case 'similar': return <>Найди флаг страны <b className="text-cyan">{c.name}</b></>;
    case 'map': return <>Найди на карте: <b className="text-cyan">{c.name}</b></>;
    case 'neighbors': return 'Какая страна граничит со всеми этими государствами?';
    case 'country2capital': return <>Какой город — столица страны <b className="text-cyan">{c.name}</b>?</>;
    case 'capital2country': return <>Столицей какой страны является <b className="text-cyan">{c.capital}</b>?</>;
  }
}
const answerLabel = (q: Question, id: string) => (q.type === 'country2capital' ? BY_ID[id].capital : BY_ID[id].name);
const correctLabel = (q: Question) => (q.type === 'country2capital' ? BY_ID[q.country].capital : BY_ID[q.country].name);

export default function Quiz() {
  const loc = useLocation();
  const st = loc.state as { cfg: QuizConfig; nonce: number } | null;
  if (!st?.cfg) return <Navigate to="/tests" replace />;
  return <Runner key={st.nonce} cfg={st.cfg} />;
}

function Runner({ cfg }: { cfg: QuizConfig }) {
  const p = useProfile();
  const nav = useNavigate();
  const qs = useMemo(() => buildQuestions(cfg, p), []);
  const [idx, setIdx] = useState(0);
  const [level, setLevel] = useState(LEVELS.indexOf(cfg.difficulty));
  const [ans, setAns] = useState<Ans[]>([]);
  const [cur, setCur] = useState<Ans | null>(null);
  const [hint, setHint] = useState(false);
  const [text, setText] = useState('');
  const [t0, setT0] = useState(Date.now());
  const [start] = useState(Date.now());
  const [left, setLeft] = useState(cfg.timer);
  const [run, setRun] = useState({ ok: 0, bad: 0 });
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const q = qs[idx];
  const options = useMemo(() => (q ? makeOptions(q, level) : []), [idx, q && level]);
  const [hidden, setHidden] = useState<string[]>([]);
  const textMode = cfg.input === 'text' && q && TEXT_OK.includes(q.type);
  const region: ContinentId | null = q && q.type === 'map' ? (cfg.mapRegion === 'auto' ? BY_ID[q.country].continent : cfg.mapRegion ?? null) : null;

  useEffect(() => { setT0(Date.now()); setLeft(cfg.timer); setHint(false); setHidden([]); setText(''); setTimeout(() => inputRef.current?.focus(), 50); }, [idx]);
  // таймер
  useEffect(() => {
    if (!cfg.timer || cur || done || !q) return;
    const end = Date.now() + cfg.timer * 1000;
    const t = setInterval(() => {
      const l = Math.max(0, (end - Date.now()) / 1000); setLeft(l);
      if (l <= 0) { clearInterval(t); answer(null, 'Время вышло'); }
    }, 100);
    return () => clearInterval(t);
  }, [idx, cur, done]);

  function answer(id: string | null, typed?: string) {
    if (cur || !q) return;
    const c = BY_ID[q.country];
    let ok: boolean;
    if (typed !== undefined && id === null && typed !== 'Время вышло') ok = q.type === 'country2capital' ? matchCapital(typed, c) : matchCountry(typed, c);
    else ok = id === q.country;
    const a: Ans = { q, ok, answer: typed ?? (id ? answerLabel(q, id) : 'Мимо'), answerId: id, ms: Date.now() - t0, hint };
    setCur(a); setAns((x) => [...x, a]);
    const sk = TYPE_SKILL[q.type];
    const xp = Math.round((10 + (level === 2 ? 5 : 0) + (textMode ? 5 : 0) + (cfg.timer ? 2 : 0)) * (hint ? 0.5 : 1));
    act((pp) => {
      recordAnswer(pp, q.country, sk, ok, xp);
      if (!ok) addMistake(pp, { country: q.country, cat: mistakeCat(q.type, id, q.country), qtype: q.type, question: TYPE_LABEL[q.type], correct: correctLabel(q), answer: a.answer });
    });
    // адаптивная сложность
    if (cfg.adaptive !== false) {
      const r = ok ? { ok: run.ok + 1, bad: 0 } : { ok: 0, bad: run.bad + 1 };
      if (r.ok >= 3 && level < 2) { setLevel(level + 1); r.ok = 0; }
      if (r.bad >= 2 && level > 0) { setLevel(level - 1); r.bad = 0; }
      setRun(r);
    }
  }
  function next() {
    setCur(null);
    if (idx + 1 >= qs.length) finish(); else setIdx(idx + 1);
  }
  function finish() {
    const all = cur && !ans.includes(cur) ? [...ans, cur] : ans;
    const correct = all.filter((a) => a.ok).length; const pct = all.length ? correct / all.length : 0;
    const time = Date.now() - start;
    act((pp) => {
      const d = today(pp); d.tests++;
      const skills = new Set(all.map((a) => TYPE_SKILL[a.q.type]));
      if (skills.has('capital')) d.capitalTests++;
      if (skills.has('flag')) d.flagTests++;
      pp.tests.unshift({ at: Date.now(), title: cfg.title, kind: cfg.kind, total: all.length, correct, time, skill: skills.size === 1 ? [...skills][0] : 'mixed' });
      pp.tests = pp.tests.slice(0, 200);
      if (all.length >= 10 && correct === all.length) pp.perfect++;
      if (cfg.timer && all.length >= 10 && pct >= 0.9) pp.timedGood++;
      if (cfg.exam) {
        const e = (pp.exams[cfg.exam] ||= { best: 0, passed: false, level: 0, at: 0, attempts: 0 });
        e.attempts++; e.best = Math.max(e.best, Math.round(pct * 100)); e.at = Date.now(); e.time = time;
        if (pct >= 0.8) { if (!e.passed) addXp(pp, 200); e.passed = true; e.level = Math.min(3, Math.max(e.level, LEVELS.indexOf(cfg.difficulty) + 1)); }
      }
    });
    setDone(true);
  }

  // клавиатура
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (done) return;
      if (cur && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); return; }
      if (!cur && !textMode && q && q.type !== 'map' && /^[1-4]$/.test(e.key)) { const o = options[+e.key - 1]; if (o && !hidden.includes(o)) answer(o); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  if (!qs.length) return <div className="p-10 text-center text-mute">Недостаточно стран для теста. <Link className="text-cyan" to="/tests">Назад к тестам</Link></div>;
  if (done) return <Results cfg={cfg} ans={ans} time={Date.now() - start} p={p} />;

  const c = BY_ID[q.country];
  const marks: Record<string, Mark> | undefined = q.type === 'map'
    ? cur ? { ...(cur.answerId && !cur.ok ? { [cur.answerId]: 'bad' as Mark } : {}), [q.country]: cur.ok ? 'good' : 'target' }
      : hint ? Object.fromEntries(byContinent(c.continent).map((x) => [x.id, 'hint' as Mark])) : undefined
    : undefined;

  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 pb-24 pt-5 md:px-8 md:pb-8">
      <div className="flex items-center gap-3">
        <button onClick={() => (ans.length ? finish() : nav(-1))} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-mute hover:text-ink" aria-label="Завершить"><Icon name="x" className="h-4 w-4" /></button>
        <div className="flex-1">
          <div className="flex justify-between text-xs text-mute"><span className="font-semibold text-ink">{cfg.title}</span><span>{idx + 1} / {qs.length}</span></div>
          <Bar value={(idx + (cur ? 1 : 0)) / qs.length} className="mt-1.5" />
        </div>
        <div className="chip"><Icon name="check" className="h-3.5 w-3.5 text-good" />{ans.filter((a) => a.ok).length}</div>
        {cfg.adaptive !== false && <div className="chip hidden sm:inline-flex">{DIFF_LABEL[LEVELS[level]]}</div>}
        {cfg.timer > 0 && <Ring value={left / cfg.timer} size={40} stroke={4} color={left < 4 ? 'rgb(var(--bad))' : undefined}><span className="text-[11px] font-bold">{Math.ceil(left)}</span></Ring>}
      </div>

      <div key={idx} className="mt-6 flex flex-1 flex-col animate-fadeUp">
        <div className="label">{TYPE_LABEL[q.type]}</div>
        <h2 className="mt-1.5 font-display text-xl font-bold md:text-2xl">{promptOf(q)}</h2>

        {q.type === 'flag2country' && <div className="mt-5 flex justify-center"><Flag c={c} className="h-40 w-56 md:h-48 md:w-64" rounded="rounded-xl" /></div>}
        {q.type === 'neighbors' && (
          <div className="mt-4 flex flex-wrap gap-2">{c.borders.map((b) => <span key={b} className="chip text-sm text-ink"><Flag c={b} className="h-4 w-6" rounded="rounded-sm" />{BY_ID[b].name}</span>)}</div>
        )}

        {q.type === 'map' ? (
          <div className="mt-4">
            <GeoMap mode="flat" region={region} onPick={(id) => !cur && answer(id)} marks={marks} focus={cur ? q.country : null} hover={!!cur || (!cfg.noHints && cfg.difficulty !== 'hard')} tooltip={!!cur} labels={false} className="h-[56vh] min-h-[320px] rounded-2xl border border-line/70" />
            {!cur && !cfg.noHints && <button onClick={() => setHint(true)} disabled={hint} className="btn-ghost mt-3 text-xs"><Icon name="sparkle" className="h-4 w-4" />{hint ? `Подсказка: ${c.subregion || CONT[c.continent].name}` : 'Подсказка (½ XP)'}</button>}
          </div>
        ) : textMode ? (
          <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!cur && text.trim()) answer(null, text.trim()); else if (cur) next(); }}>
            <input ref={inputRef} disabled={!!cur} value={text} onChange={(e) => setText(e.target.value)} placeholder={q.type === 'country2capital' ? 'Название столицы…' : 'Название страны…'} className={`input h-12 text-base ${cur ? (cur.ok ? 'border-good' : 'border-bad') : ''}`} autoComplete="off" />
            {!cur && <button className="btn-primary px-6">Ответить</button>}
          </form>
        ) : (
          <div className={`mt-6 grid gap-3 ${q.type === 'country2flag' || q.type === 'similar' ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>
            {options.map((o, i) => {
              const isFlag = q.type === 'country2flag' || q.type === 'similar';
              const state = cur ? (o === q.country ? 'good' : o === cur.answerId ? 'bad' : 'idle') : 'idle';
              const off = hidden.includes(o);
              return (
                <button key={o} disabled={!!cur || off} onClick={() => answer(o)}
                  className={`opt ${isFlag ? 'flex-col justify-center p-3' : ''} ${off ? 'opacity-20' : ''} ${state === 'good' ? '!border-good !bg-good/15' : state === 'bad' ? '!border-bad !bg-bad/15 animate-shake' : ''} disabled:hover:translate-y-0`}>
                  {!isFlag && <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-line/50 text-[11px] text-mute">{i + 1}</span>}
                  {isFlag ? <Flag c={o} className="h-24 w-full max-w-[180px] md:h-28" /> : <span className="flex-1">{answerLabel(q, o)}</span>}
                  {cur && isFlag && <span className="text-xs text-mute">{BY_ID[o].name}</span>}
                  {state === 'good' && !isFlag && <Icon name="check" className="h-5 w-5 text-good" />}
                </button>
              );
            })}
            {!cur && !cfg.noHints && hidden.length === 0 && <button onClick={() => { setHint(true); setHidden(options.filter((o) => o !== q.country).slice(0, 2)); }} className="col-span-full justify-self-start text-xs text-mute hover:text-cyan">Подсказка 50/50 (½ XP)</button>}
          </div>
        )}

        {cur && (
          <div className={`mt-5 flex flex-col gap-3 rounded-2xl border p-4 animate-pop sm:flex-row sm:items-center ${cur.ok ? 'border-good/40 bg-good/10' : 'border-bad/40 bg-bad/10'}`}>
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${cur.ok ? 'bg-good/20 text-good' : 'bg-bad/20 text-bad'}`}><Icon name={cur.ok ? 'check' : 'x'} /></div>
            <div className="flex-1">
              <div className={`font-semibold ${cur.ok ? 'text-good' : 'text-bad'}`}>{cur.ok ? 'Верно!' : `Неверно. Правильный ответ: ${correctLabel(q)}`}</div>
              <div className="mt-0.5 text-sm text-mute">{explain(q)}</div>
            </div>
            <button autoFocus onClick={next} className="btn-primary">{idx + 1 >= qs.length ? 'Результаты' : 'Далее'} <span className="hidden text-[10px] opacity-60 sm:inline">Enter</span></button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- Результаты ----------------
function Results({ cfg, ans, time, p }: { cfg: QuizConfig; ans: Ans[]; time: number; p: ProfileData }) {
  const nav = useNavigate();
  const correct = ans.filter((a) => a.ok).length; const pct = ans.length ? Math.round((correct / ans.length) * 100) : 0;
  const wrong = ans.filter((a) => !a.ok);
  const bySkill = (['flag', 'capital', 'location'] as Skill[]).map((s) => { const l = ans.filter((a) => TYPE_SKILL[a.q.type] === s); return { s, n: l.length, ok: l.filter((a) => a.ok).length }; }).filter((x) => x.n);
  const byCont = CONTINENTS.map((c) => { const l = ans.filter((a) => BY_ID[a.q.country].continent === c.id); return { c, n: l.length, ok: l.filter((a) => a.ok).length }; }).filter((x) => x.n);
  const strong = [...bySkill.map((x) => ({ label: SKILL_LABEL[x.s], r: x.ok / x.n, n: x.n })), ...byCont.map((x) => ({ label: x.c.name, r: x.ok / x.n, n: x.n }))].filter((x) => x.n >= 2);
  const strengths = strong.filter((x) => x.r >= 0.8).map((x) => x.label);
  const weak = strong.filter((x) => x.r < 0.6).map((x) => x.label);
  const passed = cfg.exam ? pct >= 80 : null;
  const mmss = `${Math.floor(time / 60000)}:${String(Math.floor((time % 60000) / 1000)).padStart(2, '0')}`;
  const avg = ans.length ? (ans.reduce((s, a) => s + a.ms, 0) / ans.length / 1000).toFixed(1).replace('.', ',') : '0';
  const wrongIds = [...new Set(wrong.map((a) => a.q.country))];
  const retryWrong = () => startQuiz(nav, { ...cfg, title: 'Работа над ошибками', kind: 'mistakes', fixed: wrong.map((a) => ({ country: a.q.country, type: a.q.type })), count: wrong.length, exam: undefined });
  const examName = cfg.exam === 'world' ? 'всему миру' : cfg.exam ? CONT[cfg.exam].name : '';
  const nextLevel = cfg.exam ? p.exams[cfg.exam]?.level ?? 0 : 0;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 md:px-8">
      <div className="card relative overflow-hidden p-6 text-center animate-pop md:p-8">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-cyan/10 via-transparent to-violet/15" />
        <div className="label">{cfg.exam ? `Итоговый экзамен · ${examName}` : cfg.title}</div>
        <div className="mt-4 flex justify-center"><Ring value={pct / 100} size={140} stroke={10}><div><div className="font-display text-4xl font-extrabold">{pct}%</div><div className="text-xs text-mute">{correct} из {ans.length}</div></div></Ring></div>
        <h2 className="mt-4 font-display text-2xl font-bold">{passed === true ? 'Экзамен сдан! 🎉' : passed === false ? 'Пока не сдан — нужно 80%' : pct >= 90 ? 'Блестяще!' : pct >= 70 ? 'Хороший результат!' : pct >= 40 ? 'Неплохо, есть куда расти' : 'Начало положено'}</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['Правильно', `${correct}`], ['Ошибок', `${wrong.length}`], ['Время', mmss], ['В среднем', `${avg} с`]].map(([l, v]) => <div key={l} className="rounded-xl bg-panel2/60 p-3"><div className="text-[11px] text-mute">{l}</div><div className="font-display text-xl font-bold">{v}</div></div>)}
        </div>
      </div>

      {passed && cfg.exam && <Certificate name={p.name} title={examName} pct={pct} level={DIFF_LABEL[cfg.difficulty]} />}
      {passed && nextLevel < 3 && <div className="mt-3 rounded-xl border border-violet/40 bg-violet/10 p-3 text-center text-sm">Открыт следующий уровень сложности экзамена: <b>{DIFF_LABEL[LEVELS[Math.min(nextLevel, 2)]]}</b></div>}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-semibold">Разбор по навыкам</h3>
          <div className="mt-4 space-y-3">
            {bySkill.map((x) => <div key={x.s}><div className="flex justify-between text-sm"><span>{SKILL_LABEL[x.s]}</span><span className="text-mute">{x.ok}/{x.n}</span></div><Bar value={x.ok / x.n} className="mt-1" color={x.ok / x.n >= 0.8 ? 'from-good to-teal' : x.ok / x.n >= 0.5 ? 'from-warn to-cyan' : 'from-bad to-warn'} /></div>)}
            {byCont.length > 1 && byCont.map((x) => <div key={x.c.id}><div className="flex justify-between text-sm"><span>{x.c.emoji} {x.c.name}</span><span className="text-mute">{x.ok}/{x.n}</span></div><Bar value={x.ok / x.n} className="mt-1" h="h-1.5" /></div>)}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold">Сильные и слабые стороны</h3>
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex gap-2"><span className="text-good">▲</span><span>{strengths.length ? `Уверенно: ${strengths.join(', ')}` : 'Сильные стороны проявятся с практикой.'}</span></div>
            <div className="flex gap-2"><span className="text-bad">▼</span><span>{weak.length ? `Стоит подтянуть: ${weak.join(', ')}` : 'Явных слабых мест нет.'}</span></div>
            <div className="rounded-xl bg-panel2/60 p-3">
              <div className="label mb-1">Рекомендации</div>
              {wrongIds.length ? <>Повтори: {wrongIds.slice(0, 8).map((id) => countryName(id)).join(', ')}{wrongIds.length > 8 ? ` и ещё ${wrongIds.length - 8}` : ''}. Пройди карточки по этим странам и тест по ошибкам — они уже сохранены в разделе «Мои ошибки».</> : 'Отличная работа! Переходи к более сложному режиму или к следующему континенту.'}
            </div>
          </div>
        </div>
      </div>

      {wrong.length > 0 && (
        <div className="card mt-4 p-5">
          <h3 className="font-semibold">Список ошибок</h3>
          <div className="mt-3 divide-y divide-line/50">
            {wrong.map((a, i) => (
              <Link to={`/country/${a.q.country}`} key={i} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                <Flag c={a.q.country} className="h-6 w-9" />
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{BY_ID[a.q.country].name}</div><div className="text-xs text-mute">{TYPE_LABEL[a.q.type]}</div></div>
                <div className="text-right text-xs"><div className="text-good">✓ {correctLabel(a.q)}</div><div className="text-bad line-through">{a.answer}</div></div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button className="btn-primary" onClick={() => startQuiz(nav, cfg)}><Icon name="refresh" className="h-4 w-4" />Пройти ещё раз</button>
        {wrong.length > 0 && <button className="btn-violet" onClick={retryWrong}>Повторить ошибки ({wrong.length})</button>}
        {wrongIds.length > 0 && <button className="btn-ghost" onClick={() => nav('/flashcards', { state: { ids: wrongIds, title: 'Повторение ошибок' } })}>Карточки по ошибкам</button>}
        <Link to={cfg.kind === 'exam' || cfg.kind === 'quest' ? '/quests' : '/tests'} className="btn-ghost">Готово</Link>
      </div>
    </div>
  );
}

function Certificate({ name, title, pct, level }: { name: string; title: string; pct: number; level: string }) {
  const date = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const download = () => {
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1100; const x = cv.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 1600, 1100); g.addColorStop(0, '#0a1430'); g.addColorStop(1, '#1d1240'); x.fillStyle = g; x.fillRect(0, 0, 1600, 1100);
    const b = x.createLinearGradient(0, 0, 1600, 0); b.addColorStop(0, '#38d6f5'); b.addColorStop(1, '#8b5cf6'); x.strokeStyle = b; x.lineWidth = 6; x.strokeRect(50, 50, 1500, 1000); x.lineWidth = 1.5; x.strokeRect(75, 75, 1450, 950);
    x.textAlign = 'center'; x.fillStyle = '#8c9cbd'; x.font = '600 30px Inter, sans-serif'; x.fillText('WORLD QUEST', 800, 190);
    x.fillStyle = '#ffffff'; x.font = '800 78px Unbounded, Inter, sans-serif'; x.fillText('СЕРТИФИКАТ', 800, 310);
    x.fillStyle = '#8c9cbd'; x.font = '400 34px Inter, sans-serif'; x.fillText('подтверждает, что', 800, 410);
    x.fillStyle = b; x.font = '700 84px Inter, sans-serif'; x.fillText(name, 800, 530);
    x.fillStyle = '#e8effc'; x.font = '400 38px Inter, sans-serif'; x.fillText(`успешно сдал(а) итоговый экзамен по: ${title}`, 800, 630);
    x.fillText(`Результат: ${pct}% · уровень: ${level}`, 800, 700);
    x.fillStyle = '#8c9cbd'; x.font = '400 30px Inter, sans-serif'; x.fillText(date, 800, 900);
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `world-quest-сертификат-${title}.png`; a.click();
  };
  return (
    <div className="relative mt-5 overflow-hidden rounded-2xl border-2 border-transparent p-[2px] animate-fadeUp" style={{ background: 'linear-gradient(rgb(var(--panel)),rgb(var(--panel))) padding-box, linear-gradient(120deg,rgb(var(--cyan)),rgb(var(--violet))) border-box' }}>
      <div className="px-6 py-8 text-center">
        <div className="label">Сертификат · WORLD QUEST</div>
        <div className="mt-3 text-sm text-mute">подтверждает, что</div>
        <div className="mt-1 bg-gradient-to-r from-cyan to-violet bg-clip-text font-display text-3xl font-extrabold text-transparent">{name}</div>
        <div className="mt-2 text-sm">успешно сдал(а) итоговый экзамен по: <b>{title}</b></div>
        <div className="mt-1 text-xs text-mute">Результат {pct}% · уровень «{level}» · {date}</div>
        <button onClick={download} className="btn-ghost mt-4 text-xs"><Icon name="download" className="h-4 w-4" />Скачать сертификат (PNG)</button>
      </div>
    </div>
  );
}
