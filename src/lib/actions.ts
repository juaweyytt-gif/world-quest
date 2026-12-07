import { useStore, ProfileData, levelOf } from './store';
import { unlockNew } from './gamify';

/** Изменить активный профиль и проверить новые достижения / повышение уровня */
export function act(fn: (p: ProfileData) => void) {
  const st = useStore.getState();
  const before = st.activeId ? st.profiles[st.activeId] : null;
  if (!before) return;
  const lvl = levelOf(before.xp).level;
  let fresh: ReturnType<typeof unlockNew> = [];
  st.update((p) => { fn(p); fresh = unlockNew(p); });
  const after = useStore.getState().profiles[st.activeId!];
  const nl = levelOf(after.xp);
  if (nl.level > lvl) st.toast(`Новый уровень ${nl.level}: ${nl.title}`, '⭐', 'xp');
  for (const a of fresh) st.toast(`Достижение: ${a.title}`, a.icon, 'ach');
}
