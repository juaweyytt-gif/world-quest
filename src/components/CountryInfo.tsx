import { Link } from 'react-router-dom';
import { BY_ID, CONT, fmtArea, fmtPop, flagUrl } from '../lib/countries';
import { countryStatus, useProfile } from '../lib/store';
import { Flag, Icon } from './ui';

export const STATUS_LABEL = { new: 'Не изучена', learning: 'Изучается', learned: 'Изучена' } as const;
export const STATUS_CLS = { new: 'bg-line/40 text-mute', learning: 'bg-warn/15 text-warn', learned: 'bg-good/15 text-good' } as const;

export function InfoRow({ icon, label, value }: { icon: string; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-panel2/50 px-3 py-2.5">
      <Icon name={icon} className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
      <div className="min-w-0"><div className="text-[11px] text-mute">{label}</div><div className="text-sm font-semibold leading-snug">{value}</div></div>
    </div>
  );
}

export default function CountryInfo({ id, onClose }: { id: string; onClose: () => void }) {
  const c = BY_ID[id]; const p = useProfile(); const st = countryStatus(p, id);
  return (
    <div className="card overflow-hidden animate-slideIn">
      <div className="relative overflow-hidden">
        <img src={flagUrl(c)} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-2xl" />
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/40 to-transparent" />
        <button onClick={onClose} className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70" aria-label="Закрыть"><Icon name="x" className="h-4 w-4" /></button>
        <div className="relative flex items-end gap-4 p-4 pt-5">
          <Flag c={c} className="h-14 w-20 md:h-20 md:w-28" rounded="rounded-lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_CLS[st]}`}>{STATUS_LABEL[st]}</span>{c.partial && <span className="rounded-full bg-violet/20 px-2 py-0.5 text-[10px] font-bold text-violet">частично признана</span>}</div>
            <h2 className="mt-1 font-display text-xl font-bold leading-tight md:text-2xl">{c.name}</h2>
            <div className="truncate text-xs text-mute">{c.official}</div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3 md:p-4">
        <InfoRow icon="city" label="Столица" value={c.capital} />
        <InfoRow icon="map" label="Континент" value={CONT[c.continent].name} />
        <InfoRow icon="users" label={`Население (${c.popYear})`} value={fmtPop(c.population)} />
        <InfoRow icon="area" label="Площадь" value={fmtArea(c.area)} />
        <div className="col-span-2"><InfoRow icon="lang" label="Официальный язык" value={c.languages.join(', ') || '—'} /></div>
        <div className="col-span-2"><InfoRow icon="coin" label="Валюта" value={c.currencies.join(', ') || '—'} /></div>
      </div>
      <div className="flex gap-2 px-4 pb-4">
        <Link to={`/country/${id}`} className="btn-primary flex-1">Изучить страну</Link>
      </div>
    </div>
  );
}
