import raw from '../data/questionBank.json';
import { explanations } from '../data/explanations';
import { LETTERS, type Explanation, type Question, type UnitBank } from '../types';

export const EXPECTED_PER_UNIT = 50;

/** Topic labels are added by the app for navigation; the DOCX headings are just "Unit 1"…"Unit 5". */
export const UNIT_TOPICS: Record<number, string> = {
  1: 'Constitution: Making & Salient Features',
  2: 'Fundamental Rights, Duties & DPSP',
  3: 'Union Government',
  4: 'State Government',
  5: 'Local Government & Constitutional Bodies',
};

interface RawBank {
  source: string;
  extractedWith: string;
  units: { unit: number; questions: Question[] }[];
  notes: string[];
  flags: string[];
}
const bank = raw as RawBank;

/** Validates a unit; a unit is only made available when every check passes. */
export function validateUnit(unit: number, questions: Question[]): string[] {
  const problems: string[] = [];
  if (questions.length !== EXPECTED_PER_UNIT) problems.push(`Expected ${EXPECTED_PER_UNIT} questions, found ${questions.length}.`);
  const ids = new Set<string>();
  questions.forEach((q, i) => {
    if (q.number !== i + 1) problems.push(`Question numbering breaks at position ${i + 1}.`);
    if (ids.has(q.id)) problems.push(`Duplicate id ${q.id}.`);
    ids.add(q.id);
    if (!q.question?.trim()) problems.push(`${q.id}: empty question text.`);
    for (const l of LETTERS) if (!q.options?.[l]?.trim()) problems.push(`${q.id}: option ${l} missing.`);
    if (!LETTERS.includes(q.answer)) problems.push(`${q.id}: answer key missing or invalid.`);
    if (new Set(LETTERS.map((l) => q.options[l]?.trim().toLowerCase())).size !== 4) problems.push(`${q.id}: options are not distinct.`);
    if (q.unit !== unit) problems.push(`${q.id}: belongs to unit ${q.unit}.`);
  });
  return problems;
}

export const units: UnitBank[] = [1, 2, 3, 4, 5].map((u) => {
  const questions = bank.units.find((x) => x.unit === u)?.questions ?? [];
  const problems = validateUnit(u, questions);
  return { unit: u, title: UNIT_TOPICS[u], questions, valid: problems.length === 0, problems };
});

export const questionById = new Map<string, Question>(units.flatMap((u) => u.questions.map((q) => [q.id, q] as const)));

export const bankMeta = { source: bank.source, extractedWith: bank.extractedWith, notes: bank.notes, flags: bank.flags };

export function getExplanation(id: string): Explanation | undefined {
  return explanations[id];
}

/** Explanation coverage check — every question needs a "why" and a note for each wrong option. */
export function explanationProblems(): string[] {
  const out: string[] = [];
  for (const q of questionById.values()) {
    const e = explanations[q.id];
    if (!e?.why) { out.push(`${q.id}: no explanation`); continue; }
    for (const l of LETTERS) if (l !== q.answer && !e.wrong[l]) out.push(`${q.id}: no note for option ${l}`);
  }
  for (const id of Object.keys(explanations)) if (!questionById.has(id)) out.push(`Explanation for unknown question ${id}`);
  return out;
}

export const answerKeyNotes = [...questionById.values()].filter((q) => explanations[q.id]?.note).map((q) => ({ q, note: explanations[q.id].note! }));
