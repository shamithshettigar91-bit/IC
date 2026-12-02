import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Flag, LogOut, RotateCcw, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { questionById, units } from '../lib/bank';
import { fmtTime, pct } from '../lib/stats';
import { LETTERS, type Session } from '../types';
import { AnswerFeedback } from './AnswerFeedback';
import { ExplanationPanel } from './ExplanationPanel';
import { QuestionCard } from './QuestionCard';
import { Button, Card, ConfirmDialog, ProgressBar } from './ui';

export function QuizPage() {
  const { state, dispatch } = useApp();
  const s = state.session;
  if (!s) return null;
  return <Quiz s={s} dispatch={dispatch} />;
}

function Quiz({ s, dispatch }: { s: Session; dispatch: ReturnType<typeof useApp>['dispatch'] }) {
  const item = s.items[s.current];
  const q = questionById.get(item.qid)!;
  const record = s.answers[item.qid];
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const answered = Object.keys(s.answers).length;
  const complete = answered === s.items.length;
  const isLast = s.current === s.items.length - 1;

  useEffect(() => setSelected(null), [s.current, s.id]);

  // timer — counts only while the tab is visible
  useEffect(() => {
    const t = window.setInterval(() => document.visibilityState === 'visible' && dispatch({ type: 'TICK', ms: 1000 }), 1000);
    return () => window.clearInterval(t);
  }, [dispatch]);

  const submit = useCallback(() => {
    if (record || selected === null) return;
    dispatch({ type: 'SUBMIT', qid: item.qid, letter: item.order[selected] });
    window.setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
  }, [record, selected, dispatch, item]);

  const next = useCallback(() => {
    if (!record) return;
    if (isLast) { if (complete) dispatch({ type: 'FINISH' }); return; }
    dispatch({ type: 'GOTO', index: s.current + 1 });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [record, isLast, complete, dispatch, s.current]);

  // keyboard: 1–4 / A–D select, Enter submits or advances, ← previous
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (document.querySelector('[role="alertdialog"]')) return;
      const k = e.key.toUpperCase();
      const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? ['1', '2', '3', '4'].indexOf(k) : LETTERS.indexOf(k as never);
      if (idx >= 0 && !record && k.length === 1) setSelected(idx);
      else if (e.key === 'Enter') { e.preventDefault(); record ? next() : submit(); }
      else if (e.key === 'ArrowLeft' && s.current > 0) dispatch({ type: 'GOTO', index: s.current - 1 });
      else if (e.key === 'ArrowRight' && record) next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [record, next, submit, s.current, dispatch]);

  const unitTitle = units.find((u) => u.unit === s.unit)?.title;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-in">
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-navy-600">
                Unit {s.unit} · {s.mode === 'revision' ? 'Wrong-answer revision' : 'Full practice test'}
              </div>
              <h1 className="text-lg font-semibold text-slate-900">{unitTitle}</h1>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" aria-label="Reset Test" onClick={() => setConfirmReset(true)}><RotateCcw className="h-4 w-4" /> <span className="hidden sm:inline">Reset Test</span></Button>
              <Button variant="ghost" aria-label="Save and exit" onClick={() => dispatch({ type: 'NAV', view: { name: 'home' } })}><LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Save &amp; exit</span></Button>
            </div>
          </div>

          <div className="lg:hidden"><ProgressTracker s={s} compact /></div>

          <QuestionCard
            key={item.qid + s.id}
            number={s.current + 1}
            total={s.items.length}
            question={q}
            order={item.order}
            selected={record ? item.order.indexOf(record.selected) : selected}
            record={record}
            onSelect={setSelected}
          />

          {record && (
            <div ref={feedbackRef} className="space-y-4 animate-slide-up">
              <AnswerFeedback question={q} order={item.order} record={record} />
              <ExplanationPanel question={q} order={item.order} selected={record.selected} />
            </div>
          )}

          <div className="sticky bottom-0 z-10 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            <div className="flex items-center justify-between gap-2">
              <Button variant="secondary" aria-label="Previous Question" disabled={s.current === 0} onClick={() => dispatch({ type: 'GOTO', index: s.current - 1 })}>
                <ArrowLeft className="h-4 w-4" /> <span className="hidden xs:inline">Previous</span>
              </Button>
              {!record ? (
                <Button onClick={submit} disabled={selected === null} className="flex-1 sm:flex-none sm:min-w-[180px]">
                  <Send className="h-4 w-4" /> Submit Answer
                </Button>
              ) : isLast ? (
                <Button variant="success" onClick={next} disabled={!complete} className="flex-1 sm:flex-none sm:min-w-[180px]">
                  <Flag className="h-4 w-4" /> {complete ? 'Finish & See Results' : `${s.items.length - answered} still unanswered`}
                </Button>
              ) : (
                <Button onClick={next} className="flex-1 sm:flex-none sm:min-w-[180px]">
                  Next Question <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
            {!record && <p className="mt-2 hidden text-center text-xs text-slate-400 sm:block">Tip: press 1–4 or A–D to choose, Enter to submit</p>}
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24"><ProgressTracker s={s} /></div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmReset}
        danger
        title="Reset this test?"
        body={<>This clears your {answered} answer{answered === 1 ? '' : 's'} and score for the current attempt, reshuffles all {s.items.length} questions and options, and starts again from Question 1. {answered > 0 && 'The answers so far will be kept in your attempt history as an incomplete attempt.'} The question bank is not affected.</>}
        confirmLabel="Reset test"
        onConfirm={() => { setConfirmReset(false); dispatch({ type: 'RESET_TEST' }); window.scrollTo({ top: 0 }); }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}

export function ProgressTracker({ s, compact }: { s: Session; compact?: boolean }) {
  const { dispatch } = useApp();
  const answered = Object.keys(s.answers).length;
  const correct = Object.values(s.answers).filter((a) => a.correct).length;
  const firstOpen = s.items.findIndex((i) => !s.answers[i.qid]);
  const reachable = (i: number) => s.answers[s.items[i].qid] || i === firstOpen;

  if (compact)
    return (
      <Card className="p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-900">Question {s.current + 1} <span className="font-normal text-slate-500">of {s.items.length}</span></span>
          <span className="flex items-center gap-1 text-slate-500 tabular-nums"><Clock className="h-3.5 w-3.5" />{fmtTime(s.elapsedMs)}</span>
        </div>
        <ProgressBar value={pct(answered, s.items.length)} className="mt-2" />
        <div className="mt-2 flex justify-between text-xs text-slate-500 tabular-nums">
          <span>{answered} answered</span><span className="text-emerald-600">{correct} correct</span><span>{s.items.length - answered} remaining</span>
        </div>
      </Card>
    );

  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-slate-500">Progress</span>
        <span className="text-sm font-semibold text-slate-900 tabular-nums">{pct(answered, s.items.length)}%</span>
      </div>
      <ProgressBar value={pct(answered, s.items.length)} className="mt-2" />
      <div className="mt-4 grid grid-cols-2 gap-2 text-center">
        <Mini label="Current" value={`${s.current + 1}/${s.items.length}`} />
        <Mini label="Time" value={fmtTime(s.elapsedMs)} />
        <Mini label="Answered" value={answered} />
        <Mini label="Remaining" value={s.items.length - answered} />
        <Mini label="Correct" value={correct} tone="text-emerald-600" />
        <Mini label="Incorrect" value={answered - correct} tone="text-red-600" />
      </div>
      <div className="mt-5">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Questions</div>
        <div className="grid grid-cols-8 gap-1.5">
          {s.items.map((it, i) => {
            const a = s.answers[it.qid];
            const cur = i === s.current;
            const base = a ? (a.correct ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white') : 'bg-slate-100 text-slate-500';
            return (
              <button
                key={it.qid}
                disabled={!reachable(i)}
                onClick={() => dispatch({ type: 'GOTO', index: i })}
                aria-label={`Question ${i + 1}${a ? (a.correct ? ', correct' : ', incorrect') : ''}`}
                className={`grid aspect-square place-items-center rounded-md text-[11px] font-semibold tabular-nums transition ${base} ${cur ? 'ring-2 ring-navy-600 ring-offset-1' : ''} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-400">Unanswered questions stay grey — they are never counted as incorrect.</p>
      </div>
    </Card>
  );
}

const Mini = ({ label, value, tone = 'text-slate-900' }: { label: string; value: React.ReactNode; tone?: string }) => (
  <div className="rounded-lg bg-slate-50 py-2">
    <div className={`text-base font-bold tabular-nums ${tone}`}>{value}</div>
    <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</div>
  </div>
);
