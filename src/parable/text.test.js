import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lines, analyses, comparisons, datives } from './text.js';

const words = lines.flatMap(line => line.words);
const keyed = new Map(words.map(w => [w.id, w]));

test('22 translated lines, one complete analysis per occurrence', () => {
  assert.equal(lines.length, 22);
  assert.equal(keyed.size, 157);
  assert.equal(words.filter(w => w.stop).length, 16);
  lines.forEach(({ words, translation }, i) => {
    assert.ok(translation);
    words.forEach((w, j) => {
      assert.equal(w.id, `${i + 1}.${j + 1}`);
      assert.doesNotMatch(w.form, /[a-z|#@>]/i);
      assert.ok(w.meaning && w.note && w.parse && w.lemma);
      assert.equal(w.form.toLowerCase(), keyed.get(w.ref).form.toLowerCase());
      const [title, stages, explanation] = analyses[w.ref];
      assert.ok(title && stages && explanation);
      assert.match(stages, /→|∥/);
    });
  });
  for (const group of comparisons) for (const id of group) assert.ok(analyses[id]);
});

test('Similar spellings preserve context and distinct sound changes', () => {
  assert.match(keyed.get('3.1').parse, /В мн/);
  assert.match(keyed.get('7.3').parse, /Т мн/);
  assert.match(keyed.get('20.6').parse, /Р мн/);
  assert.match(analyses['13.1'][1], /nik-oi.*nici/);
  assert.match(analyses['8.8'][1], /nokt/);
  assert.match(analyses['13.4'][1], /t-j/);
  assert.match(analyses['21.1'][1], /d-te.*ste/);
  assert.ok(words.filter(w => w.focus).every(w => w.form && analyses[w.ref]));
});

test('въпль shows prothesis before the epenthetic l and vocalization', () => {
  const [, chain, note] = analyses['9.2'];
  assert.match(chain, /^\*ъp- → \*vъp- .*vъplь → въпль → вопль$/);
  assert.match(note, /въз-ъпити/);
});

test('Dative absolutes span the line break and include the dependent supine', () => {
  assert.deepEqual(datives.map(group => group.ids.map(id => keyed.get(id).form).join(' ')),
    ['моудѧщоу же женихоу', 'идѫщамъ же имъ коупитъ']);
});

test('The text preserves нимь and distinguishes positional softness from *nj', () => {
  assert.equal(keyed.get('17.4').form, 'нимь');
  for (const id of ['17.3', '17.4']) {
    assert.match(analyses[id][2], /м˙/);
    assert.match(analyses[id][2], /нимъ/);
  }
  assert.match(analyses['17.4'][1], /н’и-м˙ь/);
});

import { originsFor } from './vowels.js';

test('all visible yats and yuses in reading order, plus the expanded title', () => {
  for (const word of words) {
    const items = originsFor(word);
    assert.deepEqual(items.filter(o => !o.hidden).map(o => o.letter),
      word.form.match(/[ѣѧѫѩѭ]/gi) || [], word.id);
    for (const o of items) assert.ok(o.part && o.type && o.chain && o.note);
  }
  assert.deepEqual(words.filter(w => originsFor(w).some(o => o.hidden)).map(w => w.id), ['1.7']);
  assert.equal(originsFor(keyed.get('1.7'))[0].letter, 'ѣ');
  assert.equal(words.flatMap(originsFor).length, 79);
});

test('root and ending are independent, borrowed yat is distinguished', () => {
  const get = id => originsFor(keyed.get(id));
  for (const id of ['4.1','5.7','8.2']) assert.notEqual(get(id)[0].part, get(id)[1].part);
  assert.equal(get('6.3')[0].type, 'Заимствование');
  assert.equal(get('8.2')[0].type, 'Монофтонгическое');
  for (const id of ['13.1','21.1']) assert.equal(get(id)[0].type, 'Дифтонгическое');
});

test('title admits two readings and the yat is conditional', () => {
  assert.equal(analyses['1.7'][1], 'цѣсарьствиѥ ∥ царствиѥ');
  assert.match(originsFor(keyed.get('1.7'))[0].part, /только при чтении/);
});

test('tense yers distinguish position from tension', () => {
  for (const ref of ['4.7','6.7','1.7','10.1','21.7','12.1','15.4','1.4','9.6','14.9','16.1']) {
    assert.match(analyses[ref][2], /напряжён/);
    assert.match(analyses[ref][2], /слаб/);
  }
  assert.match(analyses['21.7'][2], /сильный/);
  assert.match(analyses['4.7'][1], /bujь/);
});

test('часа distinguishes root vowel history from genitive ending', () => {
  const [topic, chain, note] = analyses[keyed.get('21.4').ref];
  assert.match(topic, /I палатализация/);
  assert.equal(chain, '*kēs- → *kěs- → *čěs- → *čas- → часа');
  assert.match(note, /Второе а — окончание родительного/);
});
