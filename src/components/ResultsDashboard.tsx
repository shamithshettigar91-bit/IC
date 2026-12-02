import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, HelpCircle, ListChecks, PartyPopper, RefreshCw, RotateCcw, Sparkles, Target, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { units } from '../lib/bank';
import { fmtTime, pct, performanceMessage } from '../lib/stats';
import { Button, Card, ConfirmDialog, ProgressBar, ProgressRing, StatTile } from './ui';

export function ResultsDashboard({ attemptId }: { attemptId: string }) {
  const { state, dispatch } = useApp();
  const [pending, setPending] = useState<null | (() => void)>(null);
  const a = state.history.find((x) => x.id === attemptId);
  if (!a) return <div className="p-10 text-center text-slate-500">This result is no longer available.</div>;

  const scorePct = pct(a.correct, a.total);
  const accuracy = pct(a.correct, a.answered);
  const msg = performanceMessage(scorePct);
  const isRevision = a.mode === 'revision';
  const hasWrong = a.wrongIds.length > 0;
  const unitTitle = units.find((u) => u.unit === a.unit)?.title;
  const busy = state.session && Object.keys(state.session.answers).length > 0;
  const guard = (fn: () => void) => (busy ? setPending(() => fn) : fn());

  const retryWrong = () => guard(() => dispatch({ type: 'START', unit: a.unit, mode: 'revision', qids: a.wrongIds, parentAttemptId: a.id }));
  const retake = () => guard(() => dispatch({ type: 'START', unit: a.unit, mode: 'full' }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 animate-fade-in">
      <div className="text-xs font-semibold uppercase tracking-wider text-navy-600">
        Unit {a.unit} · {isRevision ? 'Revision results' : 'Test results'}
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{unitTitle}</h1>

      <Card className="mt-6 overflow-hidden">
        <div className="grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
          <div className="mx-auto"><ProgressRing value={scorePct} size={168} stroke={14} label={`${a.correct}/${a.total}`} sub={`${scorePct}%`} /></div>
          <div>
            <div className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              {scorePct >= 75 ? <PartyPopper className="h-6 w-6 text-amber-500" /> : <Sparkles className="h-6 w-6 text-navy-600" />}{msg.title}
            </div>
            <p className="mt-1 text-slate-600">{msg.text}</p>
            {isRevision && (
              <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <b>{a.correctedIds.length}</b> of {a.total} previously wrong question{a.total === 1 ? '' : 's'} now corrected.
                {hasWrong ? ` ${a.wrongIds.length} still need work.` : ' All corrected!'}
              </p>
            )}
            <div className="mt-4 space-y-2">
              <Row label="Correct" value={a.correct} total={a.total} tone="green" />
              <Row label="Incorrect" value={a.incorrect} total={a.total} tone="red" />
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile icon={<ListChecks className="h-5 w-5" />} label="Total questions" value={a.total} tone="navy" />
        <StatTile icon={<CheckCircle2 className="h-5 w-5" />} label="Correct" value={a.correct} tone="green" />
        <StatTile icon={<XCircle className="h-5 w-5" />} label="Incorrect" value={a.incorrect} tone="red" />
        <StatTile icon={<HelpCircle className="h-5 w-5" />} label="Unanswered" value={a.total - a.answered} />
        <StatTile icon={<Target className="h-5 w-5" />} label="Final score" value={`${a.correct}/${a.total}`} tone="navy" />
        <StatTile icon={<Sparkles className="h-5 w-5" />} label="Percentage" value={`${scorePct}%`} tone="amber" />
        <StatTile icon={<Target className="h-5 w-5" />} label="Accuracy" value={`${accuracy}%`} tone="green" />
        <StatTile icon={<Clock className="h-5 w-5" />} label="Time taken" value={fmtTime(a.timeMs)} />
      </div>

      {!hasWrong && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          <PartyPopper className="h-6 w-6 shrink-0 text-emerald-600" />
          <div><b>Congratulations!</b> You have no wrong answers in this {isRevision ? 'revision' : 'test'}, so there is nothing to retry.</div>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Button variant="secondary" onClick={() => dispatch({ type: 'NAV', view: { name: 'review', attemptId: a.id } })}>
          <ListChecks className="h-4 w-4" /> Review All Answers
        </Button>
        <Button variant="danger" onClick={retryWrong} disabled={!hasWrong} className="disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none">
          <RotateCcw className="h-4 w-4" /> Retry Wrong Answers{hasWrong ? ` (${a.wrongIds.length})` : ''}
        </Button>
        <Button onClick={retake}><RefreshCw className="h-4 w-4" /> Retake Full Test</Button>
        <Button variant="ghost" onClick={() => dispatch({ type: 'NAV', view: { name: 'home' } })}><ArrowLeft className="h-4 w-4" /> Back to Units</Button>
      </div>

      <ConfirmDialog
        open={!!pending}
        title="Leave your current attempt?"
        body="Another attempt is in progress. Starting this one will close it; its answers will be kept in your history as an incomplete attempt."
        confirmLabel="Continue"
        onConfirm={() => { pending?.(); setPending(null); }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

const Row = ({ label, value, total, tone }: { label: string; value: number; total: number; tone: 'green' | 'red' }) => (
  <div>
    <div className="flex justify-between text-sm"><span className="text-slate-600">{label}</span><span className="font-semibold tabular-nums">{value} · {pct(value, total)}%</span></div>
    <ProgressBar value={pct(value, total)} tone={tone} className="mt-1" />
  </div>
);
