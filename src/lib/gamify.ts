import { COUNTRIES, CONTINENTS, CONT, ContinentId, byContinent, dateKey, dateSeed, seeded, shuffle, TOTAL, BY_ID } from './countries';
import { ProfileData, skillKnown, studiedCount, streakOf, levelOf, today, Skill } from './store';

// ---------------- Квесты ----------------
export interface QuestLevel { key: string; title: string; task: string; xp: number; progress: number; total: number; done: boolean; action: QuestAction }
export type QuestAction =
  | { kind: 'flash'; scope: ContinentId | 'all'; ids: string[] }
  | { kind: 'quiz'; skill: Skill; scope: ContinentId | 'all'; ids: string[] }
  | { kind: 'exam'; scope: ContinentId | 'world' }
  | { kind: 'quest'; scope: ContinentId };
export interface Quest { id: string; title: string; subtitle: string; emoji: string; color: string; levels: QuestLevel[]; reward: string; achievement: string }

const QUEST_TITLE: Record<ContinentId, string> = { europe: 'Исследователь Европы', asia: 'Исследователь Азии', africa: 'Исследователь Африки', 'north-america': 'Исследователь Северной Америки', 'south-america': 'Исследователь Южной Америки', oceania: 'Исследователь Океании' };

export function continentQuest(p: ProfileData, cid: ContinentId): Quest {
  const ids = byContinent(cid).map((c) => c.id);
  const left = (fn: (id: string) => boolean) => ids.filter((id) => !fn(id));
  const mk = (key: string, title: string, task: string, xp: number, known: (id: string) => boolean, action: QuestAction): QuestLevel => {
    const rest = left(known);
    return { key: `${cid}:${key}`, title, task, xp, progress: ids.length - rest.length, total: ids.length, done: rest.length === 0, action: action.kind === 'exam' ? action : { ...action, ids: rest } as QuestAction };
  };
  const exam = p.exams[cid];
  const levels = [
    mk('study', 'Знакомство', `Изучи все ${ids.length} стран — пройди карточки`, 100, (id) => !!p.countries[id]?.studied, { kind: 'flash', scope: cid, ids }),
    mk('flags', 'Флаги', 'Правильно определи флаг каждой страны', 150, (id) => skillKnown(p, id, 'flag'), { kind: 'quiz', skill: 'flag', scope: cid, ids }),
    mk('capitals', 'Столицы', 'Назови столицу каждой страны', 150, (id) => skillKnown(p, id, 'capital'), { kind: 'quiz', skill: 'capital', scope: cid, ids }),
    mk('map', 'Карта', 'Найди каждую страну на карте', 200, (id) => skillKnown(p, id, 'location'), { kind: 'quiz', skill: 'location', scope: cid, ids }),
    { key: `${cid}:exam`, title: 'Итоговый экзамен', task: 'Сдай экзамен на 80% и выше', xp: 300, progress: exam?.passed ? 1 : 0, total: 1, done: !!exam?.passed, action: { kind: 'exam', scope: cid } } as QuestLevel,
  ];
  const c = CONT[cid];
  return { id: cid, title: QUEST_TITLE[cid], subtitle: `${ids.length} стран · 5 уровней`, emoji: c.emoji, color: c.color, levels, reward: `Значок «${QUEST_TITLE[cid]}»`, achievement: `quest_${cid}` };
}
export function worldQuest(p: ProfileData): Quest {
  const all = COUNTRIES.map((c) => c.id);
  const lv: QuestLevel[] = CONTINENTS.map((c) => {
    const q = continentQuest(p, c.id); const d = q.levels.filter((l) => l.done).length;
    return { key: `world:${c.id}`, title: c.name, task: `Пройди квест «${q.title}»`, xp: 250, progress: d, total: 5, done: d === 5, action: { kind: 'quest', scope: c.id } } as QuestLevel;
  });
  const rest = all.filter((id) => !p.countries[id]?.studied);
  lv.push({ key: 'world:all', title: 'Все страны', task: `Изучи все ${TOTAL} стран планеты`, xp: 500, progress: TOTAL - rest.length, total: TOTAL, done: !rest.length, action: { kind: 'flash', scope: 'all', ids: rest } });
  lv.push({ key: 'world:exam', title: 'Мировой экзамен', task: 'Сдай большой экзамен по всему миру', xp: 1000, progress: p.exams.world?.passed ? 1 : 0, total: 1, done: !!p.exams.world?.passed, action: { kind: 'exam', scope: 'world' } });
  return { id: 'world', title: 'Покори весь мир', subtitle: `${TOTAL} стран · 8 этапов`, emoji: '🌍', color: '#8b5cf6', levels: lv, reward: 'Значок «Покоритель мира» и титул', achievement: 'quest_world' };
}
export const allQuests = (p: ProfileData) => [...CONTINENTS.map((c) => continentQuest(p, c.id)), worldQuest(p)];
export const questDone = (q: Quest) => q.levels.every((l) => l.done);
/** уровень открыт, если все предыдущие пройдены */
export const levelUnlocked = (q: Quest, i: number) => q.levels.slice(0, i).every((l) => l.done);

// ---------------- Достижения ----------------
export interface Achievement { id: string; title: string; text: string; icon: string; tier: 'bronze' | 'silver' | 'gold' | 'legend'; check: (p: ProfileData) => [number, number] }
const known = (p: ProfileData, sk: Skill) => Object.keys(p.countries).filter((id) => skillKnown(p, id, sk)).length;
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_step', title: 'Первый шаг', text: 'Изучи первую страну', icon: '👣', tier: 'bronze', check: (p) => [studiedCount(p), 1] },
  { id: 'study10', title: 'Любопытный', text: 'Изучи 10 стран', icon: '🧭', tier: 'bronze', check: (p) => [studiedCount(p), 10] },
  { id: 'study50', title: 'Знаток', text: 'Изучи 50 стран', icon: '🗺️', tier: 'silver', check: (p) => [studiedCount(p), 50] },
  { id: 'traveler', title: 'Путешественник', text: 'Изучи 100 стран', icon: '✈️', tier: 'gold', check: (p) => [studiedCount(p), 100] },
  { id: 'conqueror', title: 'Покоритель мира', text: `Изучи все ${TOTAL} стран`, icon: '🌍', tier: 'legend', check: (p) => [studiedCount(p), TOTAL] },
  { id: 'flags50', title: 'Знаток флагов', text: 'Правильно определи 50 флагов', icon: '🚩', tier: 'silver', check: (p) => [known(p, 'flag'), 50] },
  { id: 'flags_all', title: 'Вексиллолог', text: 'Узнай флаги всех стран', icon: '🏳️‍🌈', tier: 'legend', check: (p) => [known(p, 'flag'), TOTAL] },
  { id: 'capitals50', title: 'Мастер столиц', text: 'Выучи 50 столиц', icon: '🏛️', tier: 'silver', check: (p) => [known(p, 'capital'), 50] },
  { id: 'capitals_all', title: 'Столичный гений', text: 'Выучи все столицы мира', icon: '👑', tier: 'legend', check: (p) => [known(p, 'capital'), TOTAL] },
  { id: 'map50', title: 'Картограф', text: 'Найди 50 стран на карте', icon: '📍', tier: 'silver', check: (p) => [known(p, 'location'), 50] },
  { id: 'map_all', title: 'Живой атлас', text: 'Найди все страны на карте', icon: '🛰️', tier: 'legend', check: (p) => [known(p, 'location'), TOTAL] },
  ...CONTINENTS.map((c) => ({ id: `quest_${c.id}`, title: QUEST_TITLE[c.id], text: `Пройди все уровни квеста ${c.gen}`, icon: c.emoji, tier: 'gold' as const, check: (p: ProfileData) => [continentQuest(p, c.id).levels.filter((l) => l.done).length, 5] as [number, number] })),
  { id: 'quest_world', title: 'Покоритель планеты', text: 'Заверши квест «Покори весь мир»', icon: '🪐', tier: 'legend', check: (p) => [worldQuest(p).levels.filter((l) => l.done).length, 8] },
  { id: 'exam1', title: 'Отличник', text: 'Сдай первый итоговый экзамен', icon: '🎓', tier: 'silver', check: (p) => [Object.values(p.exams).filter((e) => e?.passed).length, 1] },
  { id: 'perfect', title: 'Без единой ошибки', text: 'Пройди тест из 10+ вопросов на 100%', icon: '💎', tier: 'gold', check: (p) => [p.perfect, 1] },
  { id: 'speed', title: 'Молния', text: 'Пройди тест на время с результатом 90%+', icon: '⚡', tier: 'gold', check: (p) => [p.timedGood, 1] },
  { id: 'fixer', title: 'Работа над ошибками', text: 'Исправь 20 ошибок', icon: '🛠️', tier: 'silver', check: (p) => [p.mistakes.filter((m) => m.resolved).length, 20] },
  { id: 'streak3', title: 'В ритме', text: 'Занимайся 3 дня подряд', icon: '🔥', tier: 'bronze', check: (p) => [streakOf(p), 3] },
  { id: 'streak7', title: 'Неделя географии', text: 'Серия из 7 дней', icon: '📅', tier: 'silver', check: (p) => [streakOf(p), 7] },
  { id: 'streak30', title: 'Железная воля', text: 'Серия из 30 дней', icon: '🏆', tier: 'legend', check: (p) => [streakOf(p), 30] },
  { id: 'level5', title: 'Набираю высоту', text: 'Достигни 5 уровня', icon: '⭐', tier: 'bronze', check: (p) => [levelOf(p.xp).level, 5] },
  { id: 'level10', title: 'Профи', text: 'Достигни 10 уровня', icon: '🌟', tier: 'gold', check: (p) => [levelOf(p.xp).level, 10] },
  { id: 'daily', title: 'Утренняя разминка', text: 'Ответь на вопрос дня', icon: '☀️', tier: 'bronze', check: (p) => [Object.keys(p.dailyQ).length, 1] },
];
/** Возвращает только что открытые достижения и сохраняет их */
export function unlockNew(p: ProfileData): Achievement[] {
  const fresh: Achievement[] = [];
  for (const a of ACHIEVEMENTS) { if (p.achievements[a.id]) continue; const [v, t] = a.check(p); if (v >= t) { p.achievements[a.id] = Date.now(); fresh.push(a); } }
  return fresh;
}

// ---------------- Ежедневные задания ----------------
export interface DailyTask { id: string; title: string; icon: string; xp: number; value: number; target: number; link: string }
const TASKS: { id: string; title: string; icon: string; xp: number; target: number; link: string; get: (d: ReturnType<typeof today>) => number }[] = [
  { id: 'correct20', title: 'Дай 20 правильных ответов', icon: 'check', xp: 40, target: 20, link: '/tests', get: (d) => d.correct },
  { id: 'study5', title: 'Изучи 5 новых стран', icon: 'book', xp: 50, target: 5, link: '/learn', get: (d) => d.studiedNew },
  { id: 'flash1', title: 'Пройди сессию карточек', icon: 'layers', xp: 30, target: 1, link: '/learn', get: (d) => d.flash },
  { id: 'capital1', title: 'Пройди тест по столицам', icon: 'city', xp: 35, target: 1, link: '/tests', get: (d) => d.capitalTests },
  { id: 'flag1', title: 'Пройди тест по флагам', icon: 'flag', xp: 35, target: 1, link: '/tests', get: (d) => d.flagTests },
  { id: 'map10', title: 'Найди 10 стран на карте', icon: 'pin', xp: 40, target: 10, link: '/tests', get: (d) => d.mapCorrect },
  { id: 'fix3', title: 'Исправь 3 ошибки', icon: 'refresh', xp: 45, target: 3, link: '/mistakes', get: (d) => d.fixed },
  { id: 'xp150', title: 'Заработай 150 XP', icon: 'zap', xp: 30, target: 150, link: '/tests', get: (d) => d.xp },
];
export function dailyTasks(p: ProfileData): DailyTask[] {
  const key = dateKey(); const r = seeded(dateSeed(key));
  const d = p.days[key] || { xp: 0, answers: 0, correct: 0, studiedNew: 0, flash: 0, tests: 0, capitalTests: 0, flagTests: 0, mapCorrect: 0, fixed: 0 };
  return shuffle(TASKS, r).slice(0, 3).map((t) => ({ id: t.id, title: t.title, icon: t.icon, xp: t.xp, target: t.target, link: t.link, value: Math.min(t.target, t.get(d)) }));
}

// ---------------- Вопрос дня ----------------
export type DailyQ = { country: string; type: 'flag' | 'capital' | 'neighbors' | 'area'; prompt: string; options: string[]; answer: string; explain: string };
export function dailyQuestion(key = dateKey()): DailyQ {
  const r = seeded(dateSeed(key) ^ 0x9e3779b9);
  const pool = COUNTRIES.filter((c) => !c.partial);
  const c = pool[Math.floor(r() * pool.length)];
  const types: DailyQ['type'][] = ['flag', 'capital', 'area'];
  if (c.borders.length >= 2) types.push('neighbors');
  const type = types[Math.floor(r() * types.length)];
  const others = shuffle(pool.filter((x) => x.id !== c.id && x.continent === c.continent), r).slice(0, 3);
  const opts = shuffle([c, ...others], r);
  if (type === 'capital') return { country: c.id, type, prompt: `Какой город — столица страны ${c.name}?`, options: opts.map((x) => x.capital), answer: c.capital, explain: `${c.capital} — столица страны ${c.name}. ${c.capitalNote}` };
  if (type === 'neighbors') return { country: c.id, type, prompt: `Какая страна граничит с: ${c.borders.map((b) => BY_ID[b].name).join(', ')}?`, options: opts.map((x) => x.name), answer: c.name, explain: `${c.name}: ${c.borders.length} соседей.` };
  if (type === 'area') {
    const four = shuffle([c, ...shuffle(pool.filter((x) => x.id !== c.id && x.continent === c.continent), r).slice(0, 3)], r);
    const big = four.reduce((a, b) => (b.area > a.area ? b : a));
    return { country: big.id, type, prompt: `Какая из этих стран самая большая по площади?`, options: four.map((x) => x.name), answer: big.name, explain: `${big.name} — ${Math.round(big.area).toLocaleString('ru-RU')} км².` };
  }
  return { country: c.id, type: 'flag', prompt: 'Чей это флаг?', options: opts.map((x) => x.name), answer: c.name, explain: `Это флаг: ${c.name}, столица — ${c.capital}.` };
}
export const CONTINENT_IDS = CONTINENTS.map((c) => c.id);
