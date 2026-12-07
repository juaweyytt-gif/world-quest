import { ReactNode } from 'react';
import { BY_ID, Country, flagUrl } from '../lib/countries';

const ICONS: Record<string, string> = {
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-10 10h20M12 2c2.8 3 4 6.5 4 10s-1.2 7-4 10c-2.8-3-4-6.5-4-10s1.2-7 4-10Z',
  book: 'M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5v-2ZM4 19.5A2.5 2.5 0 0 1 6.5 17H19M9 7h6',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14',
  test: 'M9 11l2 2 4-4M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
  quest: 'M5 21V4m0 0h11l-2 4 2 4H5',
  alert: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  chart: 'M4 20V10m6 10V4m6 16v-7m4 7H3',
  trophy: 'M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3',
  user: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2.2-1.3L14.3 3h-4l-.4 2.4a7.3 7.3 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2.2 1.3l.4 2.4h4l.4-2.4a7.3 7.3 0 0 0 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3',
  x: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  flame: 'M12 22c4 0 7-2.7 7-7 0-4-3-6.5-4-9-1.5 2-2 3.5-2 5-1-1-2.5-3-2.5-6C6.5 7 5 10.5 5 15c0 4.3 3 7 7 7Z',
  star: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z',
  zap: 'M13 2 3 14h9l-1 8 10-12h-9l1-8Z',
  play: 'M6 4l14 8-14 8V4Z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-4a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  back: 'M19 12H5m7 7-7-7 7-7',
  menu: 'M4 6h16M4 12h16M4 18h16',
  refresh: 'M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6',
  flag: 'M4 22V4m0 0c4-3 8 3 12 0v9c-4 3-8-3-12 0',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  layers: 'm12 2 10 5-10 5L2 7l10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5',
  city: 'M3 21h18M5 21V7l6-4v18m0-12h8v12M8 9v.01M8 13v.01M8 17v.01M15 13v.01M15 17v.01',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m15-10a4 4 0 0 0 0-8m7 18v-2a4 4 0 0 0-3-3.9M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  area: 'M3 3h18v18H3V3Zm0 6h18M9 3v18',
  lang: 'M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1m14 20-5-10-5 10m2-4h6',
  coin: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm3-14H10.5a2.5 2.5 0 0 0 0 5h3a2.5 2.5 0 0 1 0 5H9m3-12v2m0 10v2',
  lock: 'M6 11V7a6 6 0 1 1 12 0v4M5 11h14v10H5V11Z',
  gift: 'M20 12v10H4V12M2 7h20v5H2V7Zm10 15V7m0 0H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7Zm0 0h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7Z',
  shuffle: 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  keyboard: 'M2 6h20v12H2V6Zm4 4h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5m-5 5V3',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m14-7-5-5-5 5m5-5v12',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-15v2m0 16v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M2 12h2m16 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  cloud: 'M17.5 19H7a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 11a4 4 0 0 1-2 8Z',
  sparkle: 'M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6',
};
export function Icon({ name, className = 'h-5 w-5', stroke = 1.8 }: { name: string; className?: string; stroke?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name] || ICONS.globe} />
    </svg>
  );
}

export function Flag({ c, className = 'h-6 w-8', rounded = 'rounded-md' }: { c: Country | string; className?: string; rounded?: string }) {
  const country = typeof c === 'string' ? BY_ID[c] : c;
  return <img src={flagUrl(country)} alt={`Флаг: ${country?.name}`} loading="lazy" draggable={false} className={`flag-img shrink-0 bg-panel2 object-cover ${rounded} ${className}`} />;
}

export function Bar({ value, className = '', color = 'from-cyan to-teal', h = 'h-2' }: { value: number; className?: string; color?: string; h?: string }) {
  return (
    <div className={`${h} w-full overflow-hidden rounded-full bg-line/50 ${className}`}>
      <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-[width] duration-700 ease-out`} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 6, children, color = 'url(#ringGrad)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgb(var(--cyan))" /><stop offset="1" stopColor="rgb(var(--violet))" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--line) / .6)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Stat({ label, value, sub, icon, accent = 'text-cyan' }: { label: string; value: ReactNode; sub?: ReactNode; icon?: string; accent?: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between"><span className="label">{label}</span>{icon && <Icon name={icon} className={`h-4 w-4 ${accent}`} />}</div>
      <div className="mt-2 font-display text-2xl font-bold">{value}</div>
      {sub && <div className="mt-1 text-xs text-mute">{sub}</div>}
    </div>
  );
}

export function PageHead({ title, sub, right, icon }: { title: string; sub?: ReactNode; right?: ReactNode; icon?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-fadeUp">
      <div className="flex items-center gap-3">
        {icon && <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cyan/20 to-violet/20 text-cyan ring-1 ring-cyan/20"><Icon name={icon} /></div>}
        <div><h1 className="h1">{title}</h1>{sub && <p className="mt-1 text-sm text-mute">{sub}</p>}</div>
      </div>
      {right}
    </div>
  );
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={`mx-auto w-full px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8 ${wide ? 'max-w-7xl' : 'max-w-6xl'}`}>{children}</div>;
}

export function Seg<T extends string>({ value, onChange, options, className = '' }: { value: T; onChange: (v: T) => void; options: { v: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={`inline-flex rounded-xl border border-line/70 bg-panel/80 p-1 backdrop-blur ${className}`}>
      {options.map((o) => (
        <button key={o.v} onClick={() => onChange(o.v)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${value === o.v ? 'bg-gradient-to-r from-cyan/25 to-violet/25 text-ink ring-1 ring-cyan/40' : 'text-mute hover:text-ink'}`}>{o.label}</button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className={`card max-h-[90vh] w-full overflow-auto p-6 animate-pop ${wide ? 'max-w-3xl' : 'max-w-md'}`} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-panel2 text-cyan"><Icon name={icon} className="h-7 w-7" /></div>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-mute">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
