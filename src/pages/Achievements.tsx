import { Link } from 'react-router-dom';
import { Page, PageHead, Bar, Icon } from '../components/ui';
import { dateKey } from '../lib/countries';
import { useProfile, levelOf, streakOf, bestStreak, addXp, LEVEL_TITLES } from '../lib/store';
import { act } from '../lib/actions';
import { ACHIEVEMENTS, dailyTasks } from '../lib/gamify';
import { DailyQuestion } from './Home';

const TIER = { bronze: 'from-[#b87333]/30 to-[#b87333]/5 ring-[#b87333]/40', silver: 'from-slate-300/25 to-slate-300/5 ring-slate-300/40', gold: 'from-warn/30 to-warn/5 ring-warn/50', legend: 'from-violet/40 to-cyan/20 ring-violet/60' };
const TIER_RU = { bronze: 'Бронза', silver: 'Серебро', gold: 'Золото', legend: 'Легенда' };

export default function Achievements() {
  const p = useProfile();
  const lv = levelOf(p.xp);
  const tasks = dailyTasks(p); const key = dateKey(); const claimed = p.dailyClaimed[key] || [];
  const got = ACHIEVEMENTS.filter((a) => p.achievements[a.id]).length;
  const streak = streakOf(p);
  return (
    <Page>
      <PageHead icon="trophy" title="Достижения" sub={`Открыто ${got} из ${ACHIEVEMENTS.length}`} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card relative overflow-hidden p-6 lg:col-span-2">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-violet/25 blur-3xl" />
          <div className="flex items-center gap-5">
            <div className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-cyan to-violet font-display text-3xl font-extrabold text-white shadow-glow">{lv.level}</div>
            <div className="flex-1">
              <div className="label">Уровень {lv.level}</div>
              <div className="font-display text-2xl font-bold">{lv.title}</div>
              <Bar value={lv.pct} className="mt-3" />
              <div className="mt-1.5 flex justify-between text-xs text-mute"><span>{p.xp} XP</span><span>до уровня {lv.level + 1}: {lv.to - p.xp} XP{lv.level < LEVEL_TITLES.length ? ` · «${LEVEL_TITLES[lv.level]}»` : ''}</span></div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 text-xs text-mute"><span className="chip">+10 XP за верный ответ</span><span className="chip">+5 за «Знаю»</span><span className="chip">+20 за изученную страну</span><span className="chip">+200 за экзамен</span></div>
        </div>
        <div className="card flex flex-col items-center justify-center p-6 text-center">
          <div className="text-5xl">🔥</div>
          <div className="mt-2 font-display text-4xl font-extrabold">{streak}</div>
          <div className="text-sm text-mute">{streak === 1 ? 'день' : streak > 1 && streak < 5 ? 'дня' : 'дней'} подряд · рекорд {bestStreak(p)}</div>
          <div className="mt-4 flex gap-1.5">{Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const on = (p.days[dateKey(d)]?.xp ?? 0) > 0; return <div key={i} className="flex flex-col items-center gap-1"><div className={`h-7 w-7 rounded-lg ${on ? 'bg-gradient-to-br from-warn to-bad' : 'bg-line/50'}`} /><span className="text-[9px] text-mute">{d.toLocaleDateString('ru-RU', { weekday: 'short' })}</span></div>; })}</div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Ежедневные задания</h3><span className="text-xs text-mute">обновятся завтра</span></div>
          <div className="mt-4 space-y-2">
            {tasks.map((t) => { const done = t.value >= t.target; const isClaimed = claimed.includes(t.id); return (
              <div key={t.id} className={`flex items-center gap-3 rounded-xl border p-3 ${done ? 'border-good/30 bg-good/5' : 'border-line/50 bg-panel2/40'}`}>
                <div className={`grid h-10 w-10 place-items-center rounded-xl ${done ? 'bg-good/20 text-good' : 'bg-cyan/10 text-cyan'}`}><Icon name={done ? 'check' : t.icon} /></div>
                <div className="flex-1"><div className="text-sm font-semibold">{t.title}</div><div className="mt-1.5 flex items-center gap-2"><Bar value={t.value / t.target} h="h-1.5" /><span className="shrink-0 text-xs text-mute">{t.value}/{t.target}</span></div></div>
                {isClaimed ? <span className="text-xs font-semibold text-good">+{t.xp} XP</span> : done ? <button className="btn-violet px-3 py-2 text-xs" onClick={() => act((pp) => { (pp.dailyClaimed[key] ||= []).push(t.id); addXp(pp, t.xp); })}>Забрать {t.xp}</button> : <Link to={t.link} className="btn-ghost px-3 py-2 text-xs">Вперёд</Link>}
              </div>); })}
          </div>
        </div>
        <div className="flex flex-col gap-3"><DailyQuestion inline /></div>
      </div>

      <h2 className="mb-3 mt-8 font-display text-lg font-bold">Значки</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a) => { const at = p.achievements[a.id]; const [v, t] = a.check(p); return (
          <div key={a.id} className={`card relative overflow-hidden p-4 transition ${at ? `bg-gradient-to-br ring-1 ${TIER[a.tier]}` : 'opacity-60'}`}>
            <div className={`text-4xl ${at ? '' : 'grayscale'}`}>{a.icon}</div>
            <div className="mt-2 font-semibold">{a.title}</div>
            <div className="text-xs text-mute">{a.text}</div>
            {at ? <div className="mt-2 text-[10px] text-mute">{TIER_RU[a.tier]} · {new Date(at).toLocaleDateString('ru-RU')}</div>
              : <div className="mt-2 flex items-center gap-2"><Bar value={Math.min(1, v / t)} h="h-1" /><span className="text-[10px] text-mute">{Math.min(v, t)}/{t}</span></div>}
            {!at && <Icon name="lock" className="absolute right-3 top-3 h-4 w-4 text-mute" />}
          </div>); })}
      </div>
    </Page>
  );
}
