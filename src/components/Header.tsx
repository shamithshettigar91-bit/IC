import { BarChart3, BookOpenCheck, Database, GraduationCap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { View } from '../types';

export function Header() {
  const { state, dispatch } = useApp();
  const v = state.view.name;
  const link = (view: View, label: string, icon: React.ReactNode, active: boolean) => (
    <button
      onClick={() => dispatch({ type: 'NAV', view })}
      aria-label={label}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? 'bg-white/15 text-white' : 'text-navy-100 hover:bg-white/10 hover:text-white'}`}
      aria-current={active ? 'page' : undefined}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
  return (
    <header className="sticky top-0 z-40 bg-navy-900/95 text-white backdrop-blur supports-[backdrop-filter]:bg-navy-900/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button onClick={() => dispatch({ type: 'NAV', view: { name: 'home' } })} className="flex items-center gap-2.5 text-left">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-400 to-navy-600 shadow-inner">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold tracking-tight">MCQ Master</span>
            <span className="hidden text-[11px] font-medium uppercase tracking-wider text-navy-200 sm:block">Practice &amp; Prepare</span>
          </span>
        </button>
        <nav className="flex items-center gap-1">
          {link({ name: 'home' }, 'Units', <BookOpenCheck className="h-4 w-4" />, v === 'home')}
          {link({ name: 'performance' }, 'Performance', <BarChart3 className="h-4 w-4" />, v === 'performance')}
          {link({ name: 'bank' }, 'Question Bank', <Database className="h-4 w-4" />, v === 'bank')}
        </nav>
      </div>
    </header>
  );
}
