export type Letter = 'A' | 'B' | 'C' | 'D';
export const LETTERS: Letter[] = ['A', 'B', 'C', 'D'];

/** A question exactly as extracted from the DOCX. `answer` is the original answer key letter. */
export interface Question {
  id: string;
  unit: number;
  number: number;
  question: string;
  options: Record<Letter, string>;
  answer: Letter;
}

/** Explanation layer — authored separately, never shown as coming from the DOCX. Keys are ORIGINAL letters. */
export interface Explanation {
  why: string;
  wrong: Partial<Record<Letter, string>>;
  note?: string;
}
export type ExplanationMap = Record<string, Explanation>;

export interface UnitBank {
  unit: number;
  title: string;
  questions: Question[];
  valid: boolean;
  problems: string[];
}

/** One question inside an attempt. `order[i]` = original letter shown at display position i. */
export interface SessionItem {
  qid: string;
  order: Letter[];
}

export interface AnswerRecord {
  selected: Letter; // original letter
  correct: boolean;
}

export type Mode = 'full' | 'revision';

export interface Session {
  id: string;
  unit: number;
  mode: Mode;
  items: SessionItem[];
  answers: Record<string, AnswerRecord>;
  current: number;
  startedAt: number;
  elapsedMs: number;
  parentAttemptId?: string;
}

export type AttemptStatus = 'completed' | 'reset';

export interface Attempt {
  id: string;
  unit: number;
  mode: Mode;
  status: AttemptStatus;
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  timeMs: number;
  finishedAt: number;
  items: SessionItem[];
  answers: Record<string, AnswerRecord>;
  wrongIds: string[];
  /** revision only: questions that were wrong before and are now answered correctly */
  correctedIds: string[];
  parentAttemptId?: string;
}

export interface UnitProgress {
  /** wrong answers from the latest full attempt not yet corrected in revision */
  outstandingWrong: string[];
  corrected: string[];
}

export type View =
  | { name: 'home' }
  | { name: 'quiz' }
  | { name: 'results'; attemptId: string }
  | { name: 'review'; attemptId: string; filter?: 'all' | 'wrong' | 'correct' }
  | { name: 'performance' }
  | { name: 'bank' };

export interface PersistedState {
  version: 1;
  session: Session | null;
  history: Attempt[];
  progress: Record<number, UnitProgress>;
  view: View;
}
