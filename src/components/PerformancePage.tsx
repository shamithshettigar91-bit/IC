import { useState } from 'react';
import { Award, BarChart3, CheckCircle2, ListChecks, Target, Trash2, TrendingDown, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UNIT_TOPICS } from '../lib/bank';
import { overall } from '../lib/stats';
import { AttemptHistory } from './AttemptHistory';
import { Button, Card, ConfirmDialog, ProgressBar, SectionTitle, StatTile } from './ui';

export function PerformancePage() {
  const { state, dispatch } = useApp();
  const [confirm, setConfirm] = useState(false);
  const o = overall(state);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 animate-fade-in">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Performance</h1>
      <p className="text-sm text-slate-500">Saved in this browser. Scores and averages use completed full tests; question counts include revisions.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatTile icon={<ListChecks className="h-5 w-5" />} label="Tests completed" value={o.testsCompleted} tone="navy" />
        <StatTile icon={<BarChart3 className="h-5 w-5" />} label="Qs attempted" value={o.attempted} />
        <StatTile icon={<CheckCircle2 className="h-5 w-5" />} label="Correct" value={o.correct} tone="green" />
        <StatTile icon={<XCircle className="h-5 w-5" />} label="Incorrect" value={o.incorrect} tone="red" />
        <StatTile icon={<Target className="h-5 w-5" />} label="Average score" value={o.testsCompleted ? `${o.avgScore}%` : '—'} tone="amber" />
        <StatTile icon={<CheckCircle2 className="h-5 w-5" />} label="Revisions done" value={o.revisionsCompleted} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <SectionTitle sub="Average score across completed full tests">Unit-wise performance</SectionTitle>
          <div className="space-y-4">
            {o.units.map((u) => (
              <div key={u.unit}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">Unit {u.unit} <span className="font-normal text-slate-500">· {UNIT_TOPICS[u.unit]}</span></span>
                  <span className="shrink-0 tabular-nums text-slate-600">{u.attempts ? `${u.avgPct}% avg · best ${u.bestPct}%` : 'No tests yet'}</span>
                </div>
                <ProgressBar value={u.avgPct} className="mt-1.5" tone={!u.attempts ? 'navy' : u.avgPct >= 75 ? 'green' : u.avgPct >= 50 ? 'navy' : u.avgPct >= 35 ? 'amber' : 'red'} />
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Highlight icon={<Award className="h-5 w-5" />} tone="green" label="Best-performing unit" u={o.best} empty="Complete a test to see this." />
          <Highlight icon={<TrendingDown className="h-5 w-5" />} tone="red" label="Weakest unit" u={o.weakest} empty="Complete tests in at least two units to compare." />
        </div>
      </div>

      <div className="mt-8">
        <SectionTitle sub="Every completed test, revision and reset attempt">Attempt history</SectionTitle>
        <AttemptHistory />
      </div>

      <div className="mt-10 border-t border-slate-200 pt-6">
        <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setConfirm(true)}>
          <Trash2 className="h-4 w-4" /> Clear all saved progress
        </Button>
      </div>
      <ConfirmDialog
        open={confirm} danger title="Clear all saved progress?"
        body="This permanently deletes your attempt history, scores and any test in progress from this browser. The question bank itself is built into the app and is not affected."
        confirmLabel="Clear progress" onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); dispatch({ type: 'CLEAR_DATA' }); }}
      />
    </div>
  );
}

function Highlight({ icon, tone, label, u, empty }: { icon: React.ReactNode; tone: 'green' | 'red'; label: string; u: { unit: number; avgPct: number; attempts: number } | null; empty: string }) {
  const c = tone === 'green' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600';
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${c}`}>{icon}</div>
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      </div>
      {u ? (
        <div className="mt-3">
          <div className="text-lg font-semibold text-slate-900">Unit {u.unit}: {UNIT_TOPICS[u.unit]}</div>
          <div className="text-sm text-slate-500">{u.avgPct}% average over {u.attempts} test{u.attempts > 1 ? 's' : ''}</div>
        </div>
      ) : <p className="mt-3 text-sm text-slate-500">{empty}</p>}
    </Card>
  );
}
