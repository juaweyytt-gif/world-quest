import { Link, useNavigate } from 'react-router-dom';
import { Page, PageHead, Bar, Icon, Ring, Flag } from '../components/ui';
import { CONTINENTS, byContinent, COUNTRIES, TOTAL, countriesWord } from '../lib/countries';
import { useProfile, studiedCount, dueCards, countryStatus } from '../lib/store';

export default function Learn() {
  const p = useProfile(); const nav = useNavigate();
  const all = COUNTRIES.map((c) => c.id);
  const due = dueCards(p, all);
  const studied = studiedCount(p);
  const recent = COUNTRIES.filter((c) => countryStatus(p, c.id) === 'learning').slice(0, 8);
  return (
    <Page>
      <PageHead icon="book" title="Обучение" sub="Изучай страны по континентам: карточки, интервальное повторение и тесты" />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card relative overflow-hidden p-6 lg:col-span-2">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br from-cyan/25 to-violet/25 blur-3xl" />
          <div className="label">Повторение на сегодня</div>
          <div className="mt-2 font-display text-3xl font-bold">{due.length ? `${due.length} ${due.length === 1 ? 'карточка' : due.length < 5 ? 'карточки' : 'карточек'}` : 'Новые страны ждут'}</div>
          <p className="mt-1 max-w-md text-sm text-mute">{due.length ? 'Система интервального повторения подобрала страны, которые пора освежить в памяти.' : 'Повторять пока нечего — начни новую сессию карточек со случайными странами.'}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className="btn-primary" onClick={() => nav('/flashcards', { state: { title: due.length ? 'Повторение' : 'Новые страны' } })}><Icon name="layers" className="h-4 w-4" />{due.length ? 'Повторить' : 'Начать сессию'}</button>
            <Link to="/tests" className="btn-ghost">Проверить себя</Link>
          </div>
        </div>
        <div className="card flex items-center gap-5 p-6">
          <Ring value={studied / TOTAL} size={92} stroke={8}><div><div className="font-display text-xl font-bold">{studied}</div><div className="text-[10px] text-mute">из {TOTAL}</div></div></Ring>
          <div><div className="font-semibold">Изучено стран</div><div className="mt-1 text-sm text-mute">Осталось {TOTAL - studied}. Страна считается изученной после ответа «Знаю» в карточках.</div></div>
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-display text-lg font-bold">Континенты</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CONTINENTS.map((c, i) => {
          const list = byContinent(c.id); const ids = list.map((x) => x.id); const s = studiedCount(p, ids); const pct = s / ids.length;
          return (
            <Link key={c.id} to={`/learn/${c.id}`} style={{ animationDelay: `${i * 50}ms` }} className="card group relative overflow-hidden p-5 transition-all animate-fadeUp hover:-translate-y-1 hover:shadow-glow">
              <div className="absolute -right-6 -top-6 text-[90px] opacity-10 transition group-hover:scale-110 group-hover:opacity-20">{c.emoji}</div>
              <div className="flex items-center gap-3"><span className="text-3xl">{c.emoji}</span><div><div className="font-display text-lg font-bold">{c.name}</div><div className="text-xs text-mute">{ids.length} {countriesWord(ids.length)}</div></div></div>
              <div className="mt-4 flex -space-x-2">{list.slice(0, 7).map((x) => <Flag key={x.id} c={x} className="h-6 w-8 ring-2 ring-panel" />)}<span className="grid h-6 place-items-center pl-3 text-xs text-mute">+{Math.max(0, ids.length - 7)}</span></div>
              <div className="mt-4 flex justify-between text-xs"><span className="text-mute">Изучено {s} из {ids.length}</span><span className="font-semibold" style={{ color: c.color }}>{Math.round(pct * 100)}%</span></div>
              <Bar value={pct} className="mt-1.5" />
            </Link>
          );
        })}
      </div>

      {recent.length > 0 && (<>
        <h2 className="mb-3 mt-8 font-display text-lg font-bold">Продолжить изучение</h2>
        <div className="flex flex-wrap gap-2">{recent.map((c) => <Link key={c.id} to={`/country/${c.id}`} className="chip py-1.5 text-sm text-ink hover:border-cyan/50"><Flag c={c} className="h-4 w-6" rounded="rounded-sm" />{c.name}</Link>)}</div>
      </>)}
    </Page>
  );
}
