import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  escapeHtml,
  formatRichText,
  stripMarkup,
  shuffleList,
  filterDrillQuestions,
  gradeDrillChoice,
  buildNotebookPlainText,
  validateLectureData,
  renderOpenExercises,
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

test('stripMarkup removes markup delimiters cleanly while preserving OCS Unicode glyphs', () => {
  assert.equal(stripMarkup('**V кл.**: {быти} [< *sta-no-nti]'), 'V кл.: быти < *sta-no-nti');
  assert.equal(stripMarkup('{ѣ ѧ ѫ ѥ ѩ ѭ ꙗ ѕ ъ ь}'), 'ѣ ѧ ѫ ѥ ѩ ѭ ꙗ ѕ ъ ь');
});

test('renderOpenExercises outputs question before collapsible answer with exact Unicode copy payload', () => {
  const html = renderOpenExercises([
    {
      q: 'Вопрос с {ѣ ѧ ѫ ѥ ѩ ѭ ꙗ ѕ}?',
      answer: 'Ответ: {добрѫ} и {добрѣ}.',
    },
  ]);
  const qIdx = html.indexOf('Вопрос с');
  const sumIdx = html.indexOf('<summary>Показать ответ</summary>');
  const ansIdx = html.indexOf('Ответ:');
  assert.ok(qIdx >= 0 && sumIdx > qIdx && ansIdx > sumIdx);
  assert.ok(html.includes('data-copy-ans="Ответ: добрѫ и добрѣ."'));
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

test('buildNotebookPlainText produces clean markup-free export text preserving OCS Unicode', () => {
  for (const lec of ALL_LECTURES) {
    const txt = buildNotebookPlainText(lec);
    assert.ok(txt.includes(lec.title.toUpperCase()));
    assert.ok(!txt.includes('**'), `Unstripped bold markup in ${lec.id}`);
    assert.ok(!/[{}]/.test(txt), `Unstripped OCS braces in ${lec.id}`);
  }
});

test('all four lectures pass validateLectureData and include openExercises and bibliography', () => {
  for (const lec of ALL_LECTURES) {
    const errors = validateLectureData(lec);
    assert.deepEqual(errors, [], `Validation errors in ${lec.id}: ${errors.join('; ')}`);
    assert.ok(Array.isArray(lec.openExercises) && lec.openExercises.length >= 2, `Missing openExercises in ${lec.id}`);
    assert.ok(Array.isArray(lec.bibliography) && lec.bibliography.length >= 2, `Missing bibliography in ${lec.id}`);
  }
});

test('content invariants and slide-audit fixes across all four modular lectures', () => {
  // Presentation 7: 10 pronoun categories, dual Р.–М. тою/ѥю, updated enclitic caption
  const pronCards = PRONOUN_LECTURE.tabs[0].blocks[0].items;
  assert.equal(pronCards.length, 10);
  const pronStr = JSON.stringify(PRONOUN_LECTURE);
  assert.ok(pronStr.includes('тою') && pronStr.includes('ѥю'));
  assert.ok(pronStr.includes('Краткие формы дательного {ми, ти, си}'));
  assert.ok(pronStr.includes('даждь ми') && pronStr.includes('за мѧ'));

  // Presentation 8: 5 verb classes + 6 tenses switcher + 5 participles switcher (incl. -л-)
  const verbClassRows = VERB_LECTURE.tabs[0].blocks.find((b) => b.type === 'table').rows;
  assert.equal(verbClassRows.length, 5);
  assert.equal(VERB_LECTURE.tabs[1].blocks[0].views.length, 6);
  assert.equal(VERB_LECTURE.tabs[3].blocks[0].views.length, 5);
  const presentTbl = VERB_LECTURE.tabs[1].blocks[0].views[0].blocks[0];
  assert.equal(presentTbl.headers[1], 'I класс — {нести}');
  assert.equal(presentTbl.rows[1].cells[1], 'несѫ');
  assert.equal(presentTbl.rows[2].cells[1], 'несеши');
  assert.equal(presentTbl.rows[3].cells[1], 'несетъ');
  const verbStr = JSON.stringify(VERB_LECTURE);
  assert.ok(!verbStr.includes('{-ѥн-}'), 'Old -ѥн- suffix must be replaced with -ен-');
  assert.ok(verbStr.includes('{-ен-}') && verbStr.includes('биѥнъ'));
  assert.ok(verbStr.includes('приде видѣтъ гроба') && verbStr.includes('ютроу же бывъшю'));
  assert.ok(verbStr.includes('имамь пити') && verbStr.includes('бѫдѫ пилъ'));

  // Presentation 9: 3 adjective ranks + 5 comparative notes + slide 16 wording + brief 3-number table
  const adjRankCards = ADJ_LECTURE.tabs[0].blocks.find((b) => b.type === 'cards').items;
  assert.equal(adjRankCards.length, 3);
  const adjCompList = ADJ_LECTURE.tabs[2].blocks.find((b) => b.type === 'list').items;
  assert.equal(adjCompList.length, 5);
  assert.ok(adjCompList[0].includes('В памятниках изредка рядом с формами с архаичным суффиксом'));
  const adjStr = JSON.stringify(ADJ_LECTURE);
  assert.ok(!adjStr.includes('Вытеснение архаичного суффикса'));
  assert.ok(adjStr.includes('зъло дрѣво') && adjStr.includes('въ мѫкѫ вѣчьнѫѭ'));

  // Presentation 10: cardinal grid (38) + ordinal grid (31) + no ћ + 5000–10 000 + separate 20 000
  const numCardGrid = NUMERAL_LECTURE.tabs[0].blocks.find((b) => b.type === 'numgrid').items;
  assert.equal(numCardGrid.length, 38);
  const numOrdGrid = NUMERAL_LECTURE.tabs[2].blocks.find((b) => b.type === 'numgrid').items;
  assert.equal(numOrdGrid.length, 31);
  const numStr = JSON.stringify(NUMERAL_LECTURE);
  assert.ok(!numStr.includes('ћ'), 'Erroneous ћ symbol must not appear in numeral lecture');
  assert.ok(numStr.includes('5000–10 000') && numStr.includes('дъвѣ десѧти тысѫшть'));
  assert.ok(numStr.includes('фрагменты цитат, графика нормализована'));
});

test('index.html preserves PWA/sw.js invariants and DOC_NOUN slide-audit updates', () => {
  const buf = fs.readFileSync(new URL('../../index.html', import.meta.url));
  assert.ok(buf.subarray(0, 2048).toString('utf8').includes('<meta name="ssl-app" content="1">'));
  assert.ok(buf.subarray(-100).toString('utf8').trimEnd().endsWith('</body></html>'));

  const html = buf.toString('utf8');
  const m = html.match(/const DOC_NOUN = (".*?");\n/);
  assert.ok(m, 'DOC_NOUN must be present in index.html');
  const doc = JSON.parse(m[1]);
  assert.ok(!doc.includes('Родительный и род различают всегда'));
  assert.ok(!doc.includes('сътвориста'), 'Savvina kniga quote must use створиста');
  assert.ok(doc.includes('створиста'));
  assert.ok(doc.includes('Как смешиваются склонения') && doc.includes('дьне') && doc.includes('дьни'));
  assert.ok(doc.includes('id="dual-task"') && doc.includes('id="vocative-block"'));
});


import { tableForm, nounForm, numeral, derivative, examples } from './forms.js';

test('homographs retain the person and number of the selected cell', () => {
  const aorist = (word, row, group) => tableForm('aorist', word, { col: 0, row, group });
  const second = aorist('може', '2 л.', 'Единственное число');
  assert.deepEqual(second.steps, ['мощи', 'мог + е', 'може']);
  assert.match(second.translation, /ты мог/);
  assert.match(second.note, /первой палатализации/);
  assert.match(aorist('може', '3 л.', 'Единственное число').translation, /он мог/);
  assert.match(aorist('можете', '2 л.', 'Множественное число').translation, /вы могли/);
  assert.match(aorist('можете', '3 л.', 'Двойственное число').translation, /они двое могли/);
  assert.match(tableForm('aorist', 'зна', { col: 2, row: '2 л.', group: 'Единственное число' }).steps[1], /∅/);
});

test('compound forms separate the gender of the participle from person of the auxiliary', () => {
  const participle = tableForm('perfect', 'носила', { col: 0, row: 'Ед. ч.', index: 1 });
  assert.match(participle.title, /ж\. р\./);
  assert.match(tableForm('perfect', 'носила', { col: 0, row: 'Дв. ч.', index: 0 }).title, /м\. р\./);
  assert.match(tableForm('perfect', 'ѥси', { col: 2, row: 'Ед. ч.' }).title, /2 л\./);
});

test('declension, derivation and compound numerals use different explanations', () => {
  const locative = nounForm('рѫцѣ', { w: 'рѫка', st: ['рѫк', 'рѫц'] }, '*ā', 'М. ед.');
  assert.match(locative.note, /к → ц/);
  assert.deepEqual(derivative(['лов', 'ьць'], 'Названия лиц', 'от глаголов').steps,
    ['ловити', 'лов + ьць', 'ловьць']);
  assert.match(numeral('12','дъва на десѧте').note, /местный/);
  assert.match(numeral('50','пѧть десѧтъ').note, /родительном/);
  assert.match(tableForm('demonstrative', 'того', {col: 0, span: 2, row: 'Р.'}).title, /м\. р\. \/ ср\. р\./);
  assert.match(tableForm('hard', 'добраꙗ', {col: 2, row: 'И.'}).steps[1], /добра \+ ꙗ/);
});

test('every word in a tagged paradigm has an explanation and a final form', () => {
  let total = 0;
  function walk(object) {
    if (!object || typeof object !== 'object') return;
    if (!object.chain) return Object.values(object).forEach(walk);
    let group = '';
    for (const r of object.rows) {
      if (r.group) { group = r.group; continue; }
      let col = 0;
      const row = stripMarkup(r.cells[0].text || r.cells[0]);
      for (const cell of r.cells.slice(1)) {
        const span = cell.colspan || 1;
        const text = stripMarkup(cell.text || cell);
        const words = text.match(/[\p{Script=Cyrillic}’]+/gu) || [];
        words.forEach((word,index) => {
          if (['наряду', 'с'].includes(word) || (object.chain === 'optative' && span === 4) ||
            (object.chain === 'tens' && word.length === 1)) return;
          const result = tableForm(object.chain, word, {col,span,group,row,index});
          assert.ok(result?.note, word);
          assert.ok(result.translation && !result.translation.includes("undefined"), word);
          assert.ok(result.steps.at(-1).split(' ').includes(word), word);
          assert.doesNotMatch(JSON.stringify(result), /undefined|NaN/);
          total++;
        });
        col += span;
      }
    }
  }
  ALL_LECTURES.forEach(walk);
  assert.ok(total > 600);
});

test('translations distinguish pronoun homographs and verb forms', () => {
  const lex = examples();
  for (const [w, item] of lex) assert.ok(item.translation, w);
  assert.match(lex.get('сь').translation, /^этот/);
  assert.equal(lex.get('си').translation, 'эта');
  const sg = { group: 'Единственное число', row: 'Д.', col: 2 };
  assert.equal(tableForm('personal', 'си', sg).translation, 'себе');
  assert.equal(tableForm('personal', 'ти', {...sg, col: 1}).translation, 'тебе');
  assert.equal(tableForm('demonstrative', 'ти', {group:'Множественное число', row:'И.', col:0}).translation,'те');
  assert.equal(tableForm('present','молимъ',{group:'Множественное число',row:'1 л.',col:3}).translation,'мы просим');
  assert.equal(lex.get('молимъ').translation,'тот, кого просят');
  assert.equal(numeral('12-й', 'въторыи на десѧте').translation, 'двенадцатый');
});

test('interrogative pronouns distinguish the front vowel from the back vowel', () => {
  const lex = examples();
  for (const row of ['И.', 'В.']) {
    const form = tableForm('question', 'чьто', {col: 1, row});
    assert.deepEqual(form.steps, ['*kĭ + to', '*čĭto', '*čьto', 'чьто']);
    assert.deepEqual(form.steps, lex.get('чьто').steps);
    assert.ok(form.title.includes(row));
  }
  assert.equal(lex.get('ничьтоже').steps[0], '*kĭ + to');
  assert.equal(lex.get('къто').steps[0], '*kъ + to');
});
