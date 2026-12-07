import { useState } from 'react';
import { useStore, newProfile } from '../lib/store';
import { cloudEnabled, supabase, cloudLoad } from '../lib/supabase';
import { Logo } from '../components/Layout';
import { Icon, Seg } from '../components/ui';
import GeoMap from '../components/GeoMap';
import { TOTAL } from '../lib/countries';

export const AVATARS = ['🧭', '🦊', '🐼', '🦉', '🐬', '🦁', '🐧', '🚀', '🌋', '🗿', '🏔️', '🌵', '🐢', '🦜', '🛸', '⛵'];

export default function Auth() {
  const { profiles, createProfile, switchProfile, importProfile } = useStore();
  const list = Object.values(profiles);
  const [tab, setTab] = useState<'local' | 'cloud'>('local');
  const [mode, setMode] = useState<'pick' | 'new'>(list.length ? 'pick' : 'new');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [pin, setPin] = useState('');
  const [pinFor, setPinFor] = useState<string | null>(null);
  const [pinTry, setPinTry] = useState('');
  const [err, setErr] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);

  const enter = (id: string) => { const p = profiles[id]; if (p.pin) { setPinFor(id); setPinTry(''); setErr(''); } else switchProfile(id); };
  const create = () => {
    if (name.trim().length < 2) return setErr('Имя должно быть не короче 2 символов');
    if (pin && !/^\d{4}$/.test(pin)) return setErr('PIN — ровно 4 цифры');
    createProfile(name.trim(), avatar, pin || undefined);
  };
  const cloud = async (signup: boolean) => {
    if (!supabase) return; setBusy(true); setErr('');
    try {
      const r = signup ? await supabase.auth.signUp({ email, password: pass }) : await supabase.auth.signInWithPassword({ email, password: pass });
      if (r.error) throw r.error;
      const uid = r.data.user?.id; if (!uid) throw new Error('Подтвердите e-mail по ссылке из письма и войдите снова');
      const remote = await cloudLoad(uid);
      if (remote) importProfile({ ...remote, id: uid, cloud: true });
      else importProfile({ ...newProfile(name.trim() || email.split('@')[0], avatar, undefined, uid), cloud: true });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="relative grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <GeoMap mode="globe" autoRotate controls={false} hover={false} className="absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-12">
          <h2 className="font-display text-4xl font-extrabold leading-tight">Выучи весь мир.<br /><span className="bg-gradient-to-r from-cyan via-teal to-violet bg-clip-text text-transparent">Страна за страной.</span></h2>
          <p className="mt-3 max-w-md text-mute">{TOTAL} стран, флаги, столицы и карта — в формате игры, к которой хочется возвращаться каждый день.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-fadeUp">
          <Logo />
          <h1 className="mt-8 font-display text-2xl font-bold">{mode === 'pick' && tab === 'local' ? 'С возвращением!' : 'Создай профиль'}</h1>
          <p className="mt-1 text-sm text-mute">Прогресс, ошибки и достижения сохраняются в профиле.</p>
          {cloudEnabled && <Seg className="mt-5" value={tab} onChange={setTab} options={[{ v: 'local', label: 'На этом устройстве' }, { v: 'cloud', label: 'Аккаунт (облако)' }]} />}

          {tab === 'local' && mode === 'pick' && (
            <div className="mt-6 space-y-2">
              {list.map((p) => (
                <button key={p.id} onClick={() => enter(p.id)} className="opt">
                  <span className="text-2xl">{p.avatar}</span>
                  <span className="flex-1"><span className="block">{p.name}</span><span className="text-xs text-mute">{p.xp} XP{p.pin ? ' · защищён PIN' : ''}{p.cloud ? ' · облако' : ''}</span></span>
                  {p.pin ? <Icon name="lock" className="h-4 w-4 text-mute" /> : <Icon name="play" className="h-4 w-4 text-cyan" />}
                </button>
              ))}
              {pinFor && (
                <form className="card mt-3 flex gap-2 p-3 animate-pop" onSubmit={(e) => { e.preventDefault(); if (profiles[pinFor].pin === pinTry) switchProfile(pinFor); else setErr('Неверный PIN'); }}>
                  <input autoFocus className="input" inputMode="numeric" maxLength={4} placeholder={`PIN для «${profiles[pinFor].name}»`} value={pinTry} onChange={(e) => setPinTry(e.target.value.replace(/\D/g, ''))} />
                  <button className="btn-primary">Войти</button>
                </form>
              )}
              <button className="btn-ghost mt-3 w-full" onClick={() => { setMode('new'); setErr(''); }}><span className="text-lg leading-none">+</span> Новый профиль</button>
            </div>
          )}

          {(tab === 'cloud' || mode === 'new') && (
            <div className="mt-6 space-y-4">
              <div>
                <label className="label">Имя</label>
                <input className="input mt-1.5" placeholder="Как тебя зовут?" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
              </div>
              <div>
                <label className="label">Аватар</label>
                <div className="mt-1.5 grid grid-cols-8 gap-1.5">
                  {AVATARS.map((a) => <button key={a} onClick={() => setAvatar(a)} className={`grid aspect-square place-items-center rounded-xl text-xl transition ${avatar === a ? 'bg-cyan/20 ring-2 ring-cyan' : 'bg-panel2/70 hover:bg-panel2'}`}>{a}</button>)}
                </div>
              </div>
              {tab === 'local' ? (
                <>
                  <div>
                    <label className="label">PIN-код (необязательно)</label>
                    <input className="input mt-1.5" inputMode="numeric" maxLength={4} placeholder="4 цифры — защитит профиль" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
                  </div>
                  <button className="btn-primary w-full py-3" onClick={create}>Начать путешествие <Icon name="back" className="h-4 w-4 rotate-180" /></button>
                  {list.length > 0 && <button className="w-full text-center text-sm text-mute hover:text-ink" onClick={() => setMode('pick')}>← Выбрать существующий профиль</button>}
                </>
              ) : (
                <>
                  <input className="input" type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <input className="input" type="password" placeholder="Пароль (от 6 символов)" value={pass} onChange={(e) => setPass(e.target.value)} />
                  <div className="flex gap-2">
                    <button disabled={busy} className="btn-primary flex-1" onClick={() => cloud(false)}>Войти</button>
                    <button disabled={busy} className="btn-ghost flex-1" onClick={() => cloud(true)}>Регистрация</button>
                  </div>
                </>
              )}
            </div>
          )}
          {err && <p className="mt-3 text-sm text-bad animate-shake">{err}</p>}
        </div>
      </div>
    </div>
  );
}
