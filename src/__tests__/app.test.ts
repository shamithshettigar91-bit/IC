import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

// minimal localStorage for node
const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};

import { units, questionById, explanationProblems, validateUnit } from '../lib/bank';
import { buildItems, displayLetter, shuffleOptions } from '../lib/shuffle';
import { __reducer as reducer } from '../context/AppContext';
import { initialState } from '../lib/engine';
import { load, save } from '../lib/storage';
import { LETTERS, type PersistedState } from '../types';

const wrongLetter = (qid: string) => LETTERS.find((l) => l !== questionById.get(qid)!.answer)!;
const rightLetter = (qid: string) => questionById.get(qid)!.answer;

function play(state: PersistedState, pick: (qid: string, i: number) => 'right' | 'wrong') {
  let s = state;
  s.session!.items.forEach((it, i) => {
    s = reducer(s, { type: 'GOTO', index: i });
    s = reducer(s, { type: 'SUBMIT', qid: it.qid, letter: pick(it.qid, i) === 'right' ? rightLetter(it.qid) : wrongLetter(it.qid) });
  });
  return reducer(s, { type: 'FINISH' });
}

describe('1–4 · question bank', () => {
  it('has five available units with exactly 50 questions each (250 total)', () => {
    expect(units.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5]);
    for (const u of units) { expect(u.questions).toHaveLength(50); expect(u.valid).toBe(true); expect(u.problems).toEqual([]); }
    expect(questionById.size).toBe(250);
  });

  it('matches an independent second extraction (pandoc) on wording, options and answer keys', () => {
    const p = '/home/claude/bank_raw.json';
    if (!existsSync(p)) return;
    const ref = JSON.parse(readFileSync(p, 'utf8'));
    let checked = 0;
    for (const u of units) for (const q of u.questions) {
      const r = ref[String(u.unit)].qs[q.number - 1];
      expect(q.question).toBe(r.q); expect(q.options).toEqual(r.opts); expect(q.answer).toBe(r.ans); checked++;
    }
    expect(checked).toBe(250);
  });

  it('flags a broken unit instead of making it available', () => {
    const qs = units[0].questions.slice(0, 49);
    expect(validateUnit(1, qs).length).toBeGreaterThan(0);
    const bad = { ...units[0].questions[0], answer: 'E' as any };
    expect(validateUnit(1, [bad, ...units[0].questions.slice(1)]).some((p) => p.includes('answer key'))).toBe(true);
  });

  it('has an explanation for every question and every wrong option', () => {
    expect(explanationProblems()).toEqual([]);
  });
});

describe('5–6 · shuffling', () => {
  it('keeps the correct answer mapped after shuffling (10,000 shuffles)', () => {
    for (let n = 0; n < 40; n++) for (const q of questionById.values()) {
      const order = shuffleOptions(q);
      expect([...order].sort()).toEqual(LETTERS);
      const shownCorrect = displayLetter(order, q.answer);
      expect(q.options[order[LETTERS.indexOf(shownCorrect)]]).toBe(q.options[q.answer]);
    }
  });

  it('never repeats a question within an attempt, and orders differ between attempts', () => {
    const a = buildItems(units[0].questions), b = buildItems(units[0].questions);
    expect(new Set(a.map((i) => i.qid)).size).toBe(50);
    expect(a.map((i) => i.qid).join()).not.toBe(b.map((i) => i.qid).join());
  });

  it('keeps "All of the above" / "Both A and B" style options in place', () => {
    for (const q of questionById.values()) {
      const texts = LETTERS.map((l) => q.options[l]);
      const idx = texts.findIndex((t) => /of the above/i.test(t));
      for (let n = 0; n < 20; n++) {
        const order = shuffleOptions(q);
        if (idx >= 0) expect(order[idx]).toBe(LETTERS[idx]);
        if (texts.some((t) => /\b(both|neither) [a-d] (and|nor) [a-d]\b/i.test(t))) expect(order).toEqual(LETTERS);
      }
    }
  });
});

describe('7–11 · quiz flow', () => {
  beforeEach(() => mem.clear());

  it('scores correct/incorrect, blocks double submission and saves wrong answers', () => {
    let s = reducer(initialState, { type: 'START', unit: 2, mode: 'full' });
    const first = s.session!.items[0].qid;
    s = reducer(s, { type: 'SUBMIT', qid: first, letter: wrongLetter(first) });
    expect(s.session!.answers[first].correct).toBe(false);
    s = reducer(s, { type: 'SUBMIT', qid: first, letter: rightLetter(first) }); // second submit ignored
    expect(s.session!.answers[first].correct).toBe(false);
    expect(reducer(s, { type: 'FINISH' }).session).not.toBeNull(); // cannot finish early
    s = reducer(s, { type: 'GOTO', index: 40 });
    expect(s.session!.current).toBe(1); // cannot skip past first unanswered

    // answer the rest: every 4th wrong
    s.session!.items.slice(1).forEach((it, i) => {
      s = reducer(s, { type: 'GOTO', index: i + 1 });
      s = reducer(s, { type: 'SUBMIT', qid: it.qid, letter: (i + 1) % 4 === 0 ? wrongLetter(it.qid) : rightLetter(it.qid) });
    });
    s = reducer(s, { type: 'FINISH' });
    const a = s.history.at(-1)!;
    const expectedWrong = 1 + Array.from({ length: 49 }, (_, i) => i + 1).filter((k) => k % 4 === 0).length;
    expect(a.total).toBe(50); expect(a.answered).toBe(50);
    expect(a.incorrect).toBe(expectedWrong); expect(a.correct).toBe(50 - expectedWrong);
    expect(a.wrongIds).toHaveLength(expectedWrong);
    expect(a.wrongIds).toContain(first);
    expect(s.progress[2].outstandingWrong).toEqual(a.wrongIds);
    expect(s.view).toEqual({ name: 'results', attemptId: a.id });
  });

  it('retry-wrong loads only the wrong questions, tracks corrections and allows repeated revision', () => {
    let s = reducer(initialState, { type: 'START', unit: 3, mode: 'full' });
    s = play(s, (_, i) => (i < 6 ? 'wrong' : 'right'));
    const full = s.history.at(-1)!;
    expect(full.wrongIds).toHaveLength(6);

    s = reducer(s, { type: 'START', unit: 3, mode: 'revision', qids: full.wrongIds, parentAttemptId: full.id });
    expect(s.session!.items.map((i) => i.qid).sort()).toEqual([...full.wrongIds].sort());
    s = play(s, (_, i) => (i < 4 ? 'right' : 'wrong'));
    const rev = s.history.at(-1)!;
    expect(rev.mode).toBe('revision'); expect(rev.total).toBe(6);
    expect(rev.correct).toBe(4); expect(rev.correctedIds).toHaveLength(4); expect(rev.wrongIds).toHaveLength(2);
    expect(s.progress[3].outstandingWrong.sort()).toEqual([...rev.wrongIds].sort());

    s = reducer(s, { type: 'START', unit: 3, mode: 'revision', qids: rev.wrongIds });
    expect(s.session!.items).toHaveLength(2);
    s = play(s, () => 'right');
    expect(s.progress[3].outstandingWrong).toEqual([]);
    expect(s.history.at(-1)!.wrongIds).toEqual([]); // → retry button disabled + congratulations
  });

  it('reset clears answers, reshuffles, restarts at Q1 and keeps the partial attempt in history', () => {
    let s = reducer(initialState, { type: 'START', unit: 1, mode: 'full' });
    const before = s.session!;
    for (let i = 0; i < 5; i++) {
      s = reducer(s, { type: 'GOTO', index: i });
      s = reducer(s, { type: 'SUBMIT', qid: s.session!.items[i].qid, letter: 'A' });
    }
    s = reducer(s, { type: 'RESET_TEST' });
    expect(Object.keys(s.session!.answers)).toHaveLength(0);
    expect(s.session!.current).toBe(0);
    expect(s.session!.items).toHaveLength(50);
    expect(s.session!.id).not.toBe(before.id);
    expect(s.session!.items.map((i) => i.qid).join()).not.toBe(before.items.map((i) => i.qid).join());
    expect(s.history).toHaveLength(1);
    expect(s.history[0].status).toBe('reset');
    expect(questionById.size).toBe(250); // bank untouched
  });
});

describe('12 · persistence', () => {
  it('restores an in-progress attempt and history after reload', () => {
    mem.clear();
    let s = reducer(initialState, { type: 'START', unit: 4, mode: 'full' });
    s = play(s, () => 'right');
    s = reducer(s, { type: 'START', unit: 5, mode: 'full' });
    s = reducer(s, { type: 'SUBMIT', qid: s.session!.items[0].qid, letter: 'B' });
    save(s);
    const r = load();
    expect(r.history).toHaveLength(1);
    expect(r.history[0].correct).toBe(50);
    expect(r.session!.unit).toBe(5);
    expect(Object.keys(r.session!.answers)).toHaveLength(1);
    expect(r.session!.items.map((i) => i.qid)).toEqual(s.session!.items.map((i) => i.qid));
  });

  it('survives corrupted storage', () => {
    mem.set('mcq-master:v1', '{not json');
    expect(load()).toEqual(initialState);
  });
});
