import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { questionById } from '../lib/bank';
import { displayLetter } from '../lib/shuffle';
import { LETTERS } from '../types';
import { ExplanationPanel } from './ExplanationPanel';
import { Button, Card } from './ui';

type Filter = 'all' | 'wrong' | 'correct';

/** Review of a finished attempt: every question with the selected answer, the correct answer and the explanation. */
export function WrongAnswerReview({ attemptId, filter = 'all' }: { attemptId: string; filter?: Filter }) {
  const { state, dispatch } = useApp();
  const a = state.history.find((x) => x.id === attemptId);
  if (!a) return <div className="p-10 text-center text-slate-500">This attempt is no longer available.</div>;

  const rows = a.items
    .map((it, i) => ({ it, i, q: questionById.get(it.qid)!, rec: a.answers[it.qid] }))
    .filter((r) => r.q && (filter === 'all' || (r.rec && (filter === 'wrong' ? !r.rec.correct : r.rec.correct))));
  const setFilter = (f: Filter) => dispatch({ type: 'NAV', view: { name: 'review', attemptId, filter: f } });
  const back = a.status === 'completed' ? { name: 'results' as const, attemptId } : { name: 'performance' as const };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 animate-fade-in">
      <Button variant="ghost" className="-ml-3" onClick={() => dispatch({ type: 'NAV', view: back })}><ArrowLeft className="h-4 w-4" /> Back</Button>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Review answers · Unit {a.unit}</h1>
      <p className="text-sm text-slate-500">{a.correct} correct · {a.incorrect} incorrect · {a.total - a.answered} unanswered{a.status === 'reset' ? ' (incomplete attempt)' : ''}</p>

      <div className="mt-5 inline-flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
        {(['all', 'wrong', 'correct'] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-4 py-1.5 transition ${filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            {f === 'all' ? `All (${a.answered})` : f === 'wrong' ? `Incorrect (${a.incorrect})` : `Correct (${a.correct})`}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-5">
        {rows.length === 0 && <Card className="p-8 text-center text-slate-500">Nothing to show for this filter.</Card>}
        {rows.map(({ it, i, q, rec }) => (
          <Card key={it.qid} className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Question {i + 1}</span>
              {rec ? (
                rec.correct
                  ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />Correct</span>
                  : <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"><XCircle className="h-3.5 w-3.5" />Incorrect</span>
              ) : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">Not answered</span>}
            </div>
            <h3 className="mt-2 font-semibold leading-relaxed text-slate-900">{q.question}</h3>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {it.order.map((orig, k) => {
                const correct = orig === q.answer, picked = rec?.selected === orig;
                return (
                  <li key={orig} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${correct ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : picked ? 'border-red-300 bg-red-50 text-red-900' : 'border-slate-200 text-slate-600'}`}>
                    <b className="w-4">{LETTERS[k]}</b><span className="flex-1">{q.options[orig]}</span>
                    {picked && <span className="text-[10px] font-bold uppercase tracking-wide">Your answer</span>}
                    {correct && !picked && <span className="text-[10px] font-bold uppercase tracking-wide">Correct</span>}
                  </li>
                );
              })}
            </ul>
            {rec && (
              <p className="mt-3 text-sm text-slate-600">
                You chose <b>{displayLetter(it.order, rec.selected)}</b> · correct answer <b>{displayLetter(it.order, q.answer)}</b>
              </p>
            )}
            <div className="mt-4"><ExplanationPanel question={q} order={it.order} selected={rec?.selected} /></div>
          </Card>
        ))}
      </div>
    </div>
  );
}
