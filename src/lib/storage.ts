import { initialState } from './engine';
import { questionById } from './bank';
import type { PersistedState } from '../types';

const KEY = 'mcq-master:v1';

/** Only user progress is stored. The question bank is bundled with the app, so clearing storage can never delete it. */
export function load(): PersistedState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState;
    const s = JSON.parse(raw) as PersistedState;
    if (s?.version !== 1) return initialState;
    // drop a saved session that references questions no longer in the bank
    if (s.session && !s.session.items.every((i) => questionById.has(i.qid))) s.session = null;
    if (s.view?.name === 'quiz' && !s.session) s.view = { name: 'home' };
    return { ...initialState, ...s };
  } catch {
    return initialState;
  }
}

export function save(s: PersistedState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable (private mode / sandbox) — app keeps working in memory */
  }
}

export function clearAll() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
