'use strict';
const exhibitDate = '2026年12月29日';
const guideChapters = [
  {
    title:'アルマジロはどんな動物の仲間？',
    body:'アルマジロは、子に乳を与えて育てる**哺乳類（ほにゅうるい）**です。近い仲間に**ナマケモノとアリクイ**がいます。この3つの仲間をまとめて**異節類（いせつるい）**と呼びます。祖先は南米で進化しました。今のアルマジロは南北アメリカに分布し、国際自然保護連合の専門家グループは**25種**を紹介しています。',
    example:[32,46,47],
    sources:[['国際自然保護連合の専門家グループ｜現生の種と地理的分布','https://xenarthrans.org/species/'],['西オーストラリア大学｜哺乳類の系統と異節類','https://www.uwa.edu.au/study/-/media/Faculties/Science/Docs/Mammalian-clades.pdf#page=4']]
  },
  {
    title:'甲羅が硬くても、どうして背中を曲げられる？',
    body:'甲羅は、皮膚の中にできる**骨の小さな板**を、外側から硬いうろこが覆う仕組みです。背中の帯と帯の間には伸び縮みする皮膚があります。硬い部分と動く部分を合わせることで、体を守りながら背中を曲げられます。体の側面やおなかには毛も生えています。',
    example:[32,33,45],
    sources:[['サンディエゴ動物園｜体と甲羅','https://animals.sandiegozoo.org/animals/armadillo'],['スミソニアン国立動物園｜骨の板とうろこ','https://www.nationalzoo.si.edu/es/animals/screaming-hairy-armadillo']]
  },
  {
    title:'「丸くなるアルマジロ」はどの種？',
    body:'頭と尾までぴたりと閉じて球になれるのは、現生25種のうち**マタコミツオビアルマジロとミツオビアルマジロの2種**です。三角形をした頭と尾の硬い部分が、甲羅に残ったすき間に収まります。ムツオビアルマジロは、走って穴や茂みに逃げ込むことがあります。',
    example:[47,48,45],
    sources:[['ロサンゼルス郡自然史博物館｜丸くなれる2種','https://nhm.org/stories/beautiful-game-collections'],['千葉市動物公園｜ムツオビアルマジロの身の守り方','https://www.city.chiba.jp/zoo/zone/yellow_armadillo.html']]
  },
  {
    title:'何を食べ、いつ活動する？',
    body:'オオアルマジロは前足の爪で土を崩し、主に**アリやシロアリ**を食べます。ムツオビアルマジロは昆虫に加え、植物や小動物なども食べます。活動する時間にも差があります。ピチアルマジロは主に昼に動き、冬には長い休眠に入ります。動物園の夜行性動物展示室では、昼夜の明るさを入れ替えて動く姿を観察できる場合があります。',
    example:[46,45,49],
    sources:[['専門家グループ｜オオアルマジロの食性','https://xenarthrans.org/species/armadillos-2/giant-armadillo/'],['ピチアルマジロの冬眠の研究','https://pubmed.ncbi.nlm.nih.gov/17919955/'],['上野動物園｜昼夜を入れ替えた展示','https://www.tokyo-zoo.net/ueno/blog/12560/index.html']]
  },
  {
    title:'地中の暮らしをどうやって調べる？',
    body:'穴の数だけでは、その穴を何頭が使ったかは分かりません。研究者は**発信器で動物の位置を追う方法**や、穴の前に置いた**自動撮影カメラ**を組み合わせます。ブラジルでは、オオアルマジロが掘り出した土の上で別の動物が休む姿まで記録されました。分布図は「確認された場所」、追跡データは「同じ個体がどう動いたか」を知る手がかりです。',
    example:[27,46],
    sources:[['パンタナール湿原で地上と地下の時間を調べた研究','https://www.sciencedirect.com/science/article/pii/S1616504717302215'],['巣穴を使うほかの動物の調査','https://doi.org/10.1111/btp.12052']]
  },
  {
    title:'大昔にもアルマジロの仲間はいた？',
    body:'南米の化石から知られる**グリプトドン類**（大きな甲羅をもつ、絶滅した植物食の哺乳類）も仲間です。2016年の研究では、ドエディクルスというグリプトドン類の化石から遺伝情報を読み取りました。現生のアルマジロとの比較から、グリプトドン類はアルマジロの系統の中に位置すると分かりました。この図鑑の25種は、今も生きている種の数です。',
    example:[],
    sources:[['Delsuc ほか｜化石に残った遺伝情報から系統を調査','https://pubmed.ncbi.nlm.nih.gov/26906483/']]
  },
  {
    title:'日本の動物園の飼育記録から何が分かる？',
    body:'1965年発表の天王寺動物園の報告では、1頭が土を集めて小山をつくり、中をくりぬいて寝室にしました。上野動物園では**2009年**、マタコミツオビアルマジロの母親が、丸まった子が開くのを待ち、前足の付け根をくわえて運ぶ姿を記録しました。前者の種名は当時の呼称で、後者は種名・日付・個体までたどれます。',
    example:[47],
    sources:[['天王寺動物園の飼育報告｜日本動物園水族館協会','https://www.jaza.jp/literatures/162'],['東京動物園協会｜2009年の出産と子育て','https://www.tokyo-zoo.net/topics/news/ueno/7109_11476_2009-05-08.html']]
  },
  {
    title:'絶滅のおそれと「情報不足」はどう読む？',
    body:'国際自然保護連合の**レッドリスト**（種が野生で絶滅する危険を評価した一覧）は、個体数の減少や分布の狭さなどから区分を決めます。**情報不足**は、危険の程度を決めるだけの資料が足りないという意味です。世界全体と、一つの国や地域の評価は異なることがあります。各種のページでは、どの地域についての記述かを示しました。',
    example:[32,46,48],
    sources:[['国際自然保護連合｜評価区分と基準','https://www.iucnredlist.org/resources/categories-and-criteria']]
  }
];

function exhibitRecords(id) {
  return atlas.exhibits.filter(record => record.id === id);
}
function listedFor(id) {
  return exhibitRecords(id).filter(record => record.status === 'listed');
}
function sourceName(url, s) {
  const official = s.sources.find(item => item[1] === url);
  if (official) return official[0];
  const host = new URL(url).hostname.replace(/^www\./,'');
  if (host === 'xenarthrans.org' && !url.includes('/wp-content/')) return '国際自然保護連合の専門家グループによる解説';
  if (host === 'doi.org') return '研究論文・評価資料を読む';
  if (host.endsWith('tokyo-zoo.net')) return '東京動物園協会の観察記録';
  return '出典を読む（'+host+'）';
}
function exhibitList(records) {
  return '<ul class="facilities">'+records.map(z=>'<li><div class="venue-head"><strong>'+esc(z.name)+'</strong><span>'+esc(z.prefecture)+'</span></div>'+
    (z.area?'<p class="venue-area">'+icon('pin')+esc(z.area)+'</p>':'')+(z.note?'<p>'+esc(z.note)+'</p>':'')+
    '<div class="venue-source">'+ext(z.status==='listed'?'施設の公式案内':'変更を伝える公式情報',z.url)+(z.extraSource?'　'+ext(z.extraSource[0],z.extraSource[1]):'')+'</div></li>').join('')+'</ul>';
}
function pastExhibits(records) {
  if (!records.length) return '';
  return '<details class="exhibit-past"><summary>展示休止・終了の記録（'+records.length+'件）</summary>'+
    records.map(z=>'<div><strong>'+esc(z.name)+'</strong> · '+esc(species.get(z.id).name)+' · '+(z.status==='paused'?'展示休止':'展示終了')+'<p>'+esc(z.note)+'</p>'+ext('公式発表を読む',z.url)+'</div>').join('')+'</details>';
}
function speciesExhibits(s) {
  const records=exhibitRecords(s.id), open=listedFor(s.id);
  return '<section id="profile-japan" class="japan-block"><div class="section-kicker">'+icon('pin')+' 国内展示</div><h2>日本で見られる施設</h2>'+
    (open.length ? '<p>この種の展示が施設の公式案内で確認できたのは<strong>'+open.length+'施設</strong>です。訪問日には各園の当日の案内もご確認ください。</p>'+exhibitList(open)
                 : '<p>この種を一般公開している国内施設は、今回調べた公式情報では確認できませんでした。</p>')+
    pastExhibits(records.filter(z=>z.status!=='listed'))+'<p class="fine">公式情報の確認日　'+exhibitDate+'</p><a class="flatbtn" href="#japan">ほかの種の国内展示を探す</a></section>';
}
function directoryControls() {
  const active=atlas.exhibits.filter(z=>z.status==='listed');
  const geographicOrder='北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
  const prefs=geographicOrder.filter(pref=>active.some(z=>z.prefecture===pref));
  const taxa=[...new Set(active.map(z=>z.id))];
  return '<div class="venue-controls"><label>都道府県<select id="venue-pref"><option value="">全国</option>'+prefs.map(p=>'<option>'+esc(p)+'</option>').join('')+'</select></label>'+
    '<label>アルマジロの種<select id="venue-species"><option value="">すべての種</option>'+taxa.map(id=>'<option value="'+id+'">'+esc(species.get(id).name)+'</option>').join('')+'</select></label></div>';
}
function directoryResults() {
  const pref=$('#venue-pref').value, id=Number($('#venue-species').value);
  const records=atlas.exhibits.filter(z=>z.status==='listed'&&(!pref||z.prefecture===pref)&&(!id||z.id===id));
  const groups=[...new Set(records.map(z=>z.id))];
  const number=new Set(records.map(z=>z.prefecture+'/'+z.name)).size;
  $('#venue-count').textContent=number+'施設・'+groups.length+'種';
  $('#venue-results').innerHTML=groups.length?groups.map(k=>'<section class="venue-group"><div class="venue-title"><div><h2>'+esc(species.get(k).name)+'</h2><span class="latin">'+esc(species.get(k).latin)+'</span></div><a class="flatbtn" href="#species/'+k+'">種の解説</a></div>'+exhibitList(records.filter(z=>z.id===k))+'</section>').join(''):'<div class="empty"><p>この条件で公式の展示情報を確認できた施設はありません。</p><button class="flatbtn" id="clear-venues">全国・すべての種に戻す</button></div>';
  const clear=$('#clear-venues'); if(clear) clear.addEventListener('click',()=>{$('#venue-pref').value='';$('#venue-species').value='';directoryResults()});
}
function showJapan() {
  nav('japan');
  main.innerHTML='<div class="wrap innerpage venue-page"><div class="over">ZOO GUIDE</div><h1 class="pagetitle">日本で見られるアルマジロ</h1>'+
    '<p class="intro">国内の動物園などが展示を案内している種と施設をまとめました。地域を選ぶと、園内のどこで見られるかを調べられます。</p><p class="fine">公式情報の確認日　'+exhibitDate+'　｜　展示場所や公開状況は、動物の体調や工事などで変わります。</p>'+
    directoryControls()+'<p id="venue-count" class="venue-count" role="status"></p><div id="venue-results"></div>'+
    pastExhibits(atlas.exhibits.filter(z=>z.status!=='listed'))+'</div>';
  $('#venue-pref').addEventListener('change',directoryResults);
  $('#venue-species').addEventListener('change',directoryResults);
  directoryResults();
}
function showPrimer(chapter) {
  nav('journal');
  main.innerHTML='<div class="wrap innerpage sourcepage">'+back('journal','読みもの一覧')+
    '<div class="over">ARMADILLO BASICS</div><h1 class="pagetitle">はじめてのアルマジロ</h1><p class="intro">甲羅のしくみ、食べ物、化石からわかった進化まで。気になる問いを選んで読めます。</p>'+
    guideChapters.map((c,i)=>'<details class="primer-item" id="primer-'+(i+1)+'" '+(i===(chapter?Number(chapter)-1:0)?'open':'')+'><summary>'+esc(c.title)+'</summary><div><p>'+rich(c.body)+'</p>'+
      (c.example.length?'<div class="tinylist">'+c.example.map(id=>link(species.get(id).name,id)).join('')+'</div>':'')+
      '<div class="sources">'+sourceList(c.sources)+'</div></div></details>').join('')+
    '<div class="actionset"><a class="action" href="#catalog">25種を探す</a><a class="action" href="#japan">日本の展示を探す</a></div></div>';
}
function extraNotes(s) {
  return s.more.map(([heading,body,url])=>'<section class="note-entry"><h3>'+esc(heading)+'</h3><p>'+rich(body)+'</p>'+
    '<div class="note-source">'+ext(sourceName(url,s),url)+'</div></section>').join('');
}
function profileLinks(s) {
  return '<nav class="profile-links" aria-label="この種のページ内案内">'+
    [['notes','姿と暮らし'],['research','研究と保全'],['japan','日本で見る'+(listedFor(s.id).length?'（'+listedFor(s.id).length+'施設）':'')],['refs','出典']].map(([key,label])=>'<a href="#species/'+s.id+'/'+key+'">'+label+'</a>').join('')+'</nav>';
}
function guideEntrances(){
  return '<div class="entrances"><a href="#primer">'+icon('book')+'はじめてのアルマジロ</a><a href="#japan">'+icon('pin')+'日本で見られる施設</a></div>';
}
