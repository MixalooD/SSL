import { mountMorph } from './morph.js';
import { TOPICS, BASE_BANK, DRILLS, TASK_ONE_RAW, DICTIONARY_PAGES } from './data.js';
import {
  buildPracticeCatalog,
  checkPracticeAnswer,
  checkWordQuizAnswer,
  createExamRound,
  createQuickRound,
  createWordQuizRound,
  filterCards,
  normRu,
  parseDictionary,
  shuffle,
  wordChoiceSet,
} from './logic.js';

const catalog = buildPracticeCatalog(TOPICS, BASE_BANK, DRILLS, TASK_ONE_RAW);
const dictionary = parseDictionary(DICTIONARY_PAGES);

const viewPractice = document.getElementById('view-practice');
const viewDrills = document.getElementById('view-drills');
const viewWords = document.getElementById('view-words');
const subtabs = document.getElementById('subtabs');
subtabs.querySelector('[data-view="drills"] .cnt').textContent = DRILLS.length;
const viewMorph = document.getElementById('view-morph');
mountMorph(viewMorph);
let activeView = 'practice';

function setView(v) {
  activeView = v;
  viewMorph.hidden = v !== 'morph';
  viewPractice.hidden = v !== 'practice';
  viewDrills.hidden = v !== 'drills';
  viewWords.hidden = v !== 'words';
  subtabs.querySelectorAll('.subtab').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.view === v));
  });
  if (v === 'drills') renderDrills();
  window.scrollTo(0, 0);
}

subtabs.addEventListener('click', (e) => {
  const b = e.target.closest('.subtab');
  if (!b) return;
  setView(b.dataset.view);
});

/* ================= ПРАКТИКУМ ССЯ ================= */
const practiceKey = 'slovnik-practice-v2';
const legacyKey = 'slovnik-practice-v1';
let saved = { hits: {}, wrong: [], round: null, done: 0 };
let storageOk = true;
try {
  const rawSaved = localStorage.getItem(practiceKey) || localStorage.getItem(legacyKey);
  if (rawSaved) Object.assign(saved, JSON.parse(rawSaved));
  if (saved.round && (!Array.isArray(saved.round.ids) || !saved.round.ids.every((id) => catalog.byId.has(id)))) {
    saved.round = null;
  }
  saved.wrong = (saved.wrong || []).filter((id) => catalog.byId.has(id));
} catch {
  storageOk = false;
}
function savePractice() {
  try { localStorage.setItem(practiceKey, JSON.stringify(saved)); } catch { storageOk = false; }
}
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function pluralRu(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

let mode = 'quick';
let topic = 0;
let variant = 1;
let taskOneList = catalog.taskOne[0].id;
let pendingStart = null;
let confirmReset = false;

const modeLabels = {
  quick: 'В дороге',
  topic: 'По теме',
  exam: 'Контрольная',
  wrong: 'Ошибки',
};
const modeDescs = {
  quick: 'Пять заданий из разных тем. В каждом подходе есть письменный ответ.',
  topic: 'Все десять заданий выбранной темы в случайном порядке.',
  exam: 'Восемь заданий по плану контрольной. Первое слово берётся из списков задания 1.',
  wrong: 'Повтори задания, в которых ошибся или открыл ответ. Верный ответ уберёт их из списка.',
};
const OCS_KEYS = ['ѣ', 'ѧ', 'ѫ', 'ѩ', 'ѭ', 'ѥ', 'ꙗ', 'ъ', 'ь', 'ѕ', 'ѹ', 'ѿ', '-'];

const CHAIN_KEYS = [...OCS_KEYS, ' → ', '*', 'ē', 'ō', 'ě', 'ĭ', 'ŭ', 'r̥', 'l̥'];

function answerKeys(question) {
  return question.kind === 'c' || question.id.startsWith('liquidchains') ? CHAIN_KEYS : OCS_KEYS;
}

function btnHtml(label, action, cl = '', ariaLabel = '') {
  return '<button type="button" class="btn ' + cl + '" data-act="' + action + '"' +
    (ariaLabel ? ' aria-label="' + esc(ariaLabel) + '"' : '') + '>' + esc(label) + '</button>';
}

function topicProgressHtml() {
  return catalog.allTopics.map((title, idx) => {
    const qs = catalog.bank.filter((q) => q.topic === idx);
    const seen = qs.filter((q) => saved.hits[q.id]).length;
    return '<div class="statrow"><span>' + esc(title) + '</span><b>' + seen + ' / ' + qs.length + '</b></div>';
  }).join('');
}

function renderPracticeHome() {
  const round = saved.round;
  const seen = Object.keys(saved.hits).filter((id) => catalog.byId.has(id)).length;
  const nw = saved.wrong.length;
  const totalTaskOneWords = catalog.taskOne.reduce((sum, l) => sum + l.questions.length, 0);

  const taskOneOptions = catalog.taskOne.map((l) =>
    '<option value="' + l.id + '"' + (l.id === taskOneList ? ' selected' : '') + '>' +
    esc(l.title) + ' (' + l.questions.length + ')</option>'
  ).join('');

  const modeButtons = Object.entries(modeLabels).map(([k, label]) =>
    '<button type="button" class="btn" aria-pressed="' + (k === mode) + '" data-act="mode-' + k + '">' +
    esc(label) + (k === 'wrong' && nw ? ' · ' + nw : '') + '</button>'
  ).join('');

  const cfgHtml = mode === 'topic'
    ? '<label for="topic-sel">Тема занятия</label><select id="topic-sel">' +
      catalog.topics.map((t, i) => '<option value="' + i + '"' + (i === topic ? ' selected' : '') + '>' + esc(t) + '</option>').join('') +
      '</select>'
    : mode === 'exam'
    ? '<label for="variant-sel">Вариант контрольной</label><select id="variant-sel">' +
      Array.from({ length: 12 }, (_, i) => '<option value="' + (i + 1) + '"' + (variant === i + 1 ? ' selected' : '') + '>Вариант ' + (i + 1) + '</option>').join('') +
      '</select>'
    : '';

  const confirmHtml = pendingStart
    ? '<div class="confirm-box" role="alert"><b>Заменить начатое занятие новым?</b>' +
      '<p>Уже проверенные ответы останутся в твоём прогрессе.</p>' +
      '<div class="row">' + btnHtml('Начать новое', 'confirm-replace', 'primary sm') + btnHtml('Отмена', 'cancel-replace', 'sm') + '</div></div>'
    : '';

  const resumeHtml = round && !pendingStart
    ? '<div class="resume-box"><b>Начатое занятие</b>' +
      '<p>' + esc(round.label) + ' · задание ' + Math.min(round.pos + 1, round.ids.length) + ' из ' + round.ids.length + '</p>' +
      '<div class="row">' + btnHtml('Продолжить', 'resume', 'primary sm') + btnHtml('Завершить', 'discard-round', 'sm ghost') + '</div></div>'
    : '';

  const desc = mode === 'wrong' && !nw
    ? 'Здесь появятся задания, в которых ты ошибся или открыл ответ.'
    : modeDescs[mode];

  viewPractice.innerHTML =
    '<section class="panel task-one" aria-labelledby="t1-h">' +
      '<div>' +
        '<div class="eyebrow">Контрольная · задание 1</div>' +
        '<h2 id="t1-h">Перевод на старославянский</h2>' +
        '<p class="hint">' + totalTaskOneWords + ' ' + pluralRu(totalTaskOneWords, 'слово', 'слова', 'слов') + ' в четырёх списках (задания № 7 + примеры из учебников). Введи форму и сверь разбор.</p>' +
      '</div>' +
      '<div class="task-one-controls">' +
        '<div><label for="task-one-sel">Список слов</label><select id="task-one-sel">' + taskOneOptions + '</select></div>' +
        btnHtml('Начать перевод', 'task-one', 'primary') +
      '</div>' +
    '</section>' +
    '<div class="layout">' +
      '<section class="panel">' +
        '<h2>Тренировка</h2>' +
        confirmHtml + resumeHtml +
        '<div class="modes">' + modeButtons + '</div>' +
        '<p class="hint">' + esc(desc) + '</p>' +
        cfgHtml +
        '<button type="button" class="btn primary wide gap-top" data-act="start"' + (mode === 'wrong' && !nw ? ' disabled' : '') + '>Начать занятие</button>' +
      '</section>' +
      '<section class="panel">' +
        '<h2>Мой прогресс</h2>' +
        '<div class="stats">' +
          '<div><div class="stat-num">' + seen + ' <span class="muted" style="font-size:1.1rem;font-weight:400">/ ' + catalog.bank.length + '</span></div><div class="stat-sub">заданий пройдено</div></div>' +
          '<div><div class="stat-num">' + nw + '</div><div class="stat-sub">на повторение</div></div>' +
        '</div>' +
        '<div class="progress"><span style="width:' + Math.round((100 * seen) / catalog.bank.length) + '%"></span></div>' +
        '<details><summary>Прогресс по темам и тестам</summary><div style="margin-top:8px">' + topicProgressHtml() + '</div></details>' +
        '<details><summary>Источники и проверка ответов</summary>' +
          '<p class="hint" style="margin-top:10px">Выбор ответа, слогоделение и краткий перевод проверяются сразу. Развёрнутые теоретические ответы оценивай сам по образцу. В режиме контрольной итоги открываются после всех восьми заданий.</p>' +
          '<p class="hint">Источники: пособия к контрольной и учебники М. Л. Ремнёвой («Старославянский язык», 2004), А. М. Камчатнова (слогоделение по шкале звучности, палатализации) и Т. А. Ивановой.</p>' +
        '</details>' +
        (seen || nw
          ? '<div class="gap-top">' + (confirmReset
              ? '<div class="row">' + btnHtml('Да, сбросить прогресс', 'reset-confirm', 'primary sm') + btnHtml('Отмена', 'reset-cancel', 'sm') + '</div>'
              : btnHtml('Сбросить прогресс', 'reset-ask', 'ghost sm')) + '</div>'
          : '') +
      '</section>' +
    '</div>' +
    (!storageOk ? '<p class="hint gap-top">Браузер ограничивает сохранение прогресса. Текущая тренировка доступна.</p>' : '');
}

function drillReference(drill) {
  if (!drill.reference) return '';
  return drill.reference.map(({ title, explanation, routes }) =>
    '<details class="chain-reference"><summary>' + esc(title) + '</summary><ul>' +
      routes.map(([branch, chain, example]) => '<li><b>' + esc(branch) + '</b><br>' +
        esc(chain) + '<br>' + esc(example) + '</li>').join('') +
      '</ul><p class="hint">' + esc(explanation) + '</p></details>'
  ).join('');
}

function renderDrills() {
  const cards = DRILLS.map((drill) => {
    const act = catalog.activities.get(drill.id);
    const seen = act.questions.filter((q) => saved.hits[q.id]).length;
    return '<article class="panel drill-card">' +
      '<div class="head"><h3>' + esc(drill.title) + '</h3>' +
      (drill.source ? '<span class="src-tag">' + esc(drill.source) + '</span>' : '') + '</div>' +
      '<p class="hint">' + esc(drill.description) + '</p>' +
      '<div class="row">' +
        btnHtml('Начать тест', 'drill-' + drill.id, 'primary sm', 'Начать тест: ' + drill.title) +
        '<span class="drill-meta">Пройдено ' + seen + ' из ' + drill.questions.length + '</span>' +
      '</div>' +
      '<details><summary>' + esc(drill.rulesLabel || 'Правила, примеры и расхождения учебников') + '</summary><ul>' +
        drill.rules.map((r) => '<li>' + esc(r) + '</li>').join('') +
      '</ul>' + drillReference(drill) + '</details>' +
    '</article>';
  }).join('');

  viewDrills.innerHTML =
    '<div class="between" style="margin-bottom:14px">' +
      '<div><div class="eyebrow">Справочник и отработка</div><h2 style="margin:2px 0 0;font-family:var(--font-text)">Тесты-запоминалки</h2></div>' +
      '<span class="drill-meta">' + DRILLS.length + ' ' + pluralRu(DRILLS.length, 'блок', 'блока', 'блоков') + ' · ' + DRILLS.reduce((s, d) => s + d.questions.length, 0) + ' заданий</span>' +
    '</div>' +
    '<div class="drill-grid">' + cards + '</div>';
}

function launchPractice(activity = mode, force = false, customIds = null, customLabel = null) {
  if (saved.round && !force) {
    pendingStart = { activity, customIds, customLabel };
    setView('practice');
    renderPracticeHome();
    return;
  }
  pendingStart = null;
  let list;
  let label = customLabel || catalog.activities.get(activity)?.title || modeLabels[activity];
  if (customIds) {
    list = shuffle(customIds.map((id) => catalog.byId.get(id)).filter(Boolean));
  } else if (catalog.activities.has(activity)) {
    list = shuffle(catalog.activities.get(activity).questions);
  } else if (activity === 'exam') {
    list = createExamRound(catalog, variant);
    label += ' · вариант ' + variant;
  } else if (activity === 'topic') {
    list = shuffle(catalog.bank.filter((q) => q.topic === topic));
    label = catalog.topics[topic];
  } else if (activity === 'wrong') {
    list = shuffle(saved.wrong.map((id) => catalog.byId.get(id)).filter(Boolean));
  } else {
    list = createQuickRound(catalog);
  }
  if (!list.length) return;

  saved.round = {
    label,
    mode: activity,
    ids: list.map((q) => q.id),
    pos: 0,
    draft: '',
    records: {},
    orders: Object.fromEntries(
      list.filter((q) => q.kind === 'm').map((q) => [q.id, shuffle(q.answers)])
    ),
  };
  savePractice();
  setView('practice');
  renderSession();
}

function currentQ() {
  const r = saved.round;
  return r ? catalog.byId.get(r.ids[r.pos]) : null;
}

function recordOutcome(q, ok) {
  saved.hits[q.id] = (saved.hits[q.id] || 0) + 1;
  saved.wrong = saved.wrong.filter((x) => x !== q.id);
  if (!ok) saved.wrong.push(q.id);
}

function submitPractice(val, skip = false) {
  const r = saved.round;
  const q = currentQ();
  if (!q || r.records[q.id] || (!String(val).trim() && !skip)) return;
  const ok = checkPracticeAnswer(q, val, skip);
  r.records[q.id] = { val, ok, skip };
  if (ok !== null) recordOutcome(q, ok);
  if (r.mode === 'exam') {
    r.pos++;
    r.draft = '';
  }
  savePractice();
  renderSession();
}

function gradeOpen(id, ok) {
  const r = saved.round;
  const rec = r?.records[id];
  if (!rec || rec.ok !== null) return;
  rec.ok = ok;
  recordOutcome(catalog.byId.get(id), ok);
  savePractice();
  renderSession();
}

function feedbackHtml(q, a) {
  const cls = a.ok === null ? 'neutral' : a.ok ? '' : 'bad';
  const verdict = a.ok === null ? 'Сверь ход рассуждения'
    : a.ok ? 'Верно' : a.skip ? 'Ответ открыт' : 'На повторение';
  return '<div class="feedback ' + cls + '">' +
    '<b class="verdict">' + verdict + '</b>' +
    (a.val ? '<p class="answer-text">Твой ответ: ' + esc(a.val) + '</p>' : '') +
    (q.kind !== 'o' ? '<p class="canon">' + esc(q.answers[0]) + '</p>' : '') +
    '<p>' + esc(q.note) + '</p>' +
    (a.ok === null
      ? '<p class="answer-model"><b>Что важно упомянуть:</b> ' + esc(q.answers[0]) + '</p>' +
        '<div class="row gap-top">' + btnHtml('Всё объяснил', 'yes-' + q.id, 'primary sm') + btnHtml('Повторить позже', 'no-' + q.id, 'sm') + '</div>'
      : '') +
  '</div>';
}

function renderSession() {
  const r = saved.round;
  if (!r) return renderPracticeHome();
  if (r.pos >= r.ids.length) return renderSessionReview();

  const q = currentQ();
  const a = r.records[q.id];
  const open = q.kind === 'o';
  const exam = r.mode === 'exam';
  const kindLabel = { c: 'Цепочка изменений', s: 'Слогоделение', o: 'Развёрнутый ответ', i: 'Письменный ответ', m: 'Выбор ответа' }[q.kind];
  const gradedCount = Object.values(r.records).filter((x) => x.ok !== null).length;
  const rightCount = Object.values(r.records).filter((x) => x.ok === true).length;

  let bodyHtml = '';
  if (!a) {
    if (q.kind === 'm') {
      bodyHtml = '<div class="opts">' + r.orders[q.id].map((v, i) =>
        '<button type="button" class="opt-btn" data-act="opt-' + i + '"><span class="opt-num">' + (i + 1) + '</span><span>' + esc(v) + '</span></button>'
      ).join('') + '</div>';
    } else {
      bodyHtml = '<label for="ans">' + (open ? 'Твой разбор' : 'Твой ответ') + '</label>' +
        (open
          ? '<textarea id="ans" rows="4" maxlength="4000" placeholder="Объясни своими словами…">' + esc(r.draft) + '</textarea>'
          : '<input id="ans" type="text" maxlength="180" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(r.draft) + '" placeholder="Введи ответ">') +
        '<div class="keys" aria-label="Символы для ответа">' +
          answerKeys(q).map((k, i) => '<button type="button" data-act="key-' + i + '" aria-label="Вставить ' + esc(k.trim()) + '">' + esc(k.trim()) + '</button>').join('') +
        '</div>' +
        btnHtml(exam ? 'Сохранить ответ' : open ? 'Сверить с образцом' : 'Проверить', 'submit', 'primary');
    }
    bodyHtml += '<div class="gap-top">' + btnHtml(exam ? 'Пропустить' : 'Показать ответ', 'skip', 'ghost sm') + '</div>';
  } else {
    bodyHtml = feedbackHtml(q, a) +
      (a.ok !== null
        ? btnHtml(r.pos + 1 === r.ids.length ? 'Итоги занятия' : 'Следующее задание', 'next', 'primary')
        : '');
  }

  viewPractice.innerHTML =
    '<div class="session">' +
      '<div class="between">' +
        '<strong style="font-family:var(--font-ui)">' + esc(r.label) + '</strong>' +
        '<div class="row">' +
          (!exam && gradedCount ? '<span class="drill-meta">Верно: ' + rightCount + '/' + gradedCount + '</span>' : '') +
          btnHtml('Пауза', 'pause', 'ghost sm') +
        '</div>' +
      '</div>' +
      '<div class="progress"><span style="width:' + Math.round((100 * (r.pos + 1)) / r.ids.length) + '%"></span></div>' +
      '<div class="between session-meta">' +
        '<span>' + esc(catalog.allTopics[q.topic] === r.label ? 'Тематический блок' : catalog.allTopics[q.topic]) + '</span>' +
        '<span>' + (r.pos + 1) + ' / ' + r.ids.length + '</span>' +
      '</div>' +
      '<section class="panel">' +
        '<div class="between"><span class="eyebrow">' + kindLabel + '</span>' +
          (q.src ? '<span class="src-tag">' + esc(q.src) + '</span>' : '') +
        '</div>' +
        '<h2 class="question">' + esc(q.word) + '</h2>' +
        '<p class="inst">' + esc(q.ask) + '</p>' +
        bodyHtml +
      '</section>' +
    '</div>';

  const input = document.getElementById('ans');
  if (input) {
    const subBtn = viewPractice.querySelector('[data-act="submit"]');
    subBtn.disabled = !input.value.trim();
    input.focus();
    input.oninput = () => {
      r.draft = input.value;
      subBtn.disabled = !r.draft.trim();
      savePractice();
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !open && !e.isComposing) {
        e.preventDefault();
        submitPractice(input.value);
      }
    };
  }
}

function renderSessionReview() {
  const r = saved.round;
  const pending = r.ids.find((id) => r.records[id]?.ok === null);
  if (pending) {
    const q = catalog.byId.get(pending);
    viewPractice.innerHTML =
      '<div class="session">' +
        '<div class="between"><h2>Проверка разбора</h2>' + btnHtml('Пауза', 'pause', 'ghost sm') + '</div>' +
        '<section class="panel gap-top">' +
          '<p class="inst">' + esc(q.ask) + '</p>' +
          '<h2 class="question">' + esc(q.word) + '</h2>' +
          feedbackHtml(q, r.records[pending]) +
        '</section>' +
      '</div>';
    return;
  }

  const score = r.ids.filter((id) => r.records[id]?.ok === true).length;
  const wrongIds = r.ids.filter((id) => r.records[id]?.ok !== true);

  viewPractice.innerHTML =
    '<div class="session">' +
      '<section class="panel">' +
        '<div class="eyebrow">' + esc(r.label) + '</div>' +
        '<h2>Итоги занятия</h2>' +
        '<div class="result-big">' + score + ' / ' + r.ids.length + '</div>' +
        '<p class="hint">Верных ответов · ' + wrongIds.length + ' на повторение</p>' +
        '<div class="row">' +
          (wrongIds.length ? btnHtml('Повторить ошибки занятия', 'retry-session', 'primary') : '') +
          btnHtml('К тренировкам', 'finish', wrongIds.length ? '' : 'primary') +
        '</div>' +
        '<h3 class="gap-top" style="margin-top:22px">Разбор ответов</h3>' +
        r.ids.map((id) => {
          const q = catalog.byId.get(id);
          const a = r.records[id];
          return '<details><summary>' + (a.ok ? '✓ ' : '↻ ') + esc(q.word) + '</summary>' + feedbackHtml(q, a) + '</details>';
        }).join('') +
      '</section>' +
    '</div>';
}

viewPractice.addEventListener('change', (e) => {
  if (e.target.id === 'topic-sel') topic = Number(e.target.value);
  if (e.target.id === 'variant-sel') variant = Number(e.target.value);
  if (e.target.id === 'task-one-sel') taskOneList = e.target.value;
});
viewPractice.addEventListener('pointerdown', (e) => {
  if (e.target.closest('[data-act^="key-"]')) e.preventDefault();
});

function handlePracticeAction(b) {
  const act = b.dataset.act;
  const r = saved.round;
  if (act.startsWith('mode-')) { mode = act.slice(5); renderPracticeHome(); return; }
  if (act === 'start') { launchPractice(mode); return; }
  if (act === 'task-one') { launchPractice(taskOneList); return; }
  if (act.startsWith('drill-')) { launchPractice(act.slice(6)); return; }
  if (act === 'confirm-replace' && pendingStart) {
    launchPractice(pendingStart.activity, true, pendingStart.customIds, pendingStart.customLabel);
    return;
  }
  if (act === 'cancel-replace') { pendingStart = null; renderPracticeHome(); return; }
  if (act === 'discard-round') { saved.round = null; savePractice(); renderPracticeHome(); return; }
  if (act === 'resume') { renderSession(); return; }
  if (act === 'pause') { renderPracticeHome(); return; }
  if (act === 'finish') { saved.round = null; saved.done++; savePractice(); renderPracticeHome(); return; }
  if (act === 'retry-session' && r) {
    const wrongIds = r.ids.filter((id) => r.records[id]?.ok !== true);
    launchPractice('wrong', true, wrongIds, 'Повтор ошибок · ' + r.label);
    return;
  }
  if (act === 'next' && r) { r.pos++; r.draft = ''; savePractice(); renderSession(); return; }
  if (act === 'submit') {
    const input = document.getElementById('ans');
    if (input) submitPractice(input.value);
    return;
  }
  if (act === 'skip' && r) { submitPractice(r.draft, true); return; }
  if (act.startsWith('opt-') && r) {
    submitPractice(r.orders[currentQ().id][Number(act.slice(4))]);
    return;
  }
  if (act.startsWith('yes-') || act.startsWith('no-')) {
    gradeOpen(act.slice(act.indexOf('-') + 1), act.startsWith('yes-'));
    return;
  }
  if (act.startsWith('key-')) {
    const input = document.getElementById('ans');
    if (!input) return;
    const ch = answerKeys(currentQ())[Number(act.slice(4))];
    input.setRangeText(ch, input.selectionStart, input.selectionEnd, 'end');
    input.focus();
    input.dispatchEvent(new Event('input'));
    return;
  }
  if (act === 'reset-ask') { confirmReset = true; renderPracticeHome(); return; }
  if (act === 'reset-cancel') { confirmReset = false; renderPracticeHome(); return; }
  if (act === 'reset-confirm') {
    confirmReset = false;
    saved = { hits: {}, wrong: [], round: null, done: 0 };
    savePractice();
    renderPracticeHome();
    return;
  }
}

viewPractice.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) handlePracticeAction(b);
});
viewDrills.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) handlePracticeAction(b);
});

document.addEventListener('keydown', (e) => {
  if (activeView !== 'practice' || !saved.round || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.('input, textarea, select')) return;
  const r = saved.round;
  if (r.pos >= r.ids.length) return;
  const q = currentQ();
  const a = r.records[q.id];
  if (!a && q.kind === 'm' && ['1', '2', '3', '4'].includes(e.key)) {
    const idx = Number(e.key) - 1;
    if (r.orders[q.id][idx] !== undefined) {
      e.preventDefault();
      submitPractice(r.orders[q.id][idx]);
    }
  } else if (a && a.ok !== null && e.key === 'Enter') {
    e.preventDefault();
    r.pos++;
    r.draft = '';
    savePractice();
    renderSession();
  }
});

renderPracticeHome();

/* ================= УСТАРЕВШИЕ СЛОВА ================= */
const wordStorageKey = 'slovnik-archaic-review-v1';
const marked = new Set();
const knownTerms = new Set(dictionary.map((d) => d.term));
const storageNoteEl = document.getElementById('storage-note');
try {
  const savedMarked = JSON.parse(localStorage.getItem(wordStorageKey) || '[]');
  if (Array.isArray(savedMarked)) {
    savedMarked.filter((t) => knownTerms.has(t)).forEach((t) => marked.add(t));
  }
} catch {
  storageNoteEl.hidden = false;
}

function saveMarked() {
  try { localStorage.setItem(wordStorageKey, JSON.stringify([...marked])); }
  catch { storageNoteEl.hidden = false; }
}

const wordsSeg = document.getElementById('words-seg');
const wPanels = {
  cards: document.getElementById('w-cards-panel'),
  quiz: document.getElementById('w-quiz-panel'),
  glossary: document.getElementById('w-glossary-panel'),
};
let activeWTab = 'cards';

function setWTab(tab) {
  activeWTab = tab;
  for (const [k, panel] of Object.entries(wPanels)) panel.hidden = k !== tab;
  wordsSeg.querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.wtab === tab));
  });
  if (tab === 'glossary') renderGlossary();
  if (tab === 'quiz') updateWordQuizCounts();
}
wordsSeg.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-wtab]');
  if (b) setWTab(b.dataset.wtab);
});

const el = Object.fromEntries([
  'all-cards', 'review-cards', 'shuffle', 'deck', 'position', 'source-page',
  'flashcard', 'term', 'definition', 'card-prompt', 'stress-note',
  'previous', 'review-mark', 'next', 'empty-deck', 'empty-deck-msg', 'back-to-all', 'word-search',
].map((id) => [id, document.getElementById(id)]));

let ordered = dictionary.slice();
let reviewOnly = false;
let searchQuery = '';
let cardPos = 0;
let revealed = false;

function activeCards() {
  return filterCards(ordered, marked, reviewOnly, searchQuery);
}
function updateReveal() {
  el.definition.hidden = !revealed;
  el.flashcard.setAttribute('aria-expanded', String(revealed));
  el['card-prompt'].textContent = revealed ? 'Скрыть значение' : 'Показать значение';
}
function renderCards() {
  const cards = activeCards();
  if (cardPos >= cards.length) cardPos = Math.max(0, cards.length - 1);
  const card = cards[cardPos];
  el.deck.hidden = !card;
  el['empty-deck'].hidden = Boolean(card);
  el['all-cards'].setAttribute('aria-pressed', String(!reviewOnly));
  el['review-cards'].setAttribute('aria-pressed', String(reviewOnly));
  el['review-cards'].textContent = 'На повторение · ' + marked.size;
  el.shuffle.disabled = cards.length < 2;
  updateWordQuizCounts();
  if (!card) {
    el['empty-deck-msg'].textContent = searchQuery
      ? 'По этому запросу карточек не найдено.'
      : 'Здесь появятся карточки, которые ты отметишь для повторения.';
    return;
  }
  const isMarked = marked.has(card.term);
  el.position.textContent = (cardPos + 1) + ' из ' + cards.length;
  el['source-page'].textContent = 'Стр. ' + card.page;
  el.term.textContent = card.term + (card.tentative ? '*' : '');
  el.definition.textContent = card.meaning;
  el['stress-note'].hidden = !card.tentative;
  el.previous.disabled = cardPos === 0;
  el.next.disabled = cardPos === cards.length - 1;
  el['review-mark'].setAttribute('aria-pressed', String(isMarked));
  el['review-mark'].textContent = isMarked ? 'Убрать отметку' : 'На повторение';
  updateReveal();
}
function moveCard(offset) {
  const next = cardPos + offset;
  if (next < 0 || next >= activeCards().length) return;
  cardPos = next;
  revealed = false;
  renderCards();
}

el.flashcard.addEventListener('click', () => { revealed = !revealed; updateReveal(); });
el['all-cards'].addEventListener('click', () => { reviewOnly = false; cardPos = 0; revealed = false; renderCards(); });
el['review-cards'].addEventListener('click', () => { reviewOnly = true; cardPos = 0; revealed = false; renderCards(); });
el['back-to-all'].addEventListener('click', () => {
  reviewOnly = false; searchQuery = ''; el['word-search'].value = ''; cardPos = 0; revealed = false; renderCards();
});
el['word-search'].addEventListener('input', () => {
  searchQuery = el['word-search'].value;
  cardPos = 0;
  revealed = false;
  renderCards();
});
el.previous.addEventListener('click', () => moveCard(-1));
el.next.addEventListener('click', () => moveCard(1));
el.shuffle.addEventListener('click', () => {
  const prev = activeCards()[cardPos];
  ordered = shuffle(dictionary);
  const cards = activeCards();
  if (cards.length > 1 && cards[0] === prev) {
    const i0 = ordered.indexOf(cards[0]);
    const i1 = ordered.indexOf(cards[1]);
    [ordered[i0], ordered[i1]] = [ordered[i1], ordered[i0]];
  }
  cardPos = 0;
  revealed = false;
  renderCards();
});
el['review-mark'].addEventListener('click', () => {
  const card = activeCards()[cardPos];
  if (!card) return;
  if (!marked.delete(card.term)) marked.add(card.term);
  saveMarked();
  if (reviewOnly) {
    cardPos = Math.max(0, Math.min(cardPos, activeCards().length - 1));
    revealed = false;
  }
  renderCards();
});

document.addEventListener('keydown', (e) => {
  if (activeView !== 'words' || activeWTab !== 'cards' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    moveCard(e.key === 'ArrowLeft' ? -1 : 1);
  }
});

const glossarySearch = document.getElementById('glossary-search');
const glossaryList = document.getElementById('glossary-list');
const glossaryCount = document.getElementById('glossary-count');

function renderGlossary() {
  const items = filterCards(dictionary, marked, false, glossarySearch.value);
  glossaryCount.textContent = 'Показано ' + items.length + ' из ' + dictionary.length;
  glossaryList.innerHTML = items.map((c) => {
    const isMarked = marked.has(c.term);
    return '<div class="glossary-row">' +
      '<div><span class="glossary-term">' + esc(c.term + (c.tentative ? '*' : '')) + '</span><span class="glossary-pg">стр. ' + c.page + '</span></div>' +
      '<div class="glossary-def">' + esc(c.meaning) + '</div>' +
      '<button type="button" class="btn sm" data-mark="' + esc(c.term) + '" aria-pressed="' + isMarked + '">' +
        (isMarked ? 'В повторении' : 'Повторить') +
      '</button>' +
    '</div>';
  }).join('') || '<div class="panel"><p class="hint" style="margin:0">Ничего не найдено.</p></div>';
}
glossarySearch.addEventListener('input', renderGlossary);
glossaryList.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-mark]');
  if (!b) return;
  const t = b.dataset.mark;
  if (!marked.delete(t)) marked.add(t);
  saveMarked();
  renderCards();
  renderGlossary();
});

const qEl = (name) => document.getElementById('quiz-' + name);
const qPrompts = {
  meaning: 'Выбери значение этого слова.',
  word: 'Выбери слово по определению.',
  write: 'Вспомни и напиши слово по определению.',
  stress: 'Выбери вариант с правильным ударением.',
};
let wqScope = 'all';
let wqLen = 10;
let wqQuestions = [];
let wqMistakes = [];
let wqPos = 0;
let wqAnswered = false;

const scopeAllBtn = document.getElementById('wq-scope-all');
const scopeRevBtn = document.getElementById('wq-scope-review');
const len10Btn = document.getElementById('wq-len-10');
const len20Btn = document.getElementById('wq-len-20');

function updateWordQuizCounts() {
  scopeRevBtn.textContent = 'На повторение (' + marked.size + ')';
  scopeRevBtn.disabled = marked.size === 0;
  if (marked.size === 0 && wqScope === 'review') {
    wqScope = 'all';
    syncWordQuizControls();
  }
}
function syncWordQuizControls() {
  scopeAllBtn.setAttribute('aria-pressed', String(wqScope === 'all'));
  scopeAllBtn.classList.toggle('active', wqScope === 'all');
  scopeRevBtn.setAttribute('aria-pressed', String(wqScope === 'review'));
  scopeRevBtn.classList.toggle('active', wqScope === 'review');
  len10Btn.setAttribute('aria-pressed', String(wqLen === 10));
  len10Btn.classList.toggle('active', wqLen === 10);
  len20Btn.setAttribute('aria-pressed', String(wqLen === 20));
  len20Btn.classList.toggle('active', wqLen === 20);
}
scopeAllBtn.addEventListener('click', () => { wqScope = 'all'; syncWordQuizControls(); });
scopeRevBtn.addEventListener('click', () => { if (marked.size) { wqScope = 'review'; syncWordQuizControls(); } });
len10Btn.addEventListener('click', () => { wqLen = 10; syncWordQuizControls(); });
len20Btn.addEventListener('click', () => { wqLen = 20; syncWordQuizControls(); });

function showWqPanel(name) {
  for (const p of ['setup', 'round', 'results']) qEl(p).hidden = p !== name;
}
function renderWqQuestion() {
  const { card, kind, choices } = wqQuestions[wqPos];
  wqAnswered = false;
  showWqPanel('round');
  qEl('position').textContent = (wqPos + 1) + ' из ' + wqQuestions.length;
  qEl('instruction').textContent = qPrompts[kind];
  qEl('question').textContent = kind === 'meaning' ? card.term
    : kind === 'stress' ? card.term.replace(/\u0301/g, '') : card.meaning;
  qEl('write').hidden = kind !== 'write';
  qEl('answer').value = '';
  qEl('answer').setCustomValidity('');
  qEl('feedback').hidden = true;
  qEl('skip').hidden = false;
  qEl('next').hidden = true;
  qEl('choices').dataset.mode = kind;
  qEl('choices').replaceChildren(...choices.map((val) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = val;
    b.addEventListener('click', () => gradeWq(val));
    return b;
  }));
  if (kind === 'write') qEl('answer').focus();
  else qEl('question').focus();
}
function gradeWq(val) {
  if (wqAnswered) return;
  const question = wqQuestions[wqPos];
  const { card, kind } = question;
  const correct = kind === 'meaning' ? card.meaning : card.term;
  const res = checkWordQuizAnswer(dictionary, question, val);
  if (!res.passed) wqMistakes.push(question);
  wqAnswered = true;
  qEl('write').hidden = true;
  qEl('skip').hidden = true;
  for (const b of qEl('choices').children) {
    b.disabled = true;
    if (b.textContent === correct) b.dataset.result = 'correct';
    else if (b.textContent === val) b.dataset.result = 'wrong';
  }
  qEl('verdict').textContent = res.passed ? 'Верно' : res.skipped ? 'Пропущено' : 'Неверно';
  qEl('correction').textContent = (res.matchingEntry ? res.matchingEntry.term : card.term) + ' — ' + card.meaning + '.';
  qEl('feedback').className = 'feedback' + (res.passed ? '' : ' bad');
  qEl('feedback').hidden = false;
  qEl('next').textContent = wqPos === wqQuestions.length - 1 ? 'Показать результат' : 'Дальше';
  qEl('next').hidden = false;
  qEl('feedback').focus();
}
function startWq(round) {
  if (!round.length) return;
  wqQuestions = round;
  wqMistakes = [];
  wqPos = 0;
  renderWqQuestion();
}
function showWqResults() {
  showWqPanel('results');
  qEl('score').textContent = (wqQuestions.length - wqMistakes.length) + ' / ' + wqQuestions.length;
  qEl('errors').replaceChildren(...wqMistakes.map(({ card }) => {
    const li = document.createElement('li');
    li.textContent = card.term + ' — ' + card.meaning;
    return li;
  }));
  qEl('errors').hidden = wqMistakes.length === 0;
  qEl('retry').hidden = wqMistakes.length === 0;
  qEl('result-title').focus();
}

document.querySelectorAll('[data-quiz]').forEach((b) => {
  b.addEventListener('click', () => {
    const subset = wqScope === 'review' ? dictionary.filter((d) => marked.has(d.term)) : null;
    startWq(createWordQuizRound(dictionary, b.dataset.quiz, wqLen, Math.random, subset));
  });
});
qEl('write').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = qEl('answer');
  if (!normRu(input.value)) {
    input.setCustomValidity('Введи слово или выражение.');
    input.reportValidity();
    return;
  }
  gradeWq(input.value);
});
qEl('answer').addEventListener('input', () => qEl('answer').setCustomValidity(''));
qEl('skip').addEventListener('click', () => gradeWq(null));
qEl('next').addEventListener('click', () => {
  if (!wqAnswered) return;
  wqPos++;
  if (wqPos === wqQuestions.length) showWqResults();
  else renderWqQuestion();
});
qEl('retry').addEventListener('click', () => {
  startWq(shuffle(wqMistakes).map(({ card, kind }) => ({
    card, kind, choices: wordChoiceSet(dictionary, card, kind),
  })));
});
qEl('exit').addEventListener('click', () => { showWqPanel('setup'); qEl('title').focus(); });
qEl('reset').addEventListener('click', () => { showWqPanel('setup'); qEl('title').focus(); });

renderCards();
syncWordQuizControls();
