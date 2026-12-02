import { LETTERS, type Letter, type Question, type SessionItem } from '../types';

export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Options whose meaning depends on position ("All of the above", "Both A and B") must not move.
const POSITIONAL = /\b(all|none) of the above\b|\b(both|neither)\s+[a-d]\s+(and|nor)\s+[a-d]\b/i;
const REFERS_TO_LETTERS = /\b(both|neither)\s+[a-d]\s+(and|nor)\s+[a-d]\b/i;

/** Returns the display order of original option letters. Positional options keep their slot. */
export function shuffleOptions(q: Question, rand: () => number = Math.random): Letter[] {
  const texts = LETTERS.map((l) => q.options[l]);
  if (texts.some((t) => REFERS_TO_LETTERS.test(t))) return [...LETTERS]; // the option names other letters: keep A–D fixed
  const pinned = LETTERS.map((_, i) => POSITIONAL.test(texts[i]));
  const free = shuffle(LETTERS.filter((_, i) => !pinned[i]), rand);
  return LETTERS.map((l, i) => (pinned[i] ? l : free.shift()!));
}

export function buildItems(questions: Question[], rand: () => number = Math.random): SessionItem[] {
  return shuffle(questions, rand).map((q) => ({ qid: q.id, order: shuffleOptions(q, rand) }));
}

/** Display letter (A–D) for an original letter, given an item's order. */
export const displayLetter = (order: Letter[], original: Letter): Letter => LETTERS[order.indexOf(original)];
