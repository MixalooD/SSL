import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOPICS, BASE_BANK, DRILLS, TASK_ONE_RAW, DICTIONARY_PAGES } from './data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function stripExports(source) {
  return source.replace(/^export\s+/gm, '');
}

export function renderSlovnikHtml() {
  const logicCode = stripExports(
    fs.readFileSync(path.join(__dirname, 'logic.js'), 'utf8')
  );

  const dataBlob = JSON.stringify({
    TOPICS,
    BASE_BANK,
    DRILLS,
    TASK_ONE_RAW,
    DICTIONARY_PAGES,
  }).replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Словник и тренажёр</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;0,7..72,700;1,7..72,400&family=Noto+Serif:ital,wght@0,400;0,600;1,400&family=Ponomar&display=swap">
<style>
:root{
  --bg:#F2F3EF; --surface:#FFFFFF; --surface-2:#E9EBE5; --ink:#1A1D24; --muted:#5A5F68; --faint:#A9ADA4; --line:#D5D8D0;
  --kinovar:#AE3720; --lazur:#2D4B8E; --yar:#1C6A57; --umbra:#85652F; --ok:#2A7A4A; --bad:#B42318;
  --font-ustav:'Ponomar','Literata',Georgia,serif;
  --font-text:'Literata','PT Serif',Georgia,'Times New Roman',serif;
  --font-ui:'Golos Text','PT Sans','Segoe UI',system-ui,sans-serif;
  --font-rec:'Noto Serif','Literata',Georgia,serif;
  --r:10px;
}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){
  --bg:#14161B; --surface:#1C1F26; --surface-2:#252930; --ink:#E7E5DF; --muted:#A0A5AD; --faint:#5C616A; --line:#31353D;
  --kinovar:#E2694C; --lazur:#93ABEE; --yar:#4DB59B; --umbra:#D0A768; --ok:#5CC48A; --bad:#F07167; color-scheme:dark;
}}
:root[data-theme="dark"]{
  --bg:#14161B; --surface:#1C1F26; --surface-2:#252930; --ink:#E7E5DF; --muted:#A0A5AD; --faint:#5C616A; --line:#31353D;
  --kinovar:#E2694C; --lazur:#93ABEE; --yar:#4DB59B; --umbra:#D0A768; --ok:#5CC48A; --bad:#F07167; color-scheme:dark;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{scroll-padding-top:72px}
body{
  margin:0; padding:0 0 56px;
  background:var(--bg); color:var(--ink);
  font-family:var(--font-text); font-size:16.5px; line-height:1.58;
}
.wrap{max-width:1080px;margin:0 auto;padding-inline:20px}
@media(max-width:540px){.wrap{padding-inline:14px} body{font-size:15.5px}}

button,input,select,textarea{font-family:var(--font-ui);font-size:15px;color:inherit}
button,select{cursor:pointer}
:focus-visible{outline:2px solid var(--kinovar);outline-offset:2px}

/* Шапка раздела в стиле остальных конспектов */
.masthead{
  padding:26px 0 18px;
  border-bottom:1px solid var(--line);
}
.mh-row{display:flex;align-items:flex-start;gap:14px}
.mh-ini{
  flex:none; width:46px; height:48px; border-radius:10px;
  background:color-mix(in srgb,var(--kinovar) 11%,var(--surface));
  border:1px solid color-mix(in srgb,var(--kinovar) 28%,var(--line));
  color:var(--kinovar); font-family:var(--font-ustav); font-size:34px; line-height:1;
  display:grid; place-items:center;
}
.masthead h1{
  margin:0; font-family:var(--font-text); font-weight:700;
  font-size:clamp(1.6rem,3.6vw,2.25rem); line-height:1.15; letter-spacing:-.015em;
}
.masthead .sub{
  margin:5px 0 0; font-family:var(--font-ui); font-size:14px; color:var(--muted); max-width:66ch;
}

/* Липкая полоса подвкладок */
.subtabs-wrap{
  position:sticky; top:0; z-index:20;
  background:color-mix(in srgb,var(--bg) 94%,transparent);
  backdrop-filter:blur(8px);
  border-bottom:1px solid var(--line);
}
.subtabs{
  display:flex; align-items:center; gap:6px; padding:10px 0;
  flex-wrap:wrap;
}
.subtab{
  font-family:var(--font-ui); font-size:14px; font-weight:500;
  border:1px solid var(--line); background:var(--surface); color:var(--muted);
  padding:8px 15px; border-radius:9px; min-height:38px; white-space:nowrap;
  transition:background .15s,color .15s,border-color .15s;
}
@media(max-width:540px){
  .subtabs{gap:5px;padding:8px 0}
  .subtab{padding:6px 10px;font-size:13px;min-height:34px;flex:1 1 auto;text-align:center}
  .subtab .cnt{margin-left:4px;font-size:11.5px}
}
.subtab:hover{color:var(--ink);border-color:var(--muted)}
.subtab[aria-selected="true"]{
  background:var(--ink); color:var(--bg); border-color:var(--ink);
}
.subtab .cnt{
  display:inline-block; margin-left:6px; font-size:12px; opacity:.75;
}

/* Базовые компоненты */
main.wrap{padding-top:22px}
.panel{
  background:var(--surface); border:1px solid var(--line);
  border-radius:14px; padding:22px;
}
@media(max-width:540px){.panel{padding:16px;border-radius:12px}}
.panel h2{
  margin:0 0 12px; font-family:var(--font-text); font-weight:700;
  font-size:1.35rem; line-height:1.22;
}
.panel h3{
  margin:0; font-family:var(--font-text); font-weight:700;
  font-size:1.15rem; line-height:1.25;
}
.eyebrow{
  font-family:var(--font-ui); font-size:11.5px; font-weight:600;
  letter-spacing:.08em; text-transform:uppercase; color:var(--kinovar);
}
.src-tag{
  display:inline-block; font-family:var(--font-ui); font-size:12px; font-weight:500;
  color:var(--umbra); background:color-mix(in srgb,var(--umbra) 10%,transparent);
  border:1px solid color-mix(in srgb,var(--umbra) 26%,transparent);
  padding:2px 8px; border-radius:6px;
}
.hint{margin:6px 0 14px;font-family:var(--font-ui);font-size:14px;color:var(--muted)}
.muted{color:var(--muted)}

.btn{
  display:inline-flex; align-items:center; justify-content:center; gap:6px;
  min-height:40px; padding:8px 15px; border-radius:9px;
  border:1px solid var(--line); background:var(--surface); color:var(--ink);
  font-family:var(--font-ui); font-size:14.5px; font-weight:500; text-decoration:none;
  transition:background .12s,border-color .12s,color .12s;
}
.btn:hover:not(:disabled){background:var(--surface-2);border-color:var(--muted)}
.btn:disabled{opacity:.46;cursor:default}
.btn.primary{background:var(--kinovar);border-color:var(--kinovar);color:#fff;font-weight:600}
.btn.primary:hover:not(:disabled){filter:brightness(.93);background:var(--kinovar);border-color:var(--kinovar)}
.btn.ink{background:var(--ink);border-color:var(--ink);color:var(--bg);font-weight:600}
.btn.ink:hover:not(:disabled){opacity:.9;background:var(--ink);border-color:var(--ink)}
.btn.ghost{background:transparent;border-color:transparent;color:var(--muted)}
.btn.ghost:hover:not(:disabled){background:var(--surface-2);color:var(--ink);border-color:var(--line)}
.btn.active,.btn[aria-pressed="true"]{
  background:color-mix(in srgb,var(--kinovar) 10%,var(--surface));
  border-color:var(--kinovar); color:var(--ink); font-weight:600;
}
.btn.wide{width:100%}
.btn.sm{min-height:34px;padding:5px 11px;font-size:13.5px}

label{display:block;font-family:var(--font-ui);font-size:13.5px;font-weight:600;margin:10px 0 6px;color:var(--ink)}
select,input[type="text"],input[type="search"],textarea{
  width:100%; min-height:42px; padding:9px 12px;
  border:1px solid var(--line); border-radius:9px;
  background:var(--bg); color:var(--ink);
}
textarea{resize:vertical;min-height:96px;line-height:1.5}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.between{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px}
.gap-top{margin-top:14px}

/* Задание 1 контрольной */
.task-one{
  border-left:4px solid var(--kinovar);
  display:grid; grid-template-columns:1.15fr 1fr; gap:18px; align-items:center;
  margin-bottom:18px;
}
.task-one h2{margin:4px 0 4px}
.task-one .hint{margin:0}
.task-one-controls{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:end}
.task-one-controls label{margin-top:0}
@media(max-width:780px){
  .task-one{grid-template-columns:1fr;gap:14px}
  .task-one-controls{grid-template-columns:1fr}
}

/* Основная сетка Практикума */
.layout{display:grid;grid-template-columns:1.2fr 1fr;gap:18px;align-items:start}
@media(max-width:780px){.layout{grid-template-columns:1fr}}
.modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:14px}

.resume-box,.confirm-box{
  padding:13px 15px; border-radius:10px; margin-bottom:14px;
  background:color-mix(in srgb,var(--lazur) 8%,var(--surface));
  border:1px solid color-mix(in srgb,var(--lazur) 28%,var(--line));
  font-family:var(--font-ui); font-size:14px;
}
.confirm-box{
  background:color-mix(in srgb,var(--kinovar) 8%,var(--surface));
  border-color:color-mix(in srgb,var(--kinovar) 30%,var(--line));
}
.resume-box p,.confirm-box p{margin:4px 0 10px;color:var(--muted)}

.stats{display:flex;gap:28px;margin:6px 0 14px;flex-wrap:wrap}
.stat-num{font-family:var(--font-text);font-size:2.1rem;font-weight:700;line-height:1.05}
.stat-sub{font-family:var(--font-ui);font-size:13px;color:var(--muted);margin-top:3px}
.progress{height:7px;background:var(--surface-2);border-radius:99px;overflow:hidden;margin:10px 0 14px}
.progress>span{display:block;height:100%;background:var(--yar);border-radius:99px;transition:width .25s ease}

details{border-top:1px solid var(--line);margin-top:14px;padding-top:12px}
summary{
  cursor:pointer; font-family:var(--font-ui); font-size:14.5px; font-weight:600;
  color:var(--ink); list-style:none; display:flex; justify-content:space-between; align-items:center;
}
summary::-webkit-details-marker{display:none}
summary::after{content:'+';font-size:18px;color:var(--muted);font-weight:400;line-height:1}
details[open]>summary::after{content:'−'}
.statrow{
  display:flex;justify-content:space-between;gap:10px;padding:6px 0;
  font-family:var(--font-ui);font-size:13.5px;border-bottom:1px dashed var(--line);
}
.statrow:last-child{border-bottom:0}
.statrow b{font-variant-numeric:tabular-nums;color:var(--ink)}

/* Запоминалки */
.drill-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media(max-width:780px){.drill-grid{grid-template-columns:1fr}}
.drill-card{display:flex;flex-direction:column}
.drill-card .head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:6px}
.drill-card ul{margin:10px 0 0;padding-left:19px;font-size:14.5px;line-height:1.55}
.drill-card li+li{margin-top:8px}
.drill-meta{font-family:var(--font-ui);font-size:13px;color:var(--muted)}

/* Сессия тренировки ССЯ */
.session{max-width:740px;margin:0 auto}
.session-meta{font-family:var(--font-ui);font-size:13.5px;color:var(--muted);margin-bottom:10px}
.question{
  font-family:var(--font-text); font-weight:700;
  font-size:clamp(1.7rem,4.5vw,2.45rem); line-height:1.2;
  margin:12px 0 8px; overflow-wrap:anywhere;
}
.inst{font-family:var(--font-ui);font-size:15px;color:var(--muted);margin:0 0 14px}
.opts{display:grid;gap:9px;margin-top:12px}
.opt-btn{
  display:flex; align-items:center; gap:11px; width:100%;
  text-align:left; min-height:46px; padding:10px 14px;
  border:1px solid var(--line); border-radius:10px;
  background:var(--surface); color:var(--ink);
  font-family:var(--font-text); font-size:16px;
}
.opt-btn:hover:not(:disabled){background:var(--surface-2);border-color:var(--muted)}
.opt-num{
  flex:none; width:24px; height:24px; border-radius:6px;
  background:var(--surface-2); color:var(--muted);
  font-family:var(--font-ui); font-size:12.5px; font-weight:600;
  display:grid; place-items:center;
}
.keys{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}
.keys button{
  min-width:40px; min-height:38px; padding:4px 10px;
  border:1px solid var(--line); border-radius:8px;
  background:var(--surface); color:var(--ink);
  font-family:var(--font-ustav); font-size:21px; line-height:1.1;
}
.keys button:hover{background:var(--surface-2);border-color:var(--kinovar);color:var(--kinovar)}

.feedback{
  padding:15px 16px; border-radius:10px; margin:16px 0;
  background:color-mix(in srgb,var(--ok) 11%,var(--surface));
  border:1px solid color-mix(in srgb,var(--ok) 32%,var(--line));
  font-family:var(--font-ui); font-size:14.5px; line-height:1.5;
  overflow-wrap:anywhere;
}
.feedback.bad{
  background:color-mix(in srgb,var(--kinovar) 10%,var(--surface));
  border-color:color-mix(in srgb,var(--kinovar) 34%,var(--line));
}
.feedback.neutral{
  background:color-mix(in srgb,var(--lazur) 9%,var(--surface));
  border-color:color-mix(in srgb,var(--lazur) 30%,var(--line));
}
.feedback b.verdict{display:block;font-size:15.5px;margin-bottom:4px}
.feedback p{margin:6px 0}
.feedback .canon{font-family:var(--font-text);font-size:18px;font-weight:700;color:var(--ink)}
.answer-text{white-space:pre-wrap;color:var(--muted)}

.result-big{font-family:var(--font-text);font-size:clamp(2.4rem,6vw,3.4rem);font-weight:700;line-height:1.1;margin:8px 0}

/* Устаревшие слова */
.words-wrap{max-width:860px;margin:0 auto}
.seg-inline{
  display:inline-flex; gap:3px; padding:3px;
  border:1px solid var(--line); border-radius:10px; background:var(--surface);
  margin-bottom:16px;
}
.seg-inline button{
  border:0; background:none; color:var(--muted);
  padding:7px 14px; border-radius:7px; font-weight:500; min-height:36px;
}
.seg-inline button:hover{color:var(--ink)}
.seg-inline button[aria-selected="true"]{background:var(--ink);color:var(--bg)}

.deck-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:14px}
.search-box{flex:1 1 220px;min-width:180px}
.flashcard{
  display:grid; align-content:center; justify-items:center; gap:12px;
  width:100%; min-height:clamp(220px,38vh,290px);
  padding:26px clamp(16px,5vw,44px);
  border:1px solid var(--line); border-radius:16px;
  background:var(--surface); color:var(--ink); text-align:center;
  transition:border-color .15s,background .15s;
}
.flashcard:hover{border-color:var(--kinovar)}
.flashcard[aria-expanded="true"]{
  background:color-mix(in srgb,var(--yar) 8%,var(--surface));
  border-color:color-mix(in srgb,var(--yar) 38%,var(--line));
}
.card-word{font-family:var(--font-text);font-size:clamp(1.9rem,5.5vw,3rem);line-height:1.15;overflow-wrap:anywhere}
.card-def{font-family:var(--font-ui);font-size:1.05rem;line-height:1.48;max-width:36rem;color:var(--ink)}
.card-prompt{font-family:var(--font-ui);font-size:13.5px;color:var(--muted)}
.deck-actions{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;margin-top:12px}
@media(max-width:480px){.deck-actions{grid-template-columns:1fr 1fr} .deck-actions #review-mark{grid-column:1/-1;order:3}}

.quiz-modes,.quiz-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.quiz-modes .span-2{grid-column:1/-1}
.quiz-choices .btn{justify-content:flex-start;text-align:left;min-height:46px;padding:10px 14px}
.quiz-choices[data-mode="stress"] .btn{font-family:var(--font-text);font-size:1.25rem}
.quiz-choices [data-result="correct"]{
  background:color-mix(in srgb,var(--ok) 15%,var(--surface));
  border-color:var(--ok); opacity:1; font-weight:600;
}
.quiz-choices [data-result="wrong"]{
  background:color-mix(in srgb,var(--bad) 13%,var(--surface));
  border-color:var(--bad); opacity:1;
}
@media(max-width:520px){.quiz-choices:not([data-mode="stress"]){grid-template-columns:1fr}}
.quiz-errors{margin:10px 0 0;padding-left:20px;font-family:var(--font-ui);font-size:14.5px}
.quiz-errors li+li{margin-top:6px}

/* Словарь устаревших слов (таблица-список) */
.glossary-list{display:grid;gap:8px;margin-top:12px}
.glossary-row{
  display:grid; grid-template-columns:minmax(140px,1.1fr) 2fr auto;
  gap:10px 14px; align-items:center;
  padding:11px 14px; border:1px solid var(--line); border-radius:10px;
  background:var(--surface);
}
.glossary-term{font-family:var(--font-text);font-weight:700;font-size:16.5px}
.glossary-def{font-family:var(--font-ui);font-size:14.5px;color:var(--muted)}
.glossary-pg{font-family:var(--font-ui);font-size:12px;color:var(--faint);margin-left:6px}
@media(max-width:620px){
  .glossary-row{grid-template-columns:1fr auto}
  .glossary-def{grid-column:1/-1}
}
</style>
</head>
<body>
<header class="masthead">
  <div class="wrap">
    <div class="mh-row">
      <span class="mh-ini" aria-hidden="true">ѣ</span>
      <div>
        <h1>Словник и тренажёр</h1>
        <p class="sub">Практикум по фонетике ССЯ, запоминалки по учебникам Ремнёвой, Камчатнова и Ивановой, карточки и тренажёр устаревших слов.</p>
      </div>
    </div>
  </div>
</header>

<div class="subtabs-wrap">
  <div class="wrap">
    <nav class="subtabs" id="subtabs" role="tablist" aria-label="Разделы Словника">
      <button type="button" class="subtab" role="tab" data-view="practice" aria-selected="true">Практикум</button>
      <button type="button" class="subtab" role="tab" data-view="drills" aria-selected="false">Запоминалки <span class="cnt">5</span></button>
      <button type="button" class="subtab" role="tab" data-view="words" aria-selected="false">Слова <span class="cnt">180</span></button>
    </nav>
  </div>
</div>

<main class="wrap">
  <section id="view-practice" aria-label="Практикум по старославянскому языку"></section>
  <section id="view-drills" aria-label="Тесты-запоминалки и правила" hidden></section>
  <section id="view-words" class="words-wrap" aria-label="Устаревшие слова" hidden>
    <div class="seg-inline" id="words-seg" role="tablist" aria-label="Режим работы со словами">
      <button type="button" role="tab" data-wtab="cards" aria-selected="true">Карточки</button>
      <button type="button" role="tab" data-wtab="quiz" aria-selected="false">Тренажёр</button>
      <button type="button" role="tab" data-wtab="glossary" aria-selected="false">Словарь (180)</button>
    </div>

    <div id="w-cards-panel">
      <div class="deck-toolbar">
        <div class="search-box">
          <input type="search" id="word-search" placeholder="Поиск по слову или значению…" aria-label="Поиск по устаревшим словам">
        </div>
        <div class="row" role="group" aria-label="Выбор карточек">
          <button type="button" class="btn sm" id="all-cards" aria-pressed="true">Все карточки</button>
          <button type="button" class="btn sm" id="review-cards" aria-pressed="false">На повторение · 0</button>
          <button type="button" class="btn sm" id="shuffle">Перемешать</button>
        </div>
      </div>
      <div id="deck">
        <div class="between session-meta">
          <output id="position" aria-live="polite"></output>
          <span id="source-page"></span>
        </div>
        <button type="button" class="flashcard" id="flashcard" aria-controls="definition" aria-expanded="false">
          <span class="card-word" id="term"></span>
          <span class="card-def" id="definition" hidden></span>
          <span class="card-prompt" id="card-prompt">Показать значение</span>
        </button>
        <p class="hint" id="stress-note" hidden>* Предполагаемое ударение.</p>
        <div class="deck-actions">
          <button type="button" class="btn" id="previous">Назад</button>
          <button type="button" class="btn" id="review-mark" aria-pressed="false">На повторение</button>
          <button type="button" class="btn primary" id="next">Дальше</button>
        </div>
      </div>
      <div class="panel" id="empty-deck" hidden>
        <p class="hint" id="empty-deck-msg">Здесь появятся карточки, которые ты отметишь для повторения.</p>
        <button type="button" class="btn primary" id="back-to-all">Показать все карточки</button>
      </div>
      <p class="hint" id="storage-note" hidden>Браузер ограничивает сохранение. Отметки доступны до закрытия страницы.</p>
    </div>

    <div id="w-quiz-panel" hidden>
      <div class="panel" id="quiz-setup">
        <h2 tabindex="-1" id="quiz-title">Тренажёр устаревших слов</h2>
        <p class="hint">Выбери источник слов, длину подхода и тип заданий.</p>
        <div class="row" style="margin-bottom:14px">
          <button type="button" class="btn sm active" id="wq-scope-all" aria-pressed="true">Все слова (180)</button>
          <button type="button" class="btn sm" id="wq-scope-review" aria-pressed="false">На повторение (0)</button>
          <button type="button" class="btn sm active" id="wq-len-10" aria-pressed="true">10 слов</button>
          <button type="button" class="btn sm" id="wq-len-20" aria-pressed="false">20 слов</button>
        </div>
        <div class="quiz-modes" aria-label="Тип задания">
          <button type="button" class="btn" data-quiz="meaning">Угадать значение</button>
          <button type="button" class="btn" data-quiz="word">Выбрать слово</button>
          <button type="button" class="btn" data-quiz="write">Написать слово</button>
          <button type="button" class="btn" data-quiz="stress">Поставить ударение</button>
          <button type="button" class="btn primary span-2" data-quiz="mixed">Смешанная тренировка</button>
        </div>
      </div>

      <div class="panel" id="quiz-round" hidden>
        <div class="between session-meta">
          <span id="quiz-position"></span>
          <button type="button" class="btn sm ghost" id="quiz-exit">К выбору заданий</button>
        </div>
        <p class="inst" id="quiz-instruction"></p>
        <h2 class="question" id="quiz-question" tabindex="-1"></h2>
        <div class="quiz-choices" id="quiz-choices"></div>
        <form id="quiz-write" class="gap-top" hidden>
          <label for="quiz-answer">Слово или выражение (ударение можно опустить)</label>
          <input id="quiz-answer" type="text" required maxlength="120" spellcheck="false" autocapitalize="off" autocomplete="off">
          <div class="gap-top"><button type="submit" class="btn primary">Проверить</button></div>
        </form>
        <div class="feedback" id="quiz-feedback" tabindex="-1" hidden>
          <b class="verdict" id="quiz-verdict"></b>
          <p id="quiz-correction"></p>
        </div>
        <div class="row gap-top">
          <button type="button" class="btn ghost" id="quiz-skip">Пропустить</button>
          <button type="button" class="btn primary" id="quiz-next" hidden>Дальше</button>
        </div>
      </div>

      <div class="panel" id="quiz-results" hidden>
        <div class="eyebrow">Устаревшие слова</div>
        <h2 tabindex="-1" id="quiz-result-title">Результат</h2>
        <div class="result-big" id="quiz-score"></div>
        <ul class="quiz-errors" id="quiz-errors" aria-label="Слова для повторения" hidden></ul>
        <div class="row gap-top">
          <button type="button" class="btn primary" id="quiz-retry">Повторить ошибки</button>
          <button type="button" class="btn" id="quiz-reset">К выбору заданий</button>
        </div>
      </div>
    </div>

    <div id="w-glossary-panel" hidden>
      <div class="deck-toolbar">
        <div class="search-box">
          <input type="search" id="glossary-search" placeholder="Найти слово или значение в словаре…" aria-label="Поиск в словаре устаревших слов">
        </div>
        <span class="drill-meta" id="glossary-count"></span>
      </div>
      <div class="glossary-list" id="glossary-list"></div>
    </div>
  </section>
</main>

<script id="slovnik-data" type="application/json">${dataBlob}</script>
<script>
(() => {
${logicCode}

const RAW = JSON.parse(document.getElementById('slovnik-data').textContent);
const catalog = buildPracticeCatalog(RAW.TOPICS, RAW.BASE_BANK, RAW.DRILLS, RAW.TASK_ONE_RAW);
const dictionary = parseDictionary(RAW.DICTIONARY_PAGES);

const viewPractice = document.getElementById('view-practice');
const viewDrills = document.getElementById('view-drills');
const viewWords = document.getElementById('view-words');
const subtabs = document.getElementById('subtabs');
let activeView = 'practice';

function setView(v) {
  activeView = v;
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
  const m10 = n % 10, m100 = n % 100;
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

function renderDrills() {
  const cards = RAW.DRILLS.map((drill) => {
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
      '<details><summary>Правила, примеры и расхождения учебников</summary><ul>' +
        drill.rules.map((r) => '<li>' + esc(r) + '</li>').join('') +
      '</ul></details>' +
    '</article>';
  }).join('');

  viewDrills.innerHTML =
    '<div class="between" style="margin-bottom:14px">' +
      '<div><div class="eyebrow">Справочник и отработка</div><h2 style="margin:2px 0 0;font-family:var(--font-text)">Тесты-запоминалки</h2></div>' +
      '<span class="drill-meta">5 тематических блоков · ' + RAW.DRILLS.reduce((s, d) => s + d.questions.length, 0) + ' заданий</span>' +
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
      ? '<p><b>Что важно упомянуть:</b> ' + esc(q.answers[0]) + '</p>' +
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
  const kindLabel = { s: 'Слогоделение', o: 'Развёрнутый ответ', i: 'Письменный ответ', m: 'Выбор ответа' }[q.kind];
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
        '<div class="keys" aria-label="Старославянские буквы">' +
          OCS_KEYS.map((k, i) => '<button type="button" data-act="key-' + i + '" aria-label="Вставить ' + esc(k) + '">' + esc(k) + '</button>').join('') +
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
    const ch = OCS_KEYS[Number(act.slice(4))];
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
  for (const [k, el] of Object.entries(wPanels)) el.hidden = k !== tab;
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

// Карточки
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

// Словарь устаревших слов (полный список)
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

// Тренажёр устаревших слов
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
})();
</script>
</body>
</html>`;
}
