// Búsqueda rápida Ctrl+K de temas y códigos (6 dic 2026, tomada de la versión local del 5 dic): llegar a una ruta
// sin hacer scroll. Va después de app.js: usa rank, near, norm, show y openCodeRoute.
Object.assign(T.es,{palB:'Buscar',palH:'Busca un tema o un código de error',palP:'Ej.: plantilla, verificación, 131047, 1310…',palT:'Tema',palC:'Código',palN:'Sin resultados. Prueba con otra palabra o con el número del error.',
  palK:'↑ ↓ para moverte · Enter para abrir · Esc para cerrar'});
Object.assign(T.pt,{palB:'Buscar',palH:'Busque um tema ou um código de erro',palP:'Ex.: modelo, verificação, 131047, 1310…',palT:'Tema',palC:'Código',palN:'Sem resultados. Tente outra palavra ou o número do erro.',
  palK:'↑ ↓ para navegar · Enter para abrir · Esc para fechar'});
let palSel=0,palRes=[];
const palCodes=new Map(CODES.map(row=>[row[0],row]));
const palSorted=[...CODES].sort((a,b)=>parseInt(a[0],10)-parseInt(b[0],10));
function palNumbers(q){
 const raw=norm(q).replace(/[–—]/g,'-');
 if(/^\d+(?:-\d+)?$/.test(raw)){
   if(palCodes.has(raw)&&raw.length===1)return [raw];
   return palSorted.filter(r=>r[0].startsWith(raw)).map(r=>r[0]);
 }
 if(/^[{\[]/.test(raw)){
   let parsed;
   try{parsed=JSON.parse(raw)}catch{return []}
   const ids=new Set();
   const collect=e=>{
     const n=e?.code;
     if((typeof n==='number'||typeof n==='string')&&palCodes.has(String(n)))ids.add(String(n));
   };
   const list=a=>Array.isArray(a)?a:[];
   collect(parsed?.error??parsed);
   list(parsed).forEach(collect);
   list(parsed?.errors).forEach(collect);
   for(const entry of list(parsed?.entry))for(const change of list(entry?.changes)){
     const v=change?.value;
     list(v?.errors).forEach(collect);
     for(const item of [...list(v?.messages),...list(v?.statuses)])list(item?.errors).forEach(collect);
   }
   return [...ids];
 }
 const group=raw.split(/\s+/);
 if(group.length>1&&group.every(s=>/^\d{5,7}$/.test(s)&&palCodes.has(s)))return [...new Set(group)];
 const found=new Set();
 for(const m of raw.matchAll(/\b(200-299|\d{1,7})\b/g)){
   const n=m[0];if(!palCodes.has(n))continue;
   const before=raw.slice(0,m.index),after=raw.slice(m.index+n.length);
   if(/(?:\+|\d[./:-])$/.test(before)||/^[./:-]\d/.test(after))continue;
   const marker=/\b(?:error|erro|code|codigo|error_code|subcode)\b["'\s:#=()_-]*$/.test(before);
   const explicit=/\b(?:error|erro|error_code)\b["'\s:#=()_-]*$|\(#\s*$/.test(before);
   const context=words(before).split(' ').slice(-3).concat(words(after).split(' ').slice(0,3));
   if(!explicit&&context.some(t=>/^(verificacion|verificacao|verification|otp|pin|sms|senha|contrasena|2fa)$/.test(t)))continue;
   if(!marker&&!explicit){
     if(/\b(?:id|waba|phone|telefono|telefone|timestamp|wa_id|ticket|caso)\b[\s"'#:=_-]*$/.test(before))continue;
     if(/\d[\s-]+$/.test(before)||/^[\s-]+\d/.test(after))continue;
     if(n.length<5){
       const terms=palTerms(raw);
       if(!palTerms(palCodes.get(n)[2]+' '+CR(palCodes.get(n))[2]).some(t=>terms.includes(t)&&!/^\d/.test(t)&&CODES.filter(r=>palTerms(r[2]+' '+CR(r)[2]).includes(t)).length<=3))continue;
     }
   }
   found.add(n);
 }
 return [...found];
}
function palTerms(text){
  return words(text).replace(/\b(?:vencio|venceu|vencid[oa]s?|expirou|expiro|expirad[oa]s?|expired)\b/g,'vencido')
    .split(' ').filter(w=>w.length>=4||/^\d+$/.test(w));
}
function palSearch(q){
  q=q.trim();
  const visible=C.filter(c=>!c.hide);
  if(!q)return visible.slice(0,8).map(c=>({k:'t',c}));
  const nq=words(q);
  if(!nq)return [];
  const ids=palNumbers(q);
  const code=r=>({k:'c',r});
  const codes=ids.slice(0,8).map(n=>code(palCodes.get(n)));
  if(/^[\d–—-]+$/.test(q))return codes;
  const terms=[...new Set(nq.split(' ').filter(w=>w.length>=4&&!/\d/.test(w)))];
  const out=[],seen=new Set();
  function add(c){
    if(c&&!c.hide&&!seen.has(c.id)){seen.add(c.id);out.push({k:'t',c})}
  }
  const titles=visible.map(c=>({c,t:words(F(c,'t'))}));
  for(const {c,t} of titles)if(t===nq)add(c);
  if(terms.length>=2&&terms.length<=6){
    for(const {c,t} of titles){
      const tokens=words(c.t+' '+(CPT[c.id]?.t||'')).split(' ');
      if(terms.every(w=>tokens.some(v=>parece(w,v))))add(c);
    }
  }
  const topicInput=ids.length?q:q.replace(/\b\d{3,7}\b/g,' ');
  if(!ids.length&&(/^[{\[]/.test(q)||/^(?:telefono|telefone|phone|tel|id|waba|timestamp|caso|ticket)\s*[:#=]?\s*[+\d() .-]+$/.test(norm(q))))return [];
  const {sc}=rank(topicInput);
  sc.forEach(x=>add(x.c));
  near(topicInput,sc.map(x=>x.c.id)).forEach(x=>add(x.c));
  if(nq.length>=2)titles.filter(x=>x.t.includes(nq)).forEach(x=>add(x.c));
  if(codes.length)return codes.concat(out).slice(0,14);
  if(nq.length>=4&&!/^\d+$/.test(nq)){
    const matches=[],query=[...new Set(palTerms(q))];
    for(const row of CODES){
      const fields=CR(row),description=words(fields[2]);
      let score=0;
      if(description.includes(nq))score=3;
      else if(query.length>=2&&query.length<=6){
        const tokens=palTerms(description);
        if(query.every(w=>tokens.includes(w)))score=2;
      }
      if(!score&&words(fields.slice(1).join(' ')).includes(nq))score=1;
      if(score)matches.push({row,score});
    }
    matches.sort((a,b)=>b.score-a.score);
    return out.concat(matches.slice(0,8).map(x=>code(x.row))).slice(0,14);
  }
  return out.slice(0,14);
}
function palRender(){
  palRes=palSearch($('palq').value);palSel=Math.max(0,Math.min(palSel,palRes.length-1));
  $('pall').innerHTML=palRes.length?palRes.map((x,i)=>x.k==='t'
    ?`<li role="option" id="po${i}" data-pi="${i}" aria-selected="${i===palSel}"><span class="pk">${esc(tr('palT'))}</span>${esc(F(x.c,'t'))}</li>`
    :`<li role="option" id="po${i}" data-pi="${i}" aria-selected="${i===palSel}"><span class="pk pc">${esc(tr('palC'))}</span><b>${esc(x.r[0])}</b><span>${esc(CR(x.r)[2])}</span></li>`).join('')
    :`<li class="pn" role="presentation">${esc(tr('palN'))}</li>`;
  if(palRes.length)$('palq').setAttribute('aria-activedescendant','po'+palSel);
  else $('palq').removeAttribute('aria-activedescendant');
  const status=palRes.length?palRes.length+' '+(ui==='pt'?'resultados exibidos':'resultados mostrados'):tr('palN');
  if($('palStatus').textContent!==status)$('palStatus').textContent=status;
  const s=$('pall').querySelector('[aria-selected=true]');if(s)s.scrollIntoView({block:'nearest'});
}
function palOpen(q=''){
  $('palh').textContent=tr('palH');$('palq').placeholder=tr('palP');$('palk').textContent=tr('palK');
  $('palq').value=q;palSel=0;palRender();$('pal').showModal();$('palq').focus();
}
function palPick(i){
  const x=palRes[i];if(!x)return;$('pal').close();
  if(x.k==='t'){conf=null;pick='manual';show(x.c.id,true);autoCur=false;if(innerWidth<860&&!gated)$('route').scrollIntoView({behavior:'smooth',block:'start'})}
  else openCodeRoute(x.r[0]);
}
document.addEventListener('click',e=>{
  if(e.target.closest('#palb')){palOpen();return}
  const li=e.target.closest('#pall [data-pi]');if(li)palPick(+li.dataset.pi);
});
$('palq').addEventListener('input',()=>{palSel=0;palRender()});
$('palq').addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();
    if(!palRes.length)return;
    const next=Math.max(0,Math.min(palRes.length-1,palSel+(e.key==='ArrowDown'?1:-1)));
    if(next===palSel)return;
    $('po'+palSel).setAttribute('aria-selected','false');
    palSel=next;
    const option=$('po'+next);
    option.setAttribute('aria-selected','true');
    $('palq').setAttribute('aria-activedescendant',option.id);
    option.scrollIntoView({block:'nearest'});
  }
  else if(e.key==='Enter'){e.preventDefault();palPick(palSel)}
});
document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('pal').open)$('pal').close();else if(!$('codesec').open)palOpen()}
});
