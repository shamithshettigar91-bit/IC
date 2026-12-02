/**
 * Extracts the question bank from IC MCQs.docx using Mammoth.
 * Usage: npx tsx scripts/extract-bank.ts <path-to-docx>
 * Writes src/data/questionBank.json and prints a validation report.
 * Nothing is rewritten: question text, option text and answer keys are kept verbatim.
 * Anything that cannot be parsed is reported as a flag and the script exits non-zero.
 */
import mammoth from 'mammoth';
import { writeFileSync } from 'node:fs';

type Letter = 'A' | 'B' | 'C' | 'D';
interface RawQ { id: string; unit: number; number: number; question: string; options: Record<Letter, string>; answer: Letter }

const file = process.argv[2];
if (!file) throw new Error('Pass the DOCX path');

// convertToHtml keeps soft line breaks (<br />) that extractRawText flattens; Units 2-5 put options on soft breaks.
const { value: html } = await mammoth.convertToHtml({ path: file });
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const lines = html
  .replace(/<br\s*\/?>(?=)/g, '\n')
  .replace(/<\/(p|li|h\d)>/g, '\n')
  .replace(/<li>/g, '\n')
  .replace(/<ol>/g, '\n')
  .replace(/<[^>]+>/g, '')
  .split('\n')
  .map((l) => decode(l).replace(/\s+/g, ' ').trim())
  .filter(Boolean);

const units: Record<number, RawQ[]> = {};
const flags: string[] = [];
let unit = 0;
let cur: (Partial<RawQ> & { options: Partial<Record<Letter, string>> }) | null = null;
let last: 'q' | Letter | null = null;

const finish = () => {
  if (!cur) return;
  const opts = cur.options;
  const ok = (['A', 'B', 'C', 'D'] as Letter[]).every((l) => opts[l]) && cur.answer && opts[cur.answer];
  if (!ok) flags.push(`Unit ${cur.unit} Q${cur.number}: incomplete (options ${Object.keys(opts).join('')}, answer ${cur.answer ?? 'missing'})`);
  else (units[cur.unit!] ??= []).push(cur as RawQ);
  cur = null;
};

for (const line of lines) {
  let m: RegExpMatchArray | null;
  if ((m = line.match(/^Unit\s*(\d+)\b/i)) && line.length < 80) { finish(); unit = +m[1]; continue; }
  if ((m = line.match(/^(\d+)\s*[.)]\s*(.+)$/))) {
    finish();
    cur = { unit, number: +m[1], id: `U${unit}-Q${m[1]}`, question: m[2], options: {} };
    last = 'q';
    continue;
  }
  if (!cur) { flags.push(`Unparsed line outside a question: "${line}"`); continue; }
  if ((m = line.match(/^([A-D])\s*[.)]\s*(.+)$/))) { cur.options[m[1] as Letter] = m[2].trim(); last = m[1] as Letter; continue; }
  if ((m = line.match(/^Answer\s*:?\s*\(?([A-D])\)?\s*$/i))) { cur.answer = m[1].toUpperCase() as Letter; last = null; continue; }
  // wrapped continuation line
  if (last === 'q') cur.question += ' ' + line;
  else if (last) cur.options[last] += ' ' + line;
  else flags.push(`Unit ${cur.unit} Q${cur.number}: unexpected line "${line}"`);
}
finish();

// Validation
const report: string[] = [];
for (let u = 1; u <= 5; u++) {
  const qs = units[u] ?? [];
  const nums = qs.map((q) => q.number);
  const seq = nums.every((n, i) => n === i + 1);
  report.push(`Unit ${u}: ${qs.length} questions, numbering 1..${qs.length} ${seq ? 'OK' : 'BROKEN'}`);
  if (qs.length !== 50) flags.push(`Unit ${u} has ${qs.length} questions (expected 50)`);
  if (!seq) flags.push(`Unit ${u} numbering is not sequential`);
}
const all = Object.values(units).flat();
const sig = (q: RawQ) => (q.question + '|' + Object.values(q.options).join('|')).toLowerCase();
const seen = new Map<string, string>();
for (const q of all) {
  const s = sig(q);
  if (seen.has(s)) flags.push(`Exact duplicate: ${q.id} = ${seen.get(s)}`);
  seen.set(s, q.id);
}
const sameStem = new Map<string, string[]>();
for (const q of all) sameStem.set(q.question.toLowerCase(), [...(sameStem.get(q.question.toLowerCase()) ?? []), q.id]);
const notes = [...sameStem.values()].filter((v) => v.length > 1).map((v) => `Same question wording, different options (kept as in source): ${v.join(', ')}`);

console.log(report.join('\n'));
console.log(`Total: ${all.length}`);
notes.forEach((n) => console.log('NOTE ' + n));
flags.forEach((f) => console.log('FLAG ' + f));

writeFileSync(
  new URL('../src/data/questionBank.json', import.meta.url),
  JSON.stringify({ source: 'IC MCQs.docx', extractedWith: 'mammoth', units: [1, 2, 3, 4, 5].map((u) => ({ unit: u, questions: units[u] ?? [] })), notes, flags }, null, 1),
);
if (flags.length) process.exit(1);
