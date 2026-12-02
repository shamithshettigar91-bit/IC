import { AlertTriangle, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { answerKeyNotes, bankMeta, explanationProblems, questionById, units } from '../lib/bank';
import { Card, SectionTitle } from './ui';

/** Transparency page: validation status of the imported bank and the answer-key notes. */
export function BankInfoPage() {
  const total = questionById.size;
  const exp = explanationProblems();
  const allValid = units.every((u) => u.valid);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 animate-fade-in">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Question bank</h1>
      <p className="text-sm text-slate-500">
        Imported from <b>{bankMeta.source}</b> with {bankMeta.extractedWith}. Question wording, options and answer keys are used exactly as in the document.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Check ok={allValid} title={`${units.filter((u) => u.valid).length} of 5 units available`} sub="Each unit must contain exactly 50 complete questions" />
        <Check ok={total === 250} title={`${total} questions imported`} sub="Expected 250 (5 × 50)" />
        <Check ok={exp.length === 0} title={exp.length ? `${exp.length} explanation gaps` : 'All 250 explained'} sub="Why-correct + why-wrong for every option" />
      </div>

      <Card className="mt-6 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">Unit</th><th className="px-4 py-3">Questions</th><th className="px-4 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {units.map((u) => (
              <tr key={u.unit}>
                <td className="px-4 py-3"><b>Unit {u.unit}</b> <span className="text-slate-500">· {u.title}</span></td>
                <td className="px-4 py-3 tabular-nums">{u.questions.length}</td>
                <td className="px-4 py-3">{u.valid ? <span className="font-medium text-emerald-700">Validated</span> : <span className="text-red-700">{u.problems.join(' ')}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-2 text-xs text-slate-400">Unit topic names are labels added by the app; the document headings are "Unit 1" to "Unit 5".</p>

      {(bankMeta.notes.length > 0 || bankMeta.flags.length > 0) && (
        <div className="mt-8">
          <SectionTitle>Import notes</SectionTitle>
          <ul className="space-y-2 text-sm">
            {bankMeta.flags.map((f) => <li key={f} className="flex gap-2 text-red-700"><AlertTriangle className="h-4 w-4 shrink-0" />{f}</li>)}
            {bankMeta.notes.map((n) => <li key={n} className="flex gap-2 text-slate-600"><FileText className="h-4 w-4 shrink-0 text-slate-400" />{n.replace(/U(\d)-Q(\d+)/g, 'Unit $1 Q$2')}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-8">
        <SectionTitle sub="These answers are kept exactly as in your document. Each note explains where the key is outdated, debatable or needs context, so you can check with your teacher or textbook.">
          Notes on specific answers ({answerKeyNotes.length})
        </SectionTitle>
        <div className="space-y-3">
          {answerKeyNotes.map(({ q, note }) => (
            <Card key={q.id} className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Unit {q.unit} · Q{q.number}</div>
              <div className="mt-1 font-medium text-slate-900">{q.question}</div>
              <div className="mt-1 text-sm text-slate-600">Answer key: <b>{q.answer}. {q.options[q.answer]}</b></div>
              <div className="mt-2 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />{note}</div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

const Check = ({ ok, title, sub }: { ok: boolean; title: string; sub: string }) => (
  <Card className="flex gap-3 p-4">
    {ok ? <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-600" /> : <AlertTriangle className="h-6 w-6 shrink-0 text-red-600" />}
    <div><div className="font-semibold text-slate-900">{title}</div><div className="text-xs text-slate-500">{sub}</div></div>
    {ok && <CheckCircle2 className="sr-only" />}
  </Card>
);
