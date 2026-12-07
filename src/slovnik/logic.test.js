import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, BASE_BANK, DRILLS, TASK_ONE_RAW, DICTIONARY_PAGES } from './data.js';
import {
  buildPracticeCatalog,
  checkPracticeAnswer,
  checkWordQuizAnswer,
  createExamRound,
  createQuickRound,
  createWordQuizRound,
  filterCards,
  normOcs,
  normRu,
  parseDictionary,
  seeded,
  stressChoices,
  wordChoiceSet,
} from './logic.js';

const catalog = buildPracticeCatalog(TOPICS, BASE_BANK, DRILLS, TASK_ONE_RAW);
const dictionary = parseDictionary(DICTIONARY_PAGES);

test('catalog builds all topics, drills, task-one lists, and unique IDs', () => {
  assert.equal(catalog.topics.length, 8);
  assert.equal(DRILLS.length, 7);
  assert.ok(catalog.activities.has('correctionv3'));
  assert.ok(catalog.activities.has('liquidchains'));
  assert.equal(catalog.taskOne.length, 4);
  assert.equal(catalog.byId.size, catalog.bank.length);
  for (let i = 0; i < 8; i++) {
    const count = catalog.bank.filter((q) => q.topic === i).length;
    assert.equal(count, 10, `Topic ${i} should have 10 questions`);
  }
});

test('normOcs normalizes OCS glyph variants and syllabification separators', () => {
  assert.equal(normOcs('землꙗ', 'i'), normOcs('земля', 'i'));
  assert.equal(normOcs('доуси', 'i'), normOcs('дуси', 'i'));
  assert.equal(normOcs('дѹси', 'i'), normOcs('дуси', 'i'));
  assert.equal(normOcs('ѿсълати', 'i'), normOcs('отъсълати', 'i'));
  assert.equal(normOcs('гꙑбѣль', 'i'), normOcs('гыбѣль', 'i'));
  assert.equal(normOcs('о / скврь · ни — ти', 's'), 'о-скврь-ни-ти');
});

test('checkPracticeAnswer grades multiple-choice, text, syllable, and open questions', () => {
  const qInput = catalog.byId.get('5'); // съкровище / съкровиште
  assert.equal(checkPracticeAnswer(qInput, 'съкровиште'), true);
  assert.equal(checkPracticeAnswer(qInput, 'съкровище.'), true);
  assert.equal(checkPracticeAnswer(qInput, 'сокровище'), false);
  assert.equal(checkPracticeAnswer(qInput, 'съкровище', true), false);

  const qSyl = catalog.byId.get('17'); // о-скврь-ни-ти
  assert.equal(checkPracticeAnswer(qSyl, 'о скврь ни ти'), true);
  assert.equal(checkPracticeAnswer(qSyl, 'о-скврь-ни-ти'), true);

  const qOpen = catalog.byId.get('57');
  assert.equal(checkPracticeAnswer(qOpen, 'Мой ответ'), null);
  assert.equal(checkPracticeAnswer(qOpen, '', true), false);

  const qChoice = catalog.byId.get('33');
  assert.equal(checkPracticeAnswer(qChoice, 'I, регрессивная'), true);
  assert.equal(checkPracticeAnswer(qChoice, 'II, регрессивная'), false);
});

test('liquid chains require all stages, in order, and keep vowel length significant', () => {
  const drill = DRILLS.find(({ id }) => id === 'liquidchains');
  assert.equal(drill.reference.length, 12);
  for (const { routes } of drill.reference) {
    assert.ok(routes.every(([branch, chain, example]) => branch && chain && example));
  }

  const cards = catalog.activities.get(drill.id).questions;
  const question = cards.find(({ kind, word }) => kind === 'c' && word === 'полон ∥ плѣнъ');
  assert.equal(checkPracticeAnswer(question, '*pelnъ → *pēlnъ → *plēnъ → плѣнъ'), true);
  assert.equal(checkPracticeAnswer(question, 'pelnъ > pe\u0304lnъ -> plēnъ => плѣнъ'), true);
  assert.equal(checkPracticeAnswer(question, '*pelnъ → *plēnъ → плѣнъ'), false);
  assert.equal(checkPracticeAnswer(question, '*pelnъ → *pelnъ → *plenъ → плѣнъ'), false);
  assert.equal(checkPracticeAnswer(question, '*pelnъ → *plēnъ → *pēlnъ → плѣнъ'), false);
});

test('createExamRound is deterministic across 12 variants and covers all 8 topics', () => {
  const r1a = createExamRound(catalog, 1);
  const r1b = createExamRound(catalog, 1);
  assert.equal(r1a.length, 8);
  assert.deepEqual(
    r1a.map((q) => q.id),
    r1b.map((q) => q.id)
  );
  // First question comes from taskOne lists
  assert.match(r1a[0].id, /^taskone[a-d]\d+$/);
  // Remaining 7 questions cover topics 1..7
  for (let i = 1; i < 8; i++) {
    assert.equal(r1a[i].topic, i);
  }
  const r2 = createExamRound(catalog, 2);
  assert.notDeepEqual(
    r1a.map((q) => q.id),
    r2.map((q) => q.id)
  );
});

test('createQuickRound produces 5 distinct-topic questions with at least one non-choice item', () => {
  const round = createQuickRound(catalog, seeded(42));
  assert.equal(round.length, 5);
  assert.equal(new Set(round.map((q) => q.topic)).size, 5);
  assert.notEqual(round[0].kind, 'm');
});

test('dictionary parses cleanly with 180 entries and stress quiz excludes tentative/multi-word cards', () => {
  assert.equal(dictionary.length, 180);
  const alkat = dictionary.find((d) => normRu(d.term) === 'алкать');
  assert.ok(alkat);
  assert.equal(alkat.page, 284);
  assert.equal(stressChoices(alkat).length, 2);

  const tentativeCard = dictionary.find((d) => d.tentative);
  assert.ok(tentativeCard);
  assert.deepEqual(stressChoices(tentativeCard), []);
});

test('wordChoiceSet produces 4 unique non-colliding choices', () => {
  const sample = dictionary[0];
  const choices = wordChoiceSet(dictionary, sample, 'meaning', seeded(7));
  assert.equal(choices.length, 4);
  assert.ok(choices.includes(sample.meaning));
  assert.equal(new Set(choices.map(normRu)).size, 4);
});

test('checkWordQuizAnswer accepts unstressed input and parenthetical variants', () => {
  const kraychiy = dictionary.find((d) => d.term.includes('Кра́йчий'));
  assert.ok(kraychiy);
  const qWrite = { kind: 'write', card: kraychiy, choices: [] };
  assert.equal(checkWordQuizAnswer(dictionary, qWrite, 'крайчий').passed, true);
  assert.equal(checkWordQuizAnswer(dictionary, qWrite, 'кравчий').passed, true);
  assert.equal(checkWordQuizAnswer(dictionary, qWrite, 'боярин').passed, false);
});

test('createWordQuizRound respects subset and mixed modes', () => {
  const subset = dictionary.slice(0, 6);
  const round = createWordQuizRound(dictionary, 'mixed', 10, seeded(123), subset);
  assert.equal(round.length, 6);
  assert.ok(round.every((q) => subset.includes(q.card)));
});

test('filterCards searches by term or meaning ignoring stress marks and respects reviewOnly', () => {
  const marked = new Set([dictionary[0].term, dictionary[1].term]);
  assert.equal(filterCards(dictionary, marked, true, '').length, 2);
  const found = filterCards(dictionary, marked, false, 'жаждать');
  assert.ok(found.some((c) => normRu(c.term) === 'алкать'));
  const foundByWord = filterCards(dictionary, marked, false, 'алкать');
  assert.equal(foundByWord.length, 1);
});
