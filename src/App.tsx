import { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { QuizPage } from './components/QuizPage';
import { ResultsDashboard } from './components/ResultsDashboard';
import { WrongAnswerReview } from './components/WrongAnswerReview';
import { PerformancePage } from './components/PerformancePage';
import { BankInfoPage } from './components/BankInfoPage';

function Screen() {
  const { state } = useApp();
  const v = state.view;
  useEffect(() => { if (v.name !== 'quiz') window.scrollTo({ top: 0 }); }, [v.name]);
  switch (v.name) {
    case 'quiz': return state.session ? <QuizPage /> : <HomePage />;
    case 'results': return <ResultsDashboard attemptId={v.attemptId} />;
    case 'review': return <WrongAnswerReview attemptId={v.attemptId} filter={v.filter} />;
    case 'performance': return <PerformancePage />;
    case 'bank': return <BankInfoPage />;
    default: return <HomePage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
        <Header />
        <main><Screen /></main>
        <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-center text-xs text-slate-400 sm:px-6">
          Questions and answer keys from IC MCQs.docx · Explanations are separate study notes
        </footer>
      </div>
    </AppProvider>
  );
}
