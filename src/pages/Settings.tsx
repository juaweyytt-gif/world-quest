import { ReactNode, useState } from 'react';
import { Page, PageHead, Seg, Modal } from '../components/ui';
import { useProfile, useStore, Settings as S } from '../lib/store';
import { act } from '../lib/actions';
import { cloudEnabled } from '../lib/supabase';

function Row({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return <div className="flex flex-col gap-3 border-b border-line/50 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between"><div><div className="font-medium">{title}</div>{text && <div className="text-sm text-mute">{text}</div>}</div><div className="shrink-0">{children}</div></div>;
}
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-gradient-to-r from-cyan to-teal' : 'bg-line'}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} /></button>;
}

export default function Settings() {
  const p = useProfile(); const s = p.settings; const toast = useStore((x) => x.toast);
  const [reset, setReset] = useState(false);
  const set = <K extends keyof S>(k: K, v: S[K]) => act((pp) => { pp.settings[k] = v; });
  return (
    <Page>
      <PageHead icon="settings" title="Настройки" />
      <div className="card px-5">
        <Row title="Тема оформления" text="Тёмная тема — по умолчанию"><Seg value={s.theme} onChange={(v) => set('theme', v)} options={[{ v: 'dark', label: '🌙 Тёмная' }, { v: 'light', label: '☀️ Светлая' }]} /></Row>
        <Row title="Вид на главной" text="Что открывается первым"><Seg value={s.mapMode} onChange={(v) => set('mapMode', v)} options={[{ v: 'globe', label: '3D-глобус' }, { v: 'flat', label: 'Плоская карта' }]} /></Row>
        <Row title="Автовращение глобуса" text="Медленное вращение, пока ничего не выбрано"><Toggle on={s.autoRotate} onChange={(v) => set('autoRotate', v)} /></Row>
        <Row title="Уменьшить анимации" text="Для слабых устройств и чувствительных глаз"><Toggle on={s.reduceMotion} onChange={(v) => set('reduceMotion', v)} /></Row>
      </div>
      <h2 className="mb-2 mt-6 font-display text-lg font-bold">Тесты</h2>
      <div className="card px-5">
        <Row title="Вопросов по умолчанию"><Seg value={String(s.defaultCount)} onChange={(v) => set('defaultCount', +v)} options={[10, 20, 50, 100].map((n) => ({ v: String(n), label: n }))} /></Row>
        <Row title="Сложность по умолчанию" text="Лёгкая — варианты с разных континентов, сложная — похожие флаги и соседи"><Seg value={s.difficulty} onChange={(v) => set('difficulty', v)} options={[{ v: 'easy', label: 'Лёгкая' }, { v: 'medium', label: 'Средняя' }, { v: 'hard', label: 'Сложная' }]} /></Row>
        <Row title="Время на вопрос" text="Для режима «Испытание на время»"><Seg value={String(s.timer)} onChange={(v) => set('timer', +v)} options={[8, 10, 15, 20, 30].map((n) => ({ v: String(n), label: `${n} с` }))} /></Row>
      </div>
      <h2 className="mb-2 mt-6 font-display text-lg font-bold">Аккаунт и данные</h2>
      <div className="card px-5">
        <Row title="Облачная синхронизация" text={cloudEnabled ? (p.cloud ? 'Включена: прогресс сохраняется в Supabase' : 'Доступна: войдите через «Аккаунт (облако)» на экране входа') : 'Не настроена: добавьте ключи Supabase в .env (см. README)'}><span className={`chip ${p.cloud ? '!text-good' : ''}`}>{p.cloud ? 'вкл.' : 'выкл.'}</span></Row>
        <Row title="Сбросить прогресс" text="Обнулить изученные страны, ошибки, XP и достижения этого профиля"><button className="btn border border-bad/40 text-bad hover:bg-bad/10" onClick={() => setReset(true)}>Сбросить</button></Row>
      </div>
      <Modal open={reset} onClose={() => setReset(false)}>
        <h3 className="font-display text-lg font-bold">Сбросить весь прогресс?</h3>
        <p className="mt-2 text-sm text-mute">Изученные страны, ошибки, XP, серии и достижения профиля «{p.name}» будут обнулены. Отменить это нельзя. Настройки и имя сохранятся.</p>
        <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setReset(false)}>Отмена</button>
          <button className="btn bg-bad text-white" onClick={() => { useStore.getState().update((pp) => { Object.assign(pp, { countries: {}, mistakes: [], xp: 0, days: {}, exams: {}, quests: {}, achievements: {}, dailyQ: {}, dailyClaimed: {}, tests: [], perfect: 0, timedGood: 0 }); }); setReset(false); toast('Прогресс сброшен', '🧹'); }}>Сбросить</button></div>
      </Modal>
    </Page>
  );
}
