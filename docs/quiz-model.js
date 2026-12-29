const quizSize = 10;
const quizRoundPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
function quizShuffle(values) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
function quizNewRound(id, mode, mistakes, previous, all = [...quizQuestions.keys()]) {
  const focus = mode === 'practice' ? quizShuffle(all.filter(key => mistakes.includes(key))) : [];
  const rest = quizShuffle(all.filter(key => !focus.includes(key)));
  const ids = [...focus, ...rest.filter(key => !previous.includes(key)), ...rest.filter(key => previous.includes(key))];
  return {id, mode, started:new Date().toISOString(), questions:quizShuffle(ids.slice(0,quizSize)).map(id=>({id,order:quizShuffle([0,1,2,3])})), answers:[], score:0};
}
function quizSummary(round) {
  return {id:round.id, mode:round.mode, started:round.started, answered:round.answers.length, score:round.score};
}
function quizApplyAnswer(round, at, choice) {
  if (!Number.isInteger(at) || at < 0 || at >= quizSize || !Number.isInteger(choice) || choice < 0 || choice > 3) return 422;
  if (at < round.answers.length) return round.answers[at] === choice ? 200 : 409;
  if (at !== round.answers.length) return 409;
  round.answers.push(choice);
  if (choice === 0) round.score++;
  return 201;
}
