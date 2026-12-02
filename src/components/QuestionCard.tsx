import { Check, X } from 'lucide-react';
import { LETTERS, type AnswerRecord, type Letter, type Question } from '../types';
import { Card } from './ui';

interface Props {
  number: number;
  total: number;
  question: Question;
  order: Letter[];
  selected: number | null;
  record?: AnswerRecord;
  onSelect: (i: number) => void;
}

/** One question with four options. Correctness is only revealed after `record` exists (i.e. after submission). */
export function QuestionCard({ number, total, question, order, selected, record, onSelect }: Props) {
  const locked = !!record;
  return (
    <Card className="p-5 sm:p-7 animate-fade-in">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-700 tabular-nums">Question {number} of {total}</span>
        {locked && <span className="text-xs font-medium text-slate-400">Answer submitted</span>}
      </div>
      <h2 className="mt-4 text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">{question.question}</h2>
      <div role="radiogroup" aria-label="Answer options" className="mt-5 space-y-2.5">
        {order.map((orig, i) => {
          const isSel = selected === i;
          const isCorrect = locked && orig === question.answer;
          const isWrongPick = locked && isSel && !record!.correct;
          let style = 'border-slate-200 bg-white hover:border-navy-300 hover:bg-navy-50/40';
          if (!locked && isSel) style = 'border-navy-600 bg-navy-50 ring-1 ring-navy-600';
          if (locked) style = isCorrect ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : isWrongPick ? 'border-red-500 bg-red-50 ring-1 ring-red-500' : 'border-slate-200 bg-white opacity-70';
          const badge = isCorrect ? 'bg-emerald-600 text-white' : isWrongPick ? 'bg-red-600 text-white' : isSel && !locked ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-600';
          return (
            <button
              key={orig}
              role="radio"
              aria-checked={isSel}
              disabled={locked}
              onClick={() => onSelect(i)}
              className={`flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all duration-150 sm:p-4 ${style} ${locked ? 'cursor-default' : 'active:scale-[0.995]'}`}
            >
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-bold transition-colors ${badge}`}>{LETTERS[i]}</span>
              <span className="flex-1 text-[15px] leading-snug text-slate-800">{question.options[orig]}</span>
              {isCorrect && <Check className="h-5 w-5 shrink-0 text-emerald-600" aria-label="Correct answer" />}
              {isWrongPick && <X className="h-5 w-5 shrink-0 text-red-600" aria-label="Your answer" />}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
