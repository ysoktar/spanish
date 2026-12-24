import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const dataPath = path.join(root, 'content.js');
const notebookPath = path.join(root, 'notebook.js');
const slidesPath = path.join(root, 'slides.js');

function checkBlocks(entry) {
  assert.ok(entry.title && entry.summary && entry.blocks.length, entry.id);
  for (const b of entry.blocks) {
    if (b.t === 'note') { assert.ok(b.text, entry.id); continue; }
    assert.ok(['pairs', 'rules', 'table'].includes(b.t) && b.h && b.rows.length, `${entry.id}: ${b.h}`);
    const width = b.t === 'table' ? b.head.length : 2;
    for (const r of b.rows) assert.equal(r.length, width, `${entry.id}: ${b.h}: ${r.join(' | ')}`);
  }
}
const htmlPath = path.join(root, 'index.html');

test('site source files exist and no notebook photos are shipped', () => {
  for (const f of [htmlPath, dataPath, notebookPath, slidesPath, path.join(root, 'app.js'), path.join(root, 'styles.css')]) assert.ok(existsSync(f), f);
  assert.ok(!existsSync(path.join(root, 'assets/photos')));
  for (const f of ['index.html', 'app.js', 'styles.css']) assert.ok(!/assets\/photos|\.jpg\b/.test(readFileSync(path.join(root, f), 'utf8')), f);
});

test('A2 courses 003 and 004 have lessons, at least two questions each, vocabulary and writing for all 12 book units', async () => {
  const {lessons, questions, vocabulary, writingPrompts} = await import(dataPath);
  for (const course of ['003', '004']) {
    const own = lessons.filter(l => l.course === course);
    assert.ok(own.length >= 10, course);
    for (const l of own) {
      assert.ok(questions.filter(q => q.lesson === l.id).length >= 2, `${l.id} needs two quiz questions`);
      assert.doesNotMatch(l.title + l.source, /Ünite \d/, `${l.id}: unit numbers belong to the book map only`);
    }
    assert.equal(writingPrompts.filter(w => w.course === course).length, 6, `${course} writing prompts`);
  }
  for (let u = 1; u <= 12; u++) assert.ok(vocabulary.some(g => g.course === (u <= 6 ? '003' : '004') && g.group.startsWith(`A2 Ünite ${u} · `)), `A2 unit ${u} vocabulary`);
  assert.equal(new Set(writingPrompts.map(w => w.id)).size, writingPrompts.length);
  for (const g of vocabulary) for (const w of g.items) assert.ok(w.es && w.tr, `${g.group}: ${JSON.stringify(w)}`);
});

test('A2 lessons sit in their book unit: units 1-6 are 003, 7-12 are 004', async () => {
  const {lessons} = await import(dataPath);
  for (const l of lessons.filter(x => x.course >= '003')) assert.equal(l.course, l.week <= 6 ? '003' : '004', l.id);
  for (let u = 1; u <= 12; u++) assert.ok(lessons.filter(l => l.course >= '003' && l.week === u).length >= 2, `unit ${u}`);
  const app = readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const [, ids] of app.matchAll(/see:\[([^\]]*)\]/g)) for (const [, id] of ids.matchAll(/'([^']+)'/g)) assert.ok(lessons.some(l => l.id === id), id);
});

test('curriculum covers 001 and all eight weeks of 002', async () => {
  const {lessons, verbs, vocabulary, questions, writingPrompts} = await import(dataPath);
  assert.ok(lessons.filter(x => x.course === '001').length >= 10);
  assert.ok(lessons.filter(x => x.course === '002').length >= 12);
  for (let w = 1; w <= 11; w++) assert.ok(lessons.some(x => x.course === '002' && x.week === w), `002 week ${w}`);
  assert.ok(lessons.every(x => x.id && x.title && x.explain && x.examples?.length >= 2 && x.source && Array.isArray(x.pages)));
  assert.equal(new Set(lessons.map(x => x.id)).size, lessons.length);
  assert.ok(verbs.length >= 45);
  assert.ok(vocabulary.length >= 15);
  assert.ok(questions.length >= 45);
  assert.ok(writingPrompts.length >= 4);
  for (const q of questions) {
    assert.ok(lessons.some(l => l.id === q.lesson));
    assert.equal(q.options.length, 4);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
    assert.ok(q.why);
  }
});

test('notebook transcription covers the notebook pages and is well formed', async () => {
  const {notebook} = await import(notebookPath);
  const {lessons} = await import(dataPath);
  assert.equal(new Set(notebook.map(n => n.id)).size, notebook.length);
  const pages = new Set(notebook.flatMap(n => n.pages));
  // Page 1 is the textbook cover and page 43 holds only a heading.
  for (let p = 2; p <= 54; p++) if (p !== 43) assert.ok(pages.has(p), `page ${p} not transcribed`);
  for (const n of notebook) {
    assert.ok(['001', '002'].includes(n.course), n.id);
    checkBlocks(n);
  }
  for (const l of lessons) for (const p of l.pages) assert.ok(pages.has(p) || p === 43, `${l.id} cites page ${p}`);
});

test('slide notes cover all eight weeks of 002 and are well formed', async () => {
  const {slides} = await import(slidesPath);
  const {notebook} = await import(notebookPath);
  const ids = [...slides, ...notebook].map(n => n.id);
  assert.equal(new Set(ids).size, ids.length);
  for (let w = 1; w <= 11; w++) assert.ok(slides.some(n => n.week === w), `week ${w}`);
  for (const n of slides) { assert.equal(n.course, '002'); checkBlocks(n); }
});

test('every lesson has a detailed explanation and valid linked notes', async () => {
  const {lessons} = await import(dataPath);
  const {lessonText, lessonSources} = await import(path.join(root, 'lessons-detail.js'));
  const {notebook} = await import(notebookPath);
  const {slides} = await import(slidesPath);
  const ids = new Set([...notebook, ...slides].map(n => n.id));
  for (const l of lessons) {
    const text = lessonText[l.id];
    assert.ok(Array.isArray(text) && text.length >= 12, `${l.id} explanation too short`);
    assert.ok(text.some(x => x.startsWith('|')) && text.some(x => /^(- |\d+\. )/.test(x)), `${l.id} needs a table and a list`);
    assert.ok(text.some(x => x.startsWith('## Sık yapılan hatalar')), `${l.id} needs a common-mistakes section`);
    let cols = 0;
    for (const x of text) {
      if (!x.startsWith('|')) { cols = 0; continue; }
      assert.ok(x.endsWith('|'), `${l.id}: broken table row ${x}`);
      const n = x.slice(1, -1).split('|').length;
      if (cols) assert.ok(!/^\|\s*(Şahıs|Fiil)\s*\|/.test(x), `${l.id}: header row inside a table (two tables merged?): ${x}`);
      if (!cols) cols = n; else assert.equal(n, cols, `${l.id}: table row has ${n} columns, expected ${cols}: ${x}`);
    }
    for (const id of lessonSources[l.id] || []) assert.ok(ids.has(id), `${l.id} links missing note ${id}`);
  }
  for (const id of Object.keys(lessonText)) assert.ok(lessons.some(l => l.id === id), `unknown lesson ${id}`);
  const linked = new Set(Object.values(lessonSources).flat());
  for (const id of ids) assert.ok(linked.has(id), `note ${id} is not shown on any lesson page`);
});

test('irregular parts and endings are marked correctly', async () => {
  const mark = await import('../conjugation-table.js');
  const short = (l, m, i, f) => mark.markIrregular(l, m, i, f).replaceAll(/<mark class="irr">(.*?)<\/mark>/g, '[$1]').replaceAll(/<span class="end">(.*?)<\/span>/g, '($1)').replaceAll(/<span class="pron">(.*?)<\/span>/g, '{$1}');
  const cases = [
    ['hablar', 'pres', 0, 'hablo', 'habl(o)'], ['vivir', 'pres', 3, 'vivimos', 'viv(imos)'],
    ['tener', 'pres', 0, 'tengo', 'ten[g](o)'], ['querer', 'pres', 5, 'quieren', 'qu[ie]r(en)'],
    ['jugar', 'pres', 0, 'juego', 'j[ue]g(o)'], ['pedir', 'pres', 0, 'pido', 'p[i]d(o)'],
    ['conocer', 'pres', 0, 'conozco', 'cono[z]c(o)'], ['ser', 'pres', 0, 'soy', '[soy]'],
    ['ir', 'pres', 3, 'vamos', '[vamos]'], ['saber', 'pres', 0, 'sé', '[sé]'],
    ['acostarse', 'pres', 0, 'me acuesto', '{me} ac[ue]st(o)'], ['leer', 'ger', 0, 'leyendo', 'le[y](endo)'],
    ['hablar', 'imp', 2, 'hable', 'habl(e)'], ['tener', 'imp', 2, 'tenga', 'ten[g](a)'],
    ['salir', 'imp', 0, 'sal', '[sal]'], ['ser', 'imp', 0, 'sé', '[sé]'], ['ser', 'imp', 1, 'sed', 's(ed)'], ['decir', 'imp', 2, 'diga', 'd[ig](a)'], ['ir', 'imp', 1, 'id', '(id)'],
    ['levantarse', 'imp', 0, 'levántate', 'levánt(a){te}'], ['levantarse', 'imp', 1, 'levantaos', 'levant(a){os}'],
  ];
  for (const [l, m, i, f, want] of cases) assert.equal(short(l, m, i, f), want, `${l} ${f}`);
  for (const [l, f, want] of [['hablar', 'hablado', 'habl(ado)'], ['vivir', 'vivido', 'viv(ido)'], ['escribir', 'escrito', 'escri[t]o'], ['ver', 'visto', 'vi[st]o'], ['abrir', 'abierto', 'ab[iert]o'], ['leer', 'leído', 'le(ído)']])
    assert.equal(short(l, 'part', 0, f), want, `${l} ${f}`);
  for (const [l, i, f, want] of [['hablar', 0, 'hablé', 'habl(é)'], ['comer', 5, 'comieron', 'com(ieron)'], ['estar', 0, 'estuve', 'est[uv](e)'], ['tener', 2, 'tuvo', 't[uv](o)'], ['decir', 2, 'dijo', 'd[ij](o)'], ['ser', 0, 'fui', '[fui]']])
    assert.equal(short(l, 'indef', i, f), want, `${l} ${f}`);
  for (const [l, m, i, f, want] of [['hablar', 'impf', 3, 'hablábamos', 'habl(ábamos)'], ['ser', 'impf', 0, 'era', '[era]'], ['ver', 'impf', 0, 'veía', 'v[e](ía)'],
    ['hablar', 'fut', 0, 'hablaré', 'hablar(é)'], ['tener', 'fut', 0, 'tendré', '[tendr](é)'], ['hacer', 'fut', 3, 'haremos', '[har](emos)'], ['poder', 'cond', 1, 'podrías', '[podr](ías)'],
    ['hablar', 'subj', 0, 'hable', 'habl(e)'], ['tener', 'subj', 0, 'tenga', 'ten[g](a)'], ['ser', 'subj', 0, 'sea', '[sea]']])
    assert.equal(short(l, m, i, f), want, `${l} ${m} ${f}`);
});

test('a table mixing affirmative and negative forms is not captioned as one tense', async () => {
  const {tableHtml} = await import('../conjugation-table.js');
  const {lessonText} = await import('../lessons-detail.js');
  assert.ok(!tableHtml(['Mastar', 'tú'], [['cerrar', 'cierra']], String, 'yok').includes('table-caption'));
  for (const [id, lines] of Object.entries(lessonText)) for (const [i, line] of lines.entries()) if (/^\|.*olumsuz.*\|$/.test(line) && /olumlu/.test(line)) assert.equal(lines[i - 1], '@ yok', id);
});

test('conjugation engine produces correct forms for every tense', async () => {
  const {verbs} = await import(dataPath);
  const {conjugate, TENSES} = await import(path.join(root, 'conjugations.js'));
  const V = l => verbs.find(v => v.lemma === l);
  const cases = [
    ['tener', 'indef', 'tuve,tuviste,tuvo,tuvimos,tuvisteis,tuvieron'], ['pedir', 'indef', 'pedí,pediste,pidió,pedimos,pedisteis,pidieron'],
    ['dormir', 'indef', 'dormí,dormiste,durmió,dormimos,dormisteis,durmieron'], ['leer', 'indef', 'leí,leíste,leyó,leímos,leísteis,leyeron'],
    ['jugar', 'indef', 'jugué,jugaste,jugó,jugamos,jugasteis,jugaron'], ['decir', 'indef', 'dije,dijiste,dijo,dijimos,dijisteis,dijeron'],
    ['ser', 'impf', 'era,eras,era,éramos,erais,eran'], ['hablar', 'impf', 'hablaba,hablabas,hablaba,hablábamos,hablabais,hablaban'],
    ['hacer', 'fut', 'haré,harás,hará,haremos,haréis,harán'], ['poder', 'cond', 'podría,podrías,podría,podríamos,podríais,podrían'],
    ['pensar', 'subj', 'piense,pienses,piense,pensemos,penséis,piensen'], ['dormir', 'subj', 'duerma,duermas,duerma,durmamos,durmáis,duerman'],
    ['empezar', 'subj', 'empiece,empieces,empiece,empecemos,empecéis,empiecen'], ['estar', 'subj', 'esté,estés,esté,estemos,estéis,estén'],
    ['levantarse', 'impneg', 'no te levantes,no os levantéis,no se levante,no se levanten'], ['ver', 'perf', 'he visto,has visto,ha visto,hemos visto,habéis visto,han visto'],
    ['levantarse', 'perf', 'me he levantado,te has levantado,se ha levantado,nos hemos levantado,os habéis levantado,se han levantado'],    ['seguir', 'indef', 'seguí,seguiste,siguió,seguimos,seguisteis,siguieron'], ['huir', 'indef', 'hui,huiste,huyó,huimos,huisteis,huyeron'],
    ['construir', 'indef', 'construí,construiste,construyó,construimos,construisteis,construyeron'], ['reír', 'indef', 'reí,reíste,rio,reímos,reísteis,rieron'],
    ['caer', 'indef', 'caí,caíste,cayó,caímos,caísteis,cayeron'], ['elegir', 'indef', 'elegí,elegiste,eligió,elegimos,elegisteis,eligieron'],
    ['buscar', 'indef', 'busqué,buscaste,buscó,buscamos,buscasteis,buscaron'], ['sentirse', 'indef', 'me sentí,te sentiste,se sintió,nos sentimos,os sentisteis,se sintieron'],
    ['huir', 'subj', 'huya,huyas,huya,huyamos,huyáis,huyan'], ['reír', 'subj', 'ría,rías,ría,riamos,riáis,rían'],
  ];
  for (const [l, t, want] of cases) assert.equal(conjugate(V(l), t).join(','), want, `${l} ${t}`);
  for (const v of verbs) for (const t of TENSES) {
    const f = conjugate(v, t.id);
    assert.equal(f.length, t.persons, `${v.lemma} ${t.id}`);
    for (const x of f) assert.ok(x && !/undefined|null/.test(x), `${v.lemma} ${t.id}: ${x}`);
  }
});

test('interface has navigation, quiz, conjugations and notebook notes', () => {
  const html = readFileSync(htmlPath, 'utf8');
  for (const label of ['İSPANYOLCA 001–004', 'Fiil çekimleri', 'Kelime', 'Test', 'Yazma', 'class="bottom-nav"', 'manifest.webmanifest']) assert.ok(html.includes(label), label);
  const manifest = JSON.parse(readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons) assert.ok(existsSync(path.join(root, icon.src)), icon.src);
  assert.ok(html.includes('id="app"'));
  assert.ok(html.includes('src="./data.js"'));
  assert.ok(!html.includes('http://') && !html.includes('https://'));
});

test('build produces a dist/ that loads in a browser-like context', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')], {cwd: root});
  new vm.Script(readFileSync(path.join(root, 'app.js'), 'utf8'), {filename: 'app.js'});
  const builtHtml = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
  for (const f of ['data.js', 'app.js', 'styles.css']) assert.match(builtHtml, new RegExp(`\\./${f.replace('.', String.raw`\.`)}\\?v=[0-9a-f]{10}`), `${f} is not cache-busted`);
  for (const f of ['index.html', 'app.js', 'styles.css', 'data.js', 'favicon.svg', 'apple-touch-icon.png']) assert.ok(existsSync(path.join(root, 'dist', f)), f);
  const ctx = vm.createContext({});
  vm.runInContext(readFileSync(path.join(root, 'dist/data.js'), 'utf8') + ';this.counts=[lessons.length,notebook.length,slides.length,verbs.length];', ctx);
  assert.ok(ctx.counts.every(n => n > 0));
});

test('all interface routes render and malformed links recover', () => {
  const node = () => ({style:{}, dataset:{}, classList:{toggle(){},contains(){return false}}, append(){}, addEventListener(){}, querySelectorAll(){return []}});
  const nodes = new Map();
  const document = {querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)}, querySelectorAll(){return []}, addEventListener(){}, createElement:node, body:node(), documentElement:node()};
  const ctx = vm.createContext({document,window:{addEventListener(){},matchMedia(){return {matches:false}}},location:{hash:'',protocol:'file:'},navigator:{},setTimeout(){},URLSearchParams,localStorage:{getItem(){return null},setItem(){}}});
  vm.runInContext(readFileSync(path.join(root,'dist/data.js'),'utf8')+'\n'+readFileSync(path.join(root,'app.js'),'utf8'),ctx);
  const routes = vm.runInContext("['home','courses','courses?course=001','courses?course=002','courses?course=003','courses?course=004','courses?course=invalid','verbs','grammar','vocab','practice','writing','notes','slides','book','search',...lessons.map(l=>'lesson/'+encodeURIComponent(l.id)),...notebook.map(n=>'notes/'+encodeURIComponent(n.id)),...slides.map(n=>'slides/'+encodeURIComponent(n.id)),'lesson/%','notes/%','slides/%']",ctx);
  for(const route of routes){
    ctx.location.hash='#/'+route;
    assert.doesNotThrow(()=>vm.runInContext('render()',ctx),route);
    assert.ok(nodes.get('#app').innerHTML.length>0,route);
  }
  ctx.location.hash='#/courses?course=invalid';
  vm.runInContext('render()',ctx);
  assert.match(nodes.get('#app').innerHTML,/Alfabe/);
});

test('offline worker precaches the exact versioned application shell', () => {
  const worker = readFileSync(path.join(root,'dist/sw.js'),'utf8');
  const html = readFileSync(path.join(root,'dist/index.html'),'utf8');
  assert.doesNotMatch(worker,/__BUILD_REVISION__|__PRECACHE__/);
  for(const asset of html.matchAll(/"([.]\/(?:data\.js|app\.js|styles\.css)\?v=[a-f0-9]+)"/g)){
    assert.ok(worker.includes(JSON.stringify(asset[1])),asset[1]);
  }
  assert.match(worker,/cache.addAll\(SHELL\)/);
});

test('personal review reflects the latest answer and lesson identity', async () => {
 const {missedQuestions:review}=await import('../learning.js');
 const pool=[{lesson:'a',question:'Same'},{lesson:'b',question:'Same'}];
 const attempt=(lesson,correct)=>({questions:[{lesson,question:'Same',correct}]});
 assert.equal(review(pool,[]).length,0);
 assert.equal(review(pool,[attempt('a',false)]).length,1);
 assert.equal(review(pool,[attempt('a',true),attempt('a',false)]).length,0);
 assert.equal(review(pool,[attempt('b',false),attempt('a',true)])[0].lesson,'b');
 assert.equal(review(pool,[{questions:[{question:'Same',correct:false}]}]).length,2);
});
test('recall accepts punctuation and casing but preserves accents',async()=>{
 const {normalizeRecall:normal}=await import('../learning.js');
 assert.equal(normal(' ¿CÓMO   estás? '),'cómo estás');
 assert.notEqual(normal('hablo'),normal('habló'));
 assert.notEqual(normal('si'),normal('sí'));
 assert.notEqual(normal('ano'),normal('año'));
});
test('quiz shuffles choices, preserves correctness, blocks invalid transitions',async()=>{
 const {createQuizSession,recordQuizAnswer,advanceQuiz}=await import('../learning.js');
 const q={lesson:'x',question:'test',options:['a','b','c','d'],answer:1};
 const positions=new Set();
 for(let i=0;i<100;i++){
  const s=createQuizSession([q],1);
  positions.add(s.items[0].answer);
  assert.equal(s.items[0].options[s.items[0].answer],'b');
  assert.equal(advanceQuiz(s,'now'),null);
  assert.equal(recordQuizAnswer(s,4),false);
  assert.equal(recordQuizAnswer(s,s.items[0].answer),true);
  assert.equal(recordQuizAnswer(s,0),false);
  assert.equal(advanceQuiz(s,'now').correct,1);
  assert.equal(advanceQuiz(s,'now'),null);
 }
 assert.ok(positions.size>1);
 assert.deepEqual(q.options,['a','b','c','d']);
});
