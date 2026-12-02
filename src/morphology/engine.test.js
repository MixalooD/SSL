import test from 'node:test';
import assert from 'node:assert/strict';

import {
  escapeHtml,
  formatRichText,
  stripMarkup,
  shuffleList,
  filterDrillQuestions,
  gradeDrillChoice,
  buildNotebookPlainText,
  validateLectureData,
} from './engine.js';
import { PRONOUN_LECTURE } from './data-pronoun.js';
import { VERB_LECTURE } from './data-verb.js';
import { ADJ_LECTURE } from './data-adj.js';
import { NUMERAL_LECTURE } from './data-numeral.js';

const ALL_LECTURES = [PRONOUN_LECTURE, VERB_LECTURE, ADJ_LECTURE, NUMERAL_LECTURE];

test('escapeHtml escapes HTML special characters safely', () => {
  assert.equal(escapeHtml('<script>"a&b\'</script>'), '&lt;script&gt;&quot;a&amp;b&#39;&lt;/script&gt;');
});

test('formatRichText renders OCS, reconstructed forms, and bold while escaping raw HTML', () => {
  const html = formatRichText('**Пример**: {азъ} < [*nes-ti] & {бѫдетъ}');
  assert.equal(
    html,
    '<b>Пример</b>: <span class="ocs">азъ</span> &lt; <span class="rec">*nes-ti</span> &amp; <span class="ocs">бѫдетъ</span>',
  );
});

test('stripMarkup removes markup delimiters cleanly for plain-text clipboard export', () => {
  assert.equal(stripMarkup('**V кл.**: {быти} [< *sta-no-nti]'), 'V кл.: быти < *sta-no-nti');
});

test('shuffleList returns a new array preserving all elements without mutating input', () => {
  const input = [1, 2, 3, 4, 5];
  const copy = [...input];
  const out = shuffleList(input, () => 0.1);
  assert.deepEqual(input, copy);
  assert.deepEqual([...out].sort((a, b) => a - b), copy);
});

test('filterDrillQuestions filters by category and handles "all"', () => {
  const all = filterDrillQuestions(PRONOUN_LECTURE.drill, 'all');
  assert.equal(all.length, PRONOUN_LECTURE.drill.length);
  const onlyPrep = filterDrillQuestions(PRONOUN_LECTURE.drill, 'Предлоги с «н»');
  assert.equal(onlyPrep.length, 1);
});

test('gradeDrillChoice accurately grades correct and wrong answers', () => {
  const q = PRONOUN_LECTURE.drill[0];
  const ok = gradeDrillChoice(q, q.correct);
  assert.equal(ok.correct, true);
  assert.equal(ok.correctIndex, q.correct);
  const bad = gradeDrillChoice(q, (q.correct + 1) % q.options.length);
  assert.equal(bad.correct, false);
  assert.equal(bad.correctOption, q.options[q.correct]);
});

test('buildNotebookPlainText produces clean markup-free export text', () => {
  for (const lec of ALL_LECTURES) {
    const txt = buildNotebookPlainText(lec);
    assert.ok(txt.includes(lec.title.toUpperCase()));
    assert.ok(!txt.includes('**'), `Unstripped bold markup in ${lec.id}`);
    assert.ok(!/[{}]/.test(txt), `Unstripped OCS braces in ${lec.id}`);
  }
});

test('all four lectures pass validateLectureData with zero errors', () => {
  for (const lec of ALL_LECTURES) {
    const errors = validateLectureData(lec);
    assert.deepEqual(errors, [], `Validation errors in ${lec.id}: ${errors.join('; ')}`);
  }
});

test('content invariants match the four source presentations', () => {
  // Presentation 7: 10 pronoun categories
  const pronCards = PRONOUN_LECTURE.tabs[0].blocks[0].items;
  assert.equal(pronCards.length, 10);

  // Presentation 8: 5 verb classes + 6 tenses switcher + 4 participles switcher
  const verbClassRows = VERB_LECTURE.tabs[0].blocks.find((b) => b.type === 'table').rows;
  assert.equal(verbClassRows.length, 5);
  assert.equal(VERB_LECTURE.tabs[1].blocks[0].views.length, 6);
  assert.equal(VERB_LECTURE.tabs[3].blocks[0].views.length, 4);

  // Presentation 9: 3 adjective ranks + 5 comparative changes + 5 suppletive rows
  const adjRankCards = ADJ_LECTURE.tabs[0].blocks.find((b) => b.type === 'cards').items;
  assert.equal(adjRankCards.length, 3);
  const adjCompList = ADJ_LECTURE.tabs[2].blocks.find((b) => b.type === 'list').items;
  assert.equal(adjCompList.length, 5);

  // Presentation 10: cardinal grid (38 entries) + ordinal grid (31 entries)
  const numCardGrid = NUMERAL_LECTURE.tabs[0].blocks.find((b) => b.type === 'numgrid').items;
  assert.equal(numCardGrid.length, 38);
  const numOrdGrid = NUMERAL_LECTURE.tabs[2].blocks.find((b) => b.type === 'numgrid').items;
  assert.equal(numOrdGrid.length, 31);
});
