import { useMemo, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bar, Flag, Icon } from '../components/ui';
import GeoMap from '../components/GeoMap';
import { BY_ID, CONT, COUNTRIES, fmtArea, fmtPop, shuffle } from '../lib/countries';
import { useProfile, dueCards, rateCard, Rating, today } from '../lib/store';
import { act } from '../lib/actions';

type Face = 'flag' | 'capital' | 'map';
interface Card { id: string; face: Face }
const FACE_Q: Record<Face, string> = { flag: 'Какая это страна?', capital: 'Какая столица у этой страны?', map: 'Какая страна выделена на карте?' };

export default function Flashcards() { const loc = useLocation(); return <Session key={loc.key} />; }

function Session() {
  const loc = useLocation(); const nav = useNavigate(); const p = useProfile();
  const st = (loc.state || {}) as { ids?: string[]; title?: string; all?: boolean };
  const scope = st.ids?.length ? st.ids : COUNTRIES.map((c) => c.id);
  const [force, setForce] = useState(!!st.all);
  const initial = useMemo<Card[]>(() => {
    const due = dueCards(p, scope);
    const fresh = shuffle(scope.filter((id) => !p.countries[id]?.srs)).slice(0, Math.max(0, 12 - due.length));
    let ids = [...due.slice(0, 15), ...fresh];
    if (!ids.length && force) ids = shuffle(scope).slice(0, 12);
    const faces: Face[] = ['flag', 'capital', 'map'];
    return ids.map((id, i) => ({ id, face: faces[i % 3] }));
  }, [force]);
  const [queue, setQueue] = useState<Card[]>(initial);
  useEffect(() => setQueue(initial), [initial]);
  const [flip, setFlip] = useState(false);
  const [stats, setStats] = useState({ know: 0, repeat: 0, hard: 0 });
  const [doneN, setDoneN] = useState(0);
  const total = initial.length;
  const card = queue[0];

  const rate = (r: Rating) => {
    if (!card) return;
    act((pp) => { rateCard(pp, card.id, r); if (queue.length === 1 && r === 'know') today(pp).flash++; });
    setStats((s) => ({ ...s, [r]: s[r] + 1 }));
    const rest = queue.slice(1);
    if (r !== 'know') { const pos = Math.min(rest.length, r === 'hard' ? 2 : 5); rest.splice(pos, 0, { ...card, face: card.face === 'flag' ? 'map' : 'flag' }); }
    else setDoneN((n) => n + 1);
    setFlip(false); setQueue(rest);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!card) return;
      if (!flip && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); setFlip(true); }
      else if (flip && e.key === '1') rate('know'); else if (flip && e.key === '2') rate('repeat'); else if (flip && e.key === '3') rate('hard');
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  if (!total) return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <div className="text-5xl">🎉</div>
      <h2 className="mt-4 font-display text-2xl font-bold">Всё повторено!</h2>
      <p className="mt-2 text-mute">По этим странам нет карточек к повторению. Интервальная система напомнит, когда придёт время.</p>
      <div className="mt-6 flex justify-center gap-3"><button className="btn-primary" onClick={() => setForce(true)}>Повторить всё равно</button><button className="btn-ghost" onClick={() => nav(-1)}>Назад</button></div>
    </div>
  );
  if (!card) return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center animate-pop">
      <div className="text-5xl">🏁</div>
      <h2 className="mt-4 font-display text-2xl font-bold">Сессия завершена</h2>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="card p-4"><div className="font-display text-2xl font-bold text-good">{stats.know}</div><div className="text-xs text-mute">Знаю</div></div>
        <div className="card p-4"><div className="font-display text-2xl font-bold text-warn">{stats.repeat}</div><div className="text-xs text-mute">Повторить</div></div>
        <div className="card p-4"><div className="font-display text-2xl font-bold text-bad">{stats.hard}</div><div className="text-xs text-mute">Сложно</div></div>
      </div>
      <p className="mt-4 text-sm text-mute">Сложные карточки вернутся через минуту, «повторить» — через 10 минут, знакомые — через дни и недели.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button className="btn-primary" onClick={() => nav('/flashcards', { state: { ...st, nonce: Date.now() }, replace: true })}>Ещё сессия</button>
        <Link to="/learn" className="btn-ghost">К обучению</Link>
      </div>
    </div>
  );

  const c = BY_ID[card.id];
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-24 pt-5 md:px-8">
      <div className="flex items-center gap-3">
        <button onClick={() => nav(-1)} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-mute hover:text-ink"><Icon name="x" className="h-4 w-4" /></button>
        <div className="flex-1"><div className="flex justify-between text-xs text-mute"><span className="font-semibold text-ink">{st.title || 'Карточки'}</span><span>выучено {doneN} / {total}</span></div><Bar value={doneN / total} className="mt-1.5" /></div>
      </div>

      <div key={card.id + card.face + queue.length} className="mt-6 [perspective:1400px] animate-fadeUp">
        <div className="relative min-h-[440px] transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: flip ? 'rotateY(180deg)' : 'none' }}>
          {/* лицевая сторона */}
          <div className="card absolute inset-0 flex flex-col items-center justify-center p-6 backface-hidden">
            <div className="label">{FACE_Q[card.face]}</div>
            {card.face === 'flag' && <Flag c={c} className="mt-6 h-44 w-64" rounded="rounded-xl" />}
            {card.face === 'capital' && <div className="mt-6 text-center"><Flag c={c} className="mx-auto h-12 w-16" /><div className="mt-4 font-display text-3xl font-bold">{c.name}</div></div>}
            {card.face === 'map' && <GeoMap mode="globe" selected={c.id} focus={c.id} labels={false} hover={false} controls={false} className="mt-4 h-64 w-full" />}
            <button onClick={() => setFlip(true)} className="btn-primary mt-8 px-8">Показать ответ <span className="text-[10px] opacity-60">Пробел</span></button>
          </div>
          {/* обратная сторона */}
          <div className="card absolute inset-0 flex flex-col overflow-hidden backface-hidden [transform:rotateY(180deg)]">
            <div className="flex items-center gap-4 border-b border-line/50 p-5">
              <Flag c={c} className="h-14 w-20" />
              <div><div className="font-display text-2xl font-bold">{c.name}</div><div className="text-sm text-mute">{CONT[c.continent].emoji} {c.subregion}</div></div>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 p-5 text-sm">
              <div><div className="text-xs text-mute">Столица</div><div className={`font-semibold ${card.face === 'capital' ? 'text-cyan text-lg' : ''}`}>{c.capital}</div></div>
              <div><div className="text-xs text-mute">Население</div><div className="font-semibold">{fmtPop(c.population)}</div></div>
              <div><div className="text-xs text-mute">Площадь</div><div className="font-semibold">{fmtArea(c.area)}</div></div>
              <div><div className="text-xs text-mute">Соседи</div><div className="font-semibold">{c.borders.length ? c.borders.slice(0, 4).map((b) => BY_ID[b].name).join(', ') + (c.borders.length > 4 ? '…' : '') : 'нет'}</div></div>
              <div className="col-span-2 rounded-xl bg-panel2/60 p-3 text-[13px]">💡 {c.facts[0]}</div>
            </div>
            <div className="grid grid-cols-3 gap-2 p-4 pt-0">
              <button onClick={() => rate('know')} className="btn border border-good/40 bg-good/15 text-good hover:bg-good/25">Знаю <span className="opacity-50">1</span></button>
              <button onClick={() => rate('repeat')} className="btn border border-warn/40 bg-warn/15 text-warn hover:bg-warn/25">Повторить <span className="opacity-50">2</span></button>
              <button onClick={() => rate('hard')} className="btn border border-bad/40 bg-bad/15 text-bad hover:bg-bad/25">Сложно <span className="opacity-50">3</span></button>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-mute">Ответ «Знаю» отмечает страну изученной и откладывает карточку на всё больший срок.</p>
    </div>
  );
}
