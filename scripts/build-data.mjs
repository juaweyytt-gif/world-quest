// Сборка базы стран WORLD QUEST: world-countries + Natural Earth (world-atlas) + World Bank (население) + flag-icons
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wc = require('world-countries');

const EXTRA = ['PSE', 'UNK', 'TWN'];
const PARTIAL = new Set(['PSE', 'UNK', 'TWN']);
const list = wc.filter((c) => c.unMember || EXTRA.includes(c.cca3));

const CAP = {AFG:'Кабул',AGO:'Луанда',ALB:'Тирана',AND:'Андорра-ла-Велья',ARE:'Абу-Даби',ARG:'Буэнос-Айрес',ARM:'Ереван',ATG:'Сент-Джонс',AUS:'Канберра',AUT:'Вена',AZE:'Баку',BDI:'Гитега',BEL:'Брюссель',BEN:'Порто-Ново',BFA:'Уагадугу',BGD:'Дакка',BGR:'София',BHR:'Манама',BHS:'Нассау',BIH:'Сараево',BLR:'Минск',BLZ:'Бельмопан',BOL:'Сукре',BRA:'Бразилиа',BRB:'Бриджтаун',BRN:'Бандар-Сери-Бегаван',BTN:'Тхимпху',BWA:'Габороне',CAF:'Банги',CAN:'Оттава',CHE:'Берн',CHL:'Сантьяго',CHN:'Пекин',CIV:'Ямусукро',CMR:'Яунде',COD:'Киншаса',COG:'Браззавиль',COL:'Богота',COM:'Морони',CPV:'Прая',CRI:'Сан-Хосе',CUB:'Гавана',CYP:'Никосия',CZE:'Прага',DEU:'Берлин',DJI:'Джибути',DMA:'Розо',DNK:'Копенгаген',DOM:'Санто-Доминго',DZA:'Алжир',ECU:'Кито',EGY:'Каир',ERI:'Асмэра',ESP:'Мадрид',EST:'Таллин',ETH:'Аддис-Абеба',FIN:'Хельсинки',FJI:'Сува',FRA:'Париж',FSM:'Паликир',GAB:'Либревиль',GBR:'Лондон',GEO:'Тбилиси',GHA:'Аккра',GIN:'Конакри',GMB:'Банжул',GNB:'Бисау',GNQ:'Малабо',GRC:'Афины',GRD:'Сент-Джорджес',GTM:'Гватемала',GUY:'Джорджтаун',HND:'Тегусигальпа',HRV:'Загреб',HTI:'Порт-о-Пренс',HUN:'Будапешт',IDN:'Джакарта',IND:'Нью-Дели',IRL:'Дублин',IRN:'Тегеран',IRQ:'Багдад',ISL:'Рейкьявик',ISR:'Иерусалим',ITA:'Рим',JAM:'Кингстон',JOR:'Амман',JPN:'Токио',KAZ:'Астана',KEN:'Найроби',KGZ:'Бишкек',KHM:'Пномпень',KIR:'Южная Тарава',KNA:'Бастер',KOR:'Сеул',UNK:'Приштина',KWT:'Эль-Кувейт',LAO:'Вьентьян',LBN:'Бейрут',LBR:'Монровия',LBY:'Триполи',LCA:'Кастри',LIE:'Вадуц',LKA:'Шри-Джаяварденепура-Котте',LSO:'Масеру',LTU:'Вильнюс',LUX:'Люксембург',LVA:'Рига',MAR:'Рабат',MCO:'Монако',MDA:'Кишинёв',MDG:'Антананариву',MDV:'Мале',MEX:'Мехико',MHL:'Маджуро',MKD:'Скопье',MLI:'Бамако',MLT:'Валлетта',MMR:'Нейпьидо',MNE:'Подгорица',MNG:'Улан-Батор',MOZ:'Мапуту',MRT:'Нуакшот',MUS:'Порт-Луи',MWI:'Лилонгве',MYS:'Куала-Лумпур',NAM:'Виндхук',NER:'Ниамей',NGA:'Абуджа',NIC:'Манагуа',NLD:'Амстердам',NOR:'Осло',NPL:'Катманду',NRU:'Ярен',NZL:'Веллингтон',OMN:'Маскат',PAK:'Исламабад',PAN:'Панама',PER:'Лима',PHL:'Манила',PLW:'Нгерулмуд',PNG:'Порт-Морсби',POL:'Варшава',PRK:'Пхеньян',PRT:'Лиссабон',PRY:'Асунсьон',PSE:'Рамалла',QAT:'Доха',ROU:'Бухарест',RUS:'Москва',RWA:'Кигали',SAU:'Эр-Рияд',SDN:'Хартум',SEN:'Дакар',SGP:'Сингапур',SLB:'Хониара',SLE:'Фритаун',SLV:'Сан-Сальвадор',SMR:'Сан-Марино',SOM:'Могадишо',SRB:'Белград',SSD:'Джуба',STP:'Сан-Томе',SUR:'Парамарибо',SVK:'Братислава',SVN:'Любляна',SWE:'Стокгольм',SWZ:'Мбабане',SYC:'Виктория',SYR:'Дамаск',TCD:'Нджамена',TGO:'Ломе',THA:'Бангкок',TJK:'Душанбе',TKM:'Ашхабад',TLS:'Дили',TON:'Нукуалофа',TTO:'Порт-оф-Спейн',TUN:'Тунис',TUR:'Анкара',TUV:'Фунафути',TWN:'Тайбэй',TZA:'Додома',UGA:'Кампала',UKR:'Киев',URY:'Монтевидео',USA:'Вашингтон',UZB:'Ташкент',VAT:'Ватикан',VCT:'Кингстаун',VEN:'Каракас',VNM:'Ханой',VUT:'Порт-Вила',WSM:'Апиа',YEM:'Сана',ZAF:'Претория',ZMB:'Лусака',ZWE:'Хараре'};
const CAP_NOTE = { BOL: 'Сукре — конституционная столица, правительство находится в Ла-Пасе', ZAF: 'Три столицы: Претория (исполнительная), Кейптаун (законодательная), Блумфонтейн (судебная)', NLD: 'Правительство и парламент находятся в Гааге', CIV: 'Фактический экономический центр — Абиджан', LKA: 'Крупнейший город и деловой центр — Коломбо', ISR: 'Статус Иерусалима как столицы признан не всеми государствами', SWZ: 'Королевская и законодательная столица — Лобамба', BEN: 'Правительство находится в Котону', MYS: 'Административный центр — Путраджая' };
const NAME = { UNK: 'Косово', SWZ: 'Эсватини', USA: 'США', ARE: 'ОАЭ', CAF: 'ЦАР', ZAF: 'ЮАР', COD: 'ДР Конго', COG: 'Республика Конго', BHS: 'Багамы', MKD: 'Северная Македония', CZE: 'Чехия', TLS: 'Восточный Тимор', FSM: 'Микронезия', PNG: 'Папуа — Новая Гвинея', DOM: 'Доминиканская Республика', SYC: 'Сейшелы' };
const FULL = { USA: 'Соединённые Штаты Америки', ARE: 'Объединённые Арабские Эмираты', CAF: 'Центральноафриканская Республика', ZAF: 'Южно-Африканская Республика', COD: 'Демократическая Республика Конго' };
const SUB = { 'Caribbean': 'Карибский бассейн', 'Southern Asia': 'Южная Азия', 'Middle Africa': 'Центральная Африка', 'Northern Europe': 'Северная Европа', 'Southeast Europe': 'Юго-Восточная Европа', 'Southern Europe': 'Южная Европа', 'Western Asia': 'Западная Азия', 'South America': 'Южная Америка', 'Polynesia': 'Полинезия', 'Australia and New Zealand': 'Австралия и Новая Зеландия', 'Central Europe': 'Центральная Европа', 'Eastern Africa': 'Восточная Африка', 'Western Europe': 'Западная Европа', 'Western Africa': 'Западная Африка', 'Eastern Europe': 'Восточная Европа', 'Central America': 'Центральная Америка', 'North America': 'Северная Америка', 'South-Eastern Asia': 'Юго-Восточная Азия', 'Southern Africa': 'Южная Африка', 'Eastern Asia': 'Восточная Азия', 'Northern Africa': 'Северная Африка', 'Melanesia': 'Меланезия', 'Micronesia': 'Микронезия', 'Central Asia': 'Центральная Азия' };
const CONT_RU = { europe: 'Европа', asia: 'Азия', africa: 'Африка', 'north-america': 'Северная Америка', 'south-america': 'Южная Америка', oceania: 'Океания' };
const CONT_GEN = { europe: 'Европы', asia: 'Азии', africa: 'Африки', 'north-america': 'Северной Америки', 'south-america': 'Южной Америки', oceania: 'Океании' };
// Курированные факты (дополняют автоматически вычисленные)
const FACT = { RUS: 'Крупнейшая страна мира: простирается на 11 часовых поясов.', CAN: 'Обладает самой длинной береговой линией в мире — более 200 тыс. км.', CHN: 'Официально использует единый часовой пояс на всю территорию.', BRA: 'Через страну проходят и экватор, и Южный тропик; большая часть Амазонии — здесь.', AUS: 'Единственное государство, занимающее целый материк.', EGY: 'Почти всё население живёт в долине и дельте Нила — около 5% территории.', NPL: 'Здесь находится Эверест — высочайшая вершина Земли (8849 м).', CHL: 'Одна из самых вытянутых стран: около 4300 км с севера на юг и в среднем 180 км в ширину.', IDN: 'Крупнейшее островное государство: более 17 000 островов.', VAT: 'Самое маленькое государство мира — 0,44 км².', MNG: 'Самое малонаселённое по плотности суверенное государство мира.', KAZ: 'Крупнейшая страна мира без выхода к морю.', LSO: 'Полностью окружено территорией одного государства — ЮАР.', SMR: 'Анклав внутри Италии и одна из старейших республик мира.', ISL: 'Стоит на Срединно-Атлантическом хребте — стыке двух литосферных плит.', NLD: 'Около четверти территории лежит ниже уровня моря.', BOL: 'Здесь находится Салар-де-Уюни — крупнейший солончак планеты.', ECU: 'Названа в честь экватора, который проходит через страну.', MDV: 'Самая низменная страна мира: средняя высота около 1,5 м над уровнем моря.', KIR: 'Единственная страна, лежащая во всех четырёх полушариях.', NOR: 'Знаменита фьордами — береговая линия с ними превышает 100 тыс. км.', JPN: 'Состоит из более чем 14 000 островов, крупнейший — Хонсю.', IND: 'Самая населённая страна мира.', DZA: 'Крупнейшая по площади страна Африки.', USA: 'Третья по площади и населению страна мира.', MCO: 'Самое густонаселённое государство мира.', PHL: 'Архипелаг из более чем 7600 островов.', ETH: 'Одна из немногих стран Африки, никогда не бывших колонией.', TUR: 'Расположена в двух частях света — Европе и Азии.', PAN: 'Панамский канал соединяет Атлантический и Тихий океаны.', NZL: 'Одна из последних крупных территорий, заселённых людьми.', MDG: 'Четвёртый по величине остров мира; большинство его животных больше нигде не встречаются.', UZB: 'Одна из двух стран мира, дважды отрезанных от моря.', LIE: 'Одна из двух стран мира, дважды отрезанных от моря.', PER: 'Здесь начинается Амазонка и находится Мачу-Пикчу.', VEN: 'Здесь находится Анхель — самый высокий водопад мира (979 м).', TZA: 'Здесь находится Килиманджаро — высочайшая гора Африки.', ARG: 'Аконкагуа — высочайшая вершина обоих Америк — находится здесь.', GRL: '' };

// Похожие флаги
const SIMILAR = [['TCD','ROU','AND','MDA'],['IDN','MCO','POL','SGP'],['AUS','NZL','TUV','FJI'],['NLD','LUX','FRA','RUS'],['IRL','CIV','ITA','MEX'],['SEN','MLI','GIN','CMR'],['NOR','ISL','DNK','FIN','SWE'],['VEN','ECU','COL'],['SVN','SVK','RUS','SRB'],['HTI','LIE'],['BEL','DEU'],['YEM','EGY','SYR','IRQ'],['JOR','PSE','SDN','ARE','KWT'],['QAT','BHR'],['NER','IND','CIV'],['GHA','BOL','LTU','ETH'],['HND','NIC','SLV','GTM'],['AUT','LVA','LBN'],['EST','BWA','SLE'],['UKR','SWE'],['CUB','PRI','URY'],['TUN','TUR'],['MRT','PAK'],['BGR','HUN','IRN','TJK'],['MYS','USA','LBR'],['KOR','JPN','PLW','BGD'],['GIN','MLI','CMR','SEN'],['CHN','VNM','KGZ'],['ARM','COL','VEN'],['GAB','RWA','SLE'],['MNE','ALB'],['SAU','PAK','DZA'],['MWI','KEN','SSD','AFG'],['CHL','CZE','PHL','CUB'],['ARG','URY','NIC','GTM']];

async function getPopulation() {
  const url = 'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?date=2024&format=json&per_page=400';
  const r = await fetch(url);
  const j = await r.json();
  const m = {};
  for (const row of j[1]) if (row.value) m[row.countryiso3code || row.country.id] = { v: row.value, y: row.date };
  return m;
}
const POP_FALLBACK = { TWN: 23400000, UNK: 1590000, VAT: 800, ERI: 3750000 };

const dnLang = new Intl.DisplayNames('ru', { type: 'language' });
const dnCur = new Intl.DisplayNames('ru', { type: 'currency' });
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function contOf(c) {
  if (c.region === 'Americas') return c.subregion === 'South America' ? 'south-america' : 'north-america';
  return { Europe: 'europe', Asia: 'asia', Africa: 'africa', Oceania: 'oceania' }[c.region];
}

const pop = await getPopulation();
const ids = new Set(list.map((c) => c.cca3));
const countries = list.map((c) => {
  const id = c.cca3;
  const wb = pop[id === 'UNK' ? 'XKX' : id];
  const languages = Object.entries(c.languages || {}).map(([code, en]) => {
    let ru; try { ru = dnLang.of(code); } catch {}
    return ru && ru !== code ? cap1(ru) : en;
  });
  const currencies = Object.entries(c.currencies || {}).map(([code]) => { let ru; try { ru = dnCur.of(code); } catch {} return `${cap1(ru || code)} (${code})`; });
  return {
    id, iso2: c.cca2.toLowerCase(), num: c.ccn3 || '',
    name: NAME[id] || c.translations.rus.common,
    official: FULL[id] || c.translations.rus.official,
    capital: CAP[id], capitalNote: CAP_NOTE[id] || '',
    continent: contOf(c), subregion: SUB[c.subregion] || '',
    population: wb ? wb.v : POP_FALLBACK[id] || 0, popYear: wb ? +wb.y : 2024,
    area: c.area, languages, currencies,
    borders: (c.borders || []).map((b) => (b === 'XKX' ? 'UNK' : b)).filter((b) => ids.has(b)),
    latlng: c.latlng, landlocked: c.landlocked, partial: PARTIAL.has(id),
    alt: [c.name.common, c.name.official, ...(c.altSpellings || [])].filter((s) => s && s.length > 2),
  };
});
// Kosovo borders (у world-countries XKX не связан)
const kos = countries.find((c) => c.id === 'UNK');
kos.borders = ['ALB', 'MKD', 'MNE', 'SRB'];
for (const b of kos.borders) { const n = countries.find((c) => c.id === b); if (!n.borders.includes('UNK')) n.borders.push('UNK'); }

// Автоматические факты
const byArea = [...countries].sort((a, b) => b.area - a.area);
const byPop = [...countries].sort((a, b) => b.population - a.population);
const fmt = (n) => Math.round(n).toLocaleString('ru-RU');
for (const c of countries) {
  const facts = [];
  if (FACT[c.id]) facts.push(FACT[c.id]);
  const same = countries.filter((x) => x.continent === c.continent);
  const aR = [...same].sort((a, b) => b.area - a.area).findIndex((x) => x.id === c.id) + 1;
  const pR = [...same].sort((a, b) => b.population - a.population).findIndex((x) => x.id === c.id) + 1;
  const wA = byArea.findIndex((x) => x.id === c.id) + 1;
  const wP = byPop.findIndex((x) => x.id === c.id) + 1;
  if (aR === 1) facts.push(`Самая большая по площади страна ${CONT_GEN[c.continent]}.`);
  else if (aR === same.length) facts.push(`Самая маленькая по площади страна ${CONT_GEN[c.continent]}.`);
  else if (wA <= 20) facts.push(`${wA}-е место в мире по площади.`);
  if (pR === 1) facts.push(`Самая населённая страна ${CONT_GEN[c.continent]}.`);
  else if (wP <= 20) facts.push(`${wP}-е место в мире по численности населения.`);
  if (c.landlocked) facts.push('Не имеет выхода к морю.');
  else if (!c.borders.length) facts.push('Не имеет сухопутных границ с другими государствами — окружена морем.');
  if (c.borders.length >= 7) facts.push(`Граничит сразу с ${c.borders.length} государствами.`);
  if (c.borders.length === 1) facts.push(`Имеет сухопутную границу только с одной страной — ${countries.find((x) => x.id === c.borders[0]).name}.`);
  const dens = c.population / Math.max(c.area, 0.01);
  if (dens > 500) facts.push(`Очень высокая плотность населения — около ${fmt(dens)} чел./км².`);
  else if (dens < 5) facts.push(`Очень низкая плотность населения — около ${dens.toFixed(1).replace('.', ',')} чел./км².`);
  const [lat, lng] = c.latlng;
  facts.push(`Расположена в ${lat >= 0 ? 'Северном' : 'Южном'} и ${lng >= 0 ? 'Восточном' : 'Западном'} полушариях, регион — ${c.subregion || CONT_RU[c.continent]}.`);
  c.facts = [...new Set(facts)].filter(Boolean);
}

// Геометрия: топология 50m, привязка к нашим id
const topo = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const byNum = Object.fromEntries(countries.filter((c) => c.num).map((c) => [c.num, c.id]));
for (const g of topo.objects.countries.geometries) {
  let id = byNum[g.id];
  if (g.properties.name === 'Kosovo') id = 'UNK';
  g.properties = { name: g.properties.name, id: id || null };
  delete g.id;
}
const missing = countries.filter((c) => !topo.objects.countries.geometries.some((g) => g.properties.id === c.id));
console.log('Без полигона (будут точками):', missing.map((c) => c.id).join(', ') || '—');

const out = path.join(root, 'src', 'data');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'countries.json'), JSON.stringify(countries));
fs.writeFileSync(path.join(out, 'similar.json'), JSON.stringify(SIMILAR.map((g) => g.filter((x) => ids.has(x)))));
fs.mkdirSync(path.join(root, 'public'), { recursive: true });
fs.writeFileSync(path.join(root, 'public', 'world-50m.json'), JSON.stringify(topo));

// Флаги
const flagsDir = path.join(root, 'public', 'flags');
fs.mkdirSync(flagsDir, { recursive: true });
const flagSrc = path.join(path.dirname(require.resolve('flag-icons/package.json')), 'flags', '4x3');
for (const c of countries) fs.copyFileSync(path.join(flagSrc, `${c.iso2}.svg`), path.join(flagsDir, `${c.iso2}.svg`));
console.log('Стран:', countries.length, '| без населения:', countries.filter((c) => !c.population).map((c) => c.id).join(',') || '—');
