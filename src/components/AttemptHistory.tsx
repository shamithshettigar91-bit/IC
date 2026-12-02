import { ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmtTime, pct } from '../lib/stats';
import { Card } from './ui';

export function AttemptHistory({ unit }: { unit?: number }) {
  const { state, dispatch } = useApp();
  const list = [...state.history].reverse().filter((a) => unit === undefined || a.unit === unit);
  if (!list.length) return <Card className="p-8 text-center text-sm text-slate-500">No attempts yet. Start a unit to build your history.</Card>;
  return (
    <Card className="divide-y divide-slate-100 overflow-hidden">
      {list.map((a) => {
        const p = pct(a.correct, a.total);
        const tag = a.status === 'reset'
          ? <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">Reset · incomplete</span>
          : a.mode === 'revision'
            ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Revision</span>
            : <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-700">Full test</span>;
        return (
          <button
            key={a.id}
            onClick={() => dispatch({ type: 'NAV', view: a.status === 'completed' ? { name: 'results', attemptId: a.id } : { name: 'review', attemptId: a.id } })}
            className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-5"
          >
            <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-bold tabular-nums ${a.status === 'reset' ? 'bg-slate-100 text-slate-500' : p >= 75 ? 'bg-emerald-50 text-emerald-700' : p >= 50 ? 'bg-navy-50 text-navy-700' : 'bg-red-50 text-red-700'}`}>
              {a.status === 'reset' ? '—' : `${p}%`}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-900">Unit {a.unit}</span>{tag}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                {a.correct}/{a.total} correct · {a.answered}/{a.total} answered · {fmtTime(a.timeMs)} · {new Date(a.finishedAt).toLocaleString()}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        );
      })}
    </Card>
  );
}
