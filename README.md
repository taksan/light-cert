# Certevolve

Frontend-only certification quiz app (React + TypeScript + Vite). UI follows `certevolve-design.md`.
No backend: quizzes are JSON files committed in `src/data/`, and all progress lives in `localStorage`.

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # static site in dist/ (hash routing, relative base — host anywhere)
```

## Adding a quiz

Drop a JSON file in `src/data/`; it is picked up at build time. Quizzes with the same `exam.id` are grouped under one certification.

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

More than one id in `correct` makes the question multi-select. Invalid files are skipped with a console warning.

## Local storage

| Key | Content |
|---|---|
| `certevolve.state` | registered/completed certifications, last chosen mode, all attempts (answers, marks, timer, status) |
| `certevolve.sidebarCollapsed` | sidebar state |

Use **My data** to export/import the state as JSON.
