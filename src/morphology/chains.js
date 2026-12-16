import { tableForm, nounForm, derivative, examples, numeral } from './forms.js';

const token = /[\p{Script=Cyrillic}]+(?:[-’][\p{Script=Cyrillic}]+)*/gu;
const normalize = (w) => w.replaceAll('-', '').toLowerCase();
function node(tag, name, text) {
  const el = document.createElement(tag);
  el.className = name;
  if (text) el.textContent = text;
  return el;
}

function reader() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./chains.css', import.meta.url).href;
  document.head.append(link);
  const tip = node('p', 'word-tip', 'Нажми на слово с пунктиром, чтобы увидеть цепочку и объяснение.');
  document.querySelector('.lede')?.after(tip);
  const dialog = node('dialog', 'word-dialog');
  dialog.setAttribute('aria-labelledby', 'word-heading');
  const top = node('div', 'word-top');
  const heading = node('h2', 'word-heading');
  heading.id = 'word-heading';
  const close = node('button', 'word-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Закрыть разбор');
  close.autofocus = true;
  close.onclick = () => dialog.close();
  top.append(heading, close);
  const body = node('div', 'word-body');
  dialog.append(top, body);
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  });
  document.body.append(dialog);

  const entries = new WeakMap();
  const byWord = new Map();
  const glossary = examples();
  function remember(w, data) {
    if (!data) return;
    const key = normalize(w);
    const list = byWord.get(key) || [];
    if (!list.some((x) => x.title === data.title && x.steps.join() === data.steps.join())) list.push(data);
    byWord.set(key, list);
  }
  function button(w, items, children) {
    const b = node('button', 'word-trigger', children ? '' : w);
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-label', 'Разбор слова ' + w);
    if (children) b.append(...children);
    entries.set(b, items);
    return b;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.word-trigger');
    if (!b || !entries.has(b)) return;
    heading.textContent = b.textContent;
    body.replaceChildren();
    const items = entries.get(b);
    if (items.length > 1) body.append(node('p', 'word-other', 'Варианты разбора в таблицах раздела'));
    for (const { title, steps, note, translation } of items) {
      const section = node('section', 'word-reading');
      if (translation) section.append(node('p', 'word-translation', translation));
      const path = node('div', 'word-path');
      for (const s of steps) {
        const step = node('span', 'word-step', s);
        if (path.childNodes.length) step.prepend(node('span', 'word-arrow', '→'));
        path.append(step);
      }
      section.append(node('h3', 'word-label', title), path, node('p', 'word-note', note));
      body.append(section);
    }
    dialog.showModal();
    body.scrollTop = 0;
  });
  function mark(el, lookup) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) {
      if (
        !walker.currentNode.parentElement.closest('button,a,summary,.ex-q,textarea,script,style,.word-dialog')
      )
        texts.push(walker.currentNode);
    }
    let index = 0;
    for (const t of texts) {
      const str = t.data,
        out = document.createDocumentFragment();
      let end = 0;
      for (const hit of str.matchAll(token)) {
        const w = hit[0],
          i = hit.index;
        if (str[i - 1] === '-' || str[i + w.length] === '-') continue;
        const items = lookup(normalize(w), index++);
        if (!items?.length) continue;
        out.append(str.slice(end, i), button(w, items));
        end = i + w.length;
      }
      if (end) {
        out.append(str.slice(end));
        t.replaceWith(out);
      }
    }
  }
  function inline(root) {
    root.querySelectorAll('.ocs,.quote .qt').forEach((el) => {
      if (el.closest('.legend,#pftbl,table[data-chain] tbody tr:not(.grp) td:not(:first-child)')) return;
      mark(el, (w, index) => {
        if (w === 'овъ' && el.textContent.includes('…'))
          return [{ ...glossary.get(w), translation: index === 1 ? 'другой' : 'один' }];
        if (['онъ', 'она', 'оно'].includes(w) && el.parentElement.textContent.includes('3 лица'))
          return [{ ...glossary.get(w), translation: w === 'онъ' ? 'он' : w }];
        if (
          el.closest('#p-ranks') &&
          ['ты', 'вы', 'ва', 'мы', 'вѣ', 'азъ', 'и', 'ѥ', 'ꙗ'].includes(w) &&
          byWord.has(w)
        ) {
          const item = byWord.get(w).find((x) => x.title.includes('И. ·'));
          if (item) return [item];
        }
        if (w.length === 1) {
          if (w === 'и' && el.textContent.includes('посъла и'))
            return byWord
              .get('и')
              ?.filter((x) => x.title.includes('В. · Единственное') && x.title.includes('м. р.'));
          if (!['и', 'ѥ', 'ꙗ', 'ѩ', 'ѭ'].includes(w) || el.textContent.includes(' и ')) return;
        }
        if (w === 'тъ' && el.textContent.includes('тъ бо'))
          return [{ ...byWord.get(w)[0], translation: 'он (здесь — «ибо он любит вас»)' }];
        if (['тъ', 'та', 'то'].includes(w) && el.closest('#p-ranks') && byWord.has(w)) {
          const item = byWord.get(w)[0];
          return [
            {
              ...item,
              translation: w === 'тъ' ? 'тот, этот (уже упомянутый)' : item.translation,
              note: 'Указывает на уже известный предмет без подчёркивания расстояния. Сравни сь — «этот, рядом» и онъ — «вон тот».',
            },
          ];
        }
        if (w === 'же' || w === 'на') return;
        if (w === 'си' && el.textContent.includes('ми, ти')) return byWord.get(w);
        if (w === 'соуше' && !el.textContent.includes('хоужде') && byWord.has(w)) return byWord.get(w);
        if (['бѫдетъ', 'чьто', 'ми', 'намъ', 'земле'].includes(w) && byWord.has(w)) return byWord.get(w);
        const entry = glossary.get(w);
        return entry ? [entry] : byWord.get(w);
      });
    });
  }
  return { button, remember, mark, inline };
}

export function mountChains() {
  const { mark, button, remember, inline } = reader();
  document.querySelectorAll('table[data-chain]').forEach((table) => {
    let group = '';
    for (const tr of table.tBodies[0].rows) {
      if (tr.classList.contains('grp')) {
        group = tr.textContent.trim();
        continue;
      }
      let col = 0;
      const row = tr.cells[0].textContent.trim();
      for (const cell of [...tr.cells].slice(1)) {
        if (
          cell.classList.contains('ocs-cell') ||
          cell.querySelector('.ocs') ||
          table.dataset.chain === 'tens'
        ) {
          mark(cell, (w, index) => {
            const data = tableForm(table.dataset.chain, w, { col, span: cell.colSpan, group, row, index });
            remember(w, data);
            return data ? [data] : null;
          });
        }
        col += cell.colSpan;
      }
    }
  });
  document.querySelectorAll('.numrow').forEach((row) => {
    const n = row.querySelector('.n').textContent;
    row.querySelectorAll('.w .ocs').forEach((el) => {
      const list = el.textContent.split(/([,;]\s*)/);
      el.replaceChildren(
        ...list.map((w, i) => {
          if (i % 2 || !w) return w;
          const item = numeral(n, w);
          if (!w.includes(' ')) remember(w, item);
          return button(w, [item]);
        }),
      );
    });
  });
  inline(document);
  return inline;
}

// The noun lecture replaces its paradigm whenever the declension changes.
export function mountNouns(types, groups) {
  const { button, remember, inline } = reader();
  const nouns = new Map();
  const cases = {
    sg: ['И.', 'Р.', 'Д.', 'В.', 'Т.', 'М.', 'Зв.'],
    pl: ['И.', 'Р.', 'Д.', 'В.', 'Т.', 'М.'],
    du: ['И.-В.', 'Р.-М.', 'Д.-Т.'],
  };
  const names = { sg: 'Единственное', pl: 'Множественное', du: 'Двойственное' };
  for (const t of types)
    for (const tb of t.tables)
      for (const num of Object.keys(names)) {
        tb[num]?.forEach((row, i) =>
          row.forEach((value, k) => {
            for (const w of value.match(token) || []) {
              const coord = cases[num][i] + ' · ' + names[num] + ' число';
              const data = nounForm(w, tb.cols[k], t.key, coord);
              if (data) {
                nouns.set(w + coord, data);
                remember(w, data);
              }
            }
          }),
        );
      }
  const derivations = new Map();
  for (const g of groups)
    for (const [, note, words] of g.rows)
      for (const item of words) {
        const data = derivative(item, g.h, note);
        const w = item[0] + item[1];
        derivations.set(w, data);
        remember(w, data);
      }
  function replace(el, data) {
    if (data) el.replaceWith(button(el.textContent, [data], [...el.childNodes]));
  }
  document.querySelectorAll('[data-derived]').forEach((el) => replace(el, derivations.get(el.textContent)));
  const para = document.getElementById('para');
  function bind() {
    for (const table of para.querySelectorAll('table.pd')) {
      let number = '';
      for (const tr of table.rows) {
        if (tr.classList.contains('grp')) number = tr.textContent.trim();
        tr.querySelectorAll('[data-noun]').forEach((el) => {
          replace(el, nouns.get(el.textContent + tr.dataset.case + ' · ' + number + ' число'));
        });
      }
    }
    inline(para);
  }
  bind();
  inline(document);
  new MutationObserver(bind).observe(para, { childList: true });
}
