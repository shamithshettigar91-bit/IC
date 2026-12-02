import type { Attempt, PersistedState } from '../types';

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export function fmtTime(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}h ${m}m ${sec}s` : m ? `${m}m ${sec}s` : `${sec}s`;
}

export const completed = (h: Attempt[]) => h.filter((a) => a.status === 'completed');

export interface UnitSummary {
  unit: number;
  attempts: number;
  avgPct: number;
  bestPct: number;
  lastPct: number | null;
}

export function unitSummary(h: Attempt[], unit: number): UnitSummary {
  const full = completed(h).filter((a) => a.unit === unit && a.mode === 'full');
  const scores = full.map((a) => pct(a.correct, a.total));
  return {
    unit,
    attempts: full.length,
    avgPct: scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : 0,
    bestPct: scores.length ? Math.max(...scores) : 0,
    lastPct: scores.length ? scores[scores.length - 1] : null,
  };
}

export function overall(state: PersistedState) {
  const done = completed(state.history);
  const full = done.filter((a) => a.mode === 'full');
  const attempted = done.reduce((s, a) => s + a.answered, 0);
  const correct = done.reduce((s, a) => s + a.correct, 0);
  const units = [1, 2, 3, 4, 5].map((u) => unitSummary(state.history, u));
  const tried = units.filter((u) => u.attempts > 0);
  const sorted = [...tried].sort((a, b) => a.avgPct - b.avgPct);
  return {
    testsCompleted: full.length,
    revisionsCompleted: done.length - full.length,
    attempted,
    correct,
    incorrect: attempted - correct,
    avgScore: full.length ? Math.round(full.reduce((s, a) => s + pct(a.correct, a.total), 0) / full.length) : 0,
    units,
    weakest: sorted.length > 1 ? sorted[0] : null,
    best: sorted.length > 1 ? sorted[sorted.length - 1] : sorted[0] ?? null,
  };
}

export function performanceMessage(p: number) {
  if (p >= 90) return { title: 'Outstanding!', text: 'You have mastered this unit. Keep revising to stay sharp.' };
  if (p >= 75) return { title: 'Great work!', text: 'Strong performance. Review the few mistakes to push past 90%.' };
  if (p >= 60) return { title: 'Good effort', text: 'You know the basics well. Revise the wrong answers to close the gaps.' };
  if (p >= 40) return { title: 'Keep going', text: 'You are getting there. Read the explanations and retry your wrong answers.' };
  return { title: 'Needs more practice', text: 'Go through the explanations carefully, then retry the wrong answers and retake the test.' };
}
