'use strict';

async function personalBackup() {
  const rounds = await backupRounds();
  const favorites = [...saved];
  return {format:'armadillo-field-notes', version:1, favorites, rounds};
}

function prepareDownload(backup, target) {
  const old = target.getAttribute('href');
  if (old) URL.revokeObjectURL(old);
  const file = new Blob([JSON.stringify(backup)], {type:'application/json'});
  target.href = URL.createObjectURL(file);
  target.download = 'armadillo-records-' + new Date().toISOString().slice(0,10) + '.json';
  target.hidden = false;
}

document.getElementById('backup-prepare').addEventListener('click', async event => {
  const button = event.currentTarget;
  const target = document.getElementById('backup-save');
  const status = document.getElementById('transfer-status');
  button.disabled = true;
  target.hidden = true;
  status.textContent = '記録を集めています…';
  try {
    const backup = await personalBackup();
    prepareDownload(backup, target);
    status.textContent = 'クイズ' + backup.rounds.length + '回分と、お気に入り' + backup.favorites.length + '種をまとめました。';
  } catch {
    status.textContent = '記録を取得できませんでした。接続を確認してもう一度お試しください。';
  } finally { button.disabled = false; }
});

function backupRounds() { return quizLocalRounds(); }

function validatedRound(r) {
  if (!r || !quizRoundPattern.test(r.id) || !['normal','practice'].includes(r.mode) ||
      typeof r.started !== 'string' || !Number.isFinite(Date.parse(r.started)) ||
      !Array.isArray(r.questions) || r.questions.length !== quizSize ||
      !Array.isArray(r.answers) || r.answers.length > quizSize ||
      !r.answers.every(n=>Number.isInteger(n) && n>=0 && n<4)) throw Error('履歴の形式を確認してください。');
  const questions = r.questions.map(q => {
    if (!q || !quizQuestions.has(q.id) || !Array.isArray(q.order) ||
        q.order.length !== 4 || new Set(q.order).size !== 4 ||
        !q.order.every(n=>Number.isInteger(n) && n>=0 && n<4)) throw Error('この図鑑で照合できない問題があります。');
    return {id:q.id,order:q.order};
  });
  if (new Set(questions.map(q=>q.id)).size !== quizSize) throw Error('問題が重複しています。');
  return {id:r.id, mode:r.mode, started:r.started, questions, answers:r.answers,
    score:r.answers.filter(n=>n===0).length};
}

async function importBackup(file) {
  if (file.size > 24*1024*1024) throw Error('24 MB以下の記録ファイルを選んでください。');
  const data = JSON.parse(await file.text());
  if (data?.format !== 'armadillo-field-notes' || data.version !== 1 ||
      !Array.isArray(data.rounds) || !Array.isArray(data.favorites) ||
      !data.favorites.every(id=>species.has(id))) throw Error('アルマジロ図鑑の記録ファイルを選んでください。');
  await refreshQuizBank();
  const rounds = data.rounds.map(validatedRound);
  let added = 0, skipped = 0;
  for (const r of rounds) {
    const key = quizLocalPrefix+r.id;
    function merge() {
      const old = JSON.parse(localStorage.getItem(key));
      if (old && (old.answers.length >= r.answers.length ||
          !old.answers.every((n,i)=>n===r.answers[i]) ||
          JSON.stringify(old.questions)!==JSON.stringify(r.questions))) { skipped++; return; }
      localStorage.setItem(key, JSON.stringify(r));
      added++;
    }
    if(navigator.locks) await navigator.locks.request(key,merge); else merge();
  }
  const favorites = new Set([...readStore('favorites',[]), ...data.favorites, ...saved]);
  if (!writeStore('favorites',[...favorites])) throw Error('保存領域が足りません。空きを確認して再度読み込んでください。');
  for (const id of favorites) saved.add(id);
  route();
  return 'クイズ' + added + '回分を反映しました。既存の記録を優先したものは' + skipped + '回です。お気に入りは' + favorites.size + '種です。';
}
document.getElementById('backup-import').addEventListener('change', async event => {
  const input=event.currentTarget, file=input.files[0];
  if(!file) return;
  input.disabled=true;
  const status=document.getElementById('transfer-status');
  try { status.textContent=await importBackup(file); }
  catch(e) { status.textContent=e instanceof SyntaxError?'ファイルの内容を読み取れませんでした。':e.message; }
  finally { input.value=''; input.disabled=false; }
});

document.getElementById('transfer-open').addEventListener('click',()=>document.getElementById('transfer-panel').showModal());
