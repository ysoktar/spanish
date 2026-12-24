// Çekim tabloları: bir tablonun çekim tablosu olup olmadığını anlar, düzensiz kısmı, çekim ekini,
// dönüşlü zamiri ve haber'i işaretler. Dışarıdan tableHtml ile kullanılır; mark* işlevleri tek hücre içindir.
export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Düzensiz kısmı bulma: çekimi, fiil düzenli olsaydı alacağı biçimle harf harf karşılaştırır.
const IRR_END={pres:{ar:['o','as','a','amos','ais','an'],er:['o','es','e','emos','eis','en'],ir:['o','es','e','imos','is','en']},imp:{ar:['a','ad','e','en'],er:['e','ed','a','an'],ir:['e','id','a','an']},indef:{ar:['e','aste','o','amos','asteis','aron'],er:['i','iste','io','imos','isteis','ieron'],ir:['i','iste','io','imos','isteis','ieron']},impf:{ar:['aba','abas','aba','abamos','abais','aban'],er:['ia','ias','ia','iamos','iais','ian'],ir:['ia','ias','ia','iamos','iais','ian']},subj:{ar:['e','es','e','emos','eis','en'],er:['a','as','a','amos','ais','an'],ir:['a','as','a','amos','ais','an']}};
const FUT_END=['e','as','a','emos','eis','an'],COND_END=['ia','ias','ia','iamos','iais','ian'];IRR_END.fut={ar:FUT_END,er:FUT_END,ir:FUT_END};IRR_END.cond={ar:COND_END,er:COND_END,ir:COND_END};
const baseCh=c=>c==='ñ'||c==='Ñ'?'ñ':c.normalize('NFD')[0].toLowerCase();
const NOT_VERB=new Set(['zamir','mastar']);
const isInf=w=>!NOT_VERB.has(String(w||'').toLowerCase())&&/^[a-záéíóúñ]*(ar|er|ir|ír)(se)?$/i.test(w||'');
function regularForm(lemma,mode,i){
 const refl=/(ar|er|ir|ír)se$/.test(lemma),base=refl?lemma.slice(0,-2):lemma,type=[...base.slice(-2)].map(baseCh).join(''),stem=base.slice(0,-2);
 if(!IRR_END.pres[type])return null;
 if(mode==='ger')return stem+(type==='ar'?'ando':'iendo')+(refl?'se':'');
 if(mode==='part')return stem+(type==='ar'?'ado':'ido');
 if(mode==='fut'||mode==='cond')return base+IRR_END[mode].ar[i];
 let f=stem+IRR_END[mode][type][i];
 if(mode==='imp'&&refl)f=i===1?f.slice(0,-1)+'os':f+(i===0?'te':'se');
 return f;
}
export function markIrregular(lemma,mode,i,form){
 const raw=String(form??'');const bold=/^\*\*.*\*\*$/.test(raw);let f=bold?raw.slice(2,-2):raw;
 const refl=/(ar|er|ir|ír)se$/.test(lemma);let pre='',post='';
 if(refl&&/^(pres|indef|impf|subj|fut|cond)$/.test(mode)){const m=f.match(/^(me|te|se|nos|os) /);if(m){pre=m[0];f=f.slice(pre.length)}}
 if(refl&&mode==='imp'){const m=f.match(/(te|os|se)$/);if(m&&f.length>m[0].length+1){post=m[0];f=f.slice(0,-post.length)}}
 if(refl&&mode==='ger'){const m=f.match(/se$/);if(m){post='se';f=f.slice(0,-2)}}
 const plain=lemma.replace(/se$/,refl?'':'se'===lemma.slice(-2)?'se':'');
 let reg=regularForm(refl?lemma.slice(0,-2):lemma,mode,i);
 const chars=[...f];
 if(!reg||!f||/[ ,()…]/.test(f)){const h=escapeHtml(pre)+escapeHtml(f)+escapeHtml(post);return bold?`<strong>${h}</strong>`:h}
 if(mode==='imp'&&refl&&i===1&&reg.endsWith('d'))reg=reg.slice(0,-1);
 const a=chars.map(baseCh),b=[...reg].map(baseCh);
 // çekim eki: düzenli ekle (ya da gerundioda -ando/-iendo/-yendo ile) eşleşen son kısım
 const type=[...(refl?lemma.slice(0,-4):lemma.slice(0,-2)),...''].length,base=refl?lemma.slice(0,-2):lemma,t=[...base.slice(-2)].map(baseCh).join('');
 let ending=mode==='ger'?(a.join('').match(/(ando|iendo|yendo)$/)||[''])[0]:mode==='part'?(a.join('').match(/(ado|ido)$/)||[''])[0]:(IRR_END[mode][t]||[])[i]||'';
 if(mode==='imp'&&refl&&i===1)ending=ending.replace(/d$/,'');
 let endLen=ending&&a.join('').endsWith(ending)?ending.length:0;
 const STRONG=['e','iste','o','imos','isteis','ieron'];let strong=0;if(mode==='indef'&&!endLen&&a.join('').endsWith(STRONG[i])&&chars.length>STRONG[i].length+1)strong=STRONG[i].length;
 // düzensiz kısım
 let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;let q=0;while(q<a.length-p&&q<b.length-p&&a[a.length-1-q]===b[b.length-1-q])q++;
 let st=p,en=chars.length-q;const regMid=b.length-p-q,stemless=/^(ser|ir|irse)$/.test(lemma);
 if(en<=st&&regMid>0){st=0;en=chars.length}
 if(en>st){
  if(stemless||en-st>=Math.ceil(chars.length*0.6)||(regMid>=2&&(en-st)/chars.length>=0.5&&chars.length<=3)){st=0;en=chars.length}
  else if(en-st===1&&/[iu]/.test(a[st])&&a[st+1]==='e'&&!(a[st]==='u'&&/[qg]/.test(a[st-1]||'')))en++;
  else if(en-st===1&&a[st]==='e'&&/[iu]/.test(a[st-1]||'')&&!(a[st-1]==='u'&&/[qg]/.test(a[st-2]||'')))st--;
 }
 if(lemma==='ser'&&mode==='imp'&&i===0){st=0;en=chars.length}
 if((mode==='fut'||mode==='cond')&&endLen&&!/^(ser|ir|irse)$/.test(lemma)&&a.join('').slice(0,-endLen)!==b.join('').slice(0,-endLen)){st=0;en=chars.length-endLen}
 if(strong){if(en>chars.length-strong&&chars.length-strong>st)en=chars.length-strong;if(en<=chars.length-strong)endLen=strong}
 const irr=en>st;if(irr&&st===0&&en===chars.length&&!strong)endLen=0;
 let endStart=chars.length-endLen;if(irr&&endStart<en)endStart=en;
 const seg=(x,y)=>escapeHtml(chars.slice(x,y).join(''));
 let h='';
 if(irr){h=seg(0,Math.min(st,endStart))+`<mark class="irr">${seg(st,en)}</mark>`+seg(en,endStart)}else h=seg(0,endStart);
 if(endStart<chars.length)h+=`<span class="end">${seg(endStart,chars.length)}</span>`;
 h=(pre?`<span class="pron">${escapeHtml(pre.trim())}</span> `:'')+h+(post?`<span class="pron">${escapeHtml(post)}</span>`:'');
 return bold?`<strong>${h}</strong>`:h;
}
// Olumsuz emir: no + (zamir) + subjuntivo. tú→2. tekil, vosotros→2. çoğul, usted→3. tekil, ustedes→3. çoğul.
const NEG_IDX=[1,4,2,5];
export function markNegative(lemma,impIdx,cell){const raw=String(cell??'');const bold=/^\*\*.*\*\*$/.test(raw);const f=bold?raw.slice(2,-2):raw;const m=f.match(/^no (.+)$/);if(!m)return null;const h='no '+markIrregular(lemma,'subj',NEG_IDX[impIdx],m[1]);return bold?`<strong>${h}</strong>`:h}
// Participio ve pretérito perfecto (haber + participio).
export function markPerfect(lemma,cell){
 const raw=String(cell??'');const bold=/^\*\*.*\*\*$/.test(raw);const f=bold?raw.slice(2,-2):raw;
 const m=f.match(/^((?:me|te|se|nos|os) )?(he|has|ha|hemos|habéis|han) (\S+)$/);if(!m)return null;
 const h=(m[1]?`<span class="pron">${escapeHtml(m[1].trim())}</span> `:'')+`<span class="aux">${escapeHtml(m[2])}</span> `+markIrregular(lemma,'part',0,m[3]);
 return bold?`<strong>${h}</strong>`:h;
}
// Tablo bir çekim tablosuysa zamanı ve her hücrenin fiilini / şahsını bulur.
const P_PRES={yo:0,'tú':1,'él':2,ella:2,usted:2,nosotros:3,nosotras:3,vosotros:4,vosotras:4,ellos:5,ellas:5,ustedes:5};
const P_IMP={'tú':0,vosotros:1,vosotras:1,usted:2,ustedes:3};
const firstWord=t=>String(t).replace(/\*\*/g,'').trim().split(/[\s/(]+/)[0].toLowerCase();
const isEndingHead=h=>/^-(ar|er|ir)\b/.test(String(h).trim());
function conjInfo(head,rows,forced){
 const H=head.map(firstWord),R=rows.map(r=>firstWord(r[0]));
 const style=(c,txt)=>{if(/^zamir/i.test(String(head[c]).trim())){const t=String(txt).trim();let m;if(/^(me|te|se|nos|os)$/.test(t))return `<span class="pron">${escapeHtml(t)}</span>`;if((m=t.match(/^(me|te|se|nos|os) (.+)$/)))return `<span class="pron">${escapeHtml(m[1])}</span> ${escapeHtml(m[2])}`;if((m=t.match(/^(.+?)(me|te|se|nos|os)$/))&&/(ar|er|ir|ár|ér|ír|ando|iendo|ándo|iéndo)$/.test(m[1]))return `${escapeHtml(m[1])}<span class="pron">${escapeHtml(m[2])}</span>`;return null}if(isEndingHead(head[c])||(c>0&&/^-[a-záéíóú]+$/.test(String(txt).trim())))return `<span class="end">${escapeHtml(txt)}</span>`;return null};
 // 1) Satırlar şahıs, sütunlar fiil
 if(R.some(l=>l in P_PRES)&&!R.some(l=>!(l in P_PRES))){
  const mode=forced||(R.includes('yo')||R.includes('nosotros')||R.includes('ellos')?'pres':'imp'),map=mode==='imp'||mode==='impneg'?P_IMP:P_PRES;
  const verbCols=H.map((h,c)=>c>0&&isInf(h));const endCols=head.map((h,c)=>c>0&&isEndingHead(h));
  if(!verbCols.some(Boolean)&&!endCols.some(Boolean))return {mode:null,cell:(r,c,t)=>style(c,t)};
  const perfRe=/^(\*\*)?((me|te|se|nos|os) )?(he|has|ha|hemos|habéis|han) \S+/;const perf=rows.some(r=>r.some((x,c)=>verbCols[c]&&perfRe.test(String(x))));
  if(perf&&!forced)return {mode:'perf',cell:(r,c,t)=>verbCols[c]?markPerfect(H[c],t)??style(c,t):style(c,t)};
  if(mode==='impneg')return {mode,cell:(r,c,t)=>verbCols[c]&&P_IMP[R[r]]!=null?markNegative(H[c],P_IMP[R[r]],t)??style(c,t):style(c,t)};
  return {mode,cell:(r,c,t)=>verbCols[c]&&map[R[r]]!=null?markIrregular(H[c],mode,map[R[r]],t):style(c,t)};
 }
 // 2) Satırlar fiil, sütunlar şahıs ya da gerundio
 const pres=H.map((h,c)=>c>0&&h in P_PRES&&!(h in P_IMP&&!H.includes('yo')&&!H.includes('él')&&!H.includes('nosotros')));
 const imp=H.map((h,c)=>c>0&&h in P_IMP&&!pres[c]);const ger=H.map((h,c)=>c>0&&h==='gerundio');const partC=H.map((h,c)=>c>0&&h==='participio');
 const rowLemma=r=>isInf(R[r])?R[r]:isInf(H[0])?H[0]:null;
 const mode=pres.some(Boolean)?(forced||'pres'):imp.some(Boolean)?(forced==='impneg'?'impneg':'imp'):ger.some(Boolean)?'ger':partC.some(Boolean)?'perf':null;
 if(mode&&rows.some((_,r)=>rowLemma(r)))return {mode,cell:(r,c,t)=>{const l=rowLemma(r);if(!l)return null;if(pres[c])return markIrregular(l,forced&&forced!=='impneg'?forced:'pres',P_PRES[H[c]],t);if(imp[c]&&forced==='impneg')return markNegative(l,P_IMP[H[c]],t);if(imp[c])return markIrregular(l,'imp',P_IMP[H[c]],t);if(ger[c])return markIrregular(l,'ger',0,t);if(partC[c])return markPerfect(l,t)??markIrregular(l,'part',0,t);return null}};
 return null;
}
const TENSE_LABEL={pres:'Presente de indicativo · şimdiki / geniş zaman',imp:'Imperativo afirmativo · olumlu emir',ger:'Gerundio · -arak / estar + gerundio = -yor',impf:'Pretérito imperfecto · -yordu / -ardı (alışkanlık, tasvir)',fut:'Futuro imperfecto · -acak',cond:'Condicional simple · -ardı / -abilir (nezaket, tavsiye)',subj:'Presente de subjuntivo · dilek / istek kipi',impneg:'Imperativo negativo · olumsuz emir (no + subjuntivo)',indef:'Pretérito indefinido · -dı (bitmiş geçmiş)',perf:'Pretérito perfecto · haber + participio (-dı / -mış)'};
export const tenseCaption=mode=>`<div class="table-caption"><strong>${TENSE_LABEL[mode]}</strong><span class="legend"><mark class="irr">kırmızı</mark> düzensiz kısım · <span class="end">yeşil</span> çekim eki · <span class="pron">mavi</span> dönüşlü zamir${mode==='perf'?' · <span class="aux">mor</span> haber':''}</span></div>`;
// Ders anlatımı biçimi: "## " başlık, "- " madde, "1. " numaralı adım, "| a | b |" tablo satırı (ilk satır başlık), "! " dikkat kutusu, "**x**" kalın.
export function tableHtml(head,body,fmt=escapeHtml,forced){
 const info=conjInfo(head,body,forced);
 const stack=!(info&&info.mode)&&head.length<=4&&head.some(Boolean);
 return `${info&&info.mode?tenseCaption(info.mode):''}<div class="table-scroller${stack?' stack':''}"><table${info&&info.mode?' class="conj-lite"':''}>${head.some(Boolean)?`<thead><tr>${head.map(h=>`<th>${fmt(h)}</th>`).join('')}</tr></thead>`:''}<tbody>${body.map((r,ri)=>`<tr>${r.map((c,ci)=>`<td data-label="${escapeHtml(String(head[ci]??'').replace(/\*\*/g,''))}">${(info&&info.cell(ri,ci,c))??fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
