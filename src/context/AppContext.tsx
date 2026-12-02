import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';
import { questionById, units } from '../lib/bank';
import { initialState, newSession, nextProgress, submitAnswer, toAttempt } from '../lib/engine';
import { clearAll, load, save } from '../lib/storage';
import type { Letter, PersistedState, Question, Session, View } from '../types';

type Action =
  | { type: 'START'; unit: number; mode: Session['mode']; qids?: string[]; parentAttemptId?: string }
  | { type: 'SUBMIT'; qid: string; letter: Letter }
  | { type: 'GOTO'; index: number }
  | { type: 'TICK'; ms: number }
  | { type: 'FINISH' }
  | { type: 'RESET_TEST' }
  | { type: 'NAV'; view: View }
  | { type: 'CLEAR_DATA' };

/** Archives an unfinished session (with at least one answer) as a "reset" attempt so it stays in history. */
function archive(state: PersistedState): PersistedState['history'] {
  const s = state.session;
  if (!s || Object.keys(s.answers).length === 0) return state.history;
  return [...state.history, toAttempt(s, 'reset', s.items.map((i) => i.qid))];
}

function questionsFor(unit: number, qids?: string[]): Question[] {
  if (qids) return qids.map((id) => questionById.get(id)).filter((q): q is Question => !!q);
  return units.find((u) => u.unit === unit)?.questions ?? [];
}

function reducer(state: PersistedState, a: Action): PersistedState {
  switch (a.type) {
    case 'START': {
      const bank = units.find((u) => u.unit === a.unit);
      if (!bank?.valid) return state;
      const qs = questionsFor(a.unit, a.qids);
      if (!qs.length) return state;
      return { ...state, history: archive(state), session: newSession(a.unit, qs, a.mode, a.parentAttemptId), view: { name: 'quiz' } };
    }
    case 'SUBMIT':
      return state.session ? { ...state, session: submitAnswer(state.session, a.qid, a.letter) } : state;
    case 'GOTO': {
      const s = state.session;
      if (!s) return state;
      const firstOpen = s.items.findIndex((i) => !s.answers[i.qid]);
      const max = firstOpen === -1 ? s.items.length - 1 : firstOpen; // cannot jump past the first unanswered question
      return { ...state, session: { ...s, current: Math.max(0, Math.min(a.index, max)) } };
    }
    case 'TICK':
      return state.session ? { ...state, session: { ...state.session, elapsedMs: state.session.elapsedMs + a.ms } } : state;
    case 'FINISH': {
      const s = state.session;
      if (!s || !s.items.every((i) => s.answers[i.qid])) return state;
      const attempt = toAttempt(s, 'completed', s.items.map((i) => i.qid));
      return {
        ...state,
        session: null,
        history: [...state.history, attempt],
        progress: { ...state.progress, [s.unit]: nextProgress(state.progress[s.unit], attempt) },
        view: { name: 'results', attemptId: attempt.id },
      };
    }
    case 'RESET_TEST': {
      const s = state.session;
      if (!s) return state;
      const qs = questionsFor(s.unit, s.mode === 'revision' ? s.items.map((i) => i.qid) : undefined);
      return { ...state, history: archive(state), session: newSession(s.unit, qs, s.mode, s.parentAttemptId), view: { name: 'quiz' } };
    }
    case 'NAV':
      if (a.view.name === 'quiz' && !state.session) return state;
      return { ...state, view: a.view };
    case 'CLEAR_DATA':
      clearAll();
      return initialState;
  }
}

const Ctx = createContext<{ state: PersistedState; dispatch: React.Dispatch<Action> } | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => save(state), [state]);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}

export { reducer as __reducer };
