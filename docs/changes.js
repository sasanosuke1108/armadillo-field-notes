'use strict';
const changeKinds=['article','quiz'];
let changeLists=null, lastContentDay=null, fetchedChangesAt=0, fetchingChanges=null;
const extraHistory=new Set();
const loadingHistory=new Set();
function formatChangeDay(day){
  const [y,m,d]=day.split('-').map(Number);
  return y+'年'+m+'月'+d+'日';
}
function homeChangesSection(){
  return '<section class="wrap latest-section" id="home-changes" aria-labelledby="changes-title"><div class="latest-heading"><h2 class="sectiontitle" id="changes-title">最近の更新</h2></div><div id="change-content"><p role="status">更新履歴を読み込んでいます…</p></div></section>';
}
function displayChanges(){
  const area=document.getElementById('change-content');
  if(!area||!changeLists)return;
  const fields=document.querySelectorAll('[data-last-content-day]');
  for(const node of fields){
    if(lastContentDay){node.textContent=formatChangeDay(lastContentDay);node.setAttribute('datetime',lastContentDay);}
    else node.textContent='更新履歴なし';
  }
  area.innerHTML='<div class="latest-columns">'+changeKinds.map(kind=>{
    const isArticle=kind==='article',name=isArticle?'読みもの':'クイズ',list=changeLists[kind];
    const items=extraHistory.has(kind)?list.items:list.items.slice(0,3);
    const more=items.length<list.items.length||Boolean(list.next);
    return '<section class="latest-list"><h3>'+icon(isArticle?'book':'quiz')+name+'</h3>'+
      (items.length?'<ul>'+items.map(entry=>{
        const day=entry.cursor.slice(0,10),revised=entry.action==='revised';
        const href=(isArticle?'#article/':'#quiz/question/')+encodeURIComponent(entry.key);
        return '<li><div class="latest-meta"><time datetime="'+esc(day)+'">'+esc(formatChangeDay(day))+'</time><span class="latest-type '+(revised?'revised':'added')+'">'+(revised?'修正':'追加')+'</span></div><a class="latest-item" '+(isArticle?'data-history-article="'+esc(entry.key)+'" ':'')+'href="'+esc(href)+'">'+esc(entry.title)+'</a>'+
          (entry.note?'<p>'+esc(entry.note)+'</p>':'')+'</li>';
      }).join('')+'</ul>':'<p>更新履歴はまだありません。</p>')+
      (more?'<button type="button" class="flatbtn history-more" data-more-changes="'+kind+'" '+(loadingHistory.has(kind)?'disabled':'')+'>'+name+'の履歴をもっと見る</button>':'')+'</section>';
  }).join('')+'</div><p class="fine changes-feedback" aria-live="polite" id="changes-feedback"></p>';
}
async function getChanges(query=''){
  const {changes} = await readAtlasFeed();
  if (query) {
    const params = new URLSearchParams(query);
    const list = changes[params.get('kind')];
    const index = list.findIndex(item=>item.cursor===params.get('before'));
    if(index<0) throw Error('更新履歴が変わりました。ページを開き直してください。');
    return changePage(list,index+1);
  }
  const dates=changeKinds.map(kind=>changes[kind][0]?.cursor.slice(0,10)).filter(Boolean);
  return {lastUpdated:dates.sort().at(-1),article:changePage(changes.article),quiz:changePage(changes.quiz)};
}
async function loadHomeChanges(){
  const area=document.getElementById('change-content');
  if(!area)return;
  if(changeLists)displayChanges();
  if(fetchingChanges)return fetchingChanges;
  fetchingChanges=(async()=>{
    try{
      const next=await getChanges();
      if(!next.article||!next.quiz)throw Error('invalid change feed');
      for(const kind of changeKinds){
        if(changeLists&&next[kind].items[0]?.cursor===changeLists[kind].items[0]?.cursor)next[kind]=changeLists[kind];
        else extraHistory.delete(kind);
      }
      changeLists={article:next.article,quiz:next.quiz};
      lastContentDay=next.lastUpdated;fetchedChangesAt=Date.now();
      displayChanges();
    }catch{
      const current=document.getElementById('change-content');
      if(current){
        const msg='更新履歴を取得できませんでした。<button type="button" class="flatbtn" data-retry-changes>再読み込み</button>';
        if(changeLists){const notice=document.getElementById('changes-feedback');if(notice)notice.innerHTML=msg;}
        else {current.innerHTML='<p role="status">'+msg+'</p>';const day=document.querySelector('[data-last-content-day]');if(day)day.textContent='取得できませんでした';}
      }
    }finally{fetchingChanges=null;}
  })();
  return fetchingChanges;
}
async function moreChanges(kind){
  if(!changeLists||!changeKinds.includes(kind)||loadingHistory.has(kind))return;
  const list=changeLists[kind];
  if(!extraHistory.has(kind)){
    extraHistory.add(kind);
    if(list.items.length>3){displayChanges();return;}
  }
  if(!list.next)return;
  loadingHistory.add(kind);displayChanges();
  let failure=false;
  try{
    const page=await getChanges('?kind='+kind+'&before='+encodeURIComponent(list.next));
    if(list===changeLists[kind]){list.items.push(...page.items);list.next=page.next;}
  }catch{failure=true;}
  finally{
    loadingHistory.delete(kind);displayChanges();
    const notice=document.getElementById('changes-feedback');
    if(notice)notice.textContent=failure?'履歴を取得できませんでした。もう一度お試しください。':'履歴を追加しました。';
  }
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-retry-changes]')){loadHomeChanges();return;}
  const articleLink=e.target.closest('[data-history-article]');
  if(articleLink&&articleLink.dataset.historyArticle.startsWith('news-')){
    const key=articleLink.dataset.historyArticle;
    if(requestedArticles.get(key)!=='loading'){requestedArticles.delete(key);fetchLinkedArticle(key);}
  }
  const more=e.target.closest('[data-more-changes]');
  if(more)moreChanges(more.dataset.moreChanges);
});
function refreshVisibleHistory(){
  if(document.visibilityState==='visible'&&document.getElementById('change-content')&&Date.now()-fetchedChangesAt>60000)loadHomeChanges();
}
document.addEventListener('visibilitychange',refreshVisibleHistory);
window.addEventListener('pageshow',refreshVisibleHistory);

async function showChangedQuestion(id){
  nav('quiz');
  const initial=location.hash;
  const backLink=back('changes','最近の更新に戻る');
  main.innerHTML='<div class="wrap innerpage">'+backLink+'<p role="status">問題を読み込んでいます…</p></div>';
  try{
    let q=quizQuestions.get(id);
    const dynamic=/^jq-(news-[a-f0-9]{32})-[1-3]$/.exec(id);
    if(dynamic){
      const data=await readAtlasFeed();
      q=data.questions.find(row=>row.id===id);
      if(q)quizQuestions.set(id,q);
    }
    if(initial!==location.hash)return;
    if(!q)throw Error('問題が見つかりませんでした。');
    const choices=quizShuffle(q.choices).map(c=>'<li>'+esc(c)+'</li>').join('');
    main.innerHTML='<div class="wrap innerpage question-preview">'+backLink+'<p class="fine">クイズの更新内容</p><h1 class="pagetitle">'+esc(q.prompt)+'</h1><ol class="preview-choices" type="A">'+choices+'</ol><details class="preview-answer"><summary>正解と解説を見る</summary><p><strong>'+esc(q.choices[0])+'</strong></p><p>'+esc(q.why)+'</p><a class="quiz-source" href="#'+esc(q.section)+'">'+icon('book')+esc(q.label)+'</a></details>'+quizLink('10問クイズを開く','#quiz',true)+'</div>';
  }catch(e){
    if(initial===location.hash)main.innerHTML='<div class="wrap innerpage">'+backLink+'<p role="status">'+esc(e.message)+'</p></div>';
  }
}
