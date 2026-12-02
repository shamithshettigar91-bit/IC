import { CheckCircle2, XCircle } from 'lucide-react';
import { displayLetter } from '../lib/shuffle';
import type { AnswerRecord, Letter, Question } from '../types';

export function AnswerFeedback({ question, order, record }: { question: Question; order: Letter[]; record: AnswerRecord }) {
  const correctD = displayLetter(order, question.answer);
  const selD = displayLetter(order, record.selected);
  if (record.correct)
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5" role="status">
        <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600 animate-pop-in" />
        <div>
          <div className="text-base font-bold text-emerald-800">Correct! <span className="font-semibold">+1 mark</span></div>
          <div className="mt-0.5 text-sm text-emerald-900">Correct answer: <b>{correctD}. {question.options[question.answer]}</b></div>
        </div>
      </div>
    );
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5" role="status">
      <XCircle className="h-7 w-7 shrink-0 text-red-600 animate-pop-in" />
      <div className="space-y-0.5 text-sm">
        <div className="text-base font-bold text-red-800">Incorrect <span className="font-semibold">· 0 marks</span></div>
        <div className="text-red-900">Your answer: <b>{selD}. {question.options[record.selected]}</b></div>
        <div className="text-emerald-800">Correct answer: <b>{correctD}. {question.options[question.answer]}</b></div>
        <div className="pt-1 text-xs text-red-700/80">Added to your wrong-answer list for revision.</div>
      </div>
    </div>
  );
}
