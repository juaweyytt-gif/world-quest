import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, PageHead, Bar, Icon, Ring } from '../components/ui';
import { COUNTRIES, CONT, ContinentId, byContinent } from '../lib/countries';
import { useProfile, ProfileData, addXp, Skill } from '../lib/store';
import { act } from '../lib/actions';
import { allQuests, questDone, levelUnlocked, Quest, QuestLevel } from '../lib/gamify';
import { QuizConfig, QType, DIFF_LABEL } from '../lib/quiz';
import { startQuiz } from './Quiz';

const LEVELS = ['easy', 'medium', 'hard'] as const;
export function examConfig(scope: ContinentId | 'world', diff: (typeof LEVELS)[number]): QuizConfig {
  const ids = scope === 'world' ? COUNTRIES.map((c) => c.id) : byContinent(scope).map((c) => c.id);
  return { title: scope === 'world' ? 'Мировой экзамен' : `Экзамен: ${CONT[scope].name}`, kind: 'exam', exam: scope, types: ['flag2country', 'map', 'country2capital', 'capital2country', 'country2flag'], pool: ids, count: scope === 'world' ? 50 : Math.min(40, ids.length * 2), difficulty: diff, adaptive: false, input: 'choice', timer: 0, mapRegion: scope === 'world' ? null : scope, noHints: true };
}
const SKILL_TYPES: Record<Skill, QType[]> = { flag: ['flag2country', 'country2flag'], capital: ['country2capital', 'capital2country'], location: ['map'] };

function LevelRow({ q, l, i, p, onQuest }: { q: Quest; l: QuestLevel; i: number; p: ProfileData; onQuest: (id: string) => void }) {
  const nav = useNavigate();
  const open = levelUnlocked(q, i); const claimed = !!p.quests[l.key];
  const exam = l.action.kind === 'exam' ? p.exams[l.action.scope] : undefined;
  const maxLvl = Math.min(exam?.level ?? 0, 2);
  const [diff, setDiff] = useState<number>(maxLvl);
  const go = () => {
    const a = l.action;
    if (a.kind === 'flash') nav('/flashcards', { state: { ids: a.ids.length ? a.ids : undefined, all: true, title: `${q.title}: ${l.title}` } });
    else if (a.kind === 'quiz') startQuiz(nav, { title: `${q.title}: ${l.title}`, kind: 'quest', types: SKILL_TYPES[a.skill].filter((t) => t !== 'country2flag' || a.ids.length >= 1), pool: a.ids, count: Math.min(20, Math.max(a.ids.length, 1)), difficulty: 'medium', adaptive: true, input: 'choice', timer: 0, mapRegion: a.scope === 'all' ? null : a.scope });
    else if (a.kind === 'exam') startQuiz(nav, examConfig(a.scope, LEVELS[diff]));
    else onQuest(a.scope);
  };
  return (
    <div className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${l.done ? 'border-good/30 bg-good/5' : open ? 'border-cyan/30 bg-panel2/50' : 'border-line/40 opacity-60'}`}>
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display font-bold ${l.done ? 'bg-good/20 text-good' : open ? 'bg-cyan/15 text-cyan' : 'bg-line/40 text-mute'}`}>{l.done ? <Icon name="check" /> : open ? i + 1 : <Icon name="lock" className="h-4 w-4" />}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{l.title}</span><span className="chip py-0.5 text-[10px]"><Icon name="zap" className="h-3 w-3 text-warn" />{l.xp} XP</span></div>
        <div className="text-sm text-mute">{l.task}</div>
        {l.total > 1 && <div className="mt-2 flex items-center gap-2"><Bar value={l.progress / l.total} h="h-1.5" /><span className="shrink-0 text-xs text-mute">{l.progress}/{l.total}</span></div>}
        {exam && <div className="mt-1 text-xs text-mute">Лучший результат: {exam.best}% · попыток: {exam.attempts}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {l.action.kind === 'exam' && open && (
          <select value={diff} onChange={(e) => setDiff(+e.target.value)} className="input w-auto py-2 text-xs">
            {LEVELS.map((d, k) => <option key={d} value={k} disabled={k > maxLvl}>{DIFF_LABEL[d]}{k > maxLvl ? ' 🔒' : ''}</option>)}
          </select>
        )}
        {l.done && !claimed ? <button className="btn-violet animate-pop" onClick={() => act((pp) => { pp.quests[l.key] = Date.now(); addXp(pp, l.xp); })}><Icon name="gift" className="h-4 w-4" />Забрать {l.xp} XP</button>
          : l.done ? <span className="text-sm font-semibold text-good">Награда получена</span>
          : <button disabled={!open} className="btn-primary" onClick={go}>{l.progress > 0 ? 'Продолжить' : 'Начать'}</button>}
        {l.done && l.action.kind === 'exam' && <button className="btn-ghost text-xs" onClick={go}>Пересдать</button>}
      </div>
    </div>
  );
}

export default function Quests() {
  const p = useProfile();
  const quests = allQuests(p);
  const [open, setOpen] = useState<string | null>(quests.find((q) => !questDone(q) && q.levels.some((l) => l.progress > 0))?.id ?? 'europe');
  const xpTotal = quests.reduce((a, q) => a + q.levels.reduce((b, l) => b + l.xp, 0), 0);
  const xpGot = Object.keys(p.quests).reduce((a, k) => a + (quests.flatMap((q) => q.levels).find((l) => l.key === k)?.xp ?? 0), 0);
  return (
    <Page>
      <PageHead icon="quest" title="Квесты" sub="Пройди путь от знакомства до экзамена на каждом континенте" right={<div className="chip py-1.5 text-sm"><Icon name="zap" className="h-4 w-4 text-warn" />{xpGot} / {xpTotal} XP за квесты</div>} />
      <div className="space-y-3">
        {[quests[quests.length - 1], ...quests.slice(0, -1)].map((q) => {
          const d = q.levels.filter((l) => l.done).length; const isOpen = open === q.id; const finished = questDone(q);
          return (
            <div key={q.id} id={`q-${q.id}`} className={`card overflow-hidden transition ${q.id === 'world' ? 'ring-1 ring-violet/40' : ''}`}>
              <button onClick={() => setOpen(isOpen ? null : q.id)} className="flex w-full items-center gap-4 p-5 text-left">
                <Ring value={d / q.levels.length} size={58} stroke={5} color={q.color}><span className="text-2xl">{q.emoji}</span></Ring>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-display text-lg font-bold">{q.title}</span>{finished && <span className="rounded-full bg-good/15 px-2 py-0.5 text-[10px] font-bold text-good">ПРОЙДЕН</span>}</div>
                  <div className="text-sm text-mute">{q.subtitle} · пройдено {d} из {q.levels.length}</div>
                  <div className="mt-1 text-xs text-mute">🏅 Награда: {q.reward}</div>
                </div>
                <Icon name="back" className={`h-5 w-5 text-mute transition ${isOpen ? 'rotate-90' : '-rotate-90'}`} />
              </button>
              {isOpen && <div className="space-y-2 px-5 pb-5 animate-fadeUp">{q.levels.map((l, i) => <LevelRow key={l.key} q={q} l={l} i={i} p={p} onQuest={(id) => { setOpen(id); setTimeout(() => document.getElementById(`q-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }} />)}</div>}
            </div>
          );
        })}
      </div>
    </Page>
  );
}
