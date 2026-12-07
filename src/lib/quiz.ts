import { BY_ID, COUNTRIES, ContinentId, SIMILAR, shuffle } from './countries';
import { MistakeCat, ProfileData, Skill, weakness } from './store';

export type QType = 'flag2country' | 'country2flag' | 'similar' | 'map' | 'neighbors' | 'country2capital' | 'capital2country';
export type Difficulty = 'easy' | 'medium' | 'hard';
export interface QuizConfig {
  title: string;
  kind: 'practice' | 'exam' | 'mistakes' | 'quest' | 'weak' | 'random';
  types: QType[];
  pool: string[];
  count: number;
  difficulty: Difficulty;
  adaptive?: boolean;
  input: 'choice' | 'text';
  timer: number; // сек на вопрос, 0 — без ограничения
  mapRegion?: ContinentId | 'auto' | null;
  noHints?: boolean;
  fixed?: { country: string; type: QType }[];
  exam?: ContinentId | 'world';
  skill?: Skill | 'mixed';
}
export interface Question { type: QType; country: string }

export const TYPE_SKILL: Record<QType, Skill> = { flag2country: 'flag', country2flag: 'flag', similar: 'flag', map: 'location', neighbors: 'location', country2capital: 'capital', capital2country: 'capital' };
export const TYPE_LABEL: Record<QType, string> = { flag2country: 'Угадай страну по флагу', country2flag: 'Найди флаг страны', similar: 'Отличи похожие флаги', map: 'Найди на карте', neighbors: 'Угадай по соседям', country2capital: 'Столица страны', capital2country: 'Чья это столица' };
export const SKILL_LABEL: Record<Skill, string> = { flag: 'Флаги', capital: 'Столицы', location: 'Расположение' };
export const DIFF_LABEL: Record<Difficulty, string> = { easy: 'Лёгкая', medium: 'Средняя', hard: 'Сложная' };
export const TEXT_OK: QType[] = ['flag2country', 'capital2country', 'country2capital', 'neighbors'];

export const similarGroup = (id: string) => SIMILAR.find((g) => g.includes(id));

function fits(type: QType, id: string) {
  const c = BY_ID[id];
  if (type === 'neighbors') return c.borders.length > 0;
  if (type === 'similar') return !!similarGroup(id);
  return true;
}

/** Набор вопросов: слабые страны встречаются чаще (интервальное повторение) */
export function buildQuestions(cfg: QuizConfig, p: ProfileData): Question[] {
  if (cfg.fixed) return shuffle(cfg.fixed).slice(0, cfg.count);
  const pool = cfg.pool.filter((id) => BY_ID[id]);
  if (!pool.length) return [];
  const weighted = pool.map((id) => ({ id, w: Math.random() * (1 + Math.min(weakness(p, id), 12) * 0.25) + (p.countries[id]?.srs && p.countries[id]!.srs!.due < Date.now() ? 0.4 : 0) }))
    .sort((a, b) => b.w - a.w).map((x) => x.id);
  const out: Question[] = [];
  const used = new Set<string>();
  let i = 0, guard = 0;
  while (out.length < cfg.count && guard++ < cfg.count * 20) {
    const id = weighted[i % weighted.length]; i++;
    const types = shuffle(cfg.types);
    let type = types.find((t) => fits(t, id) && !used.has(`${id}:${t}`));
    if (!type) { if (i > weighted.length * cfg.types.length) break; continue; }
    if (type === 'similar' && !fits('similar', id)) type = 'country2flag';
    used.add(`${id}:${type}`);
    out.push({ type, country: id });
  }
  // соседние одинаковые страны разводим
  for (let k = 1; k < out.length; k++) if (out[k].country === out[k - 1].country && k + 1 < out.length) [out[k], out[k + 1]] = [out[k + 1], out[k]];
  return out;
}

/** Варианты ответа (id стран). level: 0 — лёгкий, 1 — средний, 2 — сложный */
export function makeOptions(q: Question, level: number, n = 4): string[] {
  const c = BY_ID[q.country];
  const all = COUNTRIES.filter((x) => x.id !== c.id);
  let cand: string[] = [];
  if (q.type === 'similar') cand = shuffle((similarGroup(c.id) || []).filter((x) => x !== c.id));
  if (level >= 2) {
    const sim = q.type === 'flag2country' || q.type === 'country2flag' || q.type === 'similar' ? (similarGroup(c.id) || []) : [];
    cand.push(...shuffle(sim.filter((x) => x !== c.id)), ...shuffle(c.borders), ...shuffle(all.filter((x) => x.subregion === c.subregion).map((x) => x.id)));
  }
  if (level >= 1) cand.push(...shuffle(all.filter((x) => x.continent === c.continent).map((x) => x.id)));
  cand.push(...shuffle(all.filter((x) => level === 0 ? x.continent !== c.continent : true).map((x) => x.id)));
  const opts = [...new Set(cand)].filter((x) => x !== c.id && (q.type !== 'capital2country' || BY_ID[x].capital !== c.capital)).slice(0, n - 1);
  return shuffle([c.id, ...opts]);
}

export function mistakeCat(type: QType, answerId?: string | null, correct?: string): MistakeCat {
  if (type === 'similar') return 'similar';
  const sk = TYPE_SKILL[type];
  if (sk === 'flag' && answerId && correct && similarGroup(correct)?.includes(answerId)) return 'similar';
  return sk;
}
export function typeForMistake(cat: MistakeCat, id: string): QType {
  if (cat === 'capital') return Math.random() < 0.7 ? 'country2capital' : 'capital2country';
  if (cat === 'location') return 'map';
  if (cat === 'similar') return similarGroup(id) ? 'similar' : 'country2flag';
  return Math.random() < 0.7 ? 'flag2country' : 'country2flag';
}

export const MODES: Record<Skill, { id: string; title: string; text: string; icon: string; types: QType[]; input?: 'text'; noHints?: boolean; all?: boolean; region?: 'auto' | null }[]> = {
  flag: [
    { id: 'f1', title: 'Угадай страну по флагу', text: 'Флаг и 4 варианта ответа', icon: 'flag', types: ['flag2country'] },
    { id: 'f2', title: 'Найди флаг страны', text: 'Название страны и 4 флага', icon: 'search', types: ['country2flag'] },
    { id: 'f3', title: 'Отличи похожие флаги', text: 'Чад или Румыния? Индонезия или Монако?', icon: 'eye', types: ['similar'] },
    { id: 'f4', title: 'Без вариантов', text: 'Впиши название страны сам', icon: 'keyboard', types: ['flag2country'], input: 'text' },
    { id: 'f5', title: 'Все флаги мира', text: 'Испытание на всех флагах планеты', icon: 'globe', types: ['flag2country', 'country2flag', 'similar'], all: true },
  ],
  location: [
    { id: 'l1', title: 'Найди на карте мира', text: 'Нажми на страну на карте мира', icon: 'globe', types: ['map'], region: null },
    { id: 'l2', title: 'Найди на карте континента', text: 'Карта нужного континента крупно', icon: 'map', types: ['map'], region: 'auto' },
    { id: 'l3', title: 'Угадай по соседям', text: 'Назови страну по её соседям', icon: 'users', types: ['neighbors'] },
    { id: 'l4', title: 'Без подсказок', text: 'Карта мира без подсветки и подсказок', icon: 'target', types: ['map'], noHints: true, region: null },
  ],
  capital: [
    { id: 'c1', title: 'Столица страны', text: 'Страна → выбери столицу', icon: 'city', types: ['country2capital'] },
    { id: 'c2', title: 'Обратный режим', text: 'Столица → выбери страну', icon: 'shuffle', types: ['capital2country'] },
    { id: 'c3', title: 'Ввод с клавиатуры', text: 'Впиши столицу без подсказок', icon: 'keyboard', types: ['country2capital'], input: 'text' },
    { id: 'c4', title: 'Все столицы мира', text: 'Оба направления, весь мир', icon: 'globe', types: ['country2capital', 'capital2country'], all: true },
  ],
};
