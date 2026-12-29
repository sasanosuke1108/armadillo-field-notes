import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base=new URL('../docs/',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,base),'utf8');
const context=vm.createContext({window:{}});
vm.runInContext(read('data.js'),context);
vm.runInContext(read('quiz-bank.js'),context);
const atlas=context.window.ATLAS;
const bank=new Map(vm.runInContext('[...quizQuestions]',context));
const feed=JSON.parse(read('content/feed.json'));
const articles=new Map([...atlas.articles,...feed.articles].map(a=>[a.key,a]));
const species=new Set(atlas.species.map(s=>s.id));
assert.equal(articles.size,atlas.articles.length+feed.articles.length);
for(const a of articles.values()){
  assert(a.sections.length && a.sources.length);
  assert((a.pic==null||species.has(a.pic)) && a.species.every(id=>species.has(id)));
  for(const [,url] of a.sources) assert(['http:','https:'].includes(new URL(url).protocol));
}
for(const q of feed.questions){
  assert(!bank.has(q.id));bank.set(q.id,q);
  const [,key,index]=q.section.split('/');
  const passage=articles.get(key)?.sections[Number(index)-1];
  assert(passage && passage[2].replaceAll('**','').includes(q.evidence));
}
for(const q of bank.values()){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);}
for(const [kind,events] of Object.entries(feed.changes)){
  const items=kind==='article'?articles:bank;
  assert.equal(new Set(events.map(e=>e.cursor)).size,events.length);
  for(const e of events) assert(e.kind===kind && items.has(e.key) && e.title);
  assert.deepEqual(events.map(x=>x.cursor),events.map(x=>x.cursor).sort().reverse());
}
const doc=read('index.html');
for(const [,name] of doc.matchAll(/(?:src|href)="([^"?#]+)(?:\?[^"]*)?"/g)){
  assert(!name.startsWith('/') && fs.existsSync(new URL(name,base)),name);
}
console.log(species.size+'種、読みもの'+articles.size+'本、クイズ'+bank.size+'問。根拠段落・履歴と配布ファイルを確認しました。');
