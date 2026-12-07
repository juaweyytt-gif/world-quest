import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BY_ID, COUNTRIES, ContinentId, dateKey } from './countries';

export type Skill = 'flag' | 'capital' | 'location';
export type MistakeCat = 'flag' | 'capital' | 'location' | 'similar';
export type Rating = 'know' | 'repeat' | 'hard';
export interface SkillStat { c: number; w: number; streak: number; last: number }
export interface SRS { box: number; due: number; reps: number; lapses: number; last: number; rating?: Rating }
export interface CountryProg { seen?: number; studied?: number; srs?: SRS; skills: Partial<Record<Skill, SkillStat>> }
export interface Mistake { key: string; country: string; cat: MistakeCat; qtype: string; question: string; correct: string; answer: string; at: number; count: number; resolved?: number }
export interface DayStat { xp: number; answers: number; correct: number; studiedNew: number; flash: number; tests: number; capitalTests: number; flagTests: number; mapCorrect: number; fixed: number }
export interface ExamRec { best: number; passed: boolean; level: number; at: number; attempts: number; time?: number }
export interface TestRec { at: number; title: string; kind: string; total: number; correct: number; time: number; skill?: Skill | 'mixed' }
export interface Settings { mapMode: 'globe' | 'flat'; autoRotate: boolean; theme: 'dark' | 'light'; reduceMotion: boolean; timer: number; defaultCount: number; difficulty: 'easy' | 'medium' | 'hard'; sound: boolean }
export interface ProfileData {
  id: string; name: string; avatar: string; createdAt: number; pin?: string; cloud?: boolean;
  countries: Record<string, CountryProg>; mistakes: Mistake[]; xp: number; days: Record<string, DayStat>;
  exams: Partial<Record<ContinentId | 'world', ExamRec>>; quests: Record<string, number>; achievements: Record<string, number>;
  dailyQ: Record<string, boolean>; dailyClaimed: Record<string, string[]>; tests: TestRec[]; perfect: number; timedGood: number; settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { mapMode: 'globe', autoRotate: true, theme: 'dark', reduceMotion: false, timer: 15, defaultCount: 20, difficulty: 'medium', sound: true };
const emptyDay = (): DayStat => ({ xp: 0, answers: 0, correct: 0, studiedNew: 0, flash: 0, tests: 0, capitalTests: 0, flagTests: 0, mapCorrect: 0, fixed: 0 });
export function newProfile(name: string, avatar: string, pin?: string, id?: string): ProfileData {
  return { id: id || Math.random().toString(36).slice(2, 10), name, avatar, pin, createdAt: Date.now(), countries: {}, mistakes: [], xp: 0, days: {}, exams: {}, quests: {}, achievements: {}, dailyQ: {}, dailyClaimed: {}, tests: [], perfect: 0, timedGood: 0, settings: { ...DEFAULT_SETTINGS } };
}

// интервалы повторения (мс) по «коробкам»
const MIN = 60e3, DAY = 864e5;
export const BOX_INTERVAL = [MIN, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 80 * DAY];

interface Toast { id: number; text: string; icon?: string; kind?: 'xp' | 'ach' | 'info' }
interface State {
  profiles: Record<string, ProfileData>;
  activeId: string | null;
  toasts: Toast[];
  // действия
  createProfile: (name: string, avatar: string, pin?: string, id?: string, cloud?: boolean) => void;
  switchProfile: (id: string | null) => void;
  deleteProfile: (id: string) => void;
  importProfile: (p: ProfileData) => void;
  update: (fn: (p: ProfileData) => void) => void;
  toast: (text: string, icon?: string, kind?: Toast['kind']) => void;
  dropToast: (id: number) => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      profiles: {},
      activeId: null,
      toasts: [],
      createProfile: (name, avatar, pin, id, cloud) => {
        const p = newProfile(name, avatar, pin, id); p.cloud = cloud;
        set((s) => ({ profiles: { ...s.profiles, [p.id]: p }, activeId: p.id }));
      },
      switchProfile: (id) => set({ activeId: id }),
      deleteProfile: (id) => set((s) => { const pr = { ...s.profiles }; delete pr[id]; return { profiles: pr, activeId: s.activeId === id ? null : s.activeId }; }),
      importProfile: (p) => set((s) => ({ profiles: { ...s.profiles, [p.id]: { ...newProfile(p.name, p.avatar), ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings } } }, activeId: p.id })),
      update: (fn) => {
        const { activeId, profiles } = get(); if (!activeId || !profiles[activeId]) return;
        const p: ProfileData = structuredClone(profiles[activeId]);
        fn(p);
        set({ profiles: { ...profiles, [activeId]: p } });
      },
      toast: (text, icon, kind) => {
        const id = Date.now() + Math.random();
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, icon, kind }] }));
        setTimeout(() => get().dropToast(id), 3200);
      },
      dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    { name: 'world-quest-v1', partialize: (s) => ({ profiles: s.profiles, activeId: s.activeId }) },
  ),
);

export function useProfile(): ProfileData {
  return useStore((s) => (s.activeId ? s.profiles[s.activeId] : null)) as ProfileData;
}
export const useSettings = () => useProfile()?.settings ?? DEFAULT_SETTINGS;

// ---------- производные значения ----------
export type Status = 'new' | 'learning' | 'learned';
export function countryStatus(p: ProfileData, id: string): Status {
  const cp = p.countries[id];
  if (!cp) return 'new';
  if (cp.studied) return 'learned';
  if (cp.seen || cp.srs || Object.keys(cp.skills).length) return 'learning';
  return 'new';
}
/** Цвет на карте прогресса: good = хорошо изучена, review = нужно повторить, none = не изучена */
export function masteryOf(p: ProfileData, id: string): 'good' | 'review' | 'none' {
  const cp = p.countries[id]; if (!cp) return 'none';
  const sk = Object.values(cp.skills) as SkillStat[];
  const anyWrongLast = sk.some((s) => s.streak === 0 && s.w > 0);
  const due = cp.srs && cp.srs.due < Date.now() && cp.srs.box < 3;
  const hasMistake = p.mistakes.some((m) => m.country === id && !m.resolved);
  if (cp.studied && !anyWrongLast && !hasMistake && !due) return 'good';
  if (cp.studied || cp.seen || sk.length || cp.srs) return 'review';
  return 'none';
}
export function skillKnown(p: ProfileData, id: string, sk: Skill) { const s = p.countries[id]?.skills[sk]; return !!s && s.streak > 0; }
export function weakness(p: ProfileData, id: string) {
  const cp = p.countries[id]; if (!cp) return 0;
  let w = 0;
  for (const s of Object.values(cp.skills) as SkillStat[]) w += s.w * 2 - s.c * 0.5 + (s.streak === 0 && s.w ? 3 : 0);
  if (cp.srs) w += cp.srs.lapses * 1.5 + (cp.srs.rating === 'hard' ? 3 : cp.srs.rating === 'repeat' ? 1.5 : 0);
  w += p.mistakes.filter((m) => m.country === id && !m.resolved).length * 2;
  return w;
}
export function skillAccuracy(p: ProfileData, sk: Skill) {
  let c = 0, w = 0;
  for (const cp of Object.values(p.countries)) { const s = cp.skills[sk]; if (s) { c += s.c; w += s.w; } }
  return { c, w, total: c + w, pct: c + w ? Math.round((c / (c + w)) * 100) : 0, known: Object.keys(p.countries).filter((id) => skillKnown(p, id, sk)).length };
}
export function studiedCount(p: ProfileData, ids?: string[]) {
  const list = ids ?? COUNTRIES.map((c) => c.id);
  return list.filter((id) => p.countries[id]?.studied).length;
}
export function streakOf(p: ProfileData) {
  let n = 0; const d = new Date();
  if (!(p.days[dateKey(d)]?.xp > 0)) d.setDate(d.getDate() - 1);
  while (p.days[dateKey(d)]?.xp > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function bestStreak(p: ProfileData) {
  const keys = Object.keys(p.days).filter((k) => p.days[k].xp > 0).sort();
  let best = 0, cur = 0, prev: number | null = null;
  for (const k of keys) { const t = new Date(k + 'T12:00:00').getTime(); cur = prev !== null && Math.round((t - prev) / DAY) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = t; }
  return best;
}
export const LEVEL_TITLES = ['Новичок', 'Путник', 'Странник', 'Исследователь', 'Навигатор', 'Картограф', 'Путешественник', 'Географ', 'Мастер карт', 'Магистр мира', 'Легенда'];
export function levelOf(xp: number) {
  let L = 1; while (xp >= 50 * L * (L + 1)) L++;
  const from = 50 * (L - 1) * L, to = 50 * L * (L + 1);
  return { level: L, from, to, pct: (xp - from) / (to - from), title: LEVEL_TITLES[Math.min(L - 1, LEVEL_TITLES.length - 1)] };
}

// ---------- мутации (вызывать внутри update) ----------
export function today(p: ProfileData) { const k = dateKey(); return (p.days[k] ||= emptyDay()); }
export function addXp(p: ProfileData, n: number) { p.xp += n; today(p).xp += n; }
export function markSeen(p: ProfileData, id: string) { const cp = (p.countries[id] ||= { skills: {} }); cp.seen ||= Date.now(); }
export function markStudied(p: ProfileData, id: string) {
  const cp = (p.countries[id] ||= { skills: {} });
  cp.seen ||= Date.now();
  if (!cp.studied) { cp.studied = Date.now(); today(p).studiedNew++; addXp(p, 20); return true; }
  return false;
}
export function rateCard(p: ProfileData, id: string, r: Rating) {
  const cp = (p.countries[id] ||= { skills: {} });
  cp.seen ||= Date.now();
  const s = (cp.srs ||= { box: 0, due: 0, reps: 0, lapses: 0, last: 0 });
  s.reps++; s.last = Date.now(); s.rating = r;
  if (r === 'know') s.box = Math.min(s.box + 1, BOX_INTERVAL.length - 1);
  else if (r === 'repeat') s.box = Math.max(0, Math.min(s.box, 1));
  else { s.box = 0; s.lapses++; }
  s.due = Date.now() + (r === 'know' ? BOX_INTERVAL[s.box] : r === 'repeat' ? 10 * MIN : MIN);
  addXp(p, r === 'know' ? 5 : 2);
  if (r === 'know') markStudied(p, id);
}
export function recordAnswer(p: ProfileData, id: string, sk: Skill, ok: boolean, xp = 10) {
  const cp = (p.countries[id] ||= { skills: {} });
  cp.seen ||= Date.now();
  const s = (cp.skills[sk] ||= { c: 0, w: 0, streak: 0, last: 0 });
  s.last = Date.now();
  if (ok) { s.c++; s.streak++; } else { s.w++; s.streak = 0; }
  const d = today(p); d.answers++;
  if (ok) { d.correct++; addXp(p, xp); if (sk === 'location') d.mapCorrect++; }
  // ответы в тестах влияют и на интервальное повторение
  if (cp.srs) { if (!ok) { cp.srs.box = 0; cp.srs.lapses++; cp.srs.due = Date.now() + MIN; } else if (cp.srs.due <= Date.now()) { cp.srs.box = Math.min(cp.srs.box + 1, BOX_INTERVAL.length - 1); cp.srs.due = Date.now() + BOX_INTERVAL[cp.srs.box]; } }
  // исправление ошибок
  if (ok) for (const m of p.mistakes) if (m.country === id && !m.resolved && catSkill(m.cat) === sk) { m.resolved = Date.now(); d.fixed++; }
}
export function catSkill(c: MistakeCat): Skill { return c === 'similar' ? 'flag' : c; }
export function addMistake(p: ProfileData, m: Omit<Mistake, 'key' | 'at' | 'count'>) {
  const key = `${m.country}:${m.cat}`;
  const ex = p.mistakes.find((x) => x.key === key);
  if (ex) { Object.assign(ex, m, { at: Date.now(), count: ex.count + 1, resolved: undefined }); }
  else p.mistakes.unshift({ ...m, key, at: Date.now(), count: 1 });
}
export function dueCards(p: ProfileData, ids: string[]) {
  const now = Date.now();
  return ids.filter((id) => { const s = p.countries[id]?.srs; return s && s.due <= now; }).sort((a, b) => p.countries[a].srs!.due - p.countries[b].srs!.due);
}
export const countryName = (id: string) => BY_ID[id]?.name ?? id;
