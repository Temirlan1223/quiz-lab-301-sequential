import assert from 'node:assert/strict';
import fs from 'node:fs';
import { QuestionParser } from '../scripts/parser.js';

const source = fs.readFileSync(new URL('../questions.txt', import.meta.url), 'utf8');
const parser = new QuestionParser();
const questions = parser.parseQuestions(source, 'all', 'quiz');
const parts = parser.organizeParts(25);
const validation = parser.validateStructure();

assert.equal(questions.length, 301, 'Должно быть ровно 301 вопрос');
assert.equal(parts.length, 13, '301 вопрос по 25 должен образовать 13 блоков');
assert.deepEqual(parts.map(part => part.questions.length), [...Array(12).fill(25), 1]);
assert.equal(validation.valid, true, validation.errors.join('; '));
assert.deepEqual(questions.map(q => q.sourceNumber), Array.from({ length: 301 }, (_, i) => i + 1));
assert.equal(questions[99].sourceTag, 'question1');
assert.equal(questions[100].sourceTag, 'question2');
assert.equal(questions[201].sourceTag, 'question2');
assert.equal(questions[202].sourceTag, 'question3');

for (const question of questions) {
  assert.ok(question.text, 'Пустая формулировка: ' + question.id);
  assert.ok(question.correctAnswer, 'Нет правильного ответа: ' + question.id);
  assert.equal(question.variants.length, 5, 'Должно быть 5 вариантов: ' + question.id);
  assert.ok(question.variants.includes(question.correctAnswer), 'Правильный ответ отсутствует: ' + question.id);
}
assert.equal(parts[0].startNumber, 1);
assert.equal(parts[0].endNumber, 25);
assert.equal(parts[1].startNumber, 26);
assert.equal(parts[1].endNumber, 50);
assert.equal(parts[12].startNumber, 301);
assert.equal(parts[12].endNumber, 301);

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../scripts/app.js', import.meta.url), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'В HTML обнаружены повторяющиеся id');
const requiredIds = [...app.matchAll(/\$\('#([^']+)'/g)].map(match => match[1]);
for (const elementId of requiredIds) assert.ok(ids.includes(elementId), 'Нет элемента #' + elementId + ' в index.html');
assert.ok(!html.includes('subjectSelector'), 'Не должно быть отдельного выбора предмета');
assert.ok(!app.includes('changeSubject'), 'Не должно быть переключения между предметами');
console.log('PASS: 301 вопрос в исходном порядке; блоки строго по 25 (последний — 1); структура и HTML согласованы.');
