// Pestañas de caso y barra de pasos (6 dic 2026, tomadas de la versión local del 5 dic y adaptadas a la nota sin IDs).
// Hasta 4 casos abiertos, cada uno con su color; al cambiar se restauran mensaje, número, tema, idioma y nota.
// Viven solo en memoria: al recargar se pierden, igual que la nota de un caso hoy.
// Va después de app.js y usa su estado global (cur, lang, lastR, logged…).
Object.assign(T.es,{tabNew:'+ Caso',tabNewH:'Abrir otro caso (Alt+N)',tabLbl:'Caso {i}',tabMax:'Máximo 4 casos abiertos: cierra uno para abrir otro.',
  tabClose:'Cerrar este caso',tabSure:'¿Cerrar? Tiene nota a medias: clic de nuevo',tabNow:'Ahora estás en el caso {n}',tabsL:'Casos abiertos (Alt+1 a Alt+4)',
  tabBusy:'Espera: se está copiando.',st1:'Tema y número de caso',st2:'Respuesta copiada',st3:'Nota interna',stL:'Progreso del caso'});
Object.assign(T.pt,{tabNew:'+ Caso',tabNewH:'Abrir outro caso (Alt+N)',tabLbl:'Caso {i}',tabMax:'Máximo de 4 casos abertos: feche um para abrir outro.',
  tabClose:'Fechar este caso',tabSure:'Fechar? A nota está pela metade: clique de novo',tabNow:'Agora você está no caso {n}',tabsL:'Casos abertos (Alt+1 a Alt+4)',
  tabBusy:'Espere: copiando.',st1:'Tema e número do caso',st2:'Resposta copiada',st3:'Nota interna',stL:'Progresso do caso'});
const TCOL=['#1f6feb','#c2185b','#2e7d32','#b45309'];
let tabs=[{col:0,s:null}],act=0;
function snapCase(){
  return {msg:$('msg').value,ncase:$('ncase').value,cur,autoCur,pick,conf,lang,langMan,det,lastR,
    logged:[...logged],flagged:[...flagged],assets:arows().map(aval),nrol:$('nrol').value,
    nwhy:$('nwhy').value,whyEd,usedL:[...usedL],manL:[...manL],nopen:$('notebox').open,allopen:$('allbox').open,
    code:$('code').value,autoCode};
}
function loadCase(s){
  if(!s){newCase();return}
  $('msg').value=s.msg;$('ncase').value=s.ncase;$('ncase').removeAttribute('aria-invalid');
  langMan=s.langMan;lang=s.lang;det=s.det;pick=s.pick;lastR=s.lastR;
  logged.clear();s.logged.forEach(x=>logged.add(x));flagged.clear();s.flagged.forEach(x=>flagged.add(x));
  renderAssets(s.assets.length?s.assets:['']);$('nrol').value=s.nrol;
  usedL=new Set(s.usedL);manL=new Map(s.manL);
  $('code').value=s.code;autoCode=s.autoCode;renderCodes();
  // suggest() redibuja sugerencias y alerta; con autoCur podría abrir otro tema, así que después se fija el guardado.
  cur=s.cur;autoCur=s.autoCur;conf=s.conf;
  suggest();
  if(s.cur){cur=s.cur;conf=s.conf;show(s.cur)}else if(!s.autoCur)emptyRoute('');
  autoCur=s.autoCur;
  whyEd=s.whyEd;$('nwhy').value=s.nwhy;
  $('notebox').open=s.nopen;$('allbox').open=s.allopen;
  NREQ.forEach(id=>$(id).removeAttribute('aria-invalid'));$('nmsg').textContent='';
  renderNote();
}
function tabLabel(t,i){
  const s=i===act?{ncase:$('ncase').value.trim(),cur}:(t.s||{ncase:'',cur:null});
  const c=s.cur&&C.find(x=>x.id===s.cur);
  return {n:s.ncase||tr('tabLbl').replace('{i}',i+1),t:c?F(c,'t'):''};
}
function renderTabs(){
  const h=`<div class="ctabs-in" role="tablist" aria-label="${esc(tr('tabsL'))}">`+tabs.map((t,i)=>{const l=tabLabel(t,i);
    return `<div class="ctab${i===act?' on':''}" style="--tc:${TCOL[t.col]}"><button type="button" role="tab" data-tab="${i}" aria-selected="${i===act}" title="Alt+${i+1}"><b><span class="dot"></span>${esc(l.n)}</b>${l.t?`<small>${esc(l.t)}</small>`:''}</button>${tabs.length>1?`<button type="button" class="x" data-tabx="${i}" aria-label="${esc(tr('tabClose'))}" title="${esc(tr('tabClose'))}">×</button>`:''}</div>`}).join('')
    +`<button type="button" class="tadd" data-tabadd title="${esc(tr('tabNewH'))}"${tabs.length>=4?' disabled':''}>${esc(tr('tabNew'))}</button></div><span class="toast" id="tabmsg" role="status"></span>`;
  const el=$('ctabs');if(el.dataset.h!==h){const f=document.activeElement&&document.activeElement.closest('#ctabs')?document.activeElement.dataset.tab:null;el.innerHTML=h;el.dataset.h=h;if(f!=null){const b=el.querySelector(`[data-tab="${f}"]`);if(b)b.focus()}}
  document.documentElement.style.setProperty('--case',TCOL[tabs[act].col]);
}
const tabMsg=k=>{$('tabmsg').textContent=k};
// Copiar es asíncrono y su callback escribe lastR/logged y limpia la nota del caso ACTIVO: cambiar de pestaña en ese
// instante lo aplicaría al caso equivocado. Mientras hay un copiado en curso no se cambia de pestaña (6 dic 2026).
const busy=()=>{if(copying>0){tabMsg(tr('tabBusy'));return true}return false};
function goTab(i){
  if(i===act||!tabs[i]||busy())return;
  tabs[act].s=snapCase();act=i;loadCase(tabs[i].s);tabs[i].s=null;
  refresh();
  const n=$('ncase').value.trim();tabMsg(n?tr('tabNow').replace('{n}',n):'');
  setTimeout(()=>{const m=$('tabmsg');if(m)m.textContent=''},2200);
  $('msg').focus();
}
function addTab(){
  if(busy())return;
  if(tabs.length>=4){tabMsg(tr('tabMax'));return}
  const used=tabs.map(t=>t.col),col=[0,1,2,3].find(c=>!used.includes(c));
  tabs[act].s=snapCase();tabs.push({col,s:null});act=tabs.length-1;newCase();refresh();
}
function closeTab(i,btn){
  if(busy())return;
  const s=tabs[i].s,dirty=i===act?noteDirty():!!(s&&(s.nrol.trim()||s.whyEd||s.assets.some(Boolean)));
  if(dirty&&!btn.dataset.sure){btn.dataset.sure='1';btn.title=tr('tabSure');tabMsg(tr('tabSure'));setTimeout(()=>{delete btn.dataset.sure},4000);return}
  if(i===act){tabs.splice(i,1);act=Math.max(0,i-1);loadCase(tabs[act].s);tabs[act].s=null}
  else{tabs.splice(i,1);if(i<act)act--}
  refresh();
}
// Barra de pasos: informa, no bloquea. La nota se limpia al copiarla, por eso el paso 3 queda como el siguiente a hacer.
function renderSteps(){
  const s1=!!cur&&caseOk(),s2=!!(cur&&lastR&&lastR.tema===cur);
  const st=[[s1,'st1'],[s2,'st2'],[false,'st3']],now=st.findIndex(x=>!x[0]);
  const h=`<ol class="steps" aria-label="${esc(tr('stL'))}">`+st.map(([ok,k],i)=>`<li class="${ok?'ok':i===now?'now':''}"${i===now?' aria-current="step"':''}><span>${ok?'✓':i+1}</span>${esc(tr(k))}</li>`).join('')+'</ol>';
  const el=$('steps');if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#ctabs button');if(!b)return;
  if(b.dataset.tab!==undefined)goTab(+b.dataset.tab);
  else if(b.dataset.tabx!==undefined)closeTab(+b.dataset.tabx,b);
  else if(b.dataset.tabadd!==undefined)addTab();
});
document.addEventListener('keydown',e=>{
  if(!e.altKey||e.ctrlKey||e.metaKey)return;
  if(/^[1-4]$/.test(e.key)){e.preventDefault();goTab(+e.key-1)}
  else if(e.key.toLowerCase()==='n'){e.preventDefault();addTab()}
});
// Número, tema y respuesta copiada cambian en muchos puntos de app.js (también en el callback del portapapeles).
// En vez de tocar cada uno se redibuja tras cada interacción y cada segundo; solo se escribe el DOM si algo cambió.
function refresh(){renderTabs();renderSteps()}
['input','click','change','keyup'].forEach(t=>document.addEventListener(t,()=>setTimeout(refresh,60)));
setInterval(refresh,1000);
// Al cambiar el idioma de la interfaz se fuerzan los textos nuevos.
$('uilang').addEventListener('click',()=>setTimeout(()=>{$('ctabs').dataset.h='';$('steps').dataset.h='';refresh()},0));
refresh();
