// Чистая логика практикума ССЯ и тренажёра устаревших слов (без DOM).

export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffle(list, rng = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normOcs(text, kind = 'i') {
  let t = String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[\u0301]/g, '')
    .replaceAll('ꙗ', 'я')
    .replaceAll('ѹ', 'у')
    .replaceAll('ꙋ', 'у')
    .replaceAll('оу', 'у')
    .replaceAll('ꙑ', 'ы')
    .replaceAll('ѥ', 'е')
    .replaceAll('ѿ', 'отъ')
    .replace(/[.,;:!]+$/g, '')
    .trim();
  return kind === 's'
    ? t.replace(/[\s/·|‐‑–—]+/g, '-').replace(/-+/g, '-')
    : t.replace(/\s+/g, ' ');
}

export function normRu(value) {
  return String(value ?? '')
    .normalize('NFC')
    .toLocaleLowerCase('ru')
    .replace(/\u0301/g, '')
    .replace(/ё/g, 'е')
    .replace(/[^а-я]+/g, ' ')
    .trim();
}

export function buildPracticeCatalog(topics, baseBank, drills, taskOneRaw) {
  const bank = baseBank.map((q) => ({ ...q }));
  const allTopics = [...topics];
  const activities = new Map();

  const taskOne = taskOneRaw.map(({ id, title, words }) => ({
    id,
    title,
    questions: words.map(([word, answers, note]) => [
      word,
      'Переведи на старославянский',
      answers,
      note,
      'i',
    ]),
  }));

  for (const activity of [...drills, ...taskOne]) {
    const topicIdx = allTopics.length;
    allTopics.push(activity.title);
    const questions = activity.questions.map(
      ([word, ask, answers, note, kind = 'm'], index) => ({
        id: activity.id + (index + 1),
        topic: topicIdx,
        kind,
        word,
        ask,
        answers,
        note,
        src: activity.source || undefined,
      })
    );
    activities.set(activity.id, {
      id: activity.id,
      title: activity.title,
      source: activity.source || undefined,
      questions,
    });
    bank.push(...questions);
  }

  const byId = new Map(bank.map((q) => [q.id, q]));
  return { topics, allTopics, bank, activities, taskOne, byId };
}

function normChain(value) {
  return String(value ?? '')
    .split(/→|(?:-|=)?>/u)
    .map((step) => normOcs(step.replaceAll('*', '').trim()).replace(/\s+/gu, ''))
    .join('→');
}

export function checkPracticeAnswer(question, value, skip = false) {
  if (skip) return false;
  if (question.kind === 'o') return null;
  if (question.kind === 'm') return value === question.answers[0];
  const normalize = question.kind === 'c' ? normChain : (answer) => normOcs(answer, question.kind);
  const candidate = normalize(value);
  return question.answers.some((ans) => normalize(ans) === candidate);
}

export function createExamRound(catalog, variant) {
  const { topics, bank, taskOne, activities } = catalog;
  const variantIndex = Math.max(0, Number(variant) - 1);
  const list = topics.map((_, i) => {
    const topicQs = bank.filter((q) => q.topic === i);
    const qs = shuffle(
      topicQs,
      seeded(91357 + i * 2371 + Math.floor(variantIndex / topicQs.length) * 5629)
    );
    return qs[variantIndex % qs.length];
  });
  const sourceList = taskOne[variantIndex % taskOne.length];
  const translations = activities.get(sourceList.id).questions;
  const pickIdx = Math.floor(variantIndex / taskOne.length) % translations.length;
  list[0] = shuffle(translations, seeded(97328 + translations.length))[pickIdx];
  return list;
}

export function createQuickRound(catalog, rng = Math.random) {
  const { topics, bank } = catalog;
  const pickedTopics = shuffle(topics.map((_, i) => i), rng).slice(0, 5);
  return pickedTopics.map((t, i) => {
    const pool = bank.filter((q) => q.topic === t && (i !== 0 || q.kind !== 'm'));
    return shuffle(pool.length ? pool : bank.filter((q) => q.topic === t), rng)[0];
  });
}

export function parseDictionary(dictionaryPages) {
  return dictionaryPages.flatMap((entries, index) =>
    entries
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((entry) => {
        const [termRaw, meaning] = entry.split('|');
        return {
          term: termRaw.replace('*', ''),
          tentative: termRaw.includes('*'),
          meaning,
          page: 284 + index,
        };
      })
  );
}

export function stressChoices(card) {
  if (card.tentative || !/^[а-я\u0301]+$/iu.test(card.term)) return [];
  const word = card.term.replace(/\u0301/g, '');
  const vowels = [...word.matchAll(/[аеёиоуыэюя]/giu)];
  if (vowels.length < 2) return [];
  return vowels.map(({ index }) => word.slice(0, index + 1) + '\u0301' + word.slice(index + 1));
}

export function termForms(term) {
  return term.split(/[()]/).map(normRu).filter(Boolean);
}

export function wordChoiceSet(dictionary, card, mode, rng = Math.random) {
  if (mode === 'write') return [];
  if (mode === 'stress') {
    const alternatives = stressChoices(card).filter((v) => v !== card.term);
    return shuffle([card.term, ...shuffle(alternatives, rng).slice(0, 3)], rng);
  }
  const field = mode === 'meaning' ? 'meaning' : 'term';
  const used = new Set([normRu(card[field])]);
  const choices = [card[field]];
  const meaning = normRu(card.meaning);
  for (const other of shuffle(dictionary, rng)) {
    const label = other[field];
    const key = normRu(label);
    if (normRu(other.meaning) === meaning || used.has(key)) continue;
    choices.push(label);
    used.add(key);
    if (choices.length === 4) break;
  }
  return shuffle(choices, rng);
}

export function createWordQuizRound(dictionary, mode, size = 10, rng = Math.random, subset = null) {
  const poolBase = Array.isArray(subset) && subset.length ? subset : dictionary;
  const stressDeck = poolBase.filter((card) => stressChoices(card).length > 0);
  const modes = ['meaning', 'word', 'write', 'stress'];
  const order = mode === 'mixed' ? shuffle(modes, rng) : [mode];
  const all = shuffle(mode === 'stress' ? stressDeck : poolBase, rng);
  const stress = shuffle(stressDeck, rng);
  const used = new Set();
  const count = Math.min(size, all.length);
  const round = [];
  for (let i = 0; i < count; i++) {
    let kind = order[i % order.length];
    let pool = kind === 'stress' ? stress : all;
    let card = pool.find((entry) => !used.has(entry));
    if (!card && kind === 'stress') {
      kind = 'meaning';
      card = all.find((entry) => !used.has(entry));
    }
    if (!card) break;
    used.add(card);
    round.push({ kind, card, choices: wordChoiceSet(dictionary, card, kind, rng) });
  }
  return round;
}

export function checkWordQuizAnswer(dictionary, question, value) {
  const { card, kind } = question;
  const skipped = value === null;
  if (skipped) return { passed: false, skipped: true, matchingEntry: null };
  if (kind === 'write') {
    const normVal = normRu(value);
    const matchingEntry =
      dictionary.find(
        (entry) =>
          normRu(entry.meaning) === normRu(card.meaning) &&
          termForms(entry.term).includes(normVal)
      ) || null;
    return { passed: Boolean(matchingEntry), skipped: false, matchingEntry };
  }
  const correct = kind === 'meaning' ? card.meaning : card.term;
  return { passed: value === correct, skipped: false, matchingEntry: null };
}

export function filterCards(ordered, markedSet, reviewOnly, query = '') {
  const base = reviewOnly ? ordered.filter(({ term }) => markedSet.has(term)) : ordered;
  const q = normRu(query);
  if (!q) return base;
  return base.filter(
    (card) => normRu(card.term).includes(q) || normRu(card.meaning).includes(q)
  );
}
