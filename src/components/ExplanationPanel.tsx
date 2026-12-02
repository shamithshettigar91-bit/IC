import { AlertTriangle, Lightbulb } from 'lucide-react';
import { getExplanation } from '../lib/bank';
import { displayLetter } from '../lib/shuffle';
import type { Letter, Question } from '../types';

/**
 * Shows the explanation layer. Explanations are study notes written for this app,
 * not text from the original DOCX — the panel says so.
 */
export function ExplanationPanel({ question, order, selected, showAllOptions }: { question: Question; order: Letter[]; selected?: Letter; showAllOptions?: boolean }) {
  const e = getExplanation(question.id);
  if (!e) return <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">No explanation is available for this question yet.</div>;
  const wrongPick = selected && selected !== question.answer ? selected : undefined;
  const others = order.filter((l) => l !== question.answer && l !== wrongPick && e.wrong[l]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-navy-700">
          <Lightbulb className="h-4 w-4" /> Explanation
        </h3>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500" title="The original document contains questions and answer keys only.">
          Study note · not from source doc
        </span>
      </div>

      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-slate-700">
        <div>
          <div className="text-sm font-semibold text-emerald-700">Why {displayLetter(order, question.answer)} ({question.options[question.answer]}) is correct</div>
          <p className="mt-1">{e.why}</p>
        </div>

        {wrongPick && e.wrong[wrongPick] && (
          <div className="rounded-xl bg-red-50/70 p-3.5">
            <div className="text-sm font-semibold text-red-700">Why {displayLetter(order, wrongPick)} ({question.options[wrongPick]}) is incorrect</div>
            <p className="mt-1">{e.wrong[wrongPick]}</p>
          </div>
        )}

        {others.length > 0 && (
          <details className="group rounded-xl bg-slate-50 p-3.5" open={showAllOptions}>
            <summary className="cursor-pointer select-none text-sm font-semibold text-slate-600 marker:text-slate-400">
              {wrongPick ? 'About the other options' : 'Why the other options are wrong'}
            </summary>
            <ul className="mt-2 space-y-1.5 text-sm">
              {others.map((l) => (
                <li key={l}><b className="text-slate-800">{displayLetter(order, l)}. {question.options[l]}</b> — {e.wrong[l]}</li>
              ))}
            </ul>
          </details>
        )}

        {e.note && (
          <div className="flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div><b>Note:</b> {e.note}</div>
          </div>
        )}
      </div>
    </div>
  );
}
