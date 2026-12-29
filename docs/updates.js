'use strict';
let journalState='loading';
let activeJournalLoad;
function journalNotice(){
  if(journalState==='error')return '<p class="fine" role="status">追加の記事を読み込めませんでした。<button class="flatbtn" type="button" data-journal-retry>再読み込み</button></p>';
  return journalState==='loading'?'<p class="fine" role="status">追加の記事を読み込み中…</p>':'';
}
function refreshJournalView(){
  const [page,id,section]=location.hash.slice(1).split('?')[0].split('/');
  if(page==='journal')showJournal(id);
  if(page==='species'&&species.has(+id)){
    const y=window.scrollY;
    showSpecies(species.get(+id));
    if(section){document.getElementById('profile-'+section)?.scrollIntoView();}else window.scrollTo(0,y);
  }
  if(page==='article'&&id?.startsWith('news-'))route();
}
async function loadNewJournal(){
  if(activeJournalLoad)return activeJournalLoad;
  journalState='loading';
  activeJournalLoad=(async()=>{
    try{
      const stories = [...(await readAtlasFeed()).articles];
      const original=atlas.articles.filter(a=>!a.key.startsWith('news-'));
      stories.sort((a,b)=>b.published.localeCompare(a.published));
      atlas.articles=[...stories,...original];
      journalState='ready';
    }catch{journalState='error';}
    finally{activeJournalLoad=null;refreshJournalView();}
  })();
  return activeJournalLoad;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-journal-retry]')){requestedArticles.clear();loadNewJournal();}});

// A new quiz may arrive while this tab still has an earlier copy of the journal list.
const requestedArticles = new Map();
function fetchLinkedArticle(key) {
  if(!/^news-[0-9a-f]{32}$/.test(key)||requestedArticles.has(key))return;
  requestedArticles.set(key,'loading');
  readAtlasFeed().then(feed=>{
    const article=feed.articles.find(item=>item.key===key);
    if(!article)return 'absent';
    const position=atlas.articles.findIndex(a=>a.key===key);
    if(position<0)atlas.articles.unshift(article);else atlas.articles[position]=article;
    return 'ready';
  }).catch(()=>'error').then(status=>{
    requestedArticles.set(key,status);
    if(location.hash.split('?')[0].split('/')[1]===key)route();
  });
}
