import { useRef, useState } from 'react';
import { Page, PageHead, Icon, Stat, Modal } from '../components/ui';
import { useProfile, useStore, levelOf, studiedCount, streakOf, ProfileData } from '../lib/store';
import { act } from '../lib/actions';
import { ACHIEVEMENTS } from '../lib/gamify';
import { TOTAL } from '../lib/countries';
import { AVATARS } from './Auth';
import { supabase } from '../lib/supabase';

export default function Profile() {
  const p = useProfile(); const { switchProfile, deleteProfile, importProfile, toast } = useStore();
  const [name, setName] = useState(p.name);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const lv = levelOf(p.xp);
  const exportJson = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' }));
    a.download = `world-quest-${p.name}.json`; a.click();
  };
  const importJson = async (f: File) => {
    try { const d = JSON.parse(await f.text()) as ProfileData; if (!d.id || !d.countries) throw new Error(); importProfile({ ...d, cloud: false }); toast('Профиль импортирован', '📥'); }
    catch { toast('Файл не похож на профиль WORLD QUEST', '⚠️'); }
  };
  const logout = async () => { if (p.cloud && supabase) await supabase.auth.signOut(); switchProfile(null); };
  return (
    <Page>
      <PageHead icon="user" title="Профиль" sub={p.cloud ? 'Облачный аккаунт — прогресс синхронизируется' : 'Локальный профиль на этом устройстве'} right={<button className="btn-ghost" onClick={logout}><Icon name="logout" className="h-4 w-4" />Сменить профиль</button>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center gap-4">
            <div className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-violet/40 to-cyan/30 text-5xl ring-1 ring-line">{p.avatar}</div>
            <div><div className="font-display text-2xl font-bold">{p.name}</div><div className="text-sm text-mute">Уровень {lv.level} · {lv.title} · с нами с {new Date(p.createdAt).toLocaleDateString('ru-RU')}</div></div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><label className="label">Имя</label>
              <div className="mt-1.5 flex gap-2"><input className="input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /><button className="btn-primary" disabled={name.trim().length < 2 || name === p.name} onClick={() => { act((pp) => { pp.name = name.trim(); }); toast('Имя сохранено', '✅'); }}>OK</button></div></div>
            {!p.cloud && <div><label className="label">PIN-код {p.pin ? '(установлен)' : ''}</label>
              <div className="mt-1.5 flex gap-2"><input className="input" inputMode="numeric" maxLength={4} placeholder={p.pin ? 'Новый PIN или пусто' : '4 цифры'} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
                <button className="btn-ghost" disabled={!!pin && pin.length !== 4} onClick={() => { act((pp) => { pp.pin = pin || undefined; }); setPin(''); toast(pin ? 'PIN установлен' : 'PIN снят', '🔒'); }}>{pin ? 'Задать' : 'Снять'}</button></div></div>}
          </div>
          <div className="mt-5"><label className="label">Аватар</label>
            <div className="mt-1.5 grid grid-cols-8 gap-1.5">{AVATARS.map((a) => <button key={a} onClick={() => act((pp) => { pp.avatar = a; })} className={`grid aspect-square place-items-center rounded-xl text-xl transition ${p.avatar === a ? 'bg-cyan/20 ring-2 ring-cyan' : 'bg-panel2/70 hover:bg-panel2'}`}>{a}</button>)}</div></div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <Stat label="Изучено" value={`${studiedCount(p)} / ${TOTAL}`} icon="globe" />
          <Stat label="Достижения" value={`${Object.keys(p.achievements).length} / ${ACHIEVEMENTS.length}`} icon="trophy" accent="text-warn" />
          <Stat label="Серия" value={`${streakOf(p)} дн.`} icon="flame" accent="text-warn" />
          <Stat label="Тестов пройдено" value={p.tests.length} icon="test" accent="text-violet" />
        </div>
      </div>
      <div className="card mt-4 p-5">
        <h3 className="font-semibold">Данные</h3>
        <p className="mt-1 text-sm text-mute">Сохрани копию прогресса в файл или перенеси его на другое устройство.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportJson}><Icon name="download" className="h-4 w-4" />Экспорт прогресса</button>
          <button className="btn-ghost" onClick={() => file.current?.click()}><Icon name="upload" className="h-4 w-4" />Импорт</button>
          <input ref={file} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          <button className="btn border border-bad/40 text-bad hover:bg-bad/10" onClick={() => setConfirm(true)}><Icon name="x" className="h-4 w-4" />Удалить профиль</button>
        </div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)}>
        <h3 className="font-display text-lg font-bold">Удалить профиль «{p.name}»?</h3>
        <p className="mt-2 text-sm text-mute">Весь прогресс, ошибки и достижения этого профиля будут удалены с устройства без возможности восстановления. Сначала можно сделать экспорт.</p>
        <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setConfirm(false)}>Отмена</button><button className="btn bg-bad text-white" onClick={() => deleteProfile(p.id)}>Удалить</button></div>
      </Modal>
    </Page>
  );
}
