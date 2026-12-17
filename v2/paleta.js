// Búsqueda rápida Ctrl+K de temas y códigos (6 dic 2026, tomada de la versión local del 5 dic): llegar a una ruta
// sin hacer scroll. Va después de app.js: usa rank, near, norm, show y openCodeRoute.
Object.assign(T.es,{palB:'Buscar',palH:'Busca un tema o un código de error',palP:'Ej.: plantilla, verificación, 131047, 1310…',palT:'Tema',palC:'Código',palN:'Sin resultados. Prueba con otra palabra o con el número del error.',
  palK:'↑ ↓ para moverte · Enter para abrir · Esc para cerrar'});
Object.assign(T.pt,{palB:'Buscar',palH:'Busque um tema ou um código de erro',palP:'Ex.: modelo, verificação, 131047, 1310…',palT:'Tema',palC:'Código',palN:'Sem resultados. Tente outra palavra ou o número do erro.',
  palK:'↑ ↓ para navegar · Enter para abrir · Esc para fechar'});
let palSel=0,palRes=[];
function palSearch(q){
  q=q.trim();if(!q)return C.filter(c=>!c.hide).slice(0,8).map(c=>({k:'t',c}));
  const out=[],seen=new Set(),addT=c=>{if(!c.hide&&!seen.has(c.id)){seen.add(c.id);out.push({k:'t',c})}};
  const {sc}=rank(q);sc.forEach(x=>addT(x.c));
  near(q,sc.map(x=>x.c.id)).forEach(x=>addT(x.c));
  const nq=norm(q);C.filter(c=>norm(F(c,'t')).includes(nq)).forEach(addT);
  const dg=q.replace(/\D/g,'');
  const codes=dg.length>=2?CODES.filter(r=>r[0].startsWith(dg)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})):(nq.length>=4?CODES.filter(r=>norm(CR(r).slice(1).join(' ')).includes(nq)):[]);
  const cl=codes.slice(0,8).map(r=>({k:'c',r}));
  // Si se escribió un número, los códigos van primero: Enter abre la ruta del código y no el tema general de errores.
  return (/^\D{0,6}\d{2,}\D*$/.test(q)?cl.concat(out):out.concat(cl)).slice(0,14);
}
function palRender(){
  palRes=palSearch($('palq').value);palSel=Math.min(palSel,Math.max(0,palRes.length-1));
  $('pall').innerHTML=palRes.length?palRes.map((x,i)=>x.k==='t'
    ?`<li role="option" id="po${i}" data-pi="${i}" aria-selected="${i===palSel}"><span class="pk">${esc(tr('palT'))}</span>${esc(F(x.c,'t'))}</li>`
    :`<li role="option" id="po${i}" data-pi="${i}" aria-selected="${i===palSel}"><span class="pk pc">${esc(tr('palC'))}</span><b>${esc(x.r[0])}</b><span>${esc(CR(x.r)[2])}</span></li>`).join('')
    :`<li class="pn">${esc(tr('palN'))}</li>`;
  $('palq').setAttribute('aria-activedescendant',palRes.length?'po'+palSel:'');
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
  if(e.key==='ArrowDown'){e.preventDefault();palSel=Math.min(palSel+1,palRes.length-1);palRender()}
  else if(e.key==='ArrowUp'){e.preventDefault();palSel=Math.max(palSel-1,0);palRender()}
  else if(e.key==='Enter'){e.preventDefault();palPick(palSel)}
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('pal').open)$('pal').close();else if(!$('codesec').open)palOpen()}
});
