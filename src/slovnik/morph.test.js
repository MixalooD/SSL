import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cards,groups,matches,contrasts} from './paradigms.js';

test('all verb classes and nominal stem variants have recall exercises',()=>{
 assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.deepEqual(new Set(cards.map(c=>c.type)),new Set(groups));
 for(const c of cards){
   assert.ok(c.note && c.gloss && c.form);
   assert.ok(matches(c,c.form.toUpperCase(),false));
   assert.ok(matches(c,c.id,true));
   assert.ok(!matches(c,'',false));
   if(c.text)assert.ok(c.text.length===2 && c.text.every(Boolean));
 }
 assert.ok(contrasts.every(q=>q.length===5 && q[2]!==q[3]));
});
test('course distinctions and Cyrillic keyboard variants',()=>{
 const get=id=>cards.find(c=>c.id===id);
 assert.equal(get('имѣти').type,'V');
 assert.equal(get('клѧти').type,'I');
 assert.equal(get('писати').type,'III');
 assert.deepEqual(['конь','гость','дьнь'].map(x=>get(x).type),['*jŏ','*ĭ','*n']);
 assert.ok(matches(get('сынъ'),'сыну',false));
 assert.ok(matches(get('землꙗ'),'земля',true));
 assert.ok(matches(get('знати'),'знаеши',false));
 assert.ok(!matches(get('дѣва'),'дева',true));
 assert.ok(!matches(get('имѧ'),'имѫ',true));
});
