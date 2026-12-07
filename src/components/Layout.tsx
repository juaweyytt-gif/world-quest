import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon, Bar } from './ui';
import { useProfile, useStore, levelOf, streakOf } from '../lib/store';
import { supabase, cloudSave } from '../lib/supabase';

const NAV = [
  { to: '/', label: 'Глобус', icon: 'globe' },
  { to: '/learn', label: 'Обучение', icon: 'book' },
  { to: '/continents', label: 'Континенты', icon: 'map' },
  { to: '/tests', label: 'Тесты', icon: 'test' },
  { to: '/quests', label: 'Квесты', icon: 'quest' },
  { to: '/mistakes', label: 'Мои ошибки', icon: 'alert' },
  { to: '/progress', label: 'Мой прогресс', icon: 'chart' },
  { to: '/achievements', label: 'Достижения', icon: 'trophy' },
];

export function Logo({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan via-teal to-violet shadow-glow">
        <Icon name="globe" className="h-5 w-5 text-white" stroke={2} />
      </div>
      {!small && <div className="font-display text-[15px] font-extrabold leading-none tracking-wide">WORLD<span className="bg-gradient-to-r from-cyan to-violet bg-clip-text text-transparent"> QUEST</span></div>}
    </div>
  );
}

function Sidebar({ onNav }: { onNav?: () => void }) {
  const p = useProfile();
  const lv = levelOf(p.xp);
  const mistakes = p.mistakes.filter((m) => !m.resolved).length;
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6"><Logo /></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={onNav}
            className={({ isActive }) => `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${isActive ? 'bg-gradient-to-r from-cyan/15 to-violet/10 text-ink ring-1 ring-cyan/25' : 'text-mute hover:bg-panel2/70 hover:text-ink'}`}>
            {({ isActive }) => (<>
              {isActive && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-cyan" />}
              <Icon name={n.icon} className={`h-[18px] w-[18px] ${isActive ? 'text-cyan' : ''}`} />
              <span className="flex-1">{n.label}</span>
              {n.to === '/mistakes' && mistakes > 0 && <span className="rounded-full bg-bad/15 px-2 py-0.5 text-[10px] font-bold text-bad">{mistakes}</span>}
            </>)}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-2xl border border-line/60 bg-panel2/50 p-3">
        <div className="flex items-center gap-3">
          <NavLink to="/profile" onClick={onNav} className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet/40 to-cyan/30 text-xl ring-1 ring-line hover:ring-cyan/50">{p.avatar}</NavLink>
          <NavLink to="/profile" onClick={onNav} className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{p.name}</div>
            <div className="text-[11px] text-mute">Ур. {lv.level} · {lv.title}</div>
          </NavLink>
          <NavLink to="/settings" onClick={onNav} className={({ isActive }) => `grid h-8 w-8 place-items-center rounded-lg transition hover:bg-panel2 hover:text-ink ${isActive ? 'text-cyan' : 'text-mute'}`} aria-label="Настройки"><Icon name="settings" className="h-[18px] w-[18px]" /></NavLink>
        </div>
        <Bar value={lv.pct} className="mt-3" h="h-1.5" />
        <div className="mt-1.5 flex justify-between text-[10px] text-mute"><span>{p.xp} XP</span><span className="flex items-center gap-1"><Icon name="flame" className="h-3 w-3 text-warn" />{streakOf(p)} дн.</span></div>
      </div>
    </div>
  );
}

function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`card flex items-center gap-3 px-4 py-3 text-sm font-medium animate-slideIn ${t.kind === 'ach' ? 'ring-1 ring-warn/40' : t.kind === 'xp' ? 'ring-1 ring-cyan/40' : ''}`}>
          <span className="text-xl">{t.icon || '✨'}</span><span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const p = useProfile();
  const loc = useLocation();
  const home = loc.pathname === '/';
  // тема и анимации
  useEffect(() => {
    document.documentElement.dataset.theme = p.settings.theme;
    document.documentElement.classList.toggle('reduce-motion', p.settings.reduceMotion);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.settings.theme === 'dark' ? '#070b16' : '#f0f4fb');
  }, [p.settings.theme, p.settings.reduceMotion]);
  // облачная синхронизация (если профиль облачный)
  useEffect(() => {
    if (!supabase || !p.cloud) return;
    const t = setTimeout(() => { cloudSave(p.id, p).catch(() => useStore.getState().toast('Не удалось сохранить в облако', '☁️')); }, 1500);
    return () => clearTimeout(t);
  }, [p]);
  useEffect(() => { if (!home) document.getElementById('main')?.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 border-r border-line/50 bg-panel/40 backdrop-blur-xl lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line/50 bg-panel animate-slideIn" onClick={(e) => e.stopPropagation()}><Sidebar onNav={() => setOpen(false)} /></aside>
        </div>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line/50 bg-panel/60 px-4 py-3 backdrop-blur-xl lg:hidden">
          <button className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-panel2" onClick={() => setOpen(true)} aria-label="Меню"><Icon name="menu" /></button>
          <Logo />
          <NavLink to="/profile" className="grid h-9 w-9 place-items-center rounded-lg text-lg">{p.avatar}</NavLink>
        </header>
        <main id="main" className={`relative flex-1 ${home ? 'overflow-hidden' : 'overflow-y-auto'}`}><Outlet /></main>
      </div>
      <Toasts />
    </div>
  );
}
