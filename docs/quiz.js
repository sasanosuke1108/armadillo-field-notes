'use strict';
const quizLocalPrefix='armadillo-quiz-v1:';
const quizPageSize=16;
let quizDraw=0;
let quizCurrent=null;
let quizBusy=false;
let quizStartId=null;

async function refreshQuizBank() {
  const feed = await readAtlasFeed();
  for (const item of feed.questions) quizQuestions.set(item.id, item);
}
function quizLocalRounds() {
  const list=[];
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(quizLocalPrefix)){
      const round=JSON.parse(localStorage.getItem(key));
      if(round && quizRoundPattern.test(round.id) && round.questions?.length===quizSize && Array.isArray(round.answers))list.push(round);
    }
  }
  return list.sort((a,b)=>b.started.localeCompare(a.started)||b.id.localeCompare(a.id));
}
function quizLocalOverview(cursor) {
  const rounds=quizLocalRounds();
  const mistakes=new Set();
  const totals={answers:0,correct:0,finished:0};
  for(const round of rounds){
    totals.answers+=round.answers.length;
    totals.correct+=round.score;
    if(round.answers.length===quizSize)totals.finished++;
    round.answers.forEach((choice,i)=>{if(choice!==0)mistakes.add(round.questions[i].id)});
  }
  const offset=cursor ? Math.max(0,rounds.findIndex(r=>r.id===cursor)+1) : 0;
  const items=rounds.slice(offset,offset+quizPageSize).map(quizSummary);
  return {storage:'device',totals,items,mistakes:[...mistakes],next:offset+items.length<rounds.length?items.at(-1).id:null};
}
async function quizOverviewForUser(cursor) {
  return quizLocalOverview(cursor);
}
async function quizRoundForUser(id,action='',body=null) {
  function localAction(){
    const key=quizLocalPrefix+id;
    let round=JSON.parse(localStorage.getItem(key));
    if(!round && body && !action){
      const old=quizLocalRounds()[0];
      round=quizNewRound(id,body.mode,quizLocalOverview().mistakes,old?old.questions.map(q=>q.id):[]);
      localStorage.setItem(key,JSON.stringify(round));
    }
    if(!round)throw new Error('このブラウザにこの回の記録はありません。');
    if(action==='answers'){
      const status=quizApplyAnswer(round,body.at,body.choice);
      if(status===201)localStorage.setItem(key,JSON.stringify(round));
      if(status===422)throw new Error('選択肢を確認してください。');
    }
    return round;
  }
  if(body && navigator.locks)return navigator.locks.request(quizLocalPrefix+id,localAction);
  return localAction();
}
const quizButton=(label,action,primary=false)=>'<button type="button" class="'+(primary?'action quiz-primary':'flatbtn')+'" data-quiz="'+action+'">'+esc(label)+'</button>';
const quizLink=(label,href,primary=false)=>'<a class="'+(primary?'action quiz-primary':'flatbtn')+'" href="'+esc(href)+'">'+esc(label)+'</a>';
function quizDate(value){
  return new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tokyo'}).format(new Date(value));
}
function quizPath(mode,id,at){return '#quiz/'+mode+'/'+id+(Number.isInteger(at)?'?at='+at:'')}
function quizReturnLink(){
  const p=new URLSearchParams(location.hash.split('?')[1]||'');
  const mode=p.get('from'),id=p.get('round'),at=Number(p.get('at'));
  if(!['play','result'].includes(mode)||!quizRoundPattern.test(id)||!Number.isInteger(at)||at<0||at>=quizSize)return '';
  return '<div class="quiz-return">'+quizLink(mode==='result'?'答え合わせに戻る':'クイズに戻る',quizPath(mode,id,at))+'</div>';
}
function quizReference(q,round,at,mode){
  const href='#'+q.section+'?from='+mode+'&round='+round.id+'&at='+at;
  return '<a class="quiz-source" href="'+esc(href)+'">'+icon('book')+'<span>'+esc(q.label)+'</span></a>';
}
function quizFrame(html){
  main.innerHTML='<div class="wrap innerpage quiz-page">'+html+'<p class="quiz-error" role="alert"></p></div>';
}
function quizHistoryRows(items){
  return items.map(r=>{
    const done=r.answered===quizSize;
    return '<li><a href="'+quizPath(done?'result':'play',r.id)+'"><span><strong>'+esc(quizDate(r.started))+'</strong><small>'+(r.mode==='practice'?'復習':'通常')+' ・ '+(done?'終了':'途中から続ける')+'</small></span><span>'+(done?r.score+' / '+quizSize+' 問正解':r.answered+' / '+quizSize+' 問回答')+'</span></a></li>';
  }).join('');
}
function quizHome(data){
  const {totals,items,mistakes}=data;
  const pending=items.find(r=>r.answered<quizSize);
  const rate=totals.answers?Math.round(100*totals.correct/totals.answers)+'%':'—';
  quizFrame('<div class="quiz-hero"><div><h1 class="pagetitle">アルマジロクイズ</h1>'+
    '<p>甲羅のしくみから動物園の観察記録まで。図鑑から選んだ<strong>'+quizQuestions.size+'問</strong>の中から、毎回<strong>10問の4択</strong>に挑戦できます。</p>'+
    '<div class="quiz-actions">'+quizButton('10問に挑戦する','start',true)+(pending?quizLink('前回の続きから',quizPath('play',pending.id)):'')+'</div></div>'+
    '<figure>'+img(47)+'<figcaption>マタコミツオビアルマジロ</figcaption></figure></div>'+
    '<section class="quiz-records"><h2>学習の記録</h2><div class="quiz-stats"><div><span>完了した回</span><strong>'+totals.finished+' 回</strong></div><div><span>累計の正解</span><strong>'+totals.correct+' / '+totals.answers+' 問</strong></div><div><span>正答率</span><strong>'+rate+'</strong></div></div>'+
    '<p class="fine">'+(data.storage==='account'?'回答は1問ごとにアカウントに保存されます。':'回答は1問ごとにこのブラウザに保存されます。ブラウザのデータを消去すると記録も消えます。')+'</p>'+
    (mistakes.length?'<div class="quiz-practice">'+quizButton('間違えた問題を優先して10問','practice')+'<span>これまでに間違えた問題は'+mistakes.length+'問です。</span></div>':'')+'</section>'+
    '<section class="quiz-records"><h2>挑戦履歴</h2>'+(items.length?'<ul class="quiz-history">'+quizHistoryRows(items)+'</ul>'+quizMore(data.next):'<p>最初の10問に挑戦すると、ここで回答を振り返れます。</p>')+'</section>');
}
function quizMore(next){return next?'<button class="flatbtn" type="button" data-quiz="more" data-cursor="'+esc(next)+'">以前の履歴を表示</button>':''}
function quizPageNumber(round) {
  const p=new URLSearchParams(location.hash.split('?')[1]||'');
  const requested=p.get('at');
  const next=round.answers.length;
  return Math.min(quizSize-1,next,requested!==null && /^\d$/.test(requested)?Number(requested):next);
}
function quizPlay(round){
  const at=quizPageNumber(round), item=round.questions[at], q=quizQuestions.get(item.id);
  const answered=at<round.answers.length, chosen=round.answers[at], right=chosen===0;
  const buttons=item.order.map((choice,i)=>{
    const correct=answered&&choice===0, wrong=answered&&choice===chosen&&!right;
    const mark=correct?(right?'あなたの回答・正解':'正解'):wrong?'あなたの回答・不正解':'';
    return '<button type="button" data-quiz="pick" data-choice="'+choice+'" data-at="'+at+'" class="quiz-choice'+(correct?' is-right':wrong?' is-wrong':'')+'" '+(answered?'disabled':'')+'><span class="quiz-letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(q.choices[choice])+'</span>'+(mark?'<strong class="quiz-choice-mark">'+mark+'</strong>':'')+'</button>';
  }).join('');
  const next=at===quizSize-1?quizLink('10問の結果を見る',quizPath('result',round.id),true):quizLink('次の問題へ',quizPath('play',round.id,at+1),true);
  setBackLink('quiz','クイズのトップ');
  quizFrame('<div class="quiz-question"><div class="quiz-step"><span>'+(round.mode==='practice'?'復習':'アルマジロクイズ')+'</span><strong>第 '+(at+1)+' 問 / '+quizSize+' 問</strong></div>'+
    '<progress aria-label="回答した問題数" max="'+quizSize+'" value="'+round.answers.length+'"></progress><h1 id="quiz-prompt" tabindex="-1">'+esc(q.prompt)+'</h1>'+
    (answered?'':'<p class="fine">答えを一つ選ぶと、正解と解説が表示されます。</p>')+'<div class="quiz-choices" role="group" aria-labelledby="quiz-prompt">'+buttons+'</div>'+
    (answered?'<section class="quiz-feedback '+(right?'is-right':'is-wrong')+'" tabindex="-1"><h2>'+(right?'正解です':'不正解です')+'</h2><p><strong>正解　'+esc(q.choices[0])+'</strong></p><p>'+esc(q.why)+'</p>'+quizReference(q,round,at,'play')+'</section><div class="quiz-actions">'+next+'</div>':'')+'</div>');
}
function quizResult(round){
  if(round.answers.length!==quizSize){location.replace(quizPath('play',round.id));return}
  const at=quizPageNumber(round);
  const details=round.questions.map((item,i)=>{
    const q=quizQuestions.get(item.id), choice=round.answers[i], correct=choice===0;
    return '<details class="quiz-review" id="review-'+i+'" '+(location.hash.includes('?at=')&&at===i?'open':'')+'><summary><span class="quiz-status '+(correct?'right':'wrong')+'">'+(correct?'正解':'不正解')+'</span><span><small>第'+(i+1)+'問</small>'+esc(q.prompt)+'</span></summary><div><p>あなたの回答　<strong>'+esc(q.choices[choice])+'</strong></p>'+(!correct?'<p>正解　<strong>'+esc(q.choices[0])+'</strong></p>':'')+'<p>'+esc(q.why)+'</p>'+quizReference(q,round,i,'result')+'</div></details>';
  }).join('');
  setBackLink('quiz','クイズのトップ');
  quizFrame('<div class="quiz-score"><h1 class="pagetitle">クイズの結果</h1><p><strong>'+round.score+'</strong> / '+quizSize+' 問正解</p><span>'+esc(quizDate(round.started))+' 開始</span></div><h2>答え合わせ</h2>'+details+'<div class="quiz-actions">'+quizButton('もう一度10問に挑戦','start',true)+(round.score<quizSize?quizButton('間違えた問題を優先して10問','practice'):'')+quizLink('挑戦履歴を見る','#quiz')+'</div>');
  if(location.hash.includes('?at='))document.getElementById('review-'+at)?.scrollIntoView({block:'center'});
}
async function showQuiz(mode,id){
  nav('quiz');
  const serial=++quizDraw, routeHash=location.hash;
  quizCurrent=null;
  quizFrame('<p role="status">クイズの記録を読み込んでいます…</p>');
  try {
    if((mode==='play'||mode==='result')&&quizRoundPattern.test(id)){
      const round=await quizRoundForUser(id);
      if(round.questions.some(q=>!quizQuestions.has(q.id)))await refreshQuizBank();
      if(serial!==quizDraw||routeHash!==location.hash)return;
      quizCurrent=round;
      if(mode==='play'){
        history.replaceState(null,'',quizPath('play',round.id,quizPageNumber(round)));
        quizPlay(round);
      }else quizResult(round);
    }else{
      const [data]=await Promise.all([quizOverviewForUser(),refreshQuizBank()]);
      if(serial===quizDraw&&routeHash===location.hash)quizHome(data);
    }
  }catch(e){
    if(serial===quizDraw&&routeHash===location.hash)quizFrame('<h1 class="pagetitle">アルマジロクイズ</h1><p>'+esc(e.message)+'</p>'+quizButton('もう一度読み込む','reload')+' '+quizLink('クイズのトップ','#quiz'));
  }
}
document.addEventListener('click',async event=>{
  const btn=event.target.closest('[data-quiz]');
  if(!btn||quizBusy)return;
  const action=btn.dataset.quiz, initialHash=location.hash;
  quizBusy=true;btn.disabled=true;
  try{
    if(action==='start'||action==='practice'){
      const mode=action==='practice'?'practice':'normal';
      if(quizStartId?.mode!==mode)quizStartId={mode,id:crypto.randomUUID()};
      const round=await quizRoundForUser(quizStartId.id,'',{mode});
      quizStartId=null;
      if(location.hash===initialHash)location.hash=quizPath('play',round.id,0);
    }else if(action==='pick'&&quizCurrent){
      const round=await quizRoundForUser(quizCurrent.id,'answers',{at:Number(btn.dataset.at),choice:Number(btn.dataset.choice)});
      if(location.hash===initialHash){
        quizCurrent=round;quizPlay(round);
        document.querySelector('.quiz-feedback')?.focus({preventScroll:true});
      }
    }else if(action==='more'){
      const data=await quizOverviewForUser(btn.dataset.cursor);
      if(location.hash===initialHash){
        document.querySelector('.quiz-history').insertAdjacentHTML('beforeend',quizHistoryRows(data.items));
        btn.outerHTML=quizMore(data.next);
      }
    }else if(action==='reload'){route()}
  }catch(e){
    if(location.hash===initialHash){
      const message=document.querySelector('.quiz-error');
      if(message)message.textContent='記録を確認できませんでした。もう一度お試しください。';
    }
  }finally{quizBusy=false;btn.disabled=false}
});
