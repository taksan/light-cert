// Lists every quiz file in public/quizzes so the app can fetch them at runtime.
import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../public/quizzes/', import.meta.url));
const quizzes = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
writeFileSync(`${dir}index.json`, JSON.stringify({ quizzes }, null, 2) + '\n');
console.log(`manifest: ${quizzes.length} quizzes`);
