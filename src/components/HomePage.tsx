import { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, CircleDot, PlayCircle, RotateCcw, Target, Trophy, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { units } from '../lib/bank';
import { overall, pct, unitSummary } from '../lib/stats';
import type { UnitBank } from '../types';
import { Button, Card, ConfirmDialog, ProgressBar } from './ui';

export function HomePage() {
  const { state } = useApp();
  const o = overall(state);
  return (
    <div className="animate-fade-in">
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-200">Indian Constitution · 250 MCQs</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">MCQ Master – Practice &amp; Prepare</h1>
          <p className="mt-3 max-w-2xl text-base text-navy-100 sm:text-lg">Test your knowledge, identify weak areas, and improve your score.</p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Pill icon={<Trophy className="h-4 w-4" />} text={`${o.testsCompleted} tests completed`} />
            <Pill icon={<Target className="h-4 w-4" />} text={o.testsCompleted ? `Average score ${o.avgScore}%` : 'No scores yet'} />
            <Pill icon={<CheckCircle2 className="h-4 w-4" />} text={`${o.attempted} questions answered`} />
          </div>
        </div>
      </section>
      <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 pb-16 sm:px-6">
        <UnitSelection />
      </section>
    </div>
  );
}

const Pill = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-medium text-white ring-1 ring-white/15">{icon}{text}</span>
);

export function UnitSelection() {
  const { state, dispatch } = useApp();
  const [pending, setPending] = useState<null | (() => void)>(null);
  const s = state.session;

  /** Starting something new while a different attempt is open asks first; the open attempt is kept in history. */
  const guard = (unit: number, mode: 'full' | 'revision', fn: () => void) => {
    if (s && Object.keys(s.answers).length > 0 && !(s.unit === unit && s.mode === mode)) setPending(() => fn);
    else fn();
  };

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {units.map((u) => (
          <UnitCard key={u.unit} bank={u} onStart={(fn, mode) => guard(u.unit, mode, fn)} />
        ))}
        <Card className="flex flex-col justify-center gap-3 border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 shadow-none ring-0">
          <h3 className="font-semibold text-slate-800">How it works</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex gap-2"><CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />Questions and options are shuffled on every attempt.</li>
            <li className="flex gap-2"><CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />Submit each answer to see instant feedback and an explanation.</li>
            <li className="flex gap-2"><CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />Wrong answers are saved so you can retry just those.</li>
            <li className="flex gap-2"><CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />Progress is saved in this browser — refresh anytime.</li>
          </ul>
          <Button variant="ghost" className="justify-start px-0 text-navy-700" onClick={() => dispatch({ type: 'NAV', view: { name: 'performance' } })}>
            View performance <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      </div>
      <ConfirmDialog
        open={!!pending}
        title="Leave your current attempt?"
        body={<>You have an unfinished <b>Unit {s?.unit}</b> {s?.mode === 'revision' ? 'revision' : 'test'} ({s ? Object.keys(s.answers).length : 0}/{s?.items.length} answered). Starting something new will close it; its answers will be kept in your attempt history as an incomplete attempt.</>}
        confirmLabel="Start new"
        onConfirm={() => { pending?.(); setPending(null); }}
        onCancel={() => setPending(null)}
      />
    </>
  );
}

function UnitCard({ bank, onStart }: { bank: UnitBank; onStart: (fn: () => void, mode: 'full' | 'revision') => void }) {
  const { state, dispatch } = useApp();
  const s = state.session;
  const live = s && s.unit === bank.unit && s.mode === 'full' ? s : null;
  const liveRevision = s && s.unit === bank.unit && s.mode === 'revision' ? s : null;
  const last = [...state.history].reverse().find((a) => a.unit === bank.unit && a.mode === 'full' && a.status === 'completed');
  const summary = unitSummary(state.history, bank.unit);
  const outstanding = state.progress[bank.unit]?.outstandingWrong ?? [];

  const answers = live ? Object.values(live.answers) : last ? Object.values(last.answers) : [];
  const attempted = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  const total = bank.questions.length || 50;
  const progress = pct(attempted, total);

  const start = () => onStart(() => dispatch({ type: 'START', unit: bank.unit, mode: 'full' }), 'full');
  const revise = () => onStart(() => dispatch({ type: 'START', unit: bank.unit, mode: 'revision', qids: outstanding }), 'revision');

  return (
    <Card className="group flex flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-navy-600">Unit {bank.unit}</div>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-slate-900">{bank.title}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">{total} Qs</span>
      </div>

      {!bank.valid ? (
        <div className="mt-4 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" /> Unavailable — this unit failed validation: {bank.problems[0]}
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{live ? 'Current attempt' : last ? 'Last attempt' : 'Not started'}</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <ProgressBar value={progress} className="mt-1.5" />
          <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
            <Stat label="Total" value={total} />
            <Stat label="Attempted" value={attempted} />
            <Stat label="Correct" value={correct} tone="text-emerald-600" />
            <Stat label="Incorrect" value={attempted - correct} tone="text-red-600" />
          </dl>
          {summary.attempts > 0 && (
            <p className="mt-3 text-xs text-slate-500">
              {summary.attempts} test{summary.attempts > 1 ? 's' : ''} completed · best {summary.bestPct}%
            </p>
          )}
          <div className="mt-auto flex flex-col gap-2 pt-5">
            {live ? (
              <Button onClick={() => dispatch({ type: 'NAV', view: { name: 'quiz' } })}>
                <PlayCircle className="h-4 w-4" /> Resume ({Object.keys(live.answers).length}/{live.items.length})
              </Button>
            ) : (
              <Button onClick={start}><PlayCircle className="h-4 w-4" /> Start Practice</Button>
            )}
            {liveRevision ? (
              <Button variant="secondary" onClick={() => dispatch({ type: 'NAV', view: { name: 'quiz' } })}>
                <RotateCcw className="h-4 w-4" /> Resume revision ({Object.keys(liveRevision.answers).length}/{liveRevision.items.length})
              </Button>
            ) : outstanding.length > 0 ? (
              <Button variant="secondary" onClick={revise}>
                <XCircle className="h-4 w-4 text-red-500" /> Retry {outstanding.length} wrong answer{outstanding.length > 1 ? 's' : ''}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </Card>
  );
}

const Stat = ({ label, value, tone = 'text-slate-900' }: { label: string; value: number; tone?: string }) => (
  <div className="rounded-lg bg-slate-50 px-1 py-2">
    <dd className={`text-lg font-bold tabular-nums ${tone}`}>{value}</dd>
    <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</dt>
  </div>
);
