# Certevolve

Frontend-only certification quiz app (React + TypeScript + Vite). UI follows `certevolve-design.md`.
No backend: quizzes are JSON files committed in `public/quizzes/` and fetched at runtime, and all progress lives in `localStorage`.

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # static site in dist/ (hash routing, relative base — host anywhere)
npm run manifest # regenerate public/quizzes/index.json
```

## Adding a quiz

Drop a JSON file in `public/quizzes/`. `npm run dev` and `npm run build` regenerate `public/quizzes/index.json` (the list the app fetches) automatically; run `npm run manifest` yourself if you only want the list refreshed. Quizzes with the same `exam.id` are grouped under one certification.

```json
{
  "id": "unique-quiz-id",
  "title": "Fundamentos do design",
  "description": "Shown on the quiz page.",
  "exam": { "id": "concurso-publico-de-design", "name": "Concurso Público de Design", "provider": "Prefeitura Municipal de Pinhais (PR)" },
  "passingScore": 70,
  "durationMinutes": 10,
  "domains": ["Tipografia"],
  "questions": [
    {
      "id": "q1", "domain": "Tipografia", "text": "Question text",
      "options": [{ "id": "a", "text": "…" }, { "id": "b", "text": "…" }],
      "correct": ["b"],
      "explanation": "Why b is right."
    }
  ]
}
```

More than one id in `correct` makes the question multi-select. Files that are missing or invalid are skipped (the app shows a warning with a retry button); if nothing loads, it shows an error instead.

## Local storage

| Key | Content |
|---|---|
| `certevolve.state` | registered/completed certifications, last chosen mode, all attempts (answers, marks, timer, status) |
| `certevolve.sidebarCollapsed` | sidebar state |

Use **My data** to export/import the state as JSON.
