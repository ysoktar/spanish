export function missedQuestions(pool, history){
 const latest=new Map();
 for(const attempt of history) for(const answer of attempt.questions||[]) {
  const key=answer.lesson ? answer.lesson+'\u0000'+answer.question : answer.question;
  if(!latest.has(key))latest.set(key,answer.correct);
 }
 return pool.filter(q=> (latest.get(q.lesson+'\u0000'+q.question) ?? latest.get(q.question))===false);
}

export function normalizeRecall(text){
 return text.normalize('NFC').toLocaleLowerCase('es').trim().replaceAll(/[¿¡?!.,;:]/g,'').replaceAll(/\s+/g,' ');
}

function shuffle(arr){const out=[...arr];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}

export function createQuizSession(pool,count=10){
 const items=shuffle(pool).slice(0,Math.min(Math.max(1,count),pool.length)).map(q=>{
  const order=shuffle(q.options.map((_,i)=>i));
  return {...q,options:order.map(i=>q.options[i]),answer:order.indexOf(q.answer)};
 });
 return {items,current:0,answers:[],finished:false};
}
export function recordQuizAnswer(session,choice){
 if(!session||session.finished||session.answers[session.current]!=null||!Number.isInteger(choice)||choice<0||choice>=session.items[session.current].options.length)return false;
 session.answers[session.current]=choice;
 return true;
}
export function advanceQuiz(session,date){
 if(!session||session.finished||session.answers[session.current]==null)return null;
 if(session.current<session.items.length-1){session.current++;return null}
 session.finished=true;
 const answers=session.items.map((q,i)=>({lesson:q.lesson,question:q.question,correct:session.answers[i]===q.answer}));
 return {date,correct:answers.filter(a=>a.correct).length,total:answers.length,questions:answers};
}
