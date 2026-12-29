'use strict';
const atlas=window.ATLAS, species=new Map(atlas.species.map(s=>[s.id,s]));
const priority=[45,47,44,32,46,49,31,39,36,48,26,40];
const order=[...new Set([...priority,...atlas.species.map(s=>s.id)])];
const familyShort=['ヒメ類','ムツオビ・ケナガ類','スベオ・オオ・ミツオビ類','ココノオビ類'];
const colors=['#ab6b75','#a5783d','#418174','#5a7795'];
const paths={pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',book:'<path d="M3 5c4-1 6 0 9 2 3-2 6-3 9-2v14c-4-1-6 0-9 2-3-2-6-3-9-2z"/><path d="M12 7v14"/>',bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',compare:'<rect x="2.5" y="5" width="7" height="14" rx="1.5"/><rect x="14.5" y="5" width="7" height="14" rx="1.5"/>',journal:'<path d="M5 3h14v18H5zM8 3v18m3-13h5m-5 4h5"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',cross:'<path d="m6 6 12 12M6 18 18 6"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h2M3 12h2M3 19h2"/>',ext:'<path d="M13 4h7v7M20 4l-9 9M10 6H5v13h13v-5"/>',leaf:'<path d="M4 18C2 9 11 3 21 4c0 9-6 15-14 13M3 21 17 8"/>'};
paths.quiz='<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .2c0 2-2.5 2-2.5 4M12 16h.01"/>';
paths.history='<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>';
const icon=n=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=s=>esc(s).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');
const $=sel=>document.querySelector(sel);
const main=$('#maincontent');
const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\*/g,'');
const terms = new Map(atlas.species.map(s=>[s.id,normalize([s.name,s.latin,s.en,atlas.families[s.family],...s.sects.flat(),...s.more.flatMap(([title,body])=>[title,body]),...listedFor(s.id).flatMap(z=>[z.name,z.prefecture,z.area]),s.lead].join(' '))]));
function readStore(key,def){try{return JSON.parse(localStorage.getItem('armadillo-v1-'+key))??def}catch{return def}}
function writeStore(key,val){try{localStorage.setItem('armadillo-v1-'+key,JSON.stringify(val));return true}catch{return false}}
const loaded=readStore('favorites',[]);const saved=new Set((Array.isArray(loaded)?loaded:[]).filter(id=>species.has(id)));
let layout=readStore('layout','grid')==='list'?'list':'grid';
let filters={q:'',family:-1},lastCollection='catalog';
const announce=s=>{$('#ann').textContent=s};
function img(id, loading = 'lazy') {
  const s = species.get(id);
  const file = s.portrait || ('species-' + id + '.webp');
  const alt = s.name + (s.imageAlt ? '。' + s.imageAlt : 'の' + s.type);
  return '<img' + (s.portrait ? ' class="species-portrait"' : '') + ' loading="' + loading +
    '" decoding="async" src="assets/' + esc(file) + '" alt="' + esc(alt) + '">';
}

const link=(s,id)=>'<a class="flatbtn" href="#species/'+id+'">'+esc(s)+'</a>';
const header = document.querySelector('.top');
const backLink = document.getElementById('context-back');

function setBackLink(route, label) {
  backLink.hidden = !route;
  if (route) {
    backLink.href = '#' + route;
    backLink.querySelector('span').textContent = label;
  } else {
    backLink.removeAttribute('href');
  }
}

function measureHeader() {
  document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
}
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(measureHeader).observe(header);
} else {
  window.addEventListener('resize', measureHeader);
}

function nav(active, returnRoute, returnLabel){
  setBackLink(returnRoute, returnLabel);
  $('#menu').innerHTML=[['catalog','book','種を探す'],['compare','compare','見比べる'],['japan','pin','日本で見る'],['journal','journal','読みもの'],['changes','history','更新情報'],['quiz','quiz','クイズ'],['saved','bookmark','お気に入り']].map(([id,ico,label])=>'<a href="#'+id+'" '+(id===active?'class="on" aria-current="page"':'')+'>'+icon(ico)+label+'</a>').join('')}
function hero(home){return '<section class="hero"><div class="wrap herogrid"><div><div class="eyebrow">'+icon('leaf')+' ARMADILLO FIELD GUIDE</div>'+(home?'<a class="home-updated" href="#changes">最終更新日 <time data-last-content-day>読み込み中…</time></a>':'')+'<h1>世界の<br>アルマジロ図鑑</h1><p class="herotext">土を掘る爪、身を守る甲羅。<br>南北アメリカに暮らす25種の姿をたどります。</p><div class="herometrics"><span><strong>25</strong> 種</span><span><strong>10</strong> 属</span><span><strong>4</strong> 科</span></div>'+guideEntrances()+'<button type="button" data-show-install class="install-link hero-install">スマホのホーム画面に追加</button></div><figure class="plate"><a href="#species/32" aria-label="ヒメアルマジロの解説を読む">'+img(32,'eager')+'</a><figcaption><span>ヒメアルマジロ · 1832年の博物画</span><span class="latin">Chlamyphorus truncatus</span></figcaption></figure></div></section>'}
const familyTag=s=>'<span class="familytag" style="--family:'+colors[s.family]+'"><i></i>'+familyShort[s.family]+'</span>';
function star(s){const on=saved.has(s.id);return '<button class="bookmark '+(on?'on':'')+'" data-bookmark="'+s.id+'" aria-label="'+esc(s.name+'をお気に入り'+(on?'から外す':'に追加'))+'" aria-pressed="'+on+'" title="お気に入り">'+icon('bookmark')+'</button>'}
function card(s){return '<article class="card"><a class="cardlink" href="#species/'+s.id+'"><div class="cardpic" data-type="'+s.type+'">'+img(s.id)+'</div><div class="cardbody">'+familyTag(s)+'<h3 class="cardtitle">'+esc(s.name)+'</h3><span class="latin specieslatin" lang="la">'+esc(s.latin)+'</span><p class="lead">'+rich(s.lead)+'</p></div></a>'+star(s)+'</article>'}
function switches(){return '<div class="switch" aria-label="一覧の表示形式">'+['grid','list'].map((v,i)=>'<button data-layout="'+v+'" class="'+(v===layout?'on':'')+'" aria-label="'+['カード表示','リスト表示'][i]+'" aria-pressed="'+(v===layout)+'">'+icon(v)+'</button>').join('')+'</div>'}
function results(onlySaved=false){const query=normalize(filters.q.trim()).split(/\s+/).filter(Boolean);
 const ids=order.filter(id=>onlySaved?saved.has(id):(filters.family<0||species.get(id).family===filters.family)&&query.every(q=>terms.get(id).includes(q)));
 $('#qty').textContent=ids.length+' 種';const el=$('#results');el.className='cards '+layout;
 el.innerHTML=ids.length?ids.map(id=>card(species.get(id))).join(''):(onlySaved?'<div class="empty"><p>気になる種のしおりを押すと、ここに並びます。</p><a class="flatbtn" href="#catalog">'+icon('book')+'図鑑から探す</a></div>':'<div class="empty"><p>この条件に合う種が見つかりませんでした。</p><button class="flatbtn" data-reset>検索条件をクリア</button></div>');
 return ids.length}
function showCatalog(home){lastCollection='catalog';nav('catalog');main.innerHTML=hero(home)+'<section id="catalogsection" class="wrap library"><div class="secrow"><div><div class="over" lang="en">SPECIES INDEX</div><div class="titleline"><h2 class="sectiontitle">種を探す</h2><span class="qty" id="qty"></span></div></div><label class="search">'+icon('search')+'<input id="query" type="search" aria-label="種名・生息地・特徴で検索" placeholder="種名・生息地・特徴で検索" value="'+esc(filters.q)+'"></label></div><div class="filterbar"><div class="chips" aria-label="仲間で絞り込み">'+['すべて',...familyShort].map((t,i)=>'<button class="chip '+(filters.family===i-1?'on':'')+'" data-family="'+(i-1)+'" aria-pressed="'+(filters.family===i-1)+'">'+t+'</button>').join('')+'</div>'+switches()+'</div><div id="results"></div></section>';results();if(home)loadChanges();else return $('#catalogsection')}
function showSaved(){nav('saved');lastCollection='saved';main.innerHTML='<div class="wrap innerpage"><div class="secrow"><div><div class="over" lang="en">BOOKMARKS</div><div class="titleline"><h1 class="pagetitle">お気に入り</h1><span class="qty" id="qty"></span></div></div>'+switches()+'</div><p class="intro">このブラウザでしおりを付けた種を読み返せます。</p><div id="results"></div></div>';results(true)}
function ext(label,url){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+icon('ext')+'</a>'}
function sourceList(links){return '<ul>'+links.map(([n,u])=>'<li>'+ext(n,u)+'</li>').join('')+'</ul>'}
const licenseUrls = {
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'パブリックドメイン': 'https://creativecommons.org/publicdomain/mark/1.0/'
};
function credit(s) {
  const [author, license, url] = s.credit;
  const terms = licenseUrls[license];
  return (s.imageNote ? '<span class="portrait-note">' + esc(s.imageNote) + '</span>' : '') +
    '<span class="credit">' + esc(s.type) + ' · ' + (url ? ext(author, url) : esc(author)) +
    ' ／ ' + (terms ? ext(license, terms) : esc(license)) +
    (s.imageNote ? '（掲載用にWebP形式へ変換）' : '') + '</span>';
}
function supplementalFigures(s) {
  if (!s.diagramLabel) return '';
  const plate = s.plate;
  return '<details class="field-diagram"><summary>図で見る：' + esc(s.diagramLabel) + '</summary>' +
    '<img loading="lazy" src="assets/species-' + s.id + '.webp" alt="' + esc(s.diagramLabel) + 'の解説図"></details>' +
    (plate ? '<figure class="historical-plate"><img loading="lazy" src="assets/' + esc(plate.file) +
      '" alt="' + esc(plate.imageAlt) + '"><figcaption>' + credit(plate) + '</figcaption></figure>' : '');
}

function related(s){return atlas.articles.filter(a=>a.species.includes(s.id))}
function dims(s){return '<dl class="facts">'+[['体の長さ',s.head],['尾の長さ',s.tail],['体重',s.weight]].map(([l,v])=>'<div><dt>'+l+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'}
function showSpecies(s){nav('catalog',lastCollection,lastCollection==='saved'?'お気に入りに戻る':'種の一覧に戻る');const peer=({25:29,26:27,27:29,28:46,29:25,30:32,31:33,32:30,33:31,34:37,35:39,36:40,37:41,38:44,39:35,40:36,41:34,42:37,43:44,44:43,45:31,46:28,47:48,48:47,49:33})[s.id];const region=s.sects.find(([t])=>t.includes('どこに'))||s.sects[1];
 main.innerHTML='<div class="wrap innerpage"><div>'+familyTag(s)+'<h1 class="detailtitle">'+esc(s.name)+'</h1><span class="latin" lang="la">'+esc(s.latin)+'</span> · <span lang="en">'+esc(s.en)+'</span></div>'+(s.custom?'<p class="fine">この日本語名は、分布や近縁種に基づく本図鑑の説明名です。</p>':'')+'<div class="actionset"><button data-detailstar="'+s.id+'" class="action">'+icon('bookmark')+'<span></span></button><a class="action" href="#compare/'+s.id+'/'+peer+'">'+icon('compare')+'ほかの種と比較</a></div>'+profileLinks(s)+'<div class="detailgrid"><figure class="figkeep"><div class="widepic">'+img(s.id,'eager')+'</div><figcaption>'+credit(s)+'</figcaption></figure><div><div class="over">FIELD NOTES</div><p style="font-size:1.13rem;margin:0">'+rich(s.lead)+'</p>'+dims(s)+'<p class="fine">体の長さは鼻先から尾の付け根まで。尾は別に測ります。</p><div class="mapblock"><img src="assets/map-'+s.id+'.webp" alt="色付きの国は分布国の例"><div><h3>生息地</h3><p>'+rich(region[1])+'</p></div></div><p class="fine">地図は分布する国の例を示しています。生息する地域は本文で確認できます。</p></div></div><div class="story"><div id="profile-notes"><h2 class="group-title">姿と暮らし</h2>'+supplementalFigures(s)+s.sects.filter(a=>a!==region).map(([t,b])=>'<section><h2>'+esc(t)+'</h2><p>'+rich(b)+'</p></section>').join('')+'</div><section class="section-group" id="profile-research"><h2 class="group-title">研究と保全</h2>'+extraNotes(s)+'</section>'+speciesExhibits(s)+'<section id="profile-refs" class="sources"><h2>基本資料と関連研究</h2>'+sourceList(s.sources)+'</section>'+(related(s).length?'<section><h2>関連する読みもの</h2><div class="tinylist">'+related(s).map(a=>'<a class="flatbtn" href="#article/'+a.key+'">'+esc(a.title)+'</a>').join('')+'</div></section>':'')+'</div></div>';detailStar(s.id)}
function detailStar(id){const b=$('[data-detailstar]');if(!b)return;const on=saved.has(id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?'お気に入りに登録済み':'お気に入りに追加'}
const comparisonPhotos = {
  47: {
    src: 'assets/compare-matacus.jpg',
    alt: 'マタコミツオビアルマジロの横姿。顔から背中の帯、短い尾までが見える。',
    credit: ['Ltshears','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:Southern_Three_Banded_Armadillo_001.jpg'],
    note: '表示用に縮小'
  },
  48: {
    src: 'assets/compare-tricinctus.jpg',
    alt: 'ミツオビアルマジロを斜め上から見た姿。顔、前足の爪、丸い甲羅が見える。',
    credit: ['Reuber Brandão','CC BY 4.0','https://commons.wikimedia.org/wiki/File:Tolypeutes_tricinctus_466118804_(cropped).jpg'],
    note: '公開されているトリミング版を縮小'
  }
};

function comparisonImage(s) {
  const photo = comparisonPhotos[s.id];
  return photo
    ? '<img src="' + esc(photo.src) + '" alt="' + esc(photo.alt) + '">'
    : img(s.id, 'eager');
}

function comparisonFigure(s) {
  return '<figure class="compare-figure"><button type="button" class="compare-image" data-enlarge="' + s.id +
    '" aria-haspopup="dialog" aria-label="' + esc(s.name) + 'の画像を拡大">' + comparisonImage(s) +
    '<span class="compare-zoom" aria-hidden="true">' + icon('search') + '拡大</span></button>' +
    '<figcaption><a href="#species/' + s.id + '" aria-label="' + esc(s.name) + 'の解説">' +
    esc(s.name) + '</a></figcaption></figure>';
}

function comparisonColumn(s, index) {
  const id = 'cmp' + index;
  return '<div><label for="' + id + '">' + (index + 1) + '種目</label>' +
    '<button type="button" id="' + id + '" class="compare-trigger" value="' + s.id + '" ' +
    'aria-haspopup="dialog" aria-controls="species-picker" aria-label="' + (index + 1) + '種目：' + esc(s.name) + '">' +
    esc(s.name) + '</button>' + comparisonFigure(s) + '</div>';
}

function bindComparisonPicker() {
  const triggers = Array.from(document.querySelectorAll('.compare-trigger'));
  const dialog = document.getElementById('species-picker');
  const options = dialog.querySelector('.picker-options');
  let activeIndex = 0;

  triggers.forEach((trigger, index) => {
    trigger.addEventListener('click', () => {
      activeIndex = index;
      dialog.querySelector('h2').textContent = (index + 1) + '種目を選ぶ';
      const current = Number(trigger.value);
      const other = Number(triggers[1 - index].value);
      options.innerHTML = atlas.species.map(s =>
        '<button type="button" value="' + s.id + '" aria-pressed="' + (s.id === current) + '"' +
        (s.id === other ? ' disabled' : '') + '>' + esc(s.name) + '</button>'
      ).join('');
      dialog.showModal();
      const selected = options.querySelector('[aria-pressed="true"]');
      selected.focus({preventScroll:true});
      options.scrollTop = selected.offsetTop - (options.clientHeight - selected.offsetHeight) / 2;
    });
  });

  options.addEventListener('click', event => {
    const choice = event.target.closest('button');
    if (!choice || choice.disabled) return;
    const trigger = triggers[activeIndex];
    // Close before updating the comparison. The opener stays mounted for focus restoration.
    dialog.close();
    if (choice.value === trigger.value) return;
    const selected = species.get(Number(choice.value));
    trigger.value = choice.value;
    trigger.textContent = selected.name;
    trigger.setAttribute('aria-label', (activeIndex + 1) + '種目：' + selected.name);
    trigger.parentElement.querySelector('figure').outerHTML = comparisonFigure(selected);
    const [left, right] = triggers.map(button => species.get(Number(button.value)));
    document.getElementById('comparison-rows').innerHTML = comparisonRows(left, right);
    history.replaceState(null, '', '#compare/' + left.id + '/' + right.id);
    announce((activeIndex + 1) + '種目を' + selected.name + 'に変更しました');
  });

  options.addEventListener('keydown', event => {
    const enabled = Array.from(options.querySelectorAll('button:enabled'));
    const index = enabled.indexOf(event.target);
    const destinations = {ArrowDown:index + 1, ArrowUp:index - 1, Home:0, End:enabled.length - 1};
    if (index < 0 || !(event.key in destinations)) return;
    event.preventDefault();
    enabled[Math.max(0, Math.min(enabled.length - 1, destinations[event.key]))].focus();
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}

function openComparisonImage(s) {
  const dialog = document.getElementById('compare-viewer');
  const photo = comparisonPhotos[s.id];
  dialog.querySelector('h2').textContent = s.name;
  dialog.querySelector('.viewer-image').innerHTML = comparisonImage(s);
  dialog.querySelector('.viewer-credit').innerHTML = photo
    ? credit({type:s.type, credit:photo.credit}) + '（' + esc(photo.note) + '）'
    : credit(s);
  dialog.showModal();
}

function comparisonRows(a, b) {
 const groups=[['学名（世界共通の名前）',x=>'<i class="latin">'+esc(x.latin)+'</i>'],['仲間',x=>esc(atlas.families[x.family])],['体の長さ（鼻先から尾の付け根まで）',x=>'<strong>'+esc(x.head)+'</strong>'],['尾の長さ',x=>esc(x.tail)],['体重',x=>'<strong>'+esc(x.weight)+'</strong>'],['姿の見分け方',x=>rich(x.sects[0][1])],['生息地',x=>rich((x.sects.find(([t])=>t.includes('どこに'))||x.sects[1])[1])],['詳しく読む',x=>link(x.name,x.id)]];
 return groups.map(([t,fn])=>'<section class="cmpgroup"><h2>'+t+'</h2><div class="cmprow"><div>'+fn(a)+'</div><div>'+fn(b)+'</div></div></section>').join('');
}

function showCompare(aa,bb){nav('compare');const a=species.get(+aa)||species.get(47),b=species.get(+bb)&&+bb!==a.id?species.get(+bb):species.get(a.id===48?47:48);
 const viewer = '<dialog id="compare-viewer" aria-labelledby="viewer-title"><div class="viewer-head">' +
   '<h2 id="viewer-title"></h2><form method="dialog"><button autofocus class="flatbtn">閉じる</button></form>' +
   '</div><div class="viewer-image"></div><p class="viewer-credit"></p></dialog>';
 const picker = '<dialog id="species-picker" aria-labelledby="species-picker-title"><div class="picker-head">' +
   '<h2 id="species-picker-title"></h2><form method="dialog"><button class="flatbtn" autofocus>閉じる</button></form></div>' +
   '<div class="picker-options" role="group" aria-labelledby="species-picker-title"></div></dialog>';
 main.innerHTML='<div class="wrap innerpage sourcepage"><div class="over">SIDE BY SIDE</div><h1 class="pagetitle">2種を見比べる</h1><p class="intro">2種を選んで、顔や甲羅の形を見比べられます。画像の縮尺は異なるので、大きさは下の体長と体重で比べてください。</p><div class="compare">'+comparisonColumn(a,0)+comparisonColumn(b,1)+'</div>'+picker+viewer+'<div id="comparison-rows" style="margin-top:16px">'+comparisonRows(a,b)+'</div></div>';
 bindComparisonPicker();
}
const journalTopics = [
  ['all','すべて'],
  ['archive','過去の論文・コラム'],
  ['field','野生の暮らし'],
  ['science','体と進化'],
  ['protect','人と保全'],
  ['zoo','動物園の観察']
];
function journalMatch(article,key){
  return key==='all'||(key==='archive'?article.collection==='archive':article.topic===key);
}
function publicationLabel(date){
  const [year,month,day]=date.split('-');
  return year+'年'+(month?Number(month)+'月':'')+(day?Number(day)+'日':'');
}
function showJournal(requested) {
  nav('journal');
  const current=journalTopics.some(([key])=>key===requested)?requested:'all';
  const stories=atlas.articles.filter(article=>journalMatch(article,current));
  const sections=journalTopics.map(([key,name])=>{
    const count=key==='all'?atlas.articles.length:atlas.articles.filter(article=>journalMatch(article,key)).length;
    const path=key==='all'?'#journal':'#journal/'+key;
    return '<a href="'+path+'" '+(current===key?'aria-current="page"':'')+'>'+esc(name)+'<span>'+count+'</span></a>';
  }).join('');
  const cards=stories.map(article=>
    '<a class="feature" href="#article/'+article.key+'">'+(article.pic?img(article.pic):'<img src="assets/icon.svg" alt="" loading="lazy">')+
    '<div><small>'+esc(article.tag)+(article.published?' · '+publicationLabel(article.published):'')+'</small><h2>'+esc(article.title)+'</h2></div></a>'
  ).join('');
  main.innerHTML='<div class="wrap innerpage"><div class="over">FIELD JOURNAL</div><h1 class="pagetitle">読みもの</h1>'+
    '<p class="intro">野外のカメラが捉えた一瞬から、動物園で見守った親子の成長まで。研究論文と飼育担当者の記録を日本語で紹介します。</p>'+
    guideEntrances()+'<nav class="journal-topics" aria-label="読みもののテーマ">'+sections+'</nav>'+
    '<p class="journal-count">'+(current==='all'?'全'+stories.length+'本':journalTopics.find(([key])=>key===current)[1]+'・'+stories.length+'本')+'</p>'+
    journalNotice()+'<div class="topics">'+cards+'</div><h2 class="subhead below">初版の図鑑・飼育資料をPDFで読む</h2>'+
    '<div class="tinylist"><a class="flatbtn" href="assets/field-guide.pdf" target="_blank" rel="noopener">'+icon('book')+
    '世界のアルマジロ図鑑（36ページ）</a><a class="flatbtn" href="assets/care-guide.pdf" target="_blank" rel="noopener">'+icon('book')+'暮らしと飼育（9ページ）</a></div></div>';
}
function articleNav() {
  const from = new URLSearchParams(location.hash.split('?')[1]).get('from');
  if (from === 'changes') nav('changes','changes','更新情報に戻る');
  else nav('journal','journal','読みもの一覧に戻る');
}
function showArticle(a){articleNav();const render=([t,v,b],index)=>t==='prose'?'<section id="article-section-'+(index+1)+'"><h2>'+esc(v)+'</h2><p>'+rich(b)+'</p></section>':t==='note'?'<p class="fine">'+rich(v)+'</p>':'<div class="tablewrap"><table><thead><tr>'+v.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+b.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
main.innerHTML='<div class="wrap innerpage sourcepage"><div class="over">'+esc(a.tag)+'</div><h1 class="pagetitle">'+esc(a.title)+'</h1>'+(a.published?'<p class="fine">'+(a.collection==='archive'?'過去の文献 · ':'')+(a.kind==='paper'?'研究論文':'コラム')+'　原文の発表時期 '+publicationLabel(a.published)+'</p>':'')+'<p class="intro">'+rich(a.intro)+'</p><div class="story">'+a.sections.map(render).join('')+(a.species.length?'<section><h2>登場した種</h2><div class="tinylist">'+a.species.map(id=>link(species.get(id).name,id)).join('')+'</div></section>':'')+'<section class="sources"><h2>この記事の出典</h2>'+sourceList(a.sources)+'</section></div><a class="flatbtn" href="#journal/'+a.topic+'">'+esc(journalTopics.find(([key])=>key===a.topic)[1])+'の読みものへ</a></div>'}
function showSources(){nav('','home','図鑑のホーム');main.innerHTML='<div class="wrap innerpage sourcepage"><div class="over">REFERENCES</div><h1 class="pagetitle">文献・画像の出典</h1><p class="intro">分類は米国哺乳類学会のデータベース第2.5版を採用しました。初版の分類確認日は2026年11月24日です。2026年12月29日に種別の研究・保全資料と国内施設の公式展示案内を追加しました。各解説の下に根拠となる資料があります。</p><section class="gloss"><h2 class="subhead">図鑑で使う言葉</h2><p><strong>科・属・種</strong>（生きものの仲間を大きくまとめた順）。同じ属には近縁の種が含まれます。</p><p><strong>学名</strong>（世界で共通して使う名前）。一般的な和名を確認できなかった種には、詳細画面で説明名であることを示しました。</p></section><section class="sources"><h2 class="subhead">分類・解説の参考資料</h2>'+sourceList(atlas.references)+'</section><section class="sources"><h2 class="subhead">写真・標本・博物画</h2><p>画像によって一覧で表示範囲を調整しています。各画像の利用条件と原資料を以下に記載します。</p><ul>'+atlas.species.filter(s=>s.type!=='解説図').map(s=>'<li><a href="#species/'+s.id+'">'+esc(s.name)+'</a>　'+credit(s)+(s.plate?'<br>'+credit(s.plate):'')+'</li>').join('')+'</ul></section><section class="sources"><h2 class="subhead">地図</h2>'+sourceList([['Natural Earth ／ World Atlas の国境データ','https://github.com/topojson/world-atlas']])+'</section></div>'}
function route(){const [page='home',a,b]=location.hash.slice(1).split('?')[0].split('/');let target,title,focusSel=null;
 if(page==='maincontent'){main.focus();return}
 if(page==='species'&&species.has(+a)){const s=species.get(+a);showSpecies(s);title=s.name;if(['notes','research','japan','refs'].includes(b))target=$('#profile-'+b)}
 else if(page==='compare'){showCompare(a,b);title='2種を見比べる'}
 else if(page==='japan'){showJapan();title='日本で見られるアルマジロ'}
 else if(page==='quiz'&&a==='question'){showChangedQuestion(b);title='クイズの更新内容'}
 else if(page==='changes'){showChanges();title='更新情報'}
 else if(page==='quiz'){showQuiz(a,b);title='アルマジロクイズ'}
 else if(page==='primer'){showPrimer(a);title='はじめてのアルマジロ';if(/^\d+$/.test(a||''))target=document.getElementById('primer-'+a)}
 else if(page==='journal'){showJournal(a);title='読みもの'}
 else if(page==='article'&&atlas.articles.some(x=>x.key===a)){const art=atlas.articles.find(x=>x.key===a);showArticle(art);title=art.title;if(/^\d+$/.test(b||''))target=document.getElementById('article-section-'+b)}
 else if(page==='article'&&a?.startsWith('news-')){
   articleNav();title='読みもの';
   if(journalState!=='loading')fetchLinkedArticle(a);
   const state=requestedArticles.get(a);
   const notice=state==='absent'?'<p>指定された記事は見つかりませんでした。</p>':state==='error'?'<p>記事を取得できませんでした。</p><button type="button" class="flatbtn" data-journal-retry>再読み込み</button>':'<p role="status">読みものを開いています…</p>';
   main.innerHTML='<div class="wrap innerpage"><h1 class="pagetitle">読みもの</h1>'+notice+'</div>';
 }
 else if(page==='saved'){showSaved();title='お気に入り'}
 else if(page==='sources'){showSources();title='出典'}
 else{target=showCatalog(page!=='catalog')}
 document.title=(title?title+'｜':'')+'世界のアルマジロ図鑑';
 if(target && (page==='article'||page==='primer')){const destination=page==='primer'?target.querySelector('div'):target;destination?.insertAdjacentHTML('beforeend',quizReturnLink());}
 measureHeader();
 if(target)target.scrollIntoView({behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});
}
function updateStar(id){if(saved.has(id))saved.delete(id);else saved.add(id);const ok=writeStore('favorites',[...saved]);announce(ok?(saved.has(id)?'お気に入りに追加しました':'お気に入りから外しました'):'この画面にお気に入りを反映しました。ブラウザでの保存は利用できません。');
 if($('[data-detailstar]'))return detailStar(id);
 if(location.hash==='#saved')return results(true);
 const old=document.querySelector('[data-bookmark="'+id+'"]');if(old){old.outerHTML=star(species.get(id));document.querySelector('[data-bookmark="'+id+'"]').focus({preventScroll:true})}}
document.addEventListener('input',e=>{if(e.target.id==='query'){filters.q=e.target.value;announce(results()+'種')}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-enlarge'))return openComparisonImage(species.get(Number(b.dataset.enlarge)));
 if(b.hasAttribute('data-bookmark')||b.hasAttribute('data-detailstar'))return updateStar(Number(b.dataset.bookmark||b.dataset.detailstar));
 if(b.hasAttribute('data-reset')){filters={q:'',family:-1};showCatalog(false).scrollIntoView({behavior:'instant'});$('#query').focus({preventScroll:true});return}
 if(b.hasAttribute('data-family')){filters.family=Number(b.dataset.family);document.querySelectorAll('[data-family]').forEach(c=>{const on=Number(c.dataset.family)===filters.family;c.classList.toggle('on',on);c.setAttribute('aria-pressed',String(on))});announce(results()+'種');return}
 if(b.hasAttribute('data-layout')){layout=b.dataset.layout;writeStore('layout',layout);document.querySelectorAll('[data-layout]').forEach(c=>{c.classList.toggle('on',c.dataset.layout===layout);c.setAttribute('aria-pressed',String(c.dataset.layout===layout))});results(location.hash==='#saved')}
});
document.addEventListener('click',e=>{const a=e.target.closest('a');if(a?.getAttribute('href')==='#catalog'&&location.hash==='#catalog')$('#catalogsection')?.scrollIntoView()});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus()});window.addEventListener('hashchange',route);route();

loadNewJournal();
