import {cards,groups,rules,matches,contrasts} from './paradigms.js';
import {shuffle} from './logic.js';

const key='ssl-morph-1';
const byId=new Map(cards.map(c=>[c.id,c]));
const labels={verb:'Глаголы',noun:'Существительные',all:'Вперемешку'};
const modes={pair:'По двум формам',write:'По памяти',text:'Из притчи',trap:'Ловушки'};
const button=(id,label,cl='')=>`<button type="button" data-m="${id}" class="btn ${cl}">${label}</button>`;
const word=x=>`<span class="ms-word" lang="cu">${x}</span>`;
const choice=(group,options,active)=>`<div class="ms-row">${Object.entries(options).map(([id,l])=>`<button type="button" class="btn sm" data-m="${group}:${id}" aria-pressed="${id===active}">${l}</button>`).join('')}</div>`;
const nounTypes=groups.slice(5);
const guide=verb=>`<details><summary>${verb?'Класс глагола':'Тип склонения'} · как определить</summary>
<p>${verb?'Скажи инфинитив и форму «ты». Сначала проверь пятёрку особых глаголов, затем выдели элемент перед -ши. Если видишь -еши, сравни ещё форму «я».':'Восстанови именительный единственного числа и род. Поставь слово в родительный единственного и посмотри, что появилось перед окончанием. Проверь по другим падежам, если формы смешиваются.'}</p>
<p class="ms-call">${verb?'Произнеси ритмично «е, не, йе, и, без темы». Затем воспроизведи ряд без подсказки — несеши, станеши, знаѥши, молиши, даси.':'Запоминай тройками. Конь, гость, дьнь → конꙗ, гости, дьне. Сначала назови вторую форму, потом тип. У *ŭ и *ū запоминай долготу.'}</p>
${(verb?groups.slice(0,5):nounTypes).map(k=>`<div class="ms-rule"><strong>${k} · ${rules[k][0]}</strong> ${word(rules[k][1])}<p>${rules[k][2]}</p>
<details class="ms-examples"><summary>Повторить слова этой группы</summary>
${cards.filter(c=>c.type===k).map(c=>`<details><summary>${word(c.id)} · ${c.gloss}</summary><b>${word(c.form)}</b><p>${c.note}</p></details>`).join('')}</details></div>`).join('')}
${verb?'':'<p>Шесть типов курса — *ā (включая *jā), *ŏ (включая *jŏ), *ŭ, *ĭ, согласные (*n, *r, *s, *nt) и *ū. В заданиях называй точный вариант.</p>'}</details>`;
const sources=`<details><summary>Как различаются учебники</summary>
<p><b>Т. А. Иванова, «Старославянский язык» (1998), § 44, 80–81.</b> Одна падежная форма часто скрывает древнюю основу. Сравни несколько форм. Для глагола сопоставь две основы. В таблице на с. 155 проверь глаголы на -ати, которые расходятся по классам.</p>
<p><b>А. М. Камчатнов, «Старославянский язык» (2009), с. 77–81, § 51.</b> Порядок склонений отличается от лекции. Называй саму основу. Тематический элемент может быть скрыт фонетическим изменением, как в *pis-je- → пише-.</p>
<p><b>М. Л. Ремнёва, «Старославянский язык» (2004), § 110–114, с. 239–241.</b> Важно различать корневое н в кльнеши и расширение -не- в станеши. В § 112 принадлежность домъ к *ŭ оговорена как предположительная, поэтому спорное слово не оценивается.</p>
<p><b>По какой схеме отвечать?</b> В § 80 Иванова выделяет четыре нетематических глагола. В лекции 8 (слайды 3–5), у Камчатнова и Ремнёвой их пять вместе с имѣти. Используем схему лекции. Ремнёва особо отмечает 1-е лицо имамь.</p>
<p>Имена сверены с лекцией 6, слайды 6–18. Формы притчи приведены в учебной записи по пособию Хрымовой и Приемышевой, с. 29. В упражнениях дан основной образец склонения. В памятниках возможны варианты.</p>
<p>Приёмы запоминания и расписание повторений составлены для тренажёра.</p></details>`;

export function mountMorph(root){
 let state={topic:'verb',mode:'pair',history:{},run:null},disk=true;
 try{const data=JSON.parse(localStorage.getItem(key));if(data?.history) state=data;}catch{disk=false;}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{disk=false;}};
 const pool=()=>state.mode==='trap'?contrasts.map((_,i)=>'trap:'+i):
 cards.filter(c=>(state.topic==='all'||c.verb===(state.topic==='verb'))&&(state.mode!=='text'||c.text)).map(c=>state.mode+':'+c.id);
 const due=()=>Object.keys(state.history).filter(id=>state.history[id].due<=Date.now());
 const missed=()=>Object.keys(state.history).filter(id=>state.history[id].wrong);
 function render(html){
  root.innerHTML=`<div class="ms-wrap">${disk?'':'<p role="alert">Хранилище недоступно. Результаты сохранятся только до закрытия страницы.</p>'}${html}</div>`;
 }
 function home(){
  const list=pool(),r=state.run,history=Object.values(state.history);
  const desc={pair:'Сравни две формы, назови класс или основу и проверь ход рассуждения.',write:'Впиши форму «ты» или родительный единственного числа. Затем определи класс или склонение.',text:'Восстанови по форме из «Десяти дев» инфинитив или именительный единственного числа. Затем определи класс или склонение.',trap:'Сравни похожие слова и выбери верное объяснение. Обе темы вместе.'};
  render(`<section class="panel"><div class="eyebrow">Морфология · ${cards.length} слов</div><h2>Классы глаголов и склонение имён</h2>
  ${r?`<div class="ms-call">Сохранено занятие · ${r.pos+1} из ${r.ids.length}<div class="ms-row">${button('resume','Продолжить','primary')}${button('end','Завершить','sm')}</div></div>`:''}
  ${choice('mode',modes,state.mode)}
  ${state.mode==='trap'?'':choice('topic',labels,state.topic)}
  <p class="hint">${desc[state.mode]} В наборе — ${list.length}.</p>
  <div class="ms-row">${button('start','Начать · '+Math.min(8,list.length),'primary')}${list.length>8?button('full','Весь набор · '+list.length):''}</div>
  ${r?'<div id="ms-replace"></div>':''}</section>
  <section class="panel"><h3>Как запомнить</h3><p class="hint">Разбери пары, закрой вторую форму и запиши её по памяти. Проверь себя на похожих словах. Открой группу и назови вторую форму до нажатия на слово. Ошибки повтори сразу и на следующий день.</p>
  ${guide(true)}${guide(false)}${sources}</section>
  <section class="panel"><h3>Повторение</h3><p class="hint">Верно с последней попытки без подсказки · ${history.filter(h=>!h.wrong).length} из ${history.length} начатых заданий. Интервалы после верных ответов — 1, 3, 7 и 14 дней. Ошибки доступны сразу.</p>
  <div class="ms-row">${button('wrong','Ошибки · '+missed().length)}${button('due','Пора повторить · '+due().length)}</div><p class="hint" role="status" id="ms-note"></p></section>`);
 }
 let pending;
 function start(ids){
  if(!ids.length){root.querySelector('#ms-note').textContent='Пока список пуст. Начни занятие выше.';return;}
  if(state.run){pending=ids; root.querySelector('#ms-replace').innerHTML='<p>Заменить текущее занятие? Проверенные ответы сохранятся.</p>'+button('replace','Заменить')+button('cancel','Отмена');return;}
  state.run={ids,pos:0,errors:[],stage:'ask',used:false};save();task();
 }
 function current(){
  const r=state.run,id=r.ids[r.pos], [mode,token]=id.split(':');
  return {r,id,mode,c:byId.get(token),q:mode==='trap'?contrasts[Number(token)]:null};
 }
 function answer(ok,selection){
  const {r,id}=current();
  if(r.stage==='result')return;
  r.choice=selection;r.stage='result';
  const correct=ok&&!r.used;
  r.ok=ok;
  const level=correct?Math.min((state.history[id]?.level||0)+1,4):0;
  state.history[id]={wrong:!correct,level,due:Date.now()+[0,1,3,7,14][level]*86400000};
  if(!correct)r.errors.push(id);
  save();task();
 }
 function task(){
  const {r,mode,c,q}=current(),base=mode==='text',end=r.stage==='result';
  const prompt=base?(c.verb?'Напиши инфинитив':'Напиши И. ед.'):(c?.verb?'Напиши 2-е лицо единственного числа настоящего времени':'Напиши родительный единственного числа');
  let html=`<section class="panel"><div class="ms-top"><b>${modes[mode]} · ${r.pos+1} / ${r.ids.length}</b>${button('pause','Пауза','sm')}</div>
  <progress aria-label="Прогресс" value="${r.pos+Number(end)}" max="${r.ids.length}"></progress>`;
  if(q){
   html+=`<div class="ms-pair">${word(q[0])}</div><h3>${q[1]}</h3>`;
   if(!end)html+='<div class="ms-grid ms-trap">'+shuffle([2,3]).map(i=>button('why:'+i,q[i])).join('')+'</div>';
  }else{
   const pair=c.id+' → '+c.form;
   html+=`<div class="eyebrow">${c.verb?'Глагол':'Существительное'}</div><div class="ms-pair">${word(base?c.text[0]:mode==='pair'?pair:c.id)}</div>
   <p class="hint">${base?c.text[1]:c.gloss+(mode==='pair'?(c.verb?' · инфинитив → ты':' · И. ед. → Р. ед.'):'')}</p>`;
   if(r.stage==='ask'&&mode!=='pair'){
    html+=`<form><label for="ms-input">${prompt}</label><input id="ms-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="42">
    <div class="ms-row ms-keys">${[...'ѣѧѫѩѭѥꙗъь'].map(l=>button('key:'+l,l,'sm')).join('')}</div>
    <p class="hint">Можно вводить у вместо оу, я вместо ꙗ, е вместо ѥ. Различай ѣ и е, ѧ и ѫ.</p>
    <button type="submit" class="btn primary">Проверить форму</button> ${button('show','Показать форму','ghost')}</form>`;
   }else if(!end){
    if(mode!=='pair')html+=`<div class="ms-call">${r.used?'Для повторения':'Верно'} · ${word(pair)}<div id="ms-typed"></div></div>`;
    html+=`<h3>${c.verb?'Какой класс?':'Какая историческая основа?'}</h3>
    <div class="ms-grid">${(c.verb?groups.slice(0,5):nounTypes).map(k=>button('type:'+k,k)).join('')}</div>
    <p class="hint">${c.verb?'Учитывай скрытый j и особые формы.':'ŏ, ĭ, ŭ — краткие. ā, ū — долгие. Для мягких вариантов укажи j.'}</p>`;
   }
  }
  if(!end)html+=button('skip','Открыть разбор','sm ghost');
  else{
   const verdict=!r.ok?(r.choice?'Разберём ошибку':'Разбор'):r.used?'Тип определён верно. Форму повторим.':'Верно';
   const selected=q?q[r.choice]:r.choice;
   html+=`<div class="ms-call" role="status"><strong>${verdict}</strong>${selected?'<div>Твой выбор — '+selected+'</div>':''}<div id="ms-typed"></div>
   ${q?`<b>${q[2]}</b><p>${q[4]}</p>`:`<p>${word(c.id+' → '+c.form)} · ${c.gloss}</p><b>${c.verb?c.type+' класс':'Основа '+c.type} · ${rules[c.type][0]}</b><p>${c.note}</p><small>Образец</small><br>${word(rules[c.type][1])}${!r.ok && rules[r.choice]?'<p>Твой вариант '+r.choice+' можно узнать по другой паре — '+word(rules[r.choice][1])+'.</p>':''}`}</div>
   ${button('next',r.pos+1===r.ids.length?'Итоги':'Дальше','primary wide')}`;
  }
  render(html+'</section>');
  const typed=root.querySelector('#ms-typed');
  if(typed&&r.typed)typed.textContent='Твоя форма — '+r.typed;
  window.scrollTo(0,Math.max(0,document.querySelector('.masthead').offsetHeight));
 }
 function second(s){
  const {r,c,mode}=current();
  r.typed=s;r.used=!matches(c,s,mode==='text');r.stage='class';save();task();
 }
 root.addEventListener('submit',e=>{e.preventDefault();const s=root.querySelector('input').value.trim();if(s)second(s);});
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;
  const [act,v]=b.dataset.m.split(':'),r=state.run;
  if(act==='key'){const input=root.querySelector('input');input.setRangeText(v,input.selectionStart,input.selectionEnd,'end');input.focus();return;}
  if(act==='mode'||act==='topic'){state[act]=v;save();home();return;}
  if(act==='resume')return task();
  if(act==='pause'||act==='cancel'||act==='home'){home();window.scrollTo(0,Math.max(0,document.querySelector('.masthead').offsetHeight));return;}
  if(act==='end'||act==='replace'){state.run=null;save();if(act==='replace')return start(pending);home();return;}
  if(act==='start'||act==='full'){
   const ordered=shuffle(pool()).sort((a,b)=>(state.history[a]?.due||0)-(state.history[b]?.due||0));
   return start(act==='full'?ordered:ordered.slice(0,8));
  }
  if(act==='wrong'||act==='due')return start(shuffle(act==='wrong'?missed():due()));
  if(act==='again')return start(shuffle(pending));
  if(act==='show')return second('');
  if(act==='skip')return answer(false,'');
  if(act==='type')return answer(current().c.type===v,v);
  if(act==='why')return answer(v==='2',v);
  if(act==='next'){
   if(++r.pos===r.ids.length){
    pending=r.errors;state.run=null;save();
    render(`<section class="panel"><div class="eyebrow">Итоги</div><h2>Самостоятельно · ${r.ids.length-pending.length} из ${r.ids.length}</h2>
    ${pending.length?'<p>Повтори эти задания без подсказки.</p>'+pending.map(id=>{const [m,k]=id.split(':');const c=byId.get(k);return '<p>'+word(c?c.id+' → '+c.form:contrasts[k][0])+' · '+(c?c.type:contrasts[k][2])+'</p>';}).join('')+button('again','Повторить ошибки','primary'):'<p>Все ответы верны. Следующее повторение появится в разделе «Пора повторить».</p>'}
    ${button('home','К темам')}</section>`);window.scrollTo(0,Math.max(0,document.querySelector('.masthead').offsetHeight));return;
   }
   Object.assign(r,{stage:'ask',typed:'',used:false,choice:''});save();task();
  }
 });
 home();
}
