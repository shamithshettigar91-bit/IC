import { questionById } from './bank';
import { buildItems } from './shuffle';
import type { Attempt, AttemptStatus, Letter, PersistedState, Question, Session, UnitProgress } from '../types';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newSession(unit: number, questions: Question[], mode: Session['mode'] = 'full', parentAttemptId?: string): Session {
  return { id: uid(), unit, mode, items: buildItems(questions), answers: {}, current: 0, startedAt: Date.now(), elapsedMs: 0, parentAttemptId };
}

/** Records an answer. Returns the same session if the question was already answered (no double submission). */
export function submitAnswer(s: Session, qid: string, selected: Letter): Session {
  if (s.answers[qid]) return s;
  const q = questionById.get(qid);
  if (!q || !s.items.some((i) => i.qid === qid)) return s;
  return { ...s, answers: { ...s.answers, [qid]: { selected, correct: selected === q.answer } } };
}

export const answeredCount = (s: Session) => Object.keys(s.answers).length;
export const isComplete = (s: Session) => s.items.every((i) => s.answers[i.qid]);

export function toAttempt(s: Session, status: AttemptStatus, previouslyWrong: string[] = []): Attempt {
  const recs = s.items.map((i) => ({ qid: i.qid, a: s.answers[i.qid] })).filter((x) => x.a);
  const correct = recs.filter((x) => x.a.correct).length;
  const wrongIds = recs.filter((x) => !x.a.correct).map((x) => x.qid);
  return {
    id: s.id, unit: s.unit, mode: s.mode, status,
    total: s.items.length, answered: recs.length, correct, incorrect: recs.length - correct,
    timeMs: s.elapsedMs, finishedAt: Date.now(), items: s.items, answers: s.answers, wrongIds,
    correctedIds: s.mode === 'revision' ? recs.filter((x) => x.a.correct && previouslyWrong.includes(x.qid)).map((x) => x.qid) : [],
    parentAttemptId: s.parentAttemptId,
  };
}

/** Updates the unit's outstanding wrong-answer list after an attempt is completed. */
export function nextProgress(prev: UnitProgress | undefined, a: Attempt): UnitProgress {
  const p = prev ?? { outstandingWrong: [], corrected: [] };
  if (a.status !== 'completed') return p;
  if (a.mode === 'full') return { outstandingWrong: [...a.wrongIds], corrected: [] };
  const fixed = new Set(a.correctedIds);
  return {
    outstandingWrong: p.outstandingWrong.filter((id) => !fixed.has(id)),
    corrected: [...new Set([...p.corrected, ...a.correctedIds])],
  };
}

export const initialState: PersistedState = { version: 1, session: null, history: [], progress: {}, view: { name: 'home' } };
