# MCQ Master – Practice & Prepare

React + TypeScript + Tailwind + Lucide. No backend; progress is saved in localStorage.

## Run
    npm install
    npm run dev          # local dev server
    npm run build        # outputs dist/index.html (single self-contained file)
    npx vitest run       # automated tests (bank, shuffle mapping, scoring, revision, reset, persistence)

## Question bank
`src/data/questionBank.json` is generated from the DOCX with Mammoth:
    npx tsx scripts/extract-bank.ts "path/to/IC MCQs.docx"
The script validates 5 units x 50 questions and exits with an error (listing flags) if anything fails to parse.

## Explanations
`src/data/explanations/unit1..5.ts` hold the separate explanation layer (why the answer is right, why each other option is wrong, and notes on outdated or debatable answer keys). These are study notes and are not from the source document.
# IC
