// Чистая логика форматирования, проверки тренажёра, экспорта конспекта и рендера лекций по морфологии ССЯ.

export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

/**
 * Разметка текста в данных лекций:
 *   {оцс}   → <span class="ocs">...</span>
 *   [праф]  → <span class="rec">...</span>
 *   **жир** → <b>...</b>
 */
export function formatRichText(text) {
  const safe = escapeHtml(text);
  return safe
    .replace(/\{([^{}]+)\}/g, '<span class="ocs">$1</span>')
    .replace(/\[([^\[\]]+)\]/g, '<span class="rec">$1</span>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}

export function stripMarkup(text) {
  return String(text ?? '')
    .replace(/\{([^{}]+)\}/g, '$1')
    .replace(/\[([^\[\]]+)\]/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1');
}

export function shuffleList(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function filterDrillQuestions(questions, category) {
  if (!category || category === 'all') return questions;
  return questions.filter((q) => q.cat === category);
}

export function gradeDrillChoice(question, chosenIndex) {
  const correct = chosenIndex === question.correct;
  return {
    correct,
    correctIndex: question.correct,
    correctOption: question.options[question.correct],
    explanation: question.explain,
  };
}

export function buildNotebookPlainText(lecture) {
  const lines = [
    lecture.title.toUpperCase(),
    lecture.eyebrow,
    '',
  ];
  for (const sec of lecture.notebook) {
    lines.push(stripMarkup(sec.heading).toUpperCase());
    for (const item of sec.items) {
      lines.push('• ' + stripMarkup(item));
    }
    lines.push('');
  }
  return lines.join('\n').trim() + '\n';
}

export function validateLectureData(lecture) {
  const errors = [];
  if (!lecture.id || !lecture.title) errors.push('Missing id or title');
  if (!Array.isArray(lecture.tabs) || lecture.tabs.length < 2) errors.push('Tabs must have at least 2 entries');
  const tabIds = new Set(lecture.tabs.map((t) => t.id));
  for (const t of lecture.tabs) {
    if (!t.id || !t.label) errors.push('Tab missing id or label');
    if (t.id !== 'drill' && t.id !== 'nb' && (!Array.isArray(t.blocks) || !t.blocks.length)) {
      errors.push(`Tab ${t.id} has no blocks`);
    }
  }
  if (!tabIds.has('drill')) errors.push('Missing drill tab');
  if (!tabIds.has('nb')) errors.push('Missing nb tab');
  if (!Array.isArray(lecture.drill) || lecture.drill.length < 8) {
    errors.push('Drill must contain at least 8 questions');
  } else {
    lecture.drill.forEach((q, idx) => {
      if (!q.q || !Array.isArray(q.options) || q.options.length < 2) {
        errors.push(`Drill #${idx} invalid options`);
      }
      if (typeof q.correct !== 'number' || q.correct < 0 || q.correct >= q.options.length) {
        errors.push(`Drill #${idx} invalid correct index`);
      }
      if (!q.explain) errors.push(`Drill #${idx} missing explanation`);
    });
  }
  if (!Array.isArray(lecture.notebook) || lecture.notebook.length < 2) {
    errors.push('Notebook must contain at least 2 sections');
  }
  if (lecture.openExercises) {
    if (!Array.isArray(lecture.openExercises)) {
      errors.push('openExercises must be an array');
    } else {
      lecture.openExercises.forEach((ex, idx) => {
        if (!ex.q || !ex.answer) errors.push(`OpenExercise #${idx} missing q or answer`);
      });
    }
  }
  return errors;
}

/* ==================== DOM RENDERER ==================== */

function renderTable(tbl) {
  const thead = tbl.headers
    ? '<thead><tr>' + tbl.headers.map((h) => {
        if (typeof h === 'string') return '<th>' + formatRichText(h) + '</th>';
        const attrs = [
          h.colspan ? `colspan="${h.colspan}"` : '',
          h.rowspan ? `rowspan="${h.rowspan}"` : '',
          h.center ? 'class="center"' : '',
        ].filter(Boolean).join(' ');
        return `<th ${attrs}>${formatRichText(h.text)}</th>`;
      }).join('') + '</tr>' +
      (tbl.subheaders
        ? '<tr>' + tbl.subheaders.map((h) => {
            if (typeof h === 'string') return '<th>' + formatRichText(h) + '</th>';
            const attrs = [
              h.colspan ? `colspan="${h.colspan}"` : '',
              h.center ? 'class="center"' : '',
            ].filter(Boolean).join(' ');
            return `<th ${attrs}>${formatRichText(h.text)}</th>`;
          }).join('') + '</tr>'
        : '') +
      '</thead>'
    : '';

  const tbody = '<tbody>' + tbl.rows.map((row) => {
    if (row.group) {
      return `<tr class="grp"><td colspan="${row.colspan || 10}">${formatRichText(row.group)}</td></tr>`;
    }
    return '<tr>' + row.cells.map((cell, idx) => {
      if (typeof cell === 'string') {
        const cls = idx === 0 && tbl.firstColLabel !== false ? 'c' : tbl.ocsCells ? 'ocs-cell' : '';
        return `<td${cls ? ` class="${cls}"` : ''}>${formatRichText(cell)}</td>`;
      }
      const clsList = [];
      if (cell.label || (idx === 0 && tbl.firstColLabel !== false && !cell.ocs)) clsList.push('c');
      if (cell.ocs || (tbl.ocsCells && idx > 0 && !cell.plain)) clsList.push('ocs-cell');
      if (cell.center) clsList.push('center');
      const attrs = [
        clsList.length ? `class="${clsList.join(' ')}"` : '',
        cell.colspan ? `colspan="${cell.colspan}"` : '',
        cell.rowspan ? `rowspan="${cell.rowspan}"` : '',
      ].filter(Boolean).join(' ');
      return `<td ${attrs}>${formatRichText(cell.text)}</td>`;
    }).join('') + '</tr>';
  }).join('') + '</tbody>';

  return `<div class="tbl-wrap"><table class="pd"${tbl.chain ? ' data-chain="' + escapeHtml(tbl.chain) + '"' : ''}>${thead}${tbody}</table>${
    tbl.caption ? `<div class="tbl-cap">${formatRichText(tbl.caption)}</div>` : ''
  }</div>`;
}

export function renderOpenExercises(items) {
  if (!Array.isArray(items) || !items.length) return '';
  return `<div class="ex-list">` + items.map((item) => {
    const plainAns = stripMarkup(item.answer);
    return `
      <article class="ex-card">
        <p class="ex-q">${formatRichText(item.q)}</p>
        <details class="ex-ans">
          <summary>Показать ответ</summary>
          <div class="ex-ans-body">
            <p>${formatRichText(item.answer)}</p>
            ${item.note ? `<p class="muted">${formatRichText(item.note)}</p>` : ''}
            ${item.table ? renderTable(item.table) : ''}
            <div class="ex-ans-foot">
              <button type="button" class="ex-copy" data-copy-ans="${escapeHtml(plainAns)}">Скопировать ответ</button>
              <span class="ex-copy-status" role="status" aria-live="polite"></span>
            </div>
          </div>
        </details>
      </article>`;
  }).join('') + `</div>`;
}

function renderBlock(block, idx) {
  switch (block.type) {
    case 'heading':
      return `<div class="block-h">${formatRichText(block.text)}</div>`;
    case 'text':
      return `<p>${formatRichText(block.text)}</p>`;
    case 'source':
      return `<p class="refs">${formatRichText(block.text)}</p>`;
    case 'list':
      return (block.ordered ? '<ol>' : '<ul>') +
        block.items.map((it) => `<li>${formatRichText(it)}</li>`).join('') +
        (block.ordered ? '</ol>' : '</ul>');
    case 'note':
      return `<div class="note ${block.tone || ''}">${
        block.title ? `<b class="t">${formatRichText(block.title)}</b>` : ''
      }${formatRichText(block.text)}</div>`;
    case 'quote':
      return `<div class="quote"><div class="qt">${formatRichText(block.ocs)}</div>${
        block.meta ? `<div class="qtr">${formatRichText(block.meta)}</div>` : ''
      }</div>`;
    case 'cards': {
      const cols = block.cols === 3 ? 'grid-3' : 'grid-2';
      return `<div class="${cols}">` + block.items.map((it) => `
        <article class="card ${it.accent ? 'accent-' + it.accent : ''}">
          <div class="card-head">
            <h3>${formatRichText(it.title)}</h3>
            ${it.badge ? `<span class="badge">${formatRichText(it.badge)}</span>` : ''}
          </div>
          ${it.text ? `<p>${formatRichText(it.text)}</p>` : ''}
          ${it.examples ? `<div class="ex-line">${formatRichText(it.examples)}</div>` : ''}
          ${it.list ? '<ul>' + it.list.map((li) => `<li>${formatRichText(li)}</li>`).join('') + '</ul>' : ''}
        </article>`).join('') + '</div>';
    }
    case 'flow':
      return `<div class="flow">` + block.steps.map((s) => `
        <div class="flow-step"><b>${formatRichText(s.title)}</b>${formatRichText(s.text)}</div>
      `).join('') + '</div>';
    case 'suffixes':
      return `<div class="sfgrid">` + block.items.map((it) => `
        <div class="sfrow">
          <div class="s">${formatRichText(it.suffix)}</div>
          <div>
            ${it.note ? `<div class="m">${formatRichText(it.note)}</div>` : ''}
            <div class="x">${formatRichText(it.examples)}</div>
          </div>
        </div>
      `).join('') + '</div>';
    case 'numgrid':
      return `<div class="numgrid">` + block.items.map(([n, w]) => `
        <div class="numrow"><span class="n">${escapeHtml(n)}</span><span class="w">${formatRichText(w)}</span></div>
      `).join('') + '</div>';
    case 'table':
      return renderTable(block);
    case 'exercises':
      return renderOpenExercises(block.items);
    case 'crosslink':
      return `<div class="xref">
        <div class="xref-body">
          ${block.title ? `<b>${formatRichText(block.title)}</b>` : ''}
          ${formatRichText(block.text)}
        </div>
        <button type="button" class="btn xref-btn" data-nav-topic="${escapeHtml(block.topic || 'noun')}" data-nav-tab="${escapeHtml(block.tab || 'num')}" data-nav-target="${escapeHtml(block.target || '')}">${escapeHtml(block.buttonLabel || 'Перейти →')}</button>
      </div>`;
    case 'switcher': {
      const sid = block.id || ('sw-' + idx);
      const chips = block.views.map((v, i) =>
        `<button type="button" class="chip" data-sw="${sid}" data-idx="${i}" aria-pressed="${i === 0}">${formatRichText(v.label)}</button>`
      ).join('');
      const panels = block.views.map((v, i) =>
        `<div class="sw-pane" data-sw-pane="${sid}" data-idx="${i}"${i === 0 ? '' : ' hidden'}>${
          v.blocks.map((b, bi) => renderBlock(b, `${sid}-${i}-${bi}`)).join('')
        }</div>`
      ).join('');
      return `<div class="switcher"><div class="subchips" role="group" aria-label="${escapeHtml(block.ariaLabel || 'Выбор таблицы')}">${chips}</div>${panels}</div>`;
    }
    default:
      return '';
  }
}

function navigateToParentTopic(topic, tab, target) {
  const hashMap = {
    fon: 'fonetika',
    noun: 'sushchestvitelnoe',
    pron: 'mestoimenie',
    verb: 'glagol',
    adj: 'prilagatelnoe',
    num: 'chislitelnye',
    pam: 'pamyatniki',
    slov: 'slovnik',
  };
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'ssl-nav', topic, tab, target }, '*');
    return;
  }
  try {
    sessionStorage.setItem('ssl-pending-jump', JSON.stringify({ topic, tab, target }));
  } catch {}
  window.location.href = `./index.html#${hashMap[topic] || 'sushchestvitelnoe'}`;
}

import { mountChains } from './chains.js';

export function mountLecture(lecture) {
  document.title = lecture.title;

  const initial = lecture.initial || lecture.title[0];
  const restTitle = lecture.title.startsWith(initial) ? lecture.title.slice(initial.length) : lecture.title;

  document.body.innerHTML = `
    <header class="wrap masthead">
      <div class="eyebrow">${escapeHtml(lecture.eyebrow)}</div>
      <h1><span class="ini">${escapeHtml(initial)}</span>${escapeHtml(restTitle)}</h1>
      <p class="lede">${formatRichText(lecture.lede)}</p>
    </header>
    <nav class="tabs" aria-label="Разделы конспекта">
      <div class="wrap tabs-in" role="tablist" id="tabs">
        ${lecture.tabs.map((t, i) =>
          `<button type="button" class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-selected="${i === 0}" aria-controls="p-${t.id}">${escapeHtml(t.label)}</button>`
        ).join('')}
      </div>
    </nav>
    <main class="wrap" id="panels">
      ${lecture.tabs.map((t, i) => {
        if (t.id === 'drill') {
          const openHtml = Array.isArray(lecture.openExercises) && lecture.openExercises.length
            ? `<div class="block-h">Упражнения с открытым ответом</div>
               <p class="intro">Сформулируй ответ самостоятельно, затем открой эталон и сверь разбор. Формы в ключах можно выделять и копировать как текст.</p>
               ${renderOpenExercises(lecture.openExercises)}`
            : '';
          return `<section class="panel" id="p-drill" role="tabpanel" aria-labelledby="tab-drill"${i === 0 ? '' : ' hidden'}>
            <h2>Тренажёр по лекции</h2>
            <p class="intro">Вопросы по материалам лекции «${escapeHtml(lecture.title)}». Выбери раздел или проверь всю тему целиком.</p>
            <div class="drill-top" id="drill-top"></div>
            <div id="drill-stage"></div>
            ${openHtml}
          </section>`;
        }
        if (t.id === 'nb') {
          const bibHtml = Array.isArray(lecture.bibliography) && lecture.bibliography.length
            ? `<div class="bib"><h4>Источники</h4><ul>${lecture.bibliography.map((b) =>
                `<li>${formatRichText(b.text)}${b.url ? ` <a href="${escapeHtml(b.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(b.linkLabel || 'Электронная копия')}</a>` : ''}</li>`
              ).join('')}</ul></div>`
            : '';
          return `<section class="panel" id="p-nb" role="tabpanel" aria-labelledby="tab-nb"${i === 0 ? '' : ' hidden'}>
            <h2>В тетрадь</h2>
            <p class="intro">Краткий структурированный конспект всех положений лекции. Можно скопировать целиком.</p>
            <div class="copyrow">
              <button type="button" class="btn primary" id="nb-copy">Скопировать конспект</button>
              <span class="copied" id="nb-copied" role="status" aria-live="polite"></span>
            </div>
            <textarea class="fallback-ta" id="nb-fallback" hidden readonly aria-label="Текст конспекта"></textarea>
            <div class="nb" id="nb-body">
              ${lecture.notebook.map((sec) => `
                <h4>${formatRichText(sec.heading)}</h4>
                <ul>${sec.items.map((it) => `<li>${formatRichText(it)}</li>`).join('')}</ul>
              `).join('')}
              ${bibHtml}
            </div>
          </section>`;
        }
        return `<section class="panel" id="p-${t.id}" role="tabpanel" aria-labelledby="tab-${t.id}"${i === 0 ? '' : ' hidden'}>
          <h2>${formatRichText(t.heading || t.label)}</h2>
          ${t.intro ? `<p class="intro">${formatRichText(t.intro)}</p>` : ''}
          ${t.blocks.map((b, bi) => renderBlock(b, `${t.id}-${bi}`)).join('')}
        </section>`;
      }).join('')}
    </main>
  `;

  const linkExamples = mountChains();

  // Tab switching with persistence
  const storeKey = `ssl-morph-tab-${lecture.id}`;
  const tabBtns = [...document.querySelectorAll('#tabs .tab')];
  const panels = [...document.querySelectorAll('#panels > section')];

  function showTab(id) {
    if (!tabBtns.some((b) => b.dataset.tab === id)) id = lecture.tabs[0].id;
    tabBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
    panels.forEach((p) => { p.hidden = p.id !== 'p-' + id; });
    try { localStorage.setItem(storeKey, id); } catch {}
    window.scrollTo(0, 0);
  }

  document.getElementById('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (b) showTab(b.dataset.tab);
  });

  // Switcher chips, cross-topic navigation, and exercise copy buttons inside panels
  document.getElementById('panels').addEventListener('click', (e) => {
    const chip = e.target.closest('button[data-sw]');
    if (chip) {
      const sw = chip.dataset.sw;
      const idx = chip.dataset.idx;
      document.querySelectorAll(`button[data-sw="${sw}"]`).forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.idx === idx));
      });
      document.querySelectorAll(`.sw-pane[data-sw-pane="${sw}"]`).forEach((p) => {
        p.hidden = p.dataset.idx !== idx;
      });
      return;
    }

    const navBtn = e.target.closest('button[data-nav-topic]');
    if (navBtn) {
      navigateToParentTopic(
        navBtn.dataset.navTopic,
        navBtn.dataset.navTab || '',
        navBtn.dataset.navTarget || '',
      );
      return;
    }

    const copyAnsBtn = e.target.closest('button[data-copy-ans]');
    if (copyAnsBtn) {
      const txt = copyAnsBtn.dataset.copyAns || '';
      const statusEl = copyAnsBtn.nextElementSibling;
      const done = (msg) => {
        if (!statusEl) return;
        statusEl.textContent = msg;
        setTimeout(() => { statusEl.textContent = ''; }, 2500);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(txt).then(() => done('Ответ скопирован.'), () => done('Выдели текст ответа вручную.'));
      } else {
        done('Выдели текст ответа вручную.');
      }
    }
  });

  // Drill engine
  const categories = ['all', ...new Set(lecture.drill.map((q) => q.cat).filter(Boolean))];
  let activeCat = 'all';
  let queue = [];
  let pos = 0;
  let right = 0;
  let answeredCount = 0;
  let mistakes = [];
  let answeredCurrent = false;

  const drillTop = document.getElementById('drill-top');
  const drillStage = document.getElementById('drill-stage');

  function startDrill(cat = activeCat, customList = null) {
    activeCat = cat;
    const pool = customList || filterDrillQuestions(lecture.drill, cat);
    queue = shuffleList(pool);
    pos = 0;
    right = 0;
    answeredCount = 0;
    mistakes = [];
    answeredCurrent = false;
    renderDrillTop();
    renderDrillCard();
  }

  function renderDrillTop() {
    const chips = categories.map((c) => {
      const label = c === 'all' ? `Все (${lecture.drill.length})` : c;
      return `<button type="button" class="chip" data-dcat="${escapeHtml(c)}" aria-pressed="${c === activeCat}">${escapeHtml(label)}</button>`;
    }).join('');
    drillTop.innerHTML = chips + `<span class="score">Верно: ${right} из ${answeredCount}</span>`;
  }

  function renderDrillCard() {
    if (!queue.length) {
      drillStage.innerHTML = '<div class="task"><p>Нет вопросов в выбранной категории.</p></div>';
      return;
    }
    if (pos >= queue.length) {
      drillStage.innerHTML = `
        <div class="task">
          <div class="tag">Итог</div>
          <p class="tq">Результат: ${right} из ${queue.length}</p>
          <p class="muted">${mistakes.length ? `Вопросов для повторения: ${mistakes.length}.` : 'Все ответы верны!'}</p>
          <div class="next-row">
            ${mistakes.length ? '<button type="button" class="btn primary" id="d-retry-wrong">Повторить ошибки</button>' : ''}
            <button type="button" class="btn ${mistakes.length ? '' : 'primary'}" id="d-restart">Пройти заново</button>
          </div>
        </div>
      `;
      return;
    }

    const q = queue[pos];
    answeredCurrent = false;
    const indexedOpts = shuffleList(q.options.map((text, origIdx) => ({ text, origIdx })));

    drillStage.innerHTML = `
      <div class="task">
        <div class="tag">${escapeHtml(q.cat || 'Вопрос')} · ${pos + 1} / ${queue.length}</div>
        <p class="tq">${formatRichText(q.q)}</p>
        <div class="opts" id="d-opts">
          ${indexedOpts.map((o) =>
            `<button type="button" class="opt" data-oidx="${o.origIdx}">${formatRichText(o.text)}</button>`
          ).join('')}
        </div>
        <div class="fb" id="d-fb" hidden></div>
        <div class="next-row">
          <button type="button" class="btn primary" id="d-next" hidden>${pos + 1 === queue.length ? 'Итоги' : 'Дальше →'}</button>
        </div>
      </div>
    `;
  }

  drillTop.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-dcat]');
    if (b) startDrill(b.dataset.dcat);
  });

  drillStage.addEventListener('click', (e) => {
    const opt = e.target.closest('button.opt');
    if (opt && !answeredCurrent) {
      answeredCurrent = true;
      const q = queue[pos];
      const chosen = Number(opt.dataset.oidx);
      const res = gradeDrillChoice(q, chosen);
      answeredCount++;
      if (res.correct) right++;
      else mistakes.push(q);

      drillStage.querySelectorAll('button.opt').forEach((b) => {
        b.disabled = true;
        const idx = Number(b.dataset.oidx);
        if (idx === res.correctIndex) b.classList.add('right');
        else if (idx === chosen) b.classList.add('wrong');
      });

      const fb = document.getElementById('d-fb');
      fb.innerHTML = `<b class="${res.correct ? 'ok' : 'no'}">${res.correct ? 'Верно.' : 'Неверно.'}</b> ${formatRichText(res.explanation)}`;
      linkExamples(fb);
      fb.hidden = false;
      document.getElementById('d-next').hidden = false;
      renderDrillTop();
      return;
    }
    if (e.target.id === 'd-next') {
      pos++;
      renderDrillCard();
      return;
    }
    if (e.target.id === 'd-restart') {
      startDrill(activeCat);
      return;
    }
    if (e.target.id === 'd-retry-wrong') {
      startDrill(activeCat, mistakes);
      return;
    }
  });

  // Notebook copy
  const copyBtn = document.getElementById('nb-copy');
  const copiedEl = document.getElementById('nb-copied');
  const fallbackTa = document.getElementById('nb-fallback');
  copyBtn.addEventListener('click', () => {
    const txt = buildNotebookPlainText(lecture);
    const showFallback = () => {
      fallbackTa.hidden = false;
      fallbackTa.value = txt;
      fallbackTa.focus();
      fallbackTa.select();
      copiedEl.textContent = 'Текст выделен — скопируй вручную.';
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        copiedEl.textContent = 'Скопировано в буфер обмена.';
        setTimeout(() => { copiedEl.textContent = ''; }, 3000);
      }, showFallback);
    } else {
      showFallback();
    }
  });

  startDrill('all');
  let initialTab = lecture.tabs[0].id;
  try {
    const stored = localStorage.getItem(storeKey);
    if (stored && lecture.tabs.some((t) => t.id === stored)) initialTab = stored;
  } catch {}
  showTab(initialTab);
}

