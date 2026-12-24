/* İspanyolca 001–004 Atlası · yerel tarayıcı uygulaması */
const COURSES=['001','002','003','004'];
const courseCls=c=>'c'+c;
const $=s=>document.querySelector(s);
const E=escapeHtml;
const icon=name=>`<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const disk={get(k,f){try{return JSON.parse(localStorage.getItem('hola_'+k))??f}catch{return f}},set(k,v){try{localStorage.setItem('hola_'+k,JSON.stringify(v))}catch{/* depolama kapalı: kaydetmeden devam */}}};
const completed=new Set(disk.get('completed',[]));
const writingDrafts=disk.get('writing',{});
const checked=disk.get('writingChecks',{});
const quizHistory=disk.get('quizHistory',[]);
const state={course:disk.get('course',''),query:'',verbView:'one',verbSearch:'',verbKind:'all',verbSelected:'ser',verbShowAll:false,verbReveal:true,verbTense:'pres',verbCourse:'all',vocabView:'list',vocabCourse:'all',vocabGroup:'all',vocabSearch:'',vocabHide:false,vocabLimit:90,cardIndex:0,cardFlipped:false,cardOrder:null,writingSelected:'',grammarCourse:'',grammarSearch:'',grammarOpen:false,quizMode:'all',quizSession:null,quizFilter:'',quizCount:10};
const COURSE_INFO={
 '001':{level:'A1',title:'Temel iletişim',text:'Kendini tanıt, basit cümleler kur.'},
 '002':{level:'A1',title:'Günlük hayat',text:'Rutinini, planlarını ve geçmişini anlat.'},
 '003':{level:'A2',title:'Deneyimler',text:'Geçmişi, ilişkileri ve kuralları ifade et.'},
 '004':{level:'A2',title:'Hikâyeler ve planlar',text:'Olayları anlat, öner, geleceği konuş.'}
};
function reviewSection(){
 const missed=missedQuestions(questions,quizHistory);
 if(!missed.length)return '';
 const counts=new Map();
 for(const q of missed)counts.set(q.lesson,(counts.get(q.lesson)||0)+1);
 const worst=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,count])=>({l:lessons.find(x=>x.id===id),count})).filter(x=>x.l);
 return `<section class="section"><div class="section-heading"><h2>${missed.length} yanlışın tekrar bekliyor</h2><button class="btn primary" data-action="quiz-mode-go" data-id="weak">Yanlışları çöz</button></div><div class="card rows">${worst.map(({l,count})=>lessonRow(l,{note:count+' soru'})).join('')}</div></section>`;
}
const route=()=>{const r=location.hash.replace(/^#\/?/,'');return r||'home'};
const safeDecode=value=>{try{return decodeURIComponent(value)}catch{return value}};
const pathLink=id=>'#/lesson/'+encodeURIComponent(id);
const groupTitle=l=>l.course==='001'?'Temel konular':l.course==='002'?(l.week>=12?'Son konular':'Hafta '+l.week):`Grup ${l.week} · ${a2Units[l.week-1].title}`;
const shortTitle=l=>l.title.replace(/^(Hafta \d+|Ünite \d+|Son konular) · /,'');
function groupLessons(list){const groups=[];for(const l of list){const key=l.course+groupTitle(l);if(groups.at(-1)?.key!==key)groups.push({key,name:groupTitle(l),course:l.course,lessons:[]});groups.at(-1).lessons.push(l)}return groups}
const nextLesson=(list=lessons)=>list.find(l=>!completed.has(l.id));
const currentCourse=()=>COURSES.includes(state.course)?state.course:(nextLesson()||lessons[0]).course;
function setCourse(c){state.course=c;disk.set('course',c)}
// Bütün listelerde aynı ders satırı: dersler, kitap haritası, arama, fiil dersleri, tekrar.
function lessonRow(l,{n='',next=false,note=''}={}){
 const done=completed.has(l.id);
 return `<a class="row${done?' is-done':''}${next?' is-next':''}" href="${pathLink(l.id)}"><span class="row-n${n?'':' '+courseCls(l.course)}">${done?icon('check'):n||l.course}</span><span><strong>${E(shortTitle(l))}</strong><span>${note?E(note)+' · ':''}${E(l.subtitle)}</span></span>${icon('next')}</a>`;
}
const pageHead=(title,lead='',back='')=>`<div class="page-head">${back}<h1>${title}</h1>${lead?`<p>${lead}</p>`:''}</div>`;
const segLink=(items,cur,label)=>`<nav class="seg" aria-label="${label}">${items.map(([id,href,text])=>`<a href="${href}" class="${id===cur?'active':''}"${id===cur?' aria-current="true"':''}>${text}</a>`).join('')}</nav>`;
const segButtons=(items,cur,action,label)=>`<div class="seg" role="group" aria-label="${label}">${items.map(([id,text])=>`<button type="button" class="${id===cur?'active':''}" aria-pressed="${id===cur}" data-action="${action}" data-id="${id}">${text}</button>`).join('')}</div>`;
const option=(value,text,cur)=>`<option value="${E(value)}"${value===cur?' selected':''}>${E(text)}</option>`;
const lessonCount=c=>lessons.filter(l=>c==='all'||l.course===c).length;
const doneCount=c=>lessons.filter(l=>(c==='all'||l.course===c)&&completed.has(l.id)).length;
const btnLink=(href,label,cls='primary')=>`<a class="btn ${cls}" href="${href}">${label}</a>`;
const lower=s=>String(s).toLocaleLowerCase('tr');
const noteLink=id=>'#/notes/'+encodeURIComponent(id);
const slideLink=id=>'#/slides/'+encodeURIComponent(id);
const lessonsFor=n=>n.pages?lessons.filter(l=>l.pages.some(p=>n.pages.includes(p))):lessons.filter(l=>l.course==='002'&&l.week===n.week);
const noteText=n=>[n.title,n.summary,...n.blocks.flatMap(b=>[b.h||'',b.text||'',...(b.head||[]),...(b.rows||[]).flat()])].join(' ');
// #toast sayfada hep durur (role=status); yalnız metni değişince ekran okuyucu da duyurur.
function toast(message){const el=$('#toast');clearTimeout(toast.timer);el.textContent=message;toast.timer=setTimeout(()=>{el.textContent=''},2600)}
function markCurrent(a,on){a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
// Kenar çubuğu: açık bir ders varsa o kursun ders listesini de gösterir.
function updateSidebar(){
 const current=route(),name=current.split(/[/?]/)[0];
 const open=name==='lesson'?lessons.find(l=>l.id===safeDecode(current.slice(7))):null;
 $('#lesson-nav').innerHTML=open?groupLessons(lessons.filter(l=>l.course===open.course)).map(g=>`<h2>${E(g.name)}</h2>`+g.lessons.map(l=>`<a href="${pathLink(l.id)}" data-lesson-link="${E(l.id)}"><span>${E(shortTitle(l))}</span>${completed.has(l.id)?icon('check'):''}</a>`).join('')).join(''):'';
 document.querySelectorAll('.primary-nav a').forEach(a=>markCurrent(a,a.dataset.nav===(name==='lesson'?'courses':name)));
 document.querySelectorAll('[data-lesson-link]').forEach(a=>{const on=a.dataset.lessonLink===open?.id;markCurrent(a,on);if(on){const box=$('#lesson-nav');box.scrollTop=a.offsetTop-box.offsetTop-box.clientHeight/3}});
}
function renderHome(){
 const last=lessons.find(l=>l.id===disk.get('lastLesson',''));
 const next=last&&!completed.has(last.id)?last:nextLesson()||lessons[0];
 const started=Boolean(last)||completed.size>0;
 return `${pageHead('İspanyolca öğren')}
 <section class="continue" aria-labelledby="start-heading"><div><p>${started?'Kaldığın yer':'Buradan başla'} · İSP ${next.course} · ${E(groupTitle(next))}</p><h2 id="start-heading">${E(shortTitle(next))}</h2><p>${E(next.subtitle)}</p></div><a class="btn" href="${pathLink(next.id)}">${started?'Devam et':'İlk derse başla'} ${icon('next')}</a></section>
 ${reviewSection()}
 <section class="section"><h2>Kurslar</h2><div class="course-grid">${COURSES.map(c=>{const {level,title,text}=COURSE_INFO[c],done=doneCount(c),all=lessonCount(c);return `<a class="card course-card" href="#/courses?course=${c}"><span><span class="pill ${courseCls(c)}">İSP ${c} · ${level}</span></span><strong>${title}</strong><span class="sub">${text}</span><span class="course-card-foot"><progress max="${all}" value="${done}" aria-label="İSP ${c} ilerlemesi"></progress><span>${done} / ${all} ders</span></span></a>`}).join('')}</div></section>
 <section class="section"><h2>Çalışma araçları</h2><div class="tools">${[['grammar','rules','Gramer kuralları'],['verbs','table','Fiil çekimleri'],['vocab','cards','Kelimeler'],['practice','test','Test çöz'],['writing','pen','Yazma'],['book','map','Kitap haritası']].map(([id,i,title])=>`<a class="card tool" href="#/${id}">${icon(i)}<span>${title}</span></a>`).join('')}</div></section>`;
}
function renderCourseList(){
 const requested=new URLSearchParams(route().split('?')[1]).get('course');
 if(COURSES.includes(requested))setCourse(requested);
 // Eski ya da bozuk bağlantı (course=all gibi) ilk kursu açar.
 const course=requested&&!COURSES.includes(requested)?COURSES[0]:currentCourse(),shown=lessons.filter(l=>l.course===course),groups=groupLessons(shown),next=nextLesson(shown);
 const {level,title}=COURSE_INFO[course],done=doneCount(course);
 const count=g=>g.lessons.filter(l=>completed.has(l.id)).length;
 return `${pageHead('Dersler')}${segLink(COURSES.map(c=>[c,'#/courses?course='+c,c]),course,'Kurs')}
 <section class="card course-bar"><div class="course-bar-top"><div><h2>${title}</h2><p class="sub">İSP ${course} · ${level} · ${done} / ${shown.length} ders bitti</p></div>${next?btnLink(pathLink(next.id),(done?'Sıradaki: ':'Başla: ')+E(shortTitle(next))):'<span class="pill">Kurs tamamlandı</span>'}</div><progress max="${shown.length}" value="${done}" aria-label="Kurs ilerlemesi"></progress></section>
 ${groups.length>1?`<nav class="jump" aria-label="${course==='002'?'Haftalar':'Gruplar'}">${groups.map((g,k)=>`<a href="#grp-${k}" data-anchor="grp-${k}" class="${count(g)===g.lessons.length?'done':''}" aria-label="${E(g.name)}">${E(k?g.name.replace(/^(Hafta|Grup) (\d+).*/,'$2').replace(' konular',''):g.name.replace(/ · .*/,''))}</a>`).join('')}</nav>`:''}
 ${groups.map((g,k)=>`<section class="group" id="grp-${k}"><div class="group-head"><h2>${E(g.name)}</h2><span>${count(g)} / ${g.lessons.length}</span></div><div class="card rows">${g.lessons.map(l=>lessonRow(l,{n:String(shown.indexOf(l)+1),next:l===next})).join('')}</div></section>`).join('')}`;
}
// "✗ yanlış → ✓ doğru" satırı: yanlış kırmızı ve çizili, doğru yeşil.
const mistakeHtml=m=>{const [bad,good]=m.split(' → ');return good&&/^✗/.test(bad)?`<span class="g-bad">${inlineMd(bad.replace(/^✗\s*/,''))}</span> → <span class="g-good">${inlineMd(good.replace(/^✓\s*/,''))}</span>`:inlineMd(m)};
function inlineMd(t){return E(t).replaceAll(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}
function explainHtml(l){
 const lines=lessonText[l.id]||[l.explain];let out='',i=0,forcedTense=null,hN=0;
 while(i<lines.length){const t=lines[i];
  if(t.startsWith('## ')){out+=`<h2 id="b${hN++}">${inlineMd(t.slice(3))}</h2>`;i++;continue}
  if(t.startsWith('@ ')){forcedTense=t.slice(2).trim();i++;continue}
  if(t.startsWith('! ')){out+=`<p class="note"><strong>Dikkat:</strong> ${inlineMd(t.slice(2))}</p>`;i++;continue}
  const grab=re=>{const g=[];while(i<lines.length&&re.test(lines[i]))g.push(lines[i++]);return g};
  if(/^- /.test(t)){out+=`<ul>${grab(/^- /).map(x=>`<li>${mistakeHtml(x.slice(2))}</li>`).join('')}</ul>`;continue}
  if(/^\d+\. /.test(t)){out+=`<ol>${grab(/^\d+\. /).map(x=>`<li>${inlineMd(x.replace(/^\d+\. /,''))}</li>`).join('')}</ol>`;continue}
  if(t.startsWith('|')){const rows=grab(/^\|/).map(x=>x.replaceAll(/^\||\|$/g,'').split('|').map(c=>c.trim()));out+=tableHtml(rows[0],rows.slice(1),inlineMd,forcedTense);forcedTense=null;continue}
  out+=`<p>${inlineMd(t)}</p>`;i++}
 return `<div class="explain">${out}</div>`;
}
function lessonToc(l){
 const heads=(lessonText[l.id]||[]).filter(t=>t.startsWith('## ')).map((t,k)=>({id:'b'+k,t:t.slice(3).replaceAll('**','')}));
 return [...(heads.length?heads:[{id:'aciklama',t:'Konu anlatımı'}]),...(l.table?[{id:'tablo',t:'Özet tablo'}]:[]),{id:'ornekler',t:'Örnek cümleler'},...(lessonNotes(l).length?[{id:'tum-ornekler',t:'Ek örnekler'}]:[]),{id:'dene',t:'Kendini dene'}];
}
const tocLinks=toc=>toc.map(x=>`<a href="#${x.id}" data-anchor="${x.id}">${E(x.t)}</a>`).join('');
const tocChips=toc=>`<nav class="lesson-toc" aria-label="Bu sayfadaki bölümler"><div class="toc-chips">${tocLinks(toc)}</div></nav>`;
const tocSide=(toc,extra='')=>`<aside class="lesson-side"><h2>Bu sayfada</h2><nav aria-label="Bu sayfada">${tocLinks(toc)}</nav>${extra}</aside>`;
const examplesHtml=rows=>`<ul class="examples">${rows.map(([es,tr])=>`<li><strong lang="es">${E(es)}</strong><span>${E(tr)}</span></li>`).join('')}</ul>`;
const rulesHtml=(rows,cls='rule-list')=>`<dl class="${cls}">${rows.map(([a,b])=>`<div><dt>${E(a)}</dt><dd>${E(b)}</dd></div>`).join('')}</dl>`;
function lessonNotes(l){return (lessonSources[l.id]||[]).map(id=>notebook.find(n=>n.id===id)||slides.find(n=>n.id===id)).filter(Boolean)}
function sourcesHtml(l){
 const materials=lessonNotes(l);
 if(!materials.length)return '';
 return `<section id="tum-ornekler" class="lesson-material"><h2>Ek örnekler</h2>${materials.flatMap(n=>n.blocks).map((b,i)=>renderBlock(b,i,'uygulama')).join('')}</section>`;
}
function recallExamples(examples){
 return examples.slice(0,3).map(([es,tr],i)=>`<form class="recall-form recall-task" data-recall-answer="${E(es)}"><label for="recall-${i}">${E(tr)}</label><input class="input" id="recall-${i}" lang="es" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="İspanyolcasını yaz" required/><div class="button-row"><button class="btn primary" type="submit">Kontrol et</button><button class="btn ghost" type="button" data-action="recall-reveal">Cevabı gör</button></div><div class="recall-result" role="status"></div><p class="recall-model" hidden><strong lang="es">${E(es)}</strong></p></form>`).join('');
}
function checkRecall(form){
 const input=form.querySelector('input');
 const expected=form.dataset.recallAnswer;
 const result=form.querySelector('.recall-result');
 const exact=normalizeRecall(input.value)===normalizeRecall(expected);
 result.textContent=exact?'Örnek cevapla eşleşti.':'Örnekle karşılaştır. Farklı bir doğru çeviri de mümkün; çekimi, kelime sırasını ve aksanları kontrol et.';
 form.querySelector('.recall-model').hidden=false;
}
function renderLesson(id){
 const l=lessons.find(x=>x.id===id);
 if(!l)return pageHead('Ders bulunamadı')+btnLink('#/courses','Derslere dön');
 disk.set('lastLesson',l.id);
 const idx=lessons.indexOf(l),next=lessons[idx+1],prev=lessons[idx-1],toc=lessonToc(l),done=completed.has(l.id);
 const count=questions.filter(q=>q.lesson===l.id).length;
 return `${pageHead(E(shortTitle(l)),E(l.subtitle),`<a class="back" href="#/courses?course=${l.course}">${icon('prev')} İSP ${l.course} · ${E(groupTitle(l))}</a>`)}${tocChips(toc)}
 <div class="lesson-layout"><div class="lesson-body">
 <section id="aciklama">${explainHtml(l)}</section>
 ${lessonText[l.id]?'':`<section id="kurallar"><h2>Kurallar</h2>${rulesHtml(l.rules)}</section>`}
 ${l.table?`<section id="tablo"><h2>Özet tablo</h2>${tableHtml(l.table.headers,l.table.rows,E,l.table.tense)}</section>`:''}
 <section id="ornekler"><h2>Örnek cümleler</h2>${examplesHtml(l.examples)}</section>
 ${sourcesHtml(l)}
 <section id="dene"><h2>Kendini dene</h2>${recallExamples(l.examples)}<p class="note section"><strong>İpucu:</strong> ${E(l.tip)}</p></section>
 <section id="ders-sonu"><div class="button-row">${done?`<button class="btn ghost" data-action="mark" data-id="${E(l.id)}">${icon('check')} Tamamlandı, geri al</button>`:`<button class="btn primary" data-action="mark-next" data-id="${E(l.id)}" data-next="${next?E(next.id):''}">${icon('check')} Tamamladım${next?', sıradakine geç':''}</button>`}${count?`<button class="btn ghost" data-action="practice-lesson" data-id="${E(l.id)}">Bu konudan ${count} soru çöz</button>`:''}</div>${next?`<div class="card rows next-card">${lessonRow(next,{note:'Sıradaki ders'})}</div>`:''}${prev?`<a class="prev-link" href="${pathLink(prev.id)}">← Önceki: ${E(shortTitle(prev))}</a>`:''}</section>
 </div>${tocSide(toc)}</div>`;
}
// Fiil sayfası: kurs ayrımı ve zaman seçimi.
const P6=['yo','tú','él / ella / usted','nosotros/as','vosotros/as','ellos / ustedes'],P4=['tú','vosotros/as','usted','ustedes'];
const tensePersons=t=>t==='ger'?['gerundio']:t==='imp'||t==='impneg'?P4:P6;
const tenseInfo=t=>TENSES.find(x=>x.id===t)||TENSES[0];
// Her çekimin ilk öğretildiği kurs ve o çekimi anlatan dersler.
const TENSE_LESSONS={pres:['001-presente','002-duzensiz','002-reflexivos'],ger:['002-gerundio','002-gerundio-ref'],imp:['002-imperativo','002-imperativo-ref'],perf:['002-perfecto-hoy','002-perfecto','003-perfecto-experiencias'],indef:['002-indefinido','002-indef-duzensiz','002-andalucia','003-indefinido-irregular'],impf:['004-imperfecto','004-tres-pasados'],fut:['004-futuro','004-si-futuro'],cond:['004-condicional'],subj:['004-subjuntivo'],impneg:['004-imperativo-negativo']};
const tenseAllowed=t=>state.verbCourse==='all'||state.verbShowAll||tenseCourse(t)<=state.verbCourse;
const curTense=()=>tenseAllowed(state.verbTense)?state.verbTense:'pres';
const tenseLessons=t=>(TENSE_LESSONS[t]||[]).map(id=>lessons.find(l=>l.id===id)).filter(Boolean);
const tenseCourse=t=>tenseLessons(t)[0]?.course||'001';
const tenseTag=t=>`<span class="pill ${courseCls(tenseCourse(t))}">${tenseCourse(t)}</span>`;
const tenseLessonLinks=t=>`<p class="lesson-links"><span class="sub">Bu çekimin dersleri:</span>${tenseLessons(t).map(l=>`<a class="link" href="${pathLink(l.id)}">${E(shortTitle(l))}</a>`).join('')}</p>`;
function markForm(v,t,i,f){if(!state.verbReveal)return '••••';if(t==='perf')return markPerfect(v.lemma,f)??E(f);if(t==='impneg')return markNegative(v.lemma,i,f)??E(f);return markIrregular(v.lemma,t,i,f)}
// Fiilin derslerde ilk geçtiği yer (dersler 001 → 004 sırasıyla taranır).
const lessonPlainText=l=>[l.title,l.subtitle,l.explain,...l.rules.flat(),...l.examples.flat(),...(l.table?[...l.table.headers,...l.table.rows.flat()]:[]),...(lessonText[l.id]||[])].join(' ').toLowerCase();
const LESSON_TEXT_CACHE={};
function verbFirstLesson(v){
 if(v._first!==undefined)return v._first;
 const lemma=v.lemma.toLowerCase(),re=new RegExp('(^|[^a-záéíóúñü])'+lemma+'([^a-záéíóúñü]|$)');
 const hit=lessons.find(l=>re.test(LESSON_TEXT_CACHE[l.id]??=lessonPlainText(l)))||null;
 return v._first=hit;
}
const verbCourse=v=>verbFirstLesson(v)?.course||(/dönüşlü|→|özel/.test(v.kind)?'002':'001');
const COLOR_KEY='<p class="legend-line"><mark class="irr">Kırmızı</mark> düzensiz kısım, <span class="end">yeşil</span> çekim eki, <span class="pron">mavi</span> dönüşlü zamir, <span class="aux">mor</span> haber.</p>';
const participleCell=v=>state.verbReveal?markIrregular(v.lemma,'part',0,participle(v.lemma)):'••••';
// Bir zaman, bütün fiiller.
function verbTable(list){
 const t=curTense(),info=tenseInfo(t),heads=tensePersons(t),perf=t==='perf',cols=heads.length+1+(perf?1:0);
 const row=v=>{const f=conjugate(v,t);return `<tr><td class="sticky-col"><button class="link-btn" data-action="verb-open" data-id="${E(v.lemma)}" lang="es">${E(v.lemma)}</button><span>${E(v.tr)}</span></td>${perf?`<td lang="es">${participleCell(v)}</td>`:''}${heads.map((_,i)=>`<td lang="es">${f[i]!=null?markForm(v,t,i,f[i]):'—'}</td>`).join('')}</tr>`};
 const body=[...new Set(list.map(v=>v.kind))].map(k=>`<tr class="group-row"><td colspan="${cols}"><span>${E(k)}</span></td></tr>${list.filter(v=>v.kind===k).map(row).join('')}`).join('');
 return `<div class="section-heading" id="cekim-tablosu"><div><h2>${E(info.name)}</h2><p class="sub">${E(info.tr)} · ${list.length} fiil</p></div>${revealButton()}</div>${tenseLessonLinks(t)}${COLOR_KEY}<div class="table-scroller"><table class="conj-table"><thead><tr><th class="sticky-col">Fiil</th>${perf?'<th>participio</th>':''}${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
}
const revealButton=()=>`<button class="btn ghost" data-action="verb-reveal">${state.verbReveal?'Çekimleri gizle':'Çekimleri göster'}</button>`;
// Bir fiil, bütün zamanlar: her zaman kendi küçük tablosunda.
function verbChart(v){
 const card=(title,tr,tag,rows)=>`<section class="card tense-card"><header><div>${title}<span>${E(tr)}</span></div>${tag}</header><table><tbody>${rows}</tbody></table></section>`;
 const line=(person,html)=>`<tr><th scope="row">${E(person)}</th><td lang="es">${html}</td></tr>`;
 const cards=TENSES.filter(x=>x.id!=='ger'&&tenseAllowed(x.id)).map(x=>{const f=conjugate(v,x.id);return card(`<button class="link-btn" data-action="verb-tense" data-id="${x.id}">${E(x.name)}</button>`,x.tr,tenseTag(x.id),tensePersons(x.id).map((h,i)=>line(h,f[i]!=null?markForm(v,x.id,i,f[i]):'—')).join(''))});
 if(tenseAllowed('ger'))cards.push(card('<strong>Gerundio ve participio</strong>','-arak / -mış biçimleri',tenseTag('ger'),line('gerundio',markForm(v,'ger',0,conjugate(v,'ger')[0]))+line('participio',participleCell(v))));
 const hidden=TENSES.filter(x=>!tenseAllowed(x.id));
 return `${COLOR_KEY}<div class="tense-grid">${cards.join('')}</div>${hidden.length?`<p class="section sub">İSP ${state.verbCourse} seçili, sonraki kurslardaki ${hidden.length} çekim gizli. <button class="link-btn link" data-action="verb-showall">Hepsini göster</button></p>`:''}`;
}
function renderVerbs(){
 const q=lower(state.verbSearch),table=state.verbView==='table';
 const filtered=verbs.filter(v=>(state.verbCourse==='all'||verbCourse(v)===state.verbCourse)&&(state.verbKind==='all'||v.kind.includes(state.verbKind))&&lower(v.lemma+' '+v.tr+' '+v.kind).includes(q));
 const v=filtered.find(x=>x.lemma===state.verbSelected)||filtered[0],first=v&&verbFirstLesson(v);
 const tenseSelect=`<label class="field"><span>Zaman</span><select class="input" id="verb-tense">${COURSES.map(c=>{const ts=TENSES.filter(x=>tenseCourse(x.id)===c&&tenseAllowed(x.id));return ts.length?`<optgroup label="İSP ${c}">${ts.map(x=>option(x.id,x.name,curTense())).join('')}</optgroup>`:''}).join('')}</select></label>`;
 const one=()=>`<div class="verb-layout"><div class="card verb-list" role="group" aria-label="Fiiller">${filtered.map(x=>`<button class="verb-choice ${x===v?'active':''}" aria-pressed="${x===v}" data-action="verb-select" data-id="${E(x.lemma)}"><strong lang="es">${E(x.lemma)}</strong><span>${E(x.tr)}</span></button>`).join('')}</div><div class="verb-detail"><div class="verb-head"><div><h2 lang="es">${E(v.lemma)}</h2><p>${E(v.tr)} <span class="sub">· ${E(v.kind)}</span></p>${first?`<p class="small sub">İlk geçtiği ders: <a class="link" href="${pathLink(first.id)}">${E(shortTitle(first))}</a></p>`:''}</div>${revealButton()}</div>${v.kind.includes('özel')?'<p class="note" style="margin-bottom:16px"><strong>Dikkat:</strong> gustar, doler gibi fiiller me/te/le/nos/os/les + gusta(n)/duele(n) kalıbıyla kullanılır; aşağıdakiler fiilin kendi çekimidir.</p>':''}${verbChart(v)}</div></div>`;
 return `${pageHead('Fiil çekimleri')}${segButtons([['one','Tek fiil'],['table','Tüm fiiller']],state.verbView,'verb-view','Görünüm')}
 <div class="toolbar"><label class="field wide"><span>Fiil ya da Türkçesi</span><input type="search" class="input" id="verb-search" value="${E(state.verbSearch)}" placeholder="dormir, yatmak…" autocomplete="off" /></label>${table?tenseSelect:''}<label class="field"><span>Kurs</span><select class="input" id="verb-course">${option('all','Tüm kurslar',state.verbCourse)}${COURSES.map(c=>option(c,'İSP '+c,state.verbCourse)).join('')}</select></label><label class="field"><span>Fiil türü</span><select class="input" id="verb-kind">${option('all','Tüm türler',state.verbKind)}${['düzenli','düzensiz','yo','e→ie','o→ue','e→i','dönüşlü','özel yapı'].map(x=>option(x,x,state.verbKind)).join('')}</select></label></div>
 ${!v?'<div class="card empty">Eşleşen fiil yok. Aramayı ya da süzgeçleri değiştir.</div>':table?verbTable(filtered):one()}`;
}
function wordPool(){return vocabulary.filter(g=>(state.vocabCourse==='all'||g.course===state.vocabCourse)&&(state.vocabGroup==='all'||g.group===state.vocabGroup)).flatMap(g=>g.items.map(w=>({...w,group:g.group,course:g.course}))).filter(w=>(w.es+' '+w.tr).toLocaleLowerCase('tr').includes(state.vocabSearch.toLocaleLowerCase('tr')))}
// Karıştırılmış kart sırası, havuz değişince kendiliğinden bozulmasın diye sözcük anahtarıyla tutulur.
function cardPool(){const pool=wordPool();if(!state.cardOrder)return pool;return pool.map(w=>[state.cardOrder.get(w.es+w.tr)??0,w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
function renderVocab(){
 const pool=cardPool(),n=pool.length,groups=vocabulary.filter(g=>state.vocabCourse==='all'||g.course===state.vocabCourse);
 if(state.cardIndex>=n)state.cardIndex=0;
 const cur=pool[state.cardIndex];
 const list=()=>{
  const shown=wordPool().slice(0,state.vocabLimit),byGroup=new Map();
  for(const w of shown)byGroup.set(w.group,[...(byGroup.get(w.group)||[]),w]);
  return `<div class="button-row between"><span class="sub">${n} kelime ve kalıp</span><button class="btn ghost" data-action="vocab-hide" aria-pressed="${state.vocabHide}">${state.vocabHide?'Türkçeyi göster':'Türkçeyi gizle'}</button></div><div class="${state.vocabHide?'hide-tr':''}">${[...byGroup].map(([name,ws])=>`<section class="group"><div class="group-head"><h2>${E(name)}</h2></div><div class="vocab-grid">${ws.map(w=>`<div class="word"${state.vocabHide?' tabindex="0"':''}><strong lang="es">${E(w.es)}</strong><span>${E(w.tr)}</span></div>`).join('')}</div></section>`).join('')}</div>${n>shown.length?`<p class="section" style="text-align:center"><button class="btn ghost" data-action="vocab-more">Daha fazla göster (${n-shown.length} kaldı)</button></p>`:''}`;
 };
 const card=()=>`<div class="card-stage"><button class="flashcard" data-action="card-flip">${state.cardFlipped?`<span class="answer-word">${E(cur.tr)}</span><span class="sub" lang="es">${E(cur.es)}</span>`:`<span class="main-word" lang="es">${E(cur.es)}</span><span class="sub">Türkçesi için dokun</span>`}</button><div class="card-controls"><button class="btn ghost" data-action="card-prev" aria-label="Önceki kart">${icon('prev')}</button><span>${state.cardIndex+1} / ${n}</span><button class="btn primary" data-action="card-next" aria-label="Sonraki kart">${icon('next')}</button></div><div class="button-row between"><span class="small sub">${E(cur.group)}</span><button class="btn ghost" data-action="card-shuffle">${icon('shuffle')} ${state.cardOrder?'Sıraya diz':'Karıştır'}</button></div></div>`;
 return `${pageHead('Kelimeler')}${segButtons([['list','Liste'],['cards','Kartlar']],state.vocabView,'vocab-view','Görünüm')}
 <div class="toolbar"><label class="field wide"><span>Kelime ara</span><input type="search" id="vocab-search" class="input" value="${E(state.vocabSearch)}" placeholder="zanahoria, havuç…" autocomplete="off" /></label><label class="field"><span>Kurs</span><select id="vocab-course" class="input">${option('all','Tüm kurslar',state.vocabCourse)}${COURSES.map(c=>option(c,'İSP '+c,state.vocabCourse)).join('')}</select></label><label class="field"><span>Konu</span><select id="vocab-group" class="input">${option('all','Tüm konular',state.vocabGroup)}${groups.map(g=>option(g.group,`${g.group} (${g.items.length})`,state.vocabGroup)).join('')}</select></label></div>
 ${!n?'<div class="card empty">Eşleşen kelime yok. Aramayı ya da süzgeçleri değiştir.</div>':state.vocabView==='cards'?card():list()}`;
}
function questionsForMode(){
 if(state.quizFilter)return questions.filter(q=>q.lesson===state.quizFilter);
 if(COURSES.includes(state.quizMode))return questions.filter(q=>q.lesson.startsWith(state.quizMode));
 if(state.quizMode==='weak')return missedQuestions(questions,quizHistory);
 return questions;
}
function startQuiz(){
 const session=createQuizSession(questionsForMode(),state.quizCount);
 if(!session.items.length){toast('Bu filtrede soru bulunamadı');return}
 state.quizSession=session;
 render();
}
function answerQuiz(i){
 if(!recordQuizAnswer(state.quizSession,i))return;
 render();
 document.querySelector('[data-action=quiz-next]')?.focus?.();
}
function nextQuiz(){
 const result=advanceQuiz(state.quizSession,new Date().toISOString());
 if(result){quizHistory.unshift(result);if(quizHistory.length>25)quizHistory.length=25;disk.set('quizHistory',quizHistory)}
 render();
}
function retryQuiz(){
 const {items,answers}=state.quizSession,missed=items.filter((q,i)=>answers[i]!==q.answer);
 state.quizSession=createQuizSession(missed,missed.length);render();window.scrollTo(0,0);
}
function renderQuiz(){
 const s=state.quizSession;
 if(!s){
  const pool=questionsForMode(),topic=lessons.find(l=>l.id===state.quizFilter),missed=missedQuestions(questions,quizHistory).length;
  return `${pageHead('Test ve tekrar','Her cevaptan sonra doğrusunu ve nedenini görürsün.')}
 <div class="card quiz-setup"><div class="field"><span>Konu</span>${topic?`<div class="button-row"><strong>${E(shortTitle(topic))}</strong><button class="link-btn link" data-action="quiz-mode" data-id="all">Tüm konulara dön</button></div>`:`<div class="chips" role="group" aria-label="Konu">${[['all','Hepsi'],...COURSES.map(c=>[c,'İSP '+c]),['weak',`Yanlışlarım (${missed})`]].map(([key,text])=>`<button class="chip ${state.quizMode===key?'active':''}" aria-pressed="${state.quizMode===key}" data-action="quiz-mode" data-id="${key}">${text}</button>`).join('')}</div>`}</div>
 <label class="field"><span>Soru sayısı</span><select id="quiz-count" class="input">${[5,10,15,20].map(n=>`<option value="${n}"${state.quizCount===n?' selected':''}>${n} soru</option>`).join('')}</select></label>
 <button class="btn primary" data-action="quiz-start" ${pool.length?'':'disabled'}>Başlat</button><p class="small sub">${pool.length?`${pool.length} soru içinden rastgele seçilir.`:'Tekrar bekleyen yanlışın yok. Başka bir konu seç.'}</p></div>
 ${quizHistory.length?`<section class="section"><h2>Son testlerin</h2><div class="table-scroller" style="max-width:640px"><table><tbody>${quizHistory.slice(0,6).map(x=>`<tr><td>${new Date(x.date).toLocaleDateString('tr-TR',{day:'numeric',month:'long'})}</td><td><strong>${x.correct} / ${x.total}</strong> doğru</td></tr>`).join('')}</tbody></table></div></section>`:''}<p class="section"><a class="link" href="./final.html">Çalışma kâğıdı arşivi</a></p>`;
 }
 if(s.finished){
  const isRight=i=>s.answers[i]===s.items[i].answer,correct=s.items.filter((q,i)=>isRight(i)).length,missed=correct<s.items.length;
  const order=[...s.items.keys()].sort((a,b)=>isRight(a)-isRight(b));
  return `${pageHead('Sonuçların')}<div class="card card-pad stack-gap"><div class="score"><strong>${correct} / ${s.items.length}</strong><span>${missed?(correct>=s.items.length*.7?'İyi gidiyorsun.':'Yanlışlarının kurallarına bir daha bak.'):'Hepsi doğru!'}</span></div><div class="button-row">${missed?'<button class="btn primary" data-action="quiz-retry">Yanlışları tekrar çöz</button>':''}<button class="btn ${missed?'ghost':'primary'}" data-action="quiz-new">Yeni test</button></div></div>
 <section class="section"><h2>Cevaplar</h2><div class="answers">${order.map(i=>{const q=s.items[i],ok=isRight(i);return `<div class="card card-pad ${ok?'is-right':'is-wrong'}"><h3>${E(q.question)}</h3>${ok?'':`<p><span class="sub">Senin cevabın:</span> <span class="g-bad">${E(q.options[s.answers[i]])}</span></p>`}<p><span class="sub">Doğrusu:</span> <span class="g-good">${E(q.options[q.answer])}</span></p><p class="sub">${E(q.why)}</p>${ok?'':`<a class="link" href="${pathLink(q.lesson)}">Kuralı yeniden oku</a>`}</div>`}).join('')}</div></section>`;
 }
 const q=s.items[s.current],chosen=s.answers[s.current],answered=chosen!=null;
 const mark=i=>!answered?'':i===q.answer?'<span class="option-mark" aria-label="Doğru cevap">✓</span>':i===chosen?'<span class="option-mark" aria-label="Senin cevabın, yanlış">×</span>':'';
 return `<div class="quiz"><div class="quiz-top"><strong>Soru ${s.current+1} / ${s.items.length}</strong><button class="link-btn sub" data-action="quiz-new">Testten çık</button></div><progress max="${s.items.length}" value="${s.current+(answered?1:0)}" aria-label="Test ilerlemesi"></progress><h1 class="quiz-question">${E(q.question)}</h1><div class="quiz-options">${q.options.map((opt,i)=>`<button class="option ${answered?(i===q.answer?'correct':i===chosen?'wrong':''):''}" ${answered?'disabled':''} data-action="quiz-answer" data-choice="${i}"><span class="letter">${'ABCD'[i]}</span><span>${E(opt)}</span>${mark(i)}</button>`).join('')}</div>${answered?`<div id="quiz-feedback" class="quiz-feedback ${chosen===q.answer?'correct':'wrong'}"><strong>${chosen===q.answer?'Doğru!':'Doğrusu: '+E(q.options[q.answer])}</strong><p>${E(q.why)}</p><a class="link" href="${pathLink(q.lesson)}">Konu: ${E(shortTitle(lessons.find(l=>l.id===q.lesson)))}</a></div><div class="quiz-next"><button class="btn primary" data-action="quiz-next" aria-describedby="quiz-feedback">${s.current===s.items.length-1?'Sonuçları gör':'Sonraki soru'}</button></div>`:'<p class="small sub kbd-hint" style="margin-top:16px">Klavyede A–D ya da 1–4, sonra Enter.</p>'}</div>`;
}
const countWords=text=>text.trim()?text.trim().split(/\s+/).length:0;
function renderWriting(){
 const w=currentPrompt(),draft=writingDrafts[w.id]||'',hasDraft=p=>Boolean(writingDrafts[p.id]?.trim());
 const byCourse=COURSES.map(c=>[c,writingPrompts.filter(p=>p.course===c)]).filter(([,ps])=>ps.length);
 return `${pageHead('Yazma','Bir görev seç, kendi cümlelerini yaz. Metnin kendiliğinden bu cihaza kaydedilir.')}
 <div class="writing-layout"><div class="writing-list">${byCourse.map(([c,ps])=>`<h2>İSP ${c}</h2>${ps.map(p=>`<button class="writing-item ${p.id===w.id?'active':''}" aria-pressed="${p.id===w.id}" data-action="writing-select" data-id="${p.id}"><span>${E(p.title)}</span>${hasDraft(p)?icon('pen'):''}</button>`).join('')}`).join('')}</div>
 <label class="field writing-pick"><span>Görev</span><select class="input" id="writing-select">${byCourse.map(([c,ps])=>`<optgroup label="İSP ${c}">${ps.map(p=>option(p.id,p.title+(hasDraft(p)?' (taslak var)':''),w.id)).join('')}</optgroup>`).join('')}</select></label>
 <div class="stack-gap"><div><h2>${E(w.title)}</h2><p>${E(w.prompt)}</p></div><div class="field"><span>Örnek başlangıç</span><div class="model" lang="es">${E(w.starter)}</div></div>
 <div class="field"><label for="writing-input" class="button-row between small sub"><strong>Senin metnin</strong><span id="word-count">${countWords(draft)} kelime</span></label><textarea id="writing-input" class="input" placeholder="Escribe aquí…" lang="es">${E(draft)}</textarea></div>
 <div><h3>Bitirmeden bak</h3>${w.check.map((c,i)=>`<label class="check-row"><input type="checkbox" data-action="write-check" data-check="${i}" ${checked[w.id+'-'+i]?'checked':''} /> <span>${E(c)}</span></label>`).join('')}</div>
 <div class="button-row"><button class="btn primary" data-action="writing-copy">Metni kopyala</button><button class="btn ghost" data-action="writing-export">TXT indir</button></div></div></div>`;
}
function renderBlock(b,i,prefix='blok'){
 const id=prefix+'-'+i;
 if(b.t==='note')return `<p class="note" id="${id}"><strong>Dikkat:</strong> ${E(b.text)}</p>`;
 return `<div id="${id}"><h3>${E(b.h)}</h3>${b.t==='pairs'?examplesHtml(b.rows):b.t==='rules'?rulesHtml(b.rows):tableHtml(b.head,b.rows,E,b.tense)}</div>`;
}
function lessonUnits(l,book='A1'){if(book==='A2')return /^00[34]$/.test(l.course)&&!A2_EXTRA.has(l.id)?[l.week]:[];const m=l.source.match(/Nuevo Prisma A1 Ünite\s*([\d–\-, ve]+)/);if(!m)return [];const out=new Set();for(const part of m[1].split(/,| ve /)){const r=part.trim().split(/[–-]/).map(Number);if(r[0]){for(let u=r[0];u<=(r[1]||r[0]);u++)out.add(u)}}return [...out]}
// Gramer sayfası: bütün derslerin kuralları, hataları ve ipuçları tek yerde.
function lessonMistakes(l){const t=lessonText[l.id]||[];const i=t.findIndex(x=>x.startsWith('## Sık yapılan hatalar'));if(i<0)return [];const out=[];for(let k=i+1;k<t.length&&!t[k].startsWith('## ');k++)if(t[k].startsWith('- '))out.push(t[k].slice(2));return out}
function renderGrammar(){
 const q=lower(state.grammarSearch.trim()),course=COURSES.includes(state.grammarCourse)?state.grammarCourse:currentCourse();
 const shown=lessons.filter(l=>q?lower([l.title,l.subtitle,...l.rules.flat(),l.tip,...lessonMistakes(l)].join(' ')).includes(q):l.course===course);
 const open=state.grammarOpen||(q&&shown.length<=3);
 const item=l=>`<details class="g-item"${open?' open':''}><summary><span><strong>${E(shortTitle(l))}</strong><span>${E(l.subtitle)}</span></span>${icon('next')}</summary><div class="g-body">${rulesHtml(l.rules,'g-rules')}${lessonMistakes(l).length?`<div><h3>Sık yapılan hatalar</h3><ul>${lessonMistakes(l).map(m=>`<li>${mistakeHtml(m)}</li>`).join('')}</ul></div>`:''}<p class="note"><strong>İpucu:</strong> ${E(l.tip)}</p><p><a class="link" href="${pathLink(l.id)}">Ayrıntılı anlatım</a></p></div></details>`;
 return `${pageHead('Gramer kuralları','Konuya dokun: kural, sık yapılan hatalar ve ipucu açılır.')}
 ${segButtons(COURSES.map(c=>[c,c]),q?'':course,'grammar-course','Kurs')}
 <div class="toolbar"><label class="field"><span>Bütün kurslarda ara</span><input type="search" id="grammar-search" class="input" value="${E(state.grammarSearch)}" placeholder="gustar, por, subjuntivo…" autocomplete="off" /></label><button class="btn ghost" data-action="grammar-open" aria-pressed="${state.grammarOpen}">${state.grammarOpen?'Hepsini kapat':'Hepsini aç'}</button></div>
 ${q&&shown.length?`<p class="sub">${shown.length} konu bulundu.</p>`:''}
 ${groupLessons(shown).map(g=>`<section class="group"><div class="group-head"><h2>${E(g.name)}</h2>${q?`<span class="pill ${courseCls(g.course)}">İSP ${g.course}</span>`:''}</div><div class="card rows">${g.lessons.map(item).join('')}</div></section>`).join('')||'<div class="card empty">Eşleşen kural yok. Başka bir kelime dene.</div>'}`;
}
// Ünitenin kendi dersleri L(...) içindeki gruptan gelir; see: tekrar için başka gruptaki dersler.
const a2Units=[
 {page:8,title:'Tanışma ve öğrenme',goal:'Kendini tanıt, neden İspanyolca öğrendiğini açıkla, görüş ve öneri bildir.',see:['001-presente']},
 {page:20,title:'Geçmiş deneyimler',goal:'Bir seyahati anlat ve değerlendir, telefonda konuş.',see:['002-indefinido','002-indef-duzensiz']},
 {page:32,title:'Bugün neler oldu?',goal:'Bugünkü olayları ve deneyimlerini anlat, nesne zamirlerini kullan.',see:['002-perfecto','002-pronombres']},
 {page:44,title:'Bir hayatın hikâyesi',goal:'Bir biyografi anlat, iki geçmiş zamanı ayır, özgeçmiş yaz.',see:[]},
 {page:56,title:'İlginç yerler ve kurallar',goal:'İnsanları ve yerleri karşılaştır, izin ve yasakları açıkla.',see:[]},
 {page:68,title:'Eskiden nasıldık?',goal:'Geçmişteki alışkanlıkları ve anıları anlat, bugünle karşılaştır.',see:[]},
 {page:80,title:'Hikâye anlatma',goal:'Olayın arka planıyla olayın kendisini ayır, kişileri ve eşyaları betimle.',see:['004-anecdotas']},
 {page:92,title:'Gelecek ve çevre',goal:'Tahminde bulun, söz ver, koşula bağlı planlar kur, hava durumunu anlat.',see:[]},
 {page:104,title:'Öneriler ve sağlık',goal:'Tavsiye ver, kibarca iste, doktorda ve eczanede konuş.',see:['003-conectores']},
 {page:116,title:'Haberler ve anılar',goal:'Haber ve anı anlat, şaşkınlık ve olasılık belirt.',see:['004-tres-pasados']},
 {page:128,title:'İzin, talimat ve emir',goal:'İzin iste ve ver, emirleri nesne zamirleriyle kullan.',see:['002-imperativo']},
 {page:140,title:'Dilekler ve yardımlaşma',goal:'Dileklerini söyle, yardım iste ve teklif et.',see:['001-saber']}
];
// Sitede olan ama Nuevo Prisma A2'de ayrı konu olarak işlenmeyen dersler.
const A2_EXTRA=new Set(['003-indefinidos','003-apocope','003-estilo-indirecto']);
function renderBook(){
 const book=new URLSearchParams(route().split('?')[1]).get('book')==='A1'?'A1':'A2';
 const unit=(title,page,description,items)=>items.length?`<section class="group"><div class="group-head"><h2>${E(title)}</h2>${page?`<span>s. ${page}</span>`:''}</div>${description?`<p>${E(description)}</p>`:''}<div class="card rows">${items.map(l=>lessonRow(l)).join('')}</div></section>`:'';
 const inUnit=n=>lessons.filter(l=>lessonUnits(l,book).includes(n));
 const units=book==='A2'
  ?a2Units.map((u,i)=>unit(`${i+1}. ${u.title}`,u.page,u.goal,[...inUnit(i+1),...lessons.filter(l=>u.see.includes(l.id))])).join('')+unit('Kitapta olmayan ek konular','','Derslerde ve sınavlarda işine yarar.',lessons.filter(l=>A2_EXTRA.has(l.id)))
  :Array.from({length:12},(_,i)=>unit(`Ünite ${i+1}`,'','',inUnit(i+1))).join('');
 return `${pageHead('Kitap haritası',`Nuevo Prisma ${book} ünitelerinin bu sitedeki karşılıkları.${book==='A2'?' Sayfa numaraları öğrenci kitabınındır (Edinumen, 2013).':''}`)}${segLink([['A1','#/book?book=A1','Prisma A1'],['A2','#/book?book=A2','Prisma A2']],book,'Kitap')}${units}`;
}
function renderNote(id,kind='notes'){
 const list=kind==='slides'?slides:notebook,link=kind==='slides'?slideLink:noteLink;
 const n=list.find(x=>x.id===id);if(!n)return pageHead('Not bulunamadı')+btnLink('#/courses','Derslere dön');
 const idx=list.indexOf(n),prev=list[idx-1],next=list[idx+1],related=lessonsFor(n);
 const toc=n.blocks.map((b,i)=>({id:'blok-'+i,t:b.t==='note'?'Dikkat':b.h}));
 return `${pageHead(E(n.title),E(n.summary),`<a class="back" href="#/courses?course=${n.course}">${icon('prev')} İSP ${n.course} · Ek uygulama</a>`)}${tocChips(toc)}<div class="lesson-layout"><div class="lesson-body"><section class="lesson-material">${n.blocks.map((b,i)=>renderBlock(b,i)).join('')}</section>${related.length?`<section><h2>İlgili dersler</h2><div class="card rows">${related.map(l=>lessonRow(l)).join('')}</div></section>`:''}<section><div class="button-row between">${prev?btnLink(link(prev.id),'← '+E(prev.title),'ghost'):''}${next?btnLink(link(next.id),E(next.title)+' →','ghost'):''}</div></section></div>${tocSide(toc)}</div>`;
}
const SEARCH_IDEAS=['gustar','ser','por','pretérito','saat','havuç','imperativo','tener que'];
const searchTips=()=>`<div class="chips">${SEARCH_IDEAS.map(x=>`<button class="chip" data-action="search-for" data-id="${x}">${x}</button>`).join('')}</div>`;
function renderSearch(){
 const query=lower(state.query.trim());
 const box=`<div class="search-box" style="margin-bottom:22px">${icon('search')}<input type="search" id="search-input" class="input" value="${E(state.query)}" placeholder="Konu, fiil ya da kelime" autocomplete="off" aria-label="Tüm içerikte ara" /></div>`;
 if(!query)return `${pageHead('Ara')}${box}<p class="sub" style="margin-bottom:12px">Örneğin:</p>${searchTips()}`;
 const has=text=>lower(text).includes(query);
 // Başlığında geçen dersler önce, yalnız metninde geçenler sonra.
 const hits=lessons.filter(l=>has(lessonPlainText(l)+' '+lessonNotes(l).map(noteText).join(' '))).map(l=>[has(l.title)?0:has(l.subtitle)?1:2,l]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const words=vocabulary.flatMap(g=>g.items).filter(w=>has(w.es+' '+w.tr)),acts=verbs.filter(v=>has(v.lemma+' '+v.tr));
 const part=(title,n,html)=>n?`<section class="section"><div class="group-head"><h2>${title}</h2><span>${n}</span></div>${html}</section>`:'';
 return `${pageHead('“'+E(state.query)+'”')}${box}${hits.length+words.length+acts.length?'':`<p style="margin-bottom:12px">Hiçbir şey bulunamadı. Daha kısa yaz ya da şunlardan birini dene:</p>${searchTips()}`}
 ${part('Fiiller',acts.length,`<div class="chips">${acts.slice(0,30).map(v=>`<button class="chip" data-action="verb-open" data-id="${E(v.lemma)}"><strong lang="es">${E(v.lemma)}</strong>&nbsp;<span class="sub">${E(v.tr)}</span></button>`).join('')}</div>`)}
 ${part('Kelimeler',words.length,`<div class="vocab-grid">${words.slice(0,30).map(w=>`<div class="word"><strong lang="es">${E(w.es)}</strong><span>${E(w.tr)}</span></div>`).join('')}</div>`)}
 ${part('Dersler',hits.length,`<div class="card rows">${hits.map(l=>lessonRow(l)).join('')}</div>`)}`;
}
const ROUTES={
 home:renderHome,courses:renderCourseList,lesson:renderLesson,verbs:renderVerbs,grammar:renderGrammar,vocab:renderVocab,
 practice:renderQuiz,writing:renderWriting,book:renderBook,search:renderSearch,
 // Eski bağlantılar: tek not hâlâ açılır, liste sayfaları derslere gider.
 notes:id=>id?renderNote(id):renderCourseList(),
 slides:id=>id?renderNote(id,'slides'):renderCourseList()
};
// render() içeriği yeniden yazınca odak kaybolur; aynı denetim yeni içerikte varsa odak ona döner.
function focusKey(el){
 if(!el||!$('#app').contains(el))return null;
 if(el.id)return '#'+CSS.escape(el.id);
 const {action,id,choice}=el.dataset;
 return action?`[data-action="${action}"]`+(id?`[data-id="${CSS.escape(id)}"]`:'')+(choice?`[data-choice="${choice}"]`:''):null;
}
// Seçili fiili kendi listesinde görünür kılar; sayfayı oynatmaz.
function revealInList(el){
 const box=el?.parentElement;if(!box)return;
 const a=el.getBoundingClientRect(),b=box.getBoundingClientRect();
 if(a.left<b.left||a.right>b.right)box.scrollLeft+=a.left-b.left-(b.width-a.width)/2;
 if(a.top<b.top||a.bottom>b.bottom)box.scrollTop+=a.top-b.top-(b.height-a.height)/2;
}
const readBar=document.createElement('div');readBar.id='read-progress';document.body.append(readBar);
function render(){
 const r=route(),name=r.split(/[/?]/)[0],arg=r[name.length]==='/'?safeDecode(r.slice(name.length+1)):'';
 const focus=focusKey(document.activeElement);
 const lists=['.writing-list','.verb-list'].map(sel=>[sel,$('#app '+sel)]).filter(([,el])=>el).map(([sel,el])=>[sel,el.scrollLeft,el.scrollTop]);
 $('#app').innerHTML=(Object.hasOwn(ROUTES,name)?ROUTES[name]:renderHome)(arg);
 for(const [sel,scrollLeft,scrollTop] of lists)Object.assign($('#app '+sel)??{},{scrollLeft,scrollTop});
 if(focus)$('#app').querySelector(focus)?.focus({preventScroll:true});
 updateSidebar();
 $('#status-text').textContent=`${doneCount('all')} / ${lessons.length} ders bitti`;
 const title=pageTitle(r);
 $('#topbar-title').textContent=title;
 document.title=name==='home'?'HOLA · İspanyolca Atlası':title+' · HOLA';
 const tab=name==='lesson'?'courses':name;
 document.querySelectorAll('.bottom-nav [data-tab]').forEach(a=>markCurrent(a,a.dataset.tab===tab));
 updateScrollHints();updateRead();
 revealInList($('#app .verb-choice.active'));
}
function pageTitle(r){
 if(r.startsWith('lesson/')){const l=lessons.find(x=>x.id===safeDecode(r.slice(7)));return l?l.title.replace(/^(Hafta \d+|Ünite \d+|Son konular) · /,''):'Ders'}
 if(r.startsWith('notes/')){const n=notebook.find(x=>x.id===safeDecode(r.slice(6)));return n?n.title:'Konu'}
 if(r.startsWith('slides/')){const n=slides.find(x=>x.id===safeDecode(r.slice(7)));return n?n.title:'Konu'}
 return ({home:'Ana sayfa',courses:'Dersler',verbs:'Fiil çekimleri',grammar:'Gramer kuralları',vocab:'Kelimeler',practice:'Test ve tekrar',writing:'Yazma',notes:'Dersler',slides:'Dersler',book:'Kitap haritası',search:'Arama'})[r.split(/[/?]/)[0]]||'HOLA';
}
// Dar ekranda sığmayan tablo önce satır kartlarına bölünür (stackable), bölünemiyorsa yana kayar ve kenarı solar.
function updateScrollHints(){
 for(const el of document.querySelectorAll('.table-scroller')){
  if(!el.clientWidth)continue;
  el.classList.remove('stack');
  if(el.classList.contains('stackable')&&innerWidth<=600)el.classList.toggle('stack',tableTooTight(el));
  const can=el.scrollWidth>el.clientWidth+2;
  el.classList.toggle('can-scroll',can);
  el.classList.toggle('at-end',!can||el.scrollLeft+el.clientWidth>=el.scrollWidth-2);
  if(can){el.tabIndex=0;el.setAttribute('role','region');el.setAttribute('aria-label','Yana kaydırılabilen tablo')}else for(const a of ['tabindex','role','aria-label'])el.removeAttribute(a);
 }
}
// Taşan ya da hücreleri dört satırdan uzun kıran üç ve daha çok sütunlu tablo okunmaz.
function tableTooTight(el){
 if(el.scrollWidth>el.clientWidth+2)return true;
 const row=el.querySelector('tbody tr');
 return row?.children.length>2&&[...el.querySelectorAll('tbody tr')].some(r=>r.offsetHeight>112);
}
document.addEventListener('scroll',e=>{const el=e.target;if(el&&el.classList&&el.classList.contains('table-scroller'))el.classList.toggle('at-end',el.scrollLeft+el.clientWidth>=el.scrollWidth-2)},true);
window.addEventListener('resize',()=>{updateScrollHints();if(menuOpen()&&innerWidth>900)setMenu(false)});
function navigate(url){location.hash=url;render();window.scrollTo({top:0,behavior:'instant'})}
function copyText(txt){if(navigator.clipboard?.writeText){navigator.clipboard.writeText(txt).then(()=>toast('Kopyalandı')).catch(()=>toast('Kopyalama izni verilmedi'))}else{const input=document.createElement('textarea');input.value=txt;document.body.append(input);input.select();document.execCommand('copy');input.remove();toast('Kopyalandı')}}
function downloadText(name,text){const blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
const scrollMode=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
function setMenu(open,opener){
 $('#sidebar').classList.toggle('open',open);
 $('#mobile-backdrop').classList.toggle('active',open);
 for(const sel of ['.page-column','.bottom-nav','#to-top'])$(sel).inert=open;
 document.querySelectorAll('[aria-controls=sidebar]').forEach(b=>b.setAttribute('aria-expanded',open));
 if(open){setMenu.opener=opener;$('#close-menu').focus()}else{setMenu.opener?.focus({preventScroll:true});setMenu.opener=null}
}
const menuOpen=()=>$('#sidebar').classList.contains('open');
function setCompleted(id,done){if(done)completed.add(id);else completed.delete(id);disk.set('completed',[...completed])}
function openQuizSetup(mode,lesson=''){state.quizMode=mode;state.quizFilter=lesson;state.quizSession=null}
function moveCard(step){const n=wordPool().length;state.cardIndex=(state.cardIndex+step+n)%n;state.cardFlipped=false;render()}
function resetCards(){state.cardIndex=0;state.cardFlipped=false;state.vocabLimit=90}
const currentPrompt=()=>writingPrompts.find(p=>p.id===state.writingSelected)||writingPrompts.find(p=>p.course===currentCourse())||writingPrompts[0];
const currentDraft=()=>writingDrafts[currentPrompt().id]||'';
function selectPrompt(id){state.writingSelected=id;render()}
function openVerb(id){Object.assign(state,{verbSelected:id,verbView:'one',verbSearch:'',verbKind:'all',verbCourse:'all'})}
// data-action="ad" taşıyan düğmeler; id düğmenin data-id değeridir.
const ACTIONS={
 'recall-reveal':(id,el)=>{el.closest('form').querySelector('.recall-model').hidden=false},
 'mark':id=>{const done=!completed.has(id);setCompleted(id,done);render();toast(done?'Ders tamamlandı':'İşaret kaldırıldı')},
 'mark-next':(id,el)=>{setCompleted(id,true);toast('Ders tamamlandı');if(el.dataset.next)location.hash=pathLink(el.dataset.next);else render()},
 'practice-lesson':id=>{openQuizSetup(state.quizMode,id);navigate('#/practice')},
 'verb-select':id=>{state.verbSelected=id;render()},
 'verb-showall':()=>{state.verbShowAll=true;render()},
 'verb-tense':id=>{state.verbTense=id;state.verbView='table';render();$('#cekim-tablosu')?.scrollIntoView({behavior:'instant',block:'center'})},
 'verb-view':id=>{state.verbView=id;render()},
 'verb-open':id=>{openVerb(id);navigate('#/verbs')},
 'verb-reveal':()=>{state.verbReveal=!state.verbReveal;render()},
 'vocab-view':id=>{state.vocabView=id;render()},
 'vocab-more':()=>{state.vocabLimit+=180;render()},
 'card-shuffle':()=>{state.cardOrder=state.cardOrder?null:new Map(vocabulary.flatMap(g=>g.items).map(w=>[w.es+w.tr,Math.random()]));state.cardIndex=0;state.cardFlipped=false;render()},
 'grammar-course':id=>{state.grammarCourse=id;state.grammarSearch='';render()},
 'grammar-open':()=>{state.grammarOpen=!state.grammarOpen;render()},
 'search-for':id=>{state.query=id;$('#global-search').value=id;render()},
 'vocab-hide':()=>{state.vocabHide=!state.vocabHide;render()},
 'card-flip':()=>{state.cardFlipped=!state.cardFlipped;render()},
 'card-next':()=>moveCard(1),
 'card-prev':()=>moveCard(-1),
 'quiz-mode-go':id=>{openQuizSetup(id);navigate('#/practice')},
 'quiz-mode':id=>{openQuizSetup(id);render()},
 'quiz-start':startQuiz,
 'quiz-answer':(id,el)=>answerQuiz(Number(el.dataset.choice)),
 'quiz-next':nextQuiz,
 'quiz-retry':retryQuiz,
 'quiz-new':()=>{state.quizSession=null;render()},
 'writing-select':selectPrompt,
 'writing-copy':()=>copyText(currentDraft()),
 'writing-export':()=>downloadText('ispanyolca_'+currentPrompt().id+'.txt',currentDraft())
};
document.addEventListener('click',e=>{
 const anchor=e.target.closest('[data-anchor]');
 if(anchor){e.preventDefault();document.getElementById(anchor.dataset.anchor)?.scrollIntoView({behavior:scrollMode(),block:'start'});return}
 if(menuOpen()&&e.target.closest('.sidebar a'))setMenu(false);
 const el=e.target.closest('[data-action]');
 if(el)ACTIONS[el.dataset.action]?.(el.dataset.id,el);
});
document.addEventListener('submit',e=>{if(!e.target.matches('.recall-form'))return;e.preventDefault();checkRecall(e.target)});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='verb-kind'){state.verbKind=t.value;render()}
 if(t.id==='verb-tense'){state.verbTense=t.value;render()}
 if(t.id==='writing-select')selectPrompt(t.value);
 if(t.id==='verb-course'){state.verbCourse=t.value;state.verbShowAll=false;render()}
 if(t.id==='vocab-course'){state.vocabCourse=t.value;state.vocabGroup='all';resetCards();render()}
 if(t.id==='vocab-group'){state.vocabGroup=t.value;resetCards();render()}
 if(t.id==='quiz-count'){state.quizCount=Number(t.value)}
 if(t.dataset.action==='write-check'){checked[currentPrompt().id+'-'+t.dataset.check]=t.checked;disk.set('writingChecks',checked)}
});
document.addEventListener('input',e=>{
 const t=e.target;if(t.id==='global-search'||t.id==='search-input'){state.query=t.value;const other=t.id==='global-search'?null:$('#global-search');if(other)other.value=t.value;const focusId=t.id,pos=t.selectionStart;if(route()!=='search')navigate('#/search');else {updateSidebar();$('#app').innerHTML=renderSearch();updateScrollHints()}if(focusId==='search-input'){const x=$('#search-input');x?.focus();x?.setSelectionRange(pos,pos)}return}
 if(t.id==='verb-search'){state.verbSearch=t.value;const selected=verbs.find(v=>v.lemma===state.verbSelected);if(selected&&!((selected.lemma+' '+selected.tr).toLocaleLowerCase('tr').includes(state.verbSearch.toLocaleLowerCase('tr')))){const match=verbs.find(v=>(v.lemma+' '+v.tr).toLocaleLowerCase('tr').includes(state.verbSearch.toLocaleLowerCase('tr')));if(match)state.verbSelected=match.lemma}const focus=t.selectionStart;render();const x=$('#verb-search');x?.focus();x?.setSelectionRange(focus,focus);return}
 if(t.id==='vocab-search'){state.vocabSearch=t.value;resetCards();const focus=t.selectionStart;render();const x=$('#vocab-search');x?.focus();x?.setSelectionRange(focus,focus);return}
 if(t.id==='grammar-search'){state.grammarSearch=t.value;const pos=t.selectionStart;render();const x=$('#grammar-search');x?.focus();x?.setSelectionRange(pos,pos);return}
 if(t.id==='writing-input'){writingDrafts[currentPrompt().id]=t.value;disk.set('writing',writingDrafts);$('#word-count').textContent=countWords(t.value)+' kelime'}
});
for(const b of document.querySelectorAll('[aria-controls=sidebar]'))b.onclick=()=>setMenu(true,b);
$('#close-menu').onclick=$('#mobile-backdrop').onclick=()=>setMenu(false);
for(const b of document.querySelectorAll('[data-theme-toggle]'))b.onclick=()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;disk.set('theme',next)};
window.addEventListener('keydown',e=>{const tag0=document.activeElement?.tagName;const s=state.quizSession;if(route()==='practice'&&s&&!s.finished&&!['INPUT','TEXTAREA','SELECT'].includes(tag0)&&!e.metaKey&&!e.ctrlKey){const k=e.key.toLowerCase(),map={a:0,b:1,c:2,d:3,'1':0,'2':1,'3':2,'4':3};if(k in map&&s.answers[s.current]==null){e.preventDefault();answerQuiz(map[k]);return}if(e.key==='Enter'&&s.answers[s.current]!=null){e.preventDefault();nextQuiz();return}}});
$('#topbar-search').onclick=()=>{navigate('#/search');setTimeout(()=>$('#search-input')?.focus(),30)};
$('#skip-link').onclick=()=>{$('#app').focus();$('#app').scrollIntoView()};
const toTop=$('#to-top');toTop.onclick=()=>window.scrollTo({top:0,behavior:scrollMode()});
// Kaydırınca: üst çubukta sayfa adı belirir, okuma çubuğu ilerler, okunan bölüm işaretlenir.
function updateRead(){
 $('#topbar').classList.toggle('scrolled',window.scrollY>60);
 toTop.classList.toggle('show',window.scrollY>900);
 const on=route().startsWith('lesson/');readBar.style.display=on?'block':'none';
 if(on){const max=document.documentElement.scrollHeight-window.innerHeight;readBar.style.transform=`scaleX(${max>0?Math.min(1,window.scrollY/max):0})`}
 for(const box of document.querySelectorAll('.toc-chips,.lesson-side nav')){
  const links=[...box.querySelectorAll('a[data-anchor]')];
  const current=links.findLast(a=>document.getElementById(a.dataset.anchor)?.getBoundingClientRect().top<180)??links[0];
  for(const a of links)a.classList.toggle('active',a===current);
  if(box.classList.contains('toc-chips')&&current&&current!==box._last){box._last=current;box.scrollTo({left:current.offsetLeft-box.offsetLeft-box.clientWidth/2+current.clientWidth/2,behavior:scrollMode()})}
 }
}
window.addEventListener('scroll',updateRead,{passive:true});
// Çevrimdışı kullanım: sayfa bir sunucudan açıldıysa service worker kaydedilir.
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{})});
window.addEventListener('keydown',e=>{const tag=document.activeElement?.tagName;if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(tag)){e.preventDefault();$('#global-search').focus()}if(e.key==='Escape'&&menuOpen())setMenu(false)});
window.addEventListener('hashchange',()=>{
 render();window.scrollTo({top:0,behavior:'instant'});
 const fromMenuSearch=menuOpen()&&document.activeElement?.id==='global-search';
 if(menuOpen())setMenu(false);
 if(fromMenuSearch){const x=$('#search-input');x?.focus();x?.setSelectionRange(x.value.length,x.value.length);return}
 // Yeni sayfada klavye ve ekran okuyucu içerikten başlasın; arama kutusunda yazanın odağı kalsın.
 if(!document.activeElement?.matches('input'))$('#app').focus({preventScroll:true});
});
render();

