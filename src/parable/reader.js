import { lines, analyses, comparisons, datives } from './text.js';
import { originsFor } from './vowels.js';

function renderOrigins(word) {
  const items = originsFor(word);
  if (!items.length) return '';
  return `<section class="dv-origins">
    <h4>Происхождение гласных</h4>
    ${items.map(({letter, part, type, chain, note}, index) => `
      <div class="dv-origin">
        <div>${items.length > 1 ? (index + 1) + '. ' : ''}<span lang="cu">${letter}</span> · ${part}</div>
        <strong>${type}</strong>
        <div class="dv-source">${chain}</div>
        <p>${note}</p>
      </div>`).join('')}
    ${items.some(i => i.letter !== 'ѣ') ? '<small>Юсы восходят к сочетаниям гласного с *m или *n. Йотация в ѩ и ѭ не объясняет происхождение носового.</small>' : ''}
  </section>`;
}


const words = lines.flatMap(line => line.words);
const byId = new Map(words.map(word => [word.id, word]));
const dativeById = new Map(datives.flatMap(group => group.ids.map(id => [id, group])));
const bracket = symbol => `<span class="dv-bracket" aria-hidden="true">${symbol}</span>`;
const marked = words.filter(word => word.focus);
export function mountParable(document) {
  const panel = document.getElementById('p-devy');
  const number = word => word.id.split('.')[0];
  const source = word => {
    const group = dativeById.get(word.id);
    const left = group?.ids[0] === word.id ? bracket('[') : '';
    const right = group?.ids.at(-1) === word.id ? bracket(']') : '';
    return `<span class="dv-token">${left}<button lang="cu" data-word="${word.id}" class="dv-word${word.focus ? ' dv-mark' : ''}" aria-haspopup="dialog">${word.form}</button>${right}${word.punct || ''}${word.stop ? '<i aria-hidden="true"></i>' : ''}</span>`;
  };

  panel.innerHTML = `
    <header>
      <div class="eyebrow">Остромирово Евангелие · Мф. 25, 1–13</div>
      <h2>О десяти девах</h2>
      <p class="panel-intro">Нажми на слово, чтобы увидеть цепочку и перевод. Синим подчёркнуты слова из пометок, чертой отмечены границы предложений. В квадратных скобках — дательный самостоятельный.</p>
      <div class="dv-toolbar ui">
        <button id="dv-repeat" class="btn primary">По пометкам · ${marked.length}</button>
        <label><input type="checkbox" id="dv-translation" checked> Перевод</label>
      </div>
      <details class="ui dv-help"><summary>Как читать разбор</summary>
        <p>Звёздочка перед словом отмечает реконструкцию, а перед типом склонения — древнюю основу. Стрелки показывают шаги разбора, знак ∥ разделяет сопоставляемые формы. Сокращение под титлом относится к письму. Для слов без звуковой перемены показано чтение.</p>
        <p>Ять ѣ может восходить к долгому монофтонгу *ē или к дифтонгу *ai, *oi. Для выбора проверь корень или окончание. Юсы ѧ, ѫ и их йотированные варианты ѩ, ѭ отражают результат слияния гласного с *m или *n перед согласным или на конце слова.</p>
        <p>Напряжённость и сила позиции — разные признаки. Перед *j напрягались ъ и ь, после *j — ь. На письме им могут соответствовать ы и и. Конечный редуцированный слаб, перед слогом со слабым редуцированным позиция сильная. Сравни боуи и чловѣчьскыи.</p>
        <p>В юсах ѧ и ѫ переданы исторические носовые *ę и *ǫ. Это история форм. В восточнославянском произношении XI века носовые уже утратились. Оу читается как один [у].</p>
        <p>Римская цифра — класс глагола. Падежи обозначены первой буквой, Зв — звательная форма. В тренировке сначала назови изменение сам, затем открой объяснение.</p>
      </details>
    </header>
    <div id="dv-lines">${lines.map(({translation, words}, i) => `
      <div class="dv-line">
        <span class="dv-no ui">${String(i + 1).padStart(2, '0')}</span>
        <div><div class="dv-original">${words.map(source).join(' ')}</div>
        <p class="dv-ru ui">${translation}</p></div>
      </div>`).join('')}
    </div>
    <footer class="ui">Текст по пособию «Лингвистический анализ древнего текста» (РГПУ им. А. И. Герцена, 2006), с. 29. Вопросы для разбора — с. 30–38. Нумерация и границы предложений по рабочему листу. Перевод и пояснения учебные.
      <br>Для сопоставления — М. Фасмер, «Этимологический словарь русского языка», статьи «притча», «мудить», «брак», «дремать», «невеста», «паче».</footer>
    <dialog id="dv-card" class="ui" aria-labelledby="dv-title">
      <div class="dv-top"><span id="dv-counter"></span><button type="button" autofocus aria-label="Закрыть" id="dv-close">×</button></div>
      <div id="dv-content" aria-live="polite"></div>
      <div class="dv-bottom"><button class="btn" id="dv-prev">← Назад</button><button id="dv-next" class="btn primary">Дальше →</button></div>
    </dialog>`;

  const find = selector => panel.querySelector(selector);
  const dialog = find('dialog');
  const content = find('#dv-content');
  const prev = find('#dv-prev');
  const next = find('#dv-next');
  let list, index, active, returnTo;
  function openCard(word, review = false) {
    list = review ? marked : words;
    index = list.indexOf(word);
    returnTo = null;
    draw(word);
    if (!dialog.open) dialog.showModal();
  }
  function draw(word, comparing = false) {
    const review = list === marked;
    const group = dativeById.get(word.id);
    const [topic, chain, explanation] = analyses[word.ref];
    const related = new Set();
    for (const group of comparisons) {
      if (group.includes(word.ref)) {
        for (const id of group) if (id !== word.ref) related.add(id);
      }
    }
    const links = [...related].map(id => {
      const other = byId.get(id);
      return `<button class="btn" data-compare="${id}"><span lang="cu">${other.form}</span> · ${number(other)}</button>`;
    }).join('');
    active?.classList.remove('dv-current');
    active = find(`[data-word="${word.id}"]`);
    active.classList.add('dv-current');
    find('#dv-counter').textContent = `Строка ${number(word)} · ${comparing ? 'Сравнение' : (review ? 'По пометкам' : 'Слово') + ' ' + (index+1) + ' из ' + list.length}`;
    const hidden = review && !comparing;
    content.innerHTML = `
      <h3 id="dv-title" lang="cu">${word.form}</h3>
      <div class="dv-meaning">${word.meaning}</div>
      ${hidden ? '<button id="dv-reveal" class="btn primary">Показать цепочку</button>' : ''}
      <div id="dv-answer" ${hidden ? 'hidden' : ''}>
        <h4>${topic}</h4>
        <div class="dv-chain">${chain.split(' → ').map(step => `<span>${step}</span>`).join('<b>→</b>')}</div>
        <p>${explanation}</p>
        ${renderOrigins(word)}
        ${group ? `<section class="dv-syntax">
          <h4>Дательный самостоятельный</h4>
          <div lang="cu">[${group.ids.map(id => byId.get(id).form).join(' ')}]</div>
          <strong>${group.sense}</strong>
          <p>${group.syntax}</p>
        </section>` : ''}
        <div class="dv-grammar"><strong>${word.lemma.replace(/ (?:\*\S+|I{1,3}|IV|V)$/, '')}</strong> · ${word.parse}<p>${word.note}</p></div>
        ${comparing ? `<button id="dv-back" class="btn">Вернуться к «${returnTo.form}»</button>` : links ? `<h4>Сравни в тексте</h4><div class="dv-compare">${links}</div>` : ''}
      </div>`;
    prev.disabled = index === 0;
    next.textContent = index === list.length - 1 ? 'Завершить' : 'Дальше →';
    content.scrollTop = 0;
  }
  panel.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const {word, compare} = button.dataset;
    if (word) openCard(byId.get(word));
    if (compare) {
      returnTo = list[index];
      draw(byId.get(compare), true);
      find('#dv-close').focus();
    }
    if (button.id === 'dv-back') {
      draw(returnTo);
      if (list === marked) reveal();
      find('#dv-close').focus();
    }
    if (button.id === 'dv-reveal') reveal();
  });
  function reveal() {
    find('#dv-answer').hidden = false;
    find('#dv-reveal').hidden = true;
    next.focus({ preventScroll:true });
  }
  find('#dv-translation').onchange = e => find('#dv-lines').classList.toggle('dv-no-ru', !e.target.checked);
  find('#dv-repeat').onclick = () => openCard(marked[0], true);
  find('#dv-close').onclick = () => dialog.close();
  prev.onclick = () => { if (index > 0) draw(list[--index]); };
  next.onclick = () => index + 1 < list.length ? draw(list[++index]) : dialog.close();
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') prev.click();
    if (e.key === 'ArrowRight') next.click();
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.onclose = () => active?.classList.remove('dv-current');
}
