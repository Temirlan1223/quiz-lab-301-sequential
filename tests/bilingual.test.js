import assert from 'node:assert/strict';
import fs from 'node:fs';
import { QuestionParser } from '../scripts/parser.js';

const raw = fs.readFileSync(new URL('../questions.txt', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const counts = ['question1', 'question2', 'question3'].map(tag => [...raw.matchAll(new RegExp('<' + tag + '>', 'gi'))].length);
const rightTags = [...raw.matchAll(/<variantright>/gi)].length;
const alternatives = [...raw.matchAll(/<variant>/gi)].length;

assert.deepEqual(counts, [100, 102, 99]);
assert.equal(rightTags, 301);
assert.equal(alternatives, 1204);

const parser = new QuestionParser();
const questions = parser.parseQuestions(raw, 'all', 'quiz');
const parts = parser.organizeParts(25);
assert.equal(questions.length, 301);
assert.equal(parts.length, 13);
assert.deepEqual(parts.map(part => part.questions.length), [...Array(12).fill(25), 1]);

const app = fs.readFileSync(new URL('../scripts/app.js', import.meta.url), 'utf8');
assert.ok(app.includes('25 сұрақ'));
assert.ok(app.includes('25 вопросов'));
assert.ok(app.includes('301'));
console.log('PASS: ҚАЗ/РУС интерфейсі; 301 сұрақ пәндерге бөлінбей 25-тен топтастырылды.');
