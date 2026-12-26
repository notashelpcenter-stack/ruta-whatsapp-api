const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
let cur=null,autoCur=false,autoCode=false,ui='es',len='f',conf=null,det=null,langMan=false;
try{ui=localStorage.getItem('waRuta.ui')||'es'}catch(e){}
// La completa queda por defecto: trae el paso a paso de Meta (commit 24e1c3c). La elección del analista se recuerda solo en su navegador.
try{len=localStorage.getItem('waRuta.len')||'f'}catch(e){}
// El idioma de respuesta ya no se guarda: se heredaba del cliente anterior (auditoría 25 nov 2026).
let lang=ui;
// Con un texto que falte (p. ej. pt1.js viejo en caché tras un despliegue) se usa el español en vez de romper la página.
const tr=k=>T[ui][k]??T.es[k]??k;
const F=(c,f)=>ui==='pt'&&CPT[c.id]?CPT[c.id][f]:c[f];
const lab=k=>ui==='pt'&&LPT[k]?LPT[k]:L[k][0];
const CR=r=>ui==='pt'&&CODESPT[r[0]]?[r[0],GPT[r[1]]||r[1]].concat(CODESPT[r[0]]):r.slice(0,5);
const LN={es:'Español',pt:'Português',en:'English'};
const ES={},ESP={};
document.querySelectorAll('[data-i]').forEach(el=>ES[el.dataset.i]=el.innerHTML);
document.querySelectorAll('[data-p]').forEach(el=>ESP[el.dataset.p]=el.placeholder);
function fill(txt){return txt.replace(/\{(\w+)\}/g,(m,k)=>L[k]&&catalogUrls.has(L[k][1])?L[k][1]:m)}
const lt=s=>esc(s).replace(/«([^»]+)»/g,(m,t)=>{const d=C.find(x=>!x.hide&&esc(F(x,'t'))===t);return d?`«<a href="#route" class="lnk" data-c="${d.id}">${t}</a>»`:m});
// copying: copiados en curso; casos.js no deja cambiar de pestaña mientras el callback no haya terminado (6 dic 2026).
let copying=0;
function copy(text,el,ok,then){
  const done=()=>{copying--;if(then)then();el.textContent=ok||tr('copied');setTimeout(()=>{el.textContent=''},1800)};
  try{copying++;navigator.clipboard.writeText(text).then(done,()=>{copying--;el.textContent=tr('nocopy')})}catch(e){copying=Math.max(0,copying-1);el.textContent=tr('nocopy')}
}
function catBtn(c,par){return `<button type="button" data-c="${c.id}" aria-pressed="${cur===c.id}"${par?` class="par" title="${tr('parh')}"`:''}>${esc(F(c,'t'))}${par?`<span class="ptag">${tr('par')}</span>`:''}</button>`}
// Confianza: ALTA si el 1.º le saca 2+ puntos al 2.º; MEDIA si coincide solo él y por poco; BAJA si otro tema queda a 1 punto.
// Medido en el banco (29 nov 2026): con "1 punto = baja", 36 de ~105 aciertos salían como baja y el aviso perdía valor.
const level=sc=>{const d=sc[0].s-(sc[1]?sc[1].s:0);return d>=2?'A':sc[1]?'B':'M'};
// none: botón de "sin sugerencia"; registra sin tema aunque haya otro abierto (antes guardaba el tema viejo).
const flagBtn=(none,l)=>`<span class="row" style="margin:0"><span class="toast" role="status"></span><button type="button" data-flag${none?'="none"':''}>${l||tr('flag')}</button></span>`;
// Pulgares (6 dic 2026): opinión del ANALISTA sobre la ruta, no si el cliente quedó resuelto (eso lo da el CSAT).
// 👎 abre el mismo formulario de motivos que «Marcar»; 👍 manda el evento "util" una vez por caso y tema.
const isUtil=(t,c)=>evGet().some(e=>e.ev==='util'&&e.tema===t&&e.caso===c);
const thumbs=()=>`<div class="thumbs" role="group" aria-label="${esc(tr('thQ'))}"><span class="thq">${esc(tr('thQ'))}</span><button type="button" class="th up" data-thup aria-pressed="${isUtil(cur,$('ncase').value.trim())}">👍 ${esc(tr('thUp'))}</button>${flagBtn(0,'👎 '+esc(tr('thDn')))}<span class="toast thmsg" id="thmsg" role="status"></span>${thN(cur)}</div>`;
// Cuántos casos del equipo marcaron «Me sirvió» en esta ruta, según la hoja (panel). Sin dato o en 0 no se muestra.
const thN=t=>{const n=PANELD&&PANELD['util:'+t];return n?`<span class="thn" title="${esc(tr('thNt'))}">👍 ${esc(tr('thN').replace('{n}',n.toLocaleString(ui==='pt'?'pt-BR':'es')))}</span>`:''};
const EYE='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>';
// Cabecera: ojo con los analistas de hoy (sin la palabra «hoy», pedido de TR) y el total de consultas acumulado.
function renderPanel(){
  const s=$('stat');if(!s||!PANELD)return;const f=n=>(n||0).toLocaleString(ui==='pt'?'pt-BR':'es');
  s.innerHTML=`<span class="st" title="${esc(tr('stUt'))}" aria-label="${esc(tr('stUt'))}: ${f(PANELD.analistas_hoy)}">${EYE}<b>${f(PANELD.analistas_hoy)}</b></span><span class="st" title="${esc(tr('stCt'))}"><b>${f(PANELD.consultas)}</b> ${esc(tr('stC'))}</span>`;
  s.hidden=false;
  document.querySelectorAll('.thumbs').forEach(b=>{const o=b.querySelector('.thn');if(o)o.remove();b.insertAdjacentHTML('beforeend',thN(cur))});
}
function thumbUp(b){
  const caso=$('ncase').value.trim(),m=$('thmsg');
  if(!caseOk())return; if(isUtil(cur,caso)){m.textContent=tr('thDup');return}
  // Mismos campos que la respuesta, para comparar 👍 por tema, idioma, largo, confianza y origen (auto, manual, codigo…).
  track('util',{tema:cur,caso,idioma:lang,largo:len==='s'&&RS[cur]?'corta':'completa',conf:conf||'',origen:pick});
  b.setAttribute('aria-pressed',true);m.textContent=tr('thOk');
}
// Las rutas por código (rutascod.js) son temas ocultos: se llega a ellas por el código, no por la lista (6 dic 2026).
function renderAll(){$('all').innerHTML=C.filter(c=>!c.hide).map(c=>catBtn(c)).join('')}
// Alerta arriba con el significado del código: antes solo se filtraba la tabla, que queda fuera de la vista (pedido de TR, 25 nov 2026).
function renderAlert(codes){
  const u=[...new Set(codes)],a=$('calert');a.hidden=!u.length;
  a.innerHTML=u.map(n=>{const d=CR(CODES.find(x=>x[0]===n));
    return `<p><b>${tr('errc')} ${esc(n)}:</b> ${esc(d[2])}<br><b>${tr('sol')}</b> ${esc(d[3])} ${hasRoute(n)?codBtn(n)+' ':''}<a href="#codesec" data-code="${esc(n)}">${tr('seecode')}</a></p>`}).join('');
}
function suggest(){
  const m=$('msg').value.trim(),{codes,sc}=m?rank(m):{codes:[],sc:[]},was=lang;
  // Idioma del cliente: preselecciona la respuesta, salvo que el analista la haya cambiado a mano en este caso.
  det=m?detectLang(m):null;if(!langMan)lang=det||ui;
  renderAlert(codes);
  if(codes.length){$('code').value=codes[0];autoCode=true;renderCodes()}
  else if(autoCode){$('code').value='';autoCode=false;renderCodes()}
  // Los parecidos van debajo de los exactos y nunca abren una respuesta solos.
  const nr=m?near(m,sc.map(x=>x.c.id)):[],cp=m&&!codes.length?codePrefix(m):null;
  $('sug').innerHTML=!m?`<span class="hint">${tr('sugE')}</span>`:
    (sc.length?sc.map(x=>catBtn(x.c)).join(''):`<p class="hint sugp">${tr('unk')}</p>${flagBtn(1)}`)
    +nr.map(x=>catBtn(x.c,true)).join('')
    +(cp?`<p class="hint sugp">${tr('codp').replace('{n}',esc(cp.n))}</p>`+cp.list.slice(0,12).map(n=>`<button type="button" data-cd="${n}">${n}</button>`).join('')+(cp.list.length>12?`<button type="button" data-cd="${esc(cp.n)}">${tr('seeall').replace('{n}',cp.list.length)}</button>`:''):'');
  // Abre solo si hay un ganador claro: con empate abrir el primero mostraba una respuesta equivocada (25 nov 2026).
  const tie=sc[1]&&sc[1].s===sc[0].s;
  if(sc.length&&!tie&&(!cur||autoCur)){conf=level(sc);pick='auto';show(sc[0].c.id);autoCur=true}
  // Si la ruta la abrió el triaje y el mensaje nuevo no tiene ganador, se vacía: antes quedaba la del cliente anterior.
  else if(autoCur||(!cur&&tie))emptyRoute(tie?tr('tie').replace('{a}',F(sc[0].c,'t')).replace('{b}',F(sc[1].c,'t')):'');
  else if(cur&&lang!==was)show(cur);
  // La lista completa se pliega con un ganador claro para que la nota quede junto a la ruta.
  if(m)$('allbox').open=!sc.length||!!tie;
  // Un código con ruta es más preciso que el tema general de errores; no pisa un tema elegido a mano.
  const rc=codes.find(hasRoute);
  if(rc&&(autoCur||!cur)&&cur!=='cod_'+rc){conf=null;pick='codigo';show('cod_'+rc);autoCur=true}
}
function emptyRoute(msg){
  cur=null;conf=null;
  $('route').innerHTML=msg?`<div class="empty">${esc(msg)}</div>`:`<div class="empty" data-i="empty1">${ui==='pt'?ST.empty1:ES.empty1}</div>`;
  document.querySelectorAll('.cats button').forEach(b=>b.setAttribute('aria-pressed',false));
  renderNote();
}
// Cierre del caso: un solo botón valida, copia, registra una vez y deja todo limpio (pedido de TR, 25 nov 2026).
// done: confirmación que se muestra en el panel de la ruta, porque la nota se pliega al cerrar el caso.
function newCase(done){
  $('msg').value='';$('ncase').value='';$('ncase').removeAttribute('aria-invalid');lastR=null;gated=false;clearNote();autoCur=false;langMan=false;det=null;lang=ui;logged.clear();flagged.clear();emptyRoute(done||'');if(done)$('rstat').textContent=done;$('notebox').open=false;
  $('code').value='';autoCode=false;renderCodes();suggest();$('allbox').open=true;$('ncase').focus();
}
// Troubleshooting de la comunidad: va después de la ruta oficial, con aviso fijo y plegado por problema,
// para que no se confunda con la respuesta de Meta (pedido de TR, 25 nov 2026).
// Desde el 6 dic 2026 la parte de comunidad es solo guía: sus enlaces no tienen botón de copiar y no se le pasan al cliente.
// Los de Meta sí se copian y entran a la nota marcados [Meta], porque QA revisa qué enlaces se dieron.
const faqIcon='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H9l-5 3v-3a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3z"/><path d="m6 10 1.5 1.5L10 8.5M13 10h4M7 15h10"/></svg>';
function faqShortcut(id){
  const count=COM[id]?.length;
  if(!count)return '';
  return `<button type="button" class="faq-jump" aria-controls="frequentCases">${faqIcon}${ui==='pt'?'Ver casos frequentes':'Ver casos frecuentes'} (${count})<span aria-hidden="true">↓</span></button>`;
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.faq-jump'))return;
  const section=$('frequentCases');
  if(!section)return;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start',behavior:'instant'});
});
function communityNotice(faq=false){
  const title=ui==='pt'?'Leitura obrigatória':'Lectura obligatoria';
  const rules=esc(tr('comW2')).replace(/^(Nunca [^(]+)(?= \()/,'<strong>$1</strong>')
    .replace(/(nunca como [^.]+\.)$/,'<strong>$1</strong>')
    .replace(/\. (?=«Meta» |Si usas |Se usar )/g,'. <span class="rule-gap"></span>');
  return `<aside class="community-notice" aria-labelledby="ruleTitle">
    <h4 id="ruleTitle">${title}<span>${ui==='pt'?'Orientações de uso':'Pautas de uso'}</span>${faq?'<span>'+esc(tr('comB'))+'</span>':''}</h4>
    <p class="comw" id="comRules"><b>${esc(tr('comW1'))}</b> ${rules}</p>
  </aside>`;
}
function comBlock(id){
  const cm=COM[id];if(!cm)return'';
  return `<section id="frequentCases" tabindex="-1" class="com faq" aria-labelledby="comh"><h3 id="comh">${faqIcon}<span>${tr('comH')}</span></h3>
${cm.some(x=>x.s[ui].some(s=>!s.startsWith('M:')))?communityNotice(true):''}
${cm.map(x=>`<details><summary>${esc(x.p[ui])}</summary><ol role="list">${x.s[ui].map(s=>{const m=s.startsWith('M:');return `<li><span class="${m?'tm':'tc'}">${tr(m?'tm':'tc')}</span> ${esc(m?s.slice(2):s)}</li>`}).join('')}</ol>
<p class="hint">${tr('comSrc')} · ${tr('comRev')} ${new Date(x.rev+'T12:00').toLocaleDateString(tr('loc'))}</p>
<ul class="links">${x.src.map(([t,u,o])=>`<li><span class="${o?'tm':'tc'}">${tr(o?'tm':'tc')}</span> ${o?referenceLink(u,t):communityLink(u,t)}${o&&guideHost(u)?`<button type="button" data-cu="${esc(u)}" data-ct="${esc('[Meta] '+t)}">${tr('cl')}</button>`:''}</li>`).join('')}</ul></details>`).join('')}</section>`;
}
// Plantilla de la respuesta visible: la corta si el tema la tiene y el analista la eligió; si no, la completa.
let replyRaw='';
const replyTpl=c=>len==='s'&&RS[c.id]?RS[c.id][lang]:c.r[lang];
// Sin número de caso no se muestra la respuesta (TR, 29 nov 2026): el tema queda en espera (gated) y aparece solo
// al escribir el número. focus=true cuando el analista eligió el tema con un clic; si lo abrió el triaje mientras
// escribe el mensaje, no se le quita el foco.
let gated=false;
// Formato real de los números de caso: solo dígitos, 15 o más (TR, 6 dic 2026; antes 6). Los avisos dicen "incorrecto"
// sin decir cuántos dígitos lleva, a pedido de TR: el analista copia el número del CRM, no lo arma.
const caseOk=()=>/^\d{15,}$/.test($('ncase').value.trim());
function show(id,focus){
  const c=C.find(x=>x.id===id);if(!c)return;cur=id;
  gated=!caseOk();
  // Sin número válido se ve qué es, qué preguntar y qué evitar; solo se oculta la respuesta, los enlaces y Copiar.
  // La pregunta de confirmación sirve mientras el cliente sigue en el chat (auditoría y TR, 29 nov 2026).
  // El aviso es neutro mientras escribe: el rojo (aria-invalid) sale solo en blur o al intentar copiar.
  const head=`<p class="step">${tr('rstep')}</p><div class="route-h"><h2>${esc(F(c,'t'))}</h2></div>
${conf?`<p class="conf" data-c="${conf}"><b>${tr('c'+conf)}</b> ${tr('c'+conf+'h')}</p>`:''}
<p class="what"><b>${tr('what')}</b> ${lt(F(c,'what'))}</p>
${c.cau?`<div class="cau"><b>${tr('cauH')}</b><ul>${F(c,'cau').map(([t,p])=>`<li>${lt(t)} <span class="cs">→ ${p.length?tr(p.length>1?'cauPs':'cauP')+' '+p.join(', '):tr('cauAlt')}</span></li>`).join('')}</ul></div>`:''}
${c.why?`<details class="cau"><summary><b>${tr('whyH')}</b></summary><ul>${F(c,'why').map(([n,t,src])=>`<li><b>${n==='+'?tr('whyAlt'):tr('cauP')+' '+n}:</b> ${lt(t)}${src?` <span class="cs src">${tr('whySrc')}: ${src.map(k=>`${referenceLink(L[k][1],lab(k))}`).join(' · ')}</span>`:''}</li>`).join('')}</ul></details>`:''}
<div class="ask"><b>${tr('ask')}</b> ${lt(F(c,'ask'))}</div>
<div class="avoid tip"><b>${tr('avoid')}</b> ${lt(F(c,'avoid'))}</div>`;
  if(gated){
    const n=$('ncase').value.trim().length,g=tr(n?'gatebad':'gate').replace('{t}',F(c,'t'));
    $('route').innerHTML=head+`<div class="empty">${esc(g)}</div>`;$('rstat').textContent=g;
    document.querySelectorAll('.cats button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===id));
    renderNote();if(focus)$('ncase').focus();return;
  }
  $('ncase').removeAttribute('aria-invalid');
  const reply=replyRaw=fill(replyTpl(c)),rev=new Date((c.rev||REV)+'T12:00').toLocaleDateString(tr('loc'),{day:'numeric',month:'short',year:'numeric'});
  $('route').innerHTML=head+`<div class="rbar"><div class="row" style="margin:0"><div class="tabs" role="tablist" aria-label="${tr('rl')}">${Object.keys(LN).map(l=>`<button type="button" role="tab" data-l="${l}" aria-selected="${l===lang}">${LN[l]}</button>`).join('')}</div>${RS[c.id]?`<div class="seg" role="group" aria-label="${tr('lenL')}">${['s','f'].map(v=>`<button type="button" data-len="${v}" aria-pressed="${len===v}">${tr(v==='s'?'lenS':'lenF')}</button>`).join('')}</div>`:''}</div><span class="row" style="margin:0"><span class="toast" id="t1" role="status"></span><button type="button" class="main" id="cp" title="${tr('kbd')}">${esc(tr('cpFor').replace('{n}',$('ncase').value.trim()))}</button></span></div>
${det?`<p class="det">${tr('det').replace('{l}',LN[det])}</p>`:''}
${faqShortcut(c.id)}<p class="src"><span class="tc tm">${esc(tr('offB'))}</span> ${esc(tr('replySrc'))}</p>
${thumbs()}${/\n\s*\d{1,2}[.)]\s/.test(reply)?`<button type="button" id="rtog" aria-controls="reply">${ui==='pt'?'Só etapas':'Solo los pasos'}</button>`:''}<div class="reply" id="reply">${lectura(reply,u=>{const k=Object.keys(L).find(k=>L[k][1]===u);return k?lab(k):''})}</div><div class="row cpend"><button type="button" class="main" id="cp2">${esc(tr('cpFor').replace('{n}',$('ncase').value.trim()))}</button><span class="toast" id="t2" role="status"></span></div>
<div class="meta"><span class="hint" style="margin:0">${tr('kbd')} · ${tr('rev')} ${rev}</span></div>

<details class="lk"><summary>${tr('links')} (${c.links.length})</summary><ul class="links">${c.links.map(k=>`<li>${referenceLink(L[k][1],lab(k))}<button type="button" data-k="${k}" data-u="${esc(L[k][1])}">${tr('cl')}</button></li>`).join('')}</ul></details>
${comBlock(c.id)||codCom(c)}`;
  // Se anuncia solo el título: con aria-live en todo el panel el lector leía la ruta entera en cada tecla.
  clearTimeout(topicTimer);topicTimer=setTimeout(auditTopic,1200);
  $('rstat').textContent=F(c,'t');
  document.querySelectorAll('.cats button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===id));
  renderNote();
}
// Nota interna: los IDs son datos de cuenta del cliente, por eso viven solo en memoria y nunca en localStorage.
// Varios activos por caso, rol a mano y enlaces manuales (pedido de TR, 25 nov 2026).
let usedL=new Set(),manL=new Map(),whyEd=false;
// Activos e ID del usuario: la herramienta ya no los pide; la nota lleva el tipo y un espacio que el analista completa en el caso (6 dic 2026).
// El número de caso sale en la nota y queda en las métricas para cruzarlo con CSAT/DSAT; los IDs de cuenta no se guardan (29 nov 2026).
const NREQ=['ncase','nrol','nwhy'];
const arows=()=>[...document.querySelectorAll('#nassets .arow')];
const aval=r=>r.querySelector('select').value;
function assetRow(t=''){
  return `<div class="arow"><select aria-label="${tr('at')}"><option value="">${tr('pick')}</option>${tr('ats').map((o,i)=>`<option value="${i}"${String(i)===t?' selected':''}>${esc(o)}</option>`).join('')}</select><button type="button" data-rm>${tr('rm')}</button></div>`;
}
function renderAssets(list){list=list||arows().map(aval);$('nassets').innerHTML=(list.length?list:['']).map(assetRow).join('')}
function renderNote(){
  const c=C.find(x=>x.id===cur),keys=[...new Set([...usedL,...(c?c.links:[])])];
  $('nlinks').innerHTML=keys.length||manL.size?keys.map(k=>`<label class="chk"><input type="checkbox" data-nk="${k}"${usedL.has(k)?' checked':''}> ${esc(lab(k))}</label>`).join('')+[...manL].filter(([u])=>guideHost(u)).map(([u,t])=>`<label class="chk"><input type="checkbox" data-nm="${esc(u)}" checked> ${esc((t?t+" · ":"")+guideHost(u))}</label>`).join(''):`<p class="hint">${tr('nnol')}</p>`;
  if(!whyEd)$('nwhy').value=c?tr('nwhyd').replace('{t}',F(c,'t')):'';
  $('nprev').textContent=noteText();
}
function noteText(){
  const c=C.find(x=>x.id===cur),v=id=>$(id).value.trim();
  const as=arows().map(r=>{const s=r.querySelector('select');return s.value?`- ${s.selectedOptions[0].text}: ${tr('nfill')}`:''}).filter(Boolean);
  const lk=[...[...usedL].filter(k=>catalogUrls.has(L[k][1])).map(k=>`- ${lab(k)}: ${L[k][1]}`),...[...manL].filter(([u])=>guideHost(u)).map(([u,t])=>`- ${t?t+': ':''}${u}`)];
  return [tr('nh'),
    `${tr('ncasen')}: ${v('ncase')||'—'}`,
    `${tr('nasset')}:`+(as.length?'\n'+as.join('\n'):' —'),
    `${tr('nrole')}: ${v('nrol')||'—'}`,
    `${tr('nuid')}: ${tr('nfill')}`,
    `${tr('ntopic')}: ${c?F(c,'t'):'—'}`,
    `${tr('nlk')}:`+(lk.length?'\n'+lk.join('\n'):' —'),
    `${tr('nwhy')}: ${v('nwhy')||'—'}`].join('\n');
}
function copyNote(){
  const miss=NREQ.filter(id=>!$(id).value.trim()||(id==='ncase'&&!caseOk()));
  NREQ.forEach(id=>$(id).setAttribute('aria-invalid',miss.includes(id)));
  // Activos: basta con un tipo elegido; las filas vacías de más no salen en la nota. Sin ninguno, se marca la primera.
  const rs=arows(),badA=!rs.some(aval);
  rs.forEach((r,n)=>r.querySelector('select').setAttribute('aria-invalid',badA&&n===0));
  const names=miss.map(id=>document.querySelector(`label[for=${id}]`).textContent);
  if(badA)names.splice(miss.includes('ncase')?1:0,0,tr('nasset')); // en el orden de la pantalla
  if(!usedL.size&&!manL.size)names.push(tr('nlk'));
  if(!cur)names.unshift(tr('ntopic'));
  const m=$('nmsg');
  if(names.length){$('notebox').open=true;m.dataset.err='';m.textContent=tr('nmiss')+' '+names.join(', ');const f=document.querySelector('#ncase[aria-invalid=true],#notesec [aria-invalid=true]');if(f)f.focus();return}
  delete m.dataset.err;
  const linkedField=['nrol','nwhy'].map($).find(input=>/(?:[a-z][a-z0-9+.-]*:\/\/|www\.|mailto:|[\u202a-\u202e\u2066-\u2069])/i.test(input.value));
  if(linkedField){
    m.dataset.err='';m.textContent=ui==='pt'?'Remova links e caracteres de direção do texto. Use o catálogo.':'Quita los enlaces y controles de dirección del texto. Usa el catálogo.';
    linkedField.focus();return;
  }
  const b=$('ncp');if(b.disabled)return;
  b.disabled=true;setTimeout(()=>{b.disabled=false},800); // evita registrar dos veces con doble clic
  // registrar y limpiar solo si la copia funcionó: si falla, la nota sigue en pantalla
  // La fila "nota" junta número de caso y cómo se respondió: es la que se cruza con la encuesta CSAT/DSAT.
  const caso=$('ncase').value.trim(),R=lastR&&lastR.tema===cur?lastR:{tema:cur};
  copy(noteText(),m,tr('nok'),()=>{if(!logged.has(cur+'|'+caso))addLog(cur);if(!evGet().some(e=>e.ev==='nota'&&e.tema===cur&&e.caso===caso))track('nota',Object.assign({},R,{caso}));newCase('✓ '+tr('nok'))});
}
function addLink(){
  const u=$('nlu').value.trim();const ok=catalogUrls.has(u);
  const m=$('nmsg');
  if(!ok){$('nlu').setAttribute('aria-invalid',true);m.dataset.err='';m.textContent=ui==='pt'?'Use um endereço exato do catálogo de guias.':'Usa una dirección exacta del catálogo de guías.';$('nlu').focus();return}
  manL.set(u,lab(catalogUrls.get(u)));$('nlu').value='';$('nll').value='';$('nlu').removeAttribute('aria-invalid');m.textContent='';renderNote();
}
function clearNote(){
  renderAssets(['']);
  // El número de caso vive en el Paso 1: «Limpiar nota» no lo borra; solo «Nuevo caso».
  ['nrol','nlu','nll'].forEach(id=>{$(id).value='';$(id).removeAttribute('aria-invalid')});
  $('nwhy').removeAttribute('aria-invalid');
  usedL.clear();manL.clear();whyEd=false;$('nmsg').textContent='';renderNote();
}
function noteInput(e){
  if(!e.target.closest('#notesec')&&e.target.id!=='ncase')return; // el número de caso está en el Paso 1 pero sale en la nota
  if(e.target.id==='nwhy')whyEd=true;
  const k=e.target.dataset.nk;if(k)e.target.checked?usedL.add(k):usedL.delete(k);
  if(e.target.dataset.nm!==undefined&&!e.target.checked){manL.delete(e.target.dataset.nm);renderNote();return}
  if(e.target.id!=='ncase')e.target.removeAttribute('aria-invalid'); // el número de caso lo valida show()
  $('nprev').textContent=noteText();
}
document.addEventListener('input',noteInput);
document.addEventListener('change',noteInput);
$('nlu').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addLink()}});
$('nll').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addLink()}});
// Botón de tema: el CSS ya soportaba data-theme pero no había forma de cambiarlo (pedido de TR, 25 nov 2026).
const isDark=()=>(document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark';
const themeLabel=()=>{$('theme').textContent=tr(isDark()?'tlight':'tdark')};
function applyUI(){
  document.documentElement.lang=ui==='pt'?'pt-BR':'es';
  document.title=ui==='pt'?'Rota WhatsApp API':'Ruta WhatsApp API';
  document.querySelectorAll('[data-i]').forEach(el=>{el.innerHTML=ui==='pt'?ST[el.dataset.i]:ES[el.dataset.i]});
  document.querySelectorAll('[data-p]').forEach(el=>{el.placeholder=ui==='pt'?SP[el.dataset.p]:ESP[el.dataset.p]});
  const official=document.querySelector('[data-i="hintc"] a');
  if(official)official.outerHTML=referenceLink(official.getAttribute('href'),official.textContent);
  $('uilang').textContent=tr('btn');$('newc').textContent=tr('newc');delete $('newc').dataset.sure;$('nav').setAttribute('aria-label',tr('nav'));themeLabel();
  $('roles').innerHTML=tr('roles').map(r=>`<option value="${esc(r)}">`).join('');
  const cb=$('clr');delete cb.dataset.sure;cb.textContent=tr('clr');
  renderAssets();renderAll();suggest();renderLog();renderCodes();renderNote();renderPanel();
  if(cur)show(cur);else if(!$('route').querySelector('.empty'))$('route').innerHTML=`<div class="empty" data-i="empty1">${ui==='pt'?ST.empty1:ES.empty1}</div>`;
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-code],a[data-dlg]');if(a){e.preventDefault();openCodes(a.dataset.code);return}
  if(e.target.closest('a[href="#notesec"]'))$('notebox').open=true;
  const b=e.target.closest('button,a.lnk');if(!b)return;if(b.tagName==='A')e.preventDefault();
  if(b.id==='uilang'){ui=ui==='pt'?'es':'pt';if(!langMan)lang=det||ui;try{localStorage.setItem('waRuta.ui',ui)}catch(x){}applyUI();return}
  if(b.id==='theme'){const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('waRuta.theme',t)}catch(x){}themeLabel();return}
  if(b.dataset.c){conf=null;pick=b.classList.contains('par')?'parecido':'manual';show(b.dataset.c,true);autoCur=false;if((innerWidth<860||b.classList.contains('lnk'))&&!gated)$('route').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(b.dataset.l){lang=b.dataset.l;langMan=true;show(cur);return}
  if(b.dataset.len){len=b.dataset.len;try{localStorage.setItem('waRuta.len',len)}catch(x){}show(cur);return}
  if(b.dataset.cd){openCodes(b.dataset.cd);return}
  if(b.dataset.codr){openCodeRoute(b.dataset.codr);return}
  if(b.dataset.flag!==undefined){flag(b);return}
  if(b.dataset.fx!==undefined){const f=b.closest('.fform'),s=!!f.closest('#sug');f.outerHTML=s?flagBtn(1):flagBtn(0,'👎 '+esc(tr('thDn')));return}
  if(b.dataset.thup!==undefined){thumbUp(b);return}
  if(b.id==='mcopy'){const p=pending();if(!p.length){$('mmsg').textContent=tr('mnone');return}copy(rowsTsv(p),$('mmsg'),tr('mok').replace('{n}',p.length),()=>{markCopied();renderLog()});return}
  if(b.id==='mall'){copy(rowsTsv(evGet()),$('mmsg'),tr('mallok'));return}
  if(b.id==='mhead'){copy(MCOLS.join('\t'),$('mmsg'),tr('mheadok'));return}
  if(b.id==='newc'){
    // Con la nota a medias pide un segundo clic: borrar el caso entero de un toque perdía lo escrito.
    if(noteDirty()&&!b.dataset.sure){b.dataset.sure='1';b.textContent=tr('newsure');setTimeout(()=>{delete b.dataset.sure;b.textContent=tr('newc')},4000);return}
    delete b.dataset.sure;b.textContent=tr('newc');newCase();return}
  if(b.dataset.u&&catalogUrls.has(b.dataset.u)){copy(b.dataset.u,$('t1'),tr('lcopied'));usedL.add(b.dataset.k);renderNote();return}
  if(b.dataset.cu&&guideHost(b.dataset.cu)){copy(b.dataset.cu,$('t1'),tr('lcopied'));manL.set(b.dataset.cu,b.dataset.ct);renderNote();return}
  if(b.id==='rtog'){const d=[...$('reply').querySelectorAll('details.r-step')],o=!d.some(x=>x.open);d.forEach(x=>x.open=o);b.textContent=o?(ui==='pt'?'Só etapas':'Solo los pasos'):(ui==='pt'?'Expandir tudo':'Expandir todo');return}
  if(b.id==='cp'||b.id==='cp2'){const id=cur,R={tema:id,caso:$('ncase').value.trim(),idioma:lang,largo:len==='s'&&RS[id]?'corta':'completa',conf:conf||'',origen:pick};
    copy(replyRaw,$(b.id==='cp2'?'t2':'t1'),tr('rcopied'),()=>{lastR=R;const lk=id+'|'+R.caso;if(!logged.has(lk)){addLog(id);logged.add(lk);if(!evGet().some(e=>e.ev==='respuesta'&&e.tema===id&&e.caso===R.caso))track('respuesta',R)}});for(const m of replyTpl(C.find(x=>x.id===cur)).matchAll(/\{(\w+)\}/g))if(L[m[1]])usedL.add(m[1]);renderNote();$('notebox').open=true;return}
  if(b.id==='nadd'){$('nassets').insertAdjacentHTML('beforeend',assetRow());arows().pop().querySelector('select').focus();return}
  if(b.dataset.rm!==undefined){const r=b.closest('.arow');if(arows().length>1){r.remove();$('nadd').focus()}else renderAssets(['']);$('nprev').textContent=noteText();return}
  if(b.id==='nla'){addLink();return}
  if(b.id==='ncp'){copyNote();return}
  if(b.id==='nclr'){clearNote();return}
  if(b.id==='csv'){const ev=[...getLog().map(r=>[r,'csvc']),...getLog(FK).map(r=>[r,'csvf'])].sort((x,y)=>x[0].t<y[0].t?-1:1);
    const rows=[tr('csvh')].concat(ev.map(([r,k])=>{const d=new Date(r.t),c=C.find(x=>x.id===r.c);return[d.toLocaleDateString(tr('loc')),d.toLocaleTimeString(tr('loc'),{hour:'2-digit',minute:'2-digit'}),c?F(c,'t'):r.c||tr('nnotopic'),tr(k)]}));copy(rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n'),$('logmsg'),tr('csvok'));return}
  if(b.id==='clr'){if(b.dataset.sure){setLog([]);setLog([],FK);delete b.dataset.sure;b.textContent=tr('clr');renderLog()}else{b.dataset.sure='1';b.textContent=tr('sure');setTimeout(()=>{delete b.dataset.sure;b.textContent=tr('clr')},4000)}}
});
// Registro de casos y, aparte, marcados "falta tema o no sirvió": solo fecha y tema, nunca el texto del cliente.
const FK='waRuta.flags',memLog={};
function getLog(k='waRuta.log'){if(demoMode)return memLog[k]||[];try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(e){return memLog[k]||[]}}
function setLog(a,k='waRuta.log'){memLog[k]=a;if(demoMode)return;try{localStorage.setItem(k,JSON.stringify(a))}catch(e){}}
// Se registra una vez por tema y por caso; pegar un mensaje nuevo cuenta como caso nuevo. El evento "respuesta" también
// se busca en el historial guardado: recargar la página vaciaba logged y mandaba la misma fila otra vez (TR, 30 nov 2026).
// shortcut: si el analista escribe el mensaje a mano sin "Nuevo caso" ni pegar, un mismo tema no se vuelve a contar.
const logged=new Set(),flagged=new Set();
// pick: cómo se eligió el tema (auto, manual o parecido); lastR: la última respuesta copiada, para la fila de la nota.
let pick='auto',lastR=null;
// "No resuelto" pide solo un motivo de una lista cerrada y el número de caso. Sin comentario libre desde el 2 dic 2026
// (TR, antes de la revisión de seguridad con TI): el texto libre podía llevar datos del cliente a la hoja. El motivo se guarda siempre en
// español para que la hoja no mezcle idiomas según la interfaz de cada analista.
function flag(b){
  const box=b.parentElement,k=b.dataset.flag==='none'?'':cur||'';
  if(flagged.has(k)){box.querySelector('.toast').textContent=tr('flagdup');return}
  box.outerHTML=`<form class="fform" data-k="${esc(k)}" aria-label="${tr('flag')}"><label>${tr('fmot')}<select name="m"><option value="">${tr('pick')}</option>${tr('mots').map((o,i)=>`<option value="${i}">${esc(o)}</option>`).join('')}</select></label>
<div class="row"><button class="main">${tr('fsend')}</button><button type="button" data-fx>${tr('fcancel')}</button><span class="toast" role="status"></span></div></form>`;
  document.querySelector('.fform select').focus();
}
document.addEventListener('submit',e=>{
  const f=e.target.closest('.fform');if(!f)return;e.preventDefault();
  const m=f.m.value,k=f.dataset.k;
  f.m.setAttribute('aria-invalid',!m);
  if(!m){f.querySelector('.toast').textContent=tr('fneed');f.m.focus();return}
  // Sin número válido el "no resuelto" no se cruza con el DSAT, y es el evento que más importa (auditoría 29 nov 2026).
  if(!caseOk()){f.querySelector('.toast').textContent=tr($('ncase').value.trim()?'ncbad':'ncreq');$('ncase').setAttribute('aria-invalid',true);$('ncase').focus();return}
  flagged.add(k);const a=getLog(FK);a.push({t:new Date().toISOString(),c:k});setLog(a,FK);
  track('no_resuelto',{idioma:lang,tema:k,caso:$('ncase').value.trim(),motivo:T.es.mots[m]});renderLog();
  f.outerHTML=`<p class="toast" role="status">${tr('flagok')}</p>`;
});
const noteDirty=()=>!!$('nrol').value.trim()||arows().some(aval)||whyEd;
const hasRoute=n=>C.some(c=>c.id==='cod_'+n);
const codBtn=n=>`<button type="button" class="codr" data-codr="${esc(n)}" title="${esc(tr('codGoT'))}">${esc(tr('codGo'))}</button>`;
function openCodeRoute(n){
  if(!hasRoute(n))return openCodes(n);
  if($('codesec').open)$('codesec').close();
  conf=null;pick='codigo';show('cod_'+n,true);autoCur=false;
  if(innerWidth<860)$('route').scrollIntoView({behavior:'smooth',block:'start'});
}
// Lo que reporta la comunidad sobre el código: solo guía para el analista, sin enlaces (6 dic 2026).
function codCom(c){
  const m=c.cod&&CODCOM[c.cod];if(!m)return'';
  const heading=ui==='pt'?'Sugestão para o analista':'Sugerencia para el analista';
  return `<section class="com analyst-tip" aria-labelledby="comh">
<h3 id="comh">${heading}<span class="tc">${esc(tr('comB'))}</span></h3>
${m[ui].map(t=>`<p class="analyst-action">${esc(t)}</p>`).join('')}
<p class="hint">${tr('comSrc')} · ${tr('comRev')} ${new Date(m.rev+'T12:00').toLocaleDateString(tr('loc'))}</p>
<ul class="links">${m.src.map(([t,u])=>`<li><span class="tc">${tr('tc')}</span> ${communityLink(u,t)}</li>`).join('')}</ul>
${communityNotice()}</section>`;
}
function openCodes(q){if(q){$('code').value=q;autoCode=true;renderCodes()}$('codesec').showModal()}
function addLog(id){const a=getLog();a.push({t:new Date().toISOString(),c:id});setLog(a);renderLog()}
function renderLog(){
  const a=getLog(),cnt={};a.forEach(r=>cnt[r.c]=(cnt[r.c]||0)+1);
  const max=Math.max(1,...Object.values(cnt));
  const rows=C.filter(c=>cnt[c.id]).sort((x,y)=>cnt[y.id]-cnt[x.id]);
  $('mcopy').textContent=tr('mcopy').replace('{n}',pending().length);
  const nf=getLog(FK).length;
  $('bars').innerHTML=rows.length||nf?`<p class="hint">${a.length} ${tr('ncases')}${nf?` · ${nf} ${tr('nflags')}`:''}</p>`+rows.map(c=>`<div class="bar"><span>${esc(F(c,'t'))}</span><span><i style="width:${cnt[c.id]/max*100}%"></i></span><span>${cnt[c.id]}</span></div>`).join(''):`<p class="empty">${tr('nolog')}</p>`;
}
function renderCodes(){
  const q=norm(($('code').value||'').trim());
  const list=CODES.map(r=>({r,d:CR(r)})).filter(x=>!q||x.r[0].includes(q)||norm(x.d.slice(1).join(' ')).includes(q));
  $('ccount').textContent=q?`${list.length} ${tr('of')} ${CODES.length} ${tr('codes')}`:`${CODES.length} ${tr('codes')}`;
  // Sin resultados se muestra el texto buscado como búsqueda, no en la columna de código (auditoría 25 nov 2026).
  $('codes').querySelector('tbody').innerHTML=list.length?list.map(({r,d})=>`<tr><td>${esc(d[0])}<br><span class="hint" style="font-weight:400">${esc(d[1])}</span>${hasRoute(r[0])?'<br>'+codBtn(r[0]):''}</td><td>${esc(d[2])}</td><td>${d[3]?`<span class="tc tm">${esc(tr('offB'))}</span> `:''}${esc(d[3])}</td><td>${referenceLink(L[r[5]][1],lab(r[5]))}</td></tr>`).join(''):`<tr><td colspan="4" style="white-space:normal;font-weight:400;color:var(--ink)">«${esc(q)}»: ${tr('notin')} ${referenceLink(L.err[1],tr('search'))}</td></tr>`;
}
let tm;$('msg').addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(suggest,200)});
// Si ya se copió una respuesta y el pegado reemplaza todo el mensaje, es el cliente siguiente: antes quedaban su
// número de caso, el tema elegido a mano y la nota del anterior, y la fila salía con el caso equivocado (auditoría 29 nov 2026).
$('msg').addEventListener('paste',e=>{const t=e.target;
  if((lastR||logged.size)&&t.selectionStart===0&&t.selectionEnd===t.value.length){newCase();return}
  logged.clear();flagged.clear();langMan=false;lastR=null});
// Ctrl/Cmd+Enter copia la respuesta. Dentro de la nota interna o con la tabla de códigos abierta no hace nada.
// Esc no borra el caso: es un reflejo de "cancelar" y perdía la nota a medias sin poder deshacer (29 nov 2026).
// Sin número válido lleva al campo del número; antes no hacía nada. En "Marcar" no copia la respuesta.
document.addEventListener('keydown',e=>{if(!((e.ctrlKey||e.metaKey)&&e.key==='Enter')||e.target.closest('#notesec,.fform')||$('codesec').open)return;
  if($('cp')){e.preventDefault();$('cp').click()}else if(cur&&gated){e.preventDefault();$('ncase').setAttribute('aria-invalid',true);$('ncase').focus()}});
$('code').addEventListener('input',()=>{autoCode=false;renderCodes()});
applyUI();
// Cabecera fija (6 dic 2026): la barra de casos se pega debajo de ella; en celular la cabecera no es fija y --hh vale 0.
// --cbh: alto de la barra de casos. Sin él, «Nota interna» y los demás saltos quedaban tapados por las barras fijas.
{const hd=document.querySelector('header'),cb=$('cbar'),st=document.documentElement.style,hh=()=>{st.setProperty('--hh',(getComputedStyle(hd).position==='sticky'?hd.offsetHeight:0)+'px');st.setProperty('--cbh',cb.offsetHeight+'px')};if(window.ResizeObserver){const o=new ResizeObserver(hh);o.observe(hd);o.observe(cb)}addEventListener('resize',hh);hh()}
const seenTopics=new Set();
let topicTimer;
function auditTopic(){
  clearTimeout(topicTimer);
  if(!cur||seenTopics.has(cur))return;
  seenTopics.add(cur);
  track('guia',{tema:cur,idioma:lang,conf:conf||'',origen:pick});
}
addEventListener('pagehide',auditTopic);
document.addEventListener('click',e=>{
  if(e.target.closest('#cp,#cp2,[data-thup],[data-flag]'))auditTopic();
},true);
document.addEventListener('change',e=>{
  if(e.target.matches('.fform select')&&e.target.value&&caseOk())e.target.form.requestSubmit();
});
T.es.hcase='Solo números. El caso se registra al copiar o valorar la respuesta. No se envía el mensaje.';
T.pt.hcase='Apenas números. O caso é registrado ao copiar ou avaliar a resposta. A mensagem não é enviada.';
$('hcase').textContent=tr('hcase');
// Al escribir el número de caso, la respuesta que estaba en espera aparece sola.
// Muestra la respuesta en espera, o la vuelve a ocultar si el número deja de ser válido.
// Se quitan espacios, "#" y letras al pegar desde el CRM: el número solo lleva dígitos (TR, 29 nov 2026).
$('ncase').addEventListener('input',e=>{const f=e.target,d=f.value.replace(/\D/g,'');if(d!==f.value)f.value=d;
  if(caseOk())f.removeAttribute('aria-invalid');
  flagged.clear();lastR=null;
  if(cur)show(cur)});
$('ncase').addEventListener('blur',e=>{if(e.target.value&&!caseOk())e.target.setAttribute('aria-invalid',true)});
try{if(!sessionStorage.getItem('waRuta.open')){sessionStorage.setItem('waRuta.open','1');track('abrir',{idioma:ui})}}catch(e){track('abrir',{idioma:ui})}
