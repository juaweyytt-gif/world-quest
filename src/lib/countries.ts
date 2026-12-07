import raw from '../data/countries.json';
import similarRaw from '../data/similar.json';

export type ContinentId = 'europe' | 'asia' | 'africa' | 'north-america' | 'south-america' | 'oceania';
export interface Country {
  id: string; iso2: string; num: string; name: string; official: string; capital: string; capitalNote: string;
  continent: ContinentId; subregion: string; population: number; popYear: number; area: number;
  languages: string[]; currencies: string[]; borders: string[]; latlng: [number, number];
  landlocked: boolean; partial: boolean; alt: string[]; facts: string[];
}

export const COUNTRIES = raw as Country[];
COUNTRIES.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
export const BY_ID: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]));
export const SIMILAR: string[][] = similarRaw as string[][];
export const TOTAL = COUNTRIES.length;

export interface Continent { id: ContinentId; name: string; gen: string; adj: string; emoji: string; color: string; bbox: [[number, number], [number, number]]; rotate: number }
export const CONTINENTS: Continent[] = [
  { id: 'europe', name: 'Европа', gen: 'Европы', adj: 'Европейский', emoji: '🏰', color: '#38d6f5', bbox: [[-25, 34], [45, 71]], rotate: 10 },
  { id: 'asia', name: 'Азия', gen: 'Азии', adj: 'Азиатский', emoji: '🏯', color: '#f472b6', bbox: [[25, -11], [150, 56]], rotate: 90 },
  { id: 'africa', name: 'Африка', gen: 'Африки', adj: 'Африканский', emoji: '🦁', color: '#fbbf24', bbox: [[-26, -36], [58, 38]], rotate: 15 },
  { id: 'north-america', name: 'Северная Америка', gen: 'Северной Америки', adj: 'Североамериканский', emoji: '🗽', color: '#34d399', bbox: [[-170, 6], [-52, 72]], rotate: -100 },
  { id: 'south-america', name: 'Южная Америка', gen: 'Южной Америки', adj: 'Южноамериканский', emoji: '🌴', color: '#a78bfa', bbox: [[-92, -56], [-33, 14]], rotate: -60 },
  { id: 'oceania', name: 'Океания', gen: 'Океании', adj: 'Океанийский', emoji: '🏝️', color: '#2dd4bf', bbox: [[110, -48], [192, 12]], rotate: 150 },
];
export const CONT: Record<ContinentId, Continent> = Object.fromEntries(CONTINENTS.map((c) => [c.id, c])) as Record<ContinentId, Continent>;
export const byContinent = (id: ContinentId) => COUNTRIES.filter((c) => c.continent === id);

export const flagUrl = (c: Country | string) => `flags/${typeof c === 'string' ? BY_ID[c]?.iso2 : c.iso2}.svg`;

export function fmtNum(n: number) { return Math.round(n).toLocaleString('ru-RU'); }
export function fmtPop(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace('.', ',')} млрд`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace('.', ',')} млн`;
  if (n >= 1e4) return `${Math.round(n / 1e3)} тыс.`;
  return fmtNum(n);
}
export function fmtArea(n: number) { return n < 10 ? `${String(n).replace('.', ',')} км²` : `${fmtNum(n)} км²`; }
export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
export const countriesWord = (n: number) => plural(n, 'страна', 'страны', 'стран');

// --- сравнение ответов, набранных с клавиатуры ---
export function norm(s: string) {
  return s.toLowerCase().replace(/ё/g, 'е').replace(/[’'`´"«».,()\-–—\s]/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const EXTRA_NAMES: Record<string, string[]> = {
  USA: ['Соединенные Штаты', 'Америка', 'Штаты'], GBR: ['Англия', 'Соединенное Королевство', 'Британия'], ARE: ['Эмираты', 'Объединенные Арабские Эмираты'],
  CZE: ['Чешская республика'], COD: ['Конго Киншаса', 'Демократическая Республика Конго', 'ДРК'], COG: ['Конго', 'Конго Браззавиль'], KOR: ['Корея'], PRK: ['КНДР'],
  CIV: ['Берег Слоновой Кости'], MMR: ['Бирма'], SWZ: ['Свазиленд'], MDA: ['Молдова'], BLR: ['Белоруссия'], KGZ: ['Кыргызстан'], TKM: ['Туркменистан'],
  NLD: ['Голландия'], CAF: ['ЦАР', 'Центральноафриканская республика'], ZAF: ['ЮАР', 'Южная Африка'], VAT: ['Святой Престол'], TLS: ['Тимор-Лесте'],
  CPV: ['Острова Зеленого Мыса'], FSM: ['Микронезия'], BHS: ['Багамские острова'], SYC: ['Сейшельские острова'], MKD: ['Македония'], UNK: ['Республика Косово'],
};
export function matchCountry(input: string, c: Country) {
  const v = norm(input); if (!v) return false;
  const names = [c.name, c.official, ...(EXTRA_NAMES[c.id] || [])].map(norm);
  return names.some((n) => n === v || (n.length > 5 && lev(n, v) <= 1) || (n.length > 9 && lev(n, v) <= 2));
}
export function matchCapital(input: string, c: Country) {
  const v = norm(input); if (!v) return false;
  const extra: Record<string, string[]> = { BOL: ['Ла-Пас'], ZAF: ['Кейптаун', 'Блумфонтейн'], KAZ: ['Нур-Султан'], LKA: ['Коломбо', 'Котте'], SWZ: ['Лобамба'], NLD: ['Гаага'], KWT: ['Кувейт'], CIV: ['Абиджан'] };
  const names = [c.capital, ...(extra[c.id] || [])].map(norm);
  return names.some((n) => n === v || (n.length > 5 && lev(n, v) <= 1));
}

export function searchCountries(q: string, limit = 8) {
  const v = norm(q); if (!v) return [];
  const score = (c: Country) => {
    const n = norm(c.name);
    if (n.startsWith(v)) return 0;
    if (n.includes(v)) return 1;
    if (norm(c.capital).startsWith(v)) return 2;
    if (c.alt.some((a) => norm(a).startsWith(v)) || (EXTRA_NAMES[c.id] || []).some((a) => norm(a).startsWith(v))) return 3;
    return 9;
  };
  return COUNTRIES.map((c) => [c, score(c)] as const).filter(([, s]) => s < 9).sort((a, b) => a[1] - b[1]).slice(0, limit).map(([c]) => c);
}

export function shuffle<T>(a: T[], rnd = Math.random) { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
export function seeded(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function dateKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function dateSeed(key = dateKey()) { return [...key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7); }
