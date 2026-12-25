function matchRatings(rows,idCol,scoreCol,classes,events){
 const ratings=new Map(),active=new Set(events.map(e=>e.caso)),topics=new Map();
 let invalid=0,ignored=0,repeated=0;
 for(const row of rows){
  const id=row[idCol],score=classes.get(row[scoreCol]);
  if(!/^\d{15,}$/.test(id)){invalid++;continue}
  if(!score){ignored++;continue}
  if(!ratings.has(id))ratings.set(id,new Set());
  const votes=ratings.get(id);
  if(votes.has(score))repeated++;
  votes.add(score);
 }
 for(const e of events){
  if(!e.tema)continue;
  if(!topics.has(e.tema))topics.set(e.tema,new Set());
  topics.get(e.tema).add(e.caso);
 }
 function count(ids){
  let pos=0,neg=0,conflict=0;
  for(const id of ids){
   const votes=ratings.get(id);
   if(!votes)continue;
   if(votes.size>1)conflict++;
   else if(votes.has('+'))pos++;
   else neg++;
  }
  return {pos,neg,conflict,total:ids.size,matched:pos+neg};
 }
 return {...count(active),invalid,ignored,repeated,outside:[...ratings.keys()].filter(id=>!active.has(id)).length,
  topics:[...topics].map(([id,ids])=>[id,count(ids)])};
}
function setupRatings(redraw,topicName,demo){
 const host=$('ratings');
 let rows=[],classes=null;
 const t=txt;
 host.innerHTML=`<div class="ratingHead"><b>${t('Satisfacción del cliente','Satisfação do cliente')}</b>
 <button id="loadScores">${t('Importar CSV de calificaciones','Importar CSV de avaliações')}</button>
 <input id="scoreFile" type="file" accept=".csv,.tsv" hidden></div>
 <small>${t('Usa un archivo con encabezados, ID de caso como texto y calificación. Los filtros de fecha se aplican al uso de la guía.','Use cabeçalhos, ID de caso como texto e avaliação. As datas filtram o uso do guia.')}</small>
 <div id="scoreSetup"></div><div id="scoreResult" aria-live="polite"></div>`;
 const setup=$('scoreSetup'),result=$('scoreResult'),file=$('scoreFile');
 function clear(){rows=[];classes=null;setup.replaceChildren();result.replaceChildren()}
 $('loadScores').onclick=()=>file.click();
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;file.value='';clear();
  try{
   const parsed=parseTable(await readLimitedFile(f)).filter(r=>r.some(Boolean));
   if(!file.isConnected)return;
   const header=parsed.shift();
   if(!parsed.length||header.length<2)throw Error();
   rows=parsed;
   const options=header.map((h,i)=>`<option value="${i}">${i+1} · ${esc(h)}</option>`).join('');
   setup.innerHTML=`<div class="filters"><label>ID<select id="scoreId">${options}</select></label>
    <label>${t('Calificación','Avaliação')}<select id="scoreValue">${options}</select></label>
    <button id="clearScore">${t('Quitar archivo','Remover arquivo')}</button></div><div id="levels" class="filters"></div>`;
   $('clearScore').onclick=clear;
   const id=$('scoreId'),value=$('scoreValue');
   id.selectedIndex=Math.max(0,header.findIndex(h=>/cas[eo]|ticket|^id$/i.test(h)));
   const s=header.findIndex(h=>/csat|rating|calif|satis|nota|avalia|score/i.test(h));
   value.selectedIndex=s>=0?s:id.selectedIndex===0?1:0;
   function levels(){
    classes=null;result.replaceChildren();
    const box=$('levels');box.replaceChildren();
    if(id.value===value.value){box.textContent=t('Elige dos columnas diferentes.','Escolha duas colunas diferentes.');return}
    const values=[...new Set(rows.map(r=>r[value.value]).filter(Boolean))];
    if(!values.length||values.length>30){box.textContent=t('Elige una columna con 1 a 30 valores distintos.','Escolha uma coluna com 1 a 30 valores distintos.');return}
    box.innerHTML=values.map(v=>`<label>${esc(v)}<select><option value="">${t('Excluir','Excluir')}</option><option value="+">CSAT (+)</option><option value="-">DSAT (−)</option></select></label>`).join('')+`<button class="main" id="joinScore">${t('Cruzar casos','Cruzar casos')}</button>`;
    box.onchange=()=>{classes=null;result.replaceChildren()};
    $('joinScore').onclick=()=>{
     classes=new Map([...box.querySelectorAll('select')].map((el,i)=>[values[i],el.value]).filter(pair=>pair[1]));
     if(!classes.size){classes=null;result.textContent=t('Clasifica al menos un valor.','Classifique ao menos um valor.');return}
     redraw()
    };
   }
   id.onchange=value.onchange=levels;levels()
  }catch{if(file.isConnected)result.textContent=t('Revisa encabezados, formato CSV y límite de 5 MiB.','Confira os cabeçalhos e o formato CSV.')}
 };
 if(demo){
  rows=demo.ratings;
  classes=new Map([['+','+'],['-','-']]);
  $('loadScores').hidden=true;
  host.querySelector('small').textContent=t('Verde indica CSAT y naranja indica DSAT.','Verde indica CSAT e laranja indica DSAT.');
 }
 return events=>{
  if(!classes)return;
  const a=matchRatings(rows,demo?0:$('scoreId').value,demo?1:$('scoreValue').value,classes,events);
  const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
  const bar=r=>`<div class="ratingBar"><i style="width:${r.matched?r.pos*100/r.matched:0}%"></i><i style="width:${r.matched?r.neg*100/r.matched:0}%"></i></div>`;
  result.innerHTML=`<div class="kpis">${[['CSAT',pct(a.pos,a.matched)],['DSAT',pct(a.neg,a.matched)],[t('Con calificación','Avaliados'),a.matched+' / '+a.total],[t('Cobertura','Cobertura'),pct(a.matched,a.total)]].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div>
  <p>${a.pos} CSAT · ${a.neg} DSAT · ${t('Excluidos por votos contradictorios','Excluídos por votos conflitantes')} (${a.conflict})</p>
  <small>${a.invalid} ID ${t('inválidos','inválidos')} · ${t('Filas repetidas','Linhas repetidas')} (${a.repeated}) · ${a.ignored} ${t('sin clasificar','sem classificação')} · ${a.outside} ${t('ID fuera de la selección','IDs fora da seleção')}</small>
  <h3>${t('Satisfacción por tema','Satisfação por tema')}</h3>
  ${a.topics.sort((x,y)=>y[1].neg-x[1].neg).map(([k,r])=>`<div class="barname"><b>${esc(topicName(k))}</b><span>${r.pos} CSAT · ${r.neg} DSAT · ${r.matched}/${r.total}</span></div>${bar(r)}`).join('')}
  <small>${t('Cada caso cuenta una vez en el total y en cada tema consultado. Las tasas usan solo calificaciones clasificadas sin conflicto.','Cada caso conta uma vez no total e por tema consultado. As taxas usam avaliações classificadas sem conflito.')}</small>`;
 };
}



