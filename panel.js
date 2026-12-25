async function readLimitedFile(file){
 if(file.size>5*1024*1024||!/[.](csv|tsv)$/i.test(file.name))throw RangeError();
 return file.text()
}
function parseTable(text){
 const rows=[],first=text.split(/\r?\n/)[0],sep=first.includes('\t')?'\t':first.includes(';')?';':',';
 let row=[],field='',quoted=false;
 for(let i=0;i<=text.length;i++){
  if(row.length>=100||rows.length>=50001||field.length>8192)throw RangeError();
  const c=text[i]??'\n';
  if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}
  else if(!quoted&&(c===sep||c==='\n')){row.push(field.trim());field='';if(c==='\n'){rows.push(row);row=[]}}
  else field+=c;
 }
 if(quoted)throw Error();
 return rows;
}
function readAuditCSV(text){
 const rows=parseTable(text);
 const events=new Map();let skipped=0,duplicates=0;
 for(const cells of rows){
  if(!cells.some(Boolean))continue;
  const raw=cells.find(s=>s.split('|').length===13);
  const a=raw?raw.split('|'):cells;
  if(a[2]==='evento'||cells.some(s=>s.toLowerCase()==='fila'))continue;
  const [t,,ev,tema,caso,,,,,motivo,,id]=a;
  if(!id||!/^\d{15,}$/.test(caso)||!/^\d{4}-\d\d-\d\d/.test(t)||!Number.isFinite(Date.parse(t))||!['caso','guia','respuesta','nota','util','no_resuelto'].includes(ev)){skipped++;continue}
  if(events.has(id))duplicates++;
  events.set(id,{t,ev,tema,caso,motivo});
 }
 if(!events.size)throw Error();
 return {data:[...events.values()],skipped,duplicates};
}
function summarizeAudit(rows){
 const cases=new Set(),votes=new Map(),topics=new Map(),reasons=new Map(),negative=new Map(),copies=new Set(),notes=new Set();
 for(const r of rows){
  if(!/^\d{15,}$/.test(r.caso))continue;
  cases.add(r.caso);
  if(r.ev==='respuesta')copies.add(r.caso);
  if(r.ev==='nota')notes.add(r.caso);
  if(r.tema){if(!topics.has(r.tema))topics.set(r.tema,new Set());topics.get(r.tema).add(r.caso)}
  if(['util','no_resuelto'].includes(r.ev)){
    const k=r.caso+'|'+(r.tema||'');
    if(!votes.has(k)||Date.parse(votes.get(k).t)<=Date.parse(r.t))votes.set(k,r)
  }
 }
 const rated=new Set();let good=0;
 for(const v of votes.values()){
  rated.add(v.caso);
  if(v.ev==='util')good++;
  else {negative.set(v.tema,(negative.get(v.tema)||0)+1);const m=v.motivo||'—';reasons.set(m,(reasons.get(m)||0)+1)}
 }
 return {total:cases.size,topics,reasons,negative,good,bad:votes.size-good,unrated:cases.size-rated.size,copies:copies.size,notes:notes.size};
}
(()=>{
 const dlg=document.createElement('dialog');dlg.id='stats';dlg.setAttribute('aria-labelledby','statsTitle');document.body.append(dlg);
 let data=[],imported=false;
 const offline=typeof standaloneReports!=='undefined'&&standaloneReports&&location.protocol==='file:';
 const demo=!offline&&new URLSearchParams(location.search).get('demo')==='1'?demoReport():null;
 const name=id=>{const c=C.find(c=>c.id===id);return c?F(c,'t'):id};
 function chart(title,entries,color){
  entries.sort((a,b)=>b[1]-a[1]);
  const max=entries[0]?.[1]||1;
  return `<section><h3>${title}</h3>${entries.map(([k,v])=>`<div class="barname"><span>${esc(k)}</span><b>${v}</b></div><div class="track"><div style="width:${v*100/max}%;background:${color}"></div></div>`).join('')||txt('Sin datos en este filtro','Sem dados neste filtro')}</section>`
 }
 let showRatings;
 function draw(){
  const topic=$('byTopic').value,from=$('dateFrom').value,to=$('dateTo').value;
  const filtered=data.filter(e=>{
   const day=e.t.includes('T')?cellTsv('t',e.t).slice(0,10):e.t.slice(0,10);
   return (areas.length===1||areaFor(e.tema)===areas[areaIndex])&&(!topic||e.tema===topic)&&(!from||day>=from)&&(!to||day<=to)
  });
  const r=summarizeAudit(filtered);
  showRatings?.(filtered);
  const count=r.good+r.bad;
  const kpis=[[txt('Casos únicos','Casos únicos'),r.total],[txt('Sin valoración','Sem avaliação'),r.unrated],[txt('Respuestas copiadas','Respostas copiadas'),r.copies],[txt('Notas copiadas','Notas copiadas'),r.notes]];
  $('graphs').innerHTML=`<div class="kpis">${kpis.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div>
  <div class="charts"><section><h3>${txt('Utilidad declarada','Utilidade declarada')}</h3>
  <div class="donut" style="--pct:${count?r.good*100/count:0}%;--rest:${count?'#e88c68':'var(--line)'}"><b>${count?Math.round(100*r.good/count)+'%':'—'}</b></div>
  <p>${r.good} ${txt('útiles','úteis')} · ${r.bad} ${txt('no resueltos','não resolvidos')}</p>
  <small>${txt('Último voto por caso y tema. No equivale al CSAT.','Último voto por caso e tema. Não equivale ao CSAT.')}</small></section>
  ${chart(txt('Casos por tema','Casos por tema'),Array.from(r.topics,([id,set])=>[name(id),set.size]),'var(--route)')}
  ${chart(txt('Motivos de dificultad','Motivos de dificuldade'),[...r.reasons],'#db805d')}</div>
  ${r.bad?chart(txt('Temas para revisar · votos negativos','Temas para revisar · votos negativos'),Array.from(r.negative,([id,n])=>[id?name(id):txt('Sin tema','Sem tema'),n]),'#db805d'):''}
  <p class="hint">${txt('Las copias se cuentan una vez por caso. Un caso puede aparecer en varios temas.','As cópias são contadas uma vez por caso. Um caso pode aparecer em vários temas.')}</p>`;
 }
 function source(result){
  imported=!!result;data=result?result.data:evGet().filter(e=>e.caso);
  $('originLabel').textContent=result?txt('CSV del equipo','CSV da equipe')+' · '+data.length+' '+txt('eventos','eventos')+' · '+result.skipped+' '+txt('omitidos','ignorados')+' · '+result.duplicates+' '+txt('duplicados','duplicados'):txt('Solo este navegador · Sin conexión a la hoja corporativa','Somente este navegador · Sem conexão com a planilha corporativa');
  if(offline&&!result)$('originLabel').textContent='Visor sin conexión · Importa el uso y las calificaciones para cruzar los casos.';
  $('byTopic').innerHTML='<option value="">'+txt('Todos los temas','Todos os temas')+'</option>'+[...new Set(data.map(r=>r.tema).filter(Boolean))].map(id=>`<option value="${esc(id)}">${esc(name(id))}</option>`).join('');
  $('localData').hidden=!imported||offline;$('importError').textContent='';draw()
 }
 $('analytics').onclick=()=>{
  dlg.innerHTML=`<div class="dhead"><div><div class="eyebrow">RUTA / ${esc(areas[areaIndex].name)}</div><h2 id="statsTitle">${txt('Panel de estadísticas','Painel de estatísticas')}</h2></div><form method="dialog"><button aria-label="${txt('Cerrar','Fechar')}">×</button></form></div>
  <p id="originLabel"></p><div class="filters"><label>${txt('Desde','De')}<input id="dateFrom" type="date"></label><label>${txt('Hasta','Até')}<input id="dateTo" type="date"></label><label>${txt('Tema','Tema')}<select id="byTopic"></select></label>
  <button id="localData">${txt('Volver a local','Voltar ao local')}</button><button class="main" id="importCSV">${txt('Importar uso','Importar uso')}</button><input type="file" id="csvFile" accept=".csv,.tsv" hidden></div>
  <small>${txt('Usa el CSV de respuestas del formulario o las 13 columnas originales. El archivo se procesa en memoria y no se sube.','Use o CSV de respostas do formulário ou as 13 colunas originais. O arquivo é processado em memória, sem upload.')}</small>
  <p role="alert" id="importError"></p><section id="ratings"></section><div id="graphs"></div>`;
    dlg.showModal();
    if((offline||demo)&&typeof setupRatings==="function")showRatings=setupRatings(draw,name,demo);
    if(demo){$('scoreFile').remove();$('loadScores').remove()}
    if(!offline&&!demo)$('ratings').hidden=true;
  if(!offline){
   $('importCSV').remove();$('csvFile').remove();
   $('stats').querySelector('.filters + small').textContent=txt('Para cruzar archivos CSV abre Ruta-Informes.html desde el disco.','Para cruzar arquivos CSV abra Ruta-Informes.html pelo disco.');
  }
  try{
   if(demo){
    source(demo);
    $('localData').hidden=true;
    $('stats').querySelector('.filters + small').hidden=true;
    $('originLabel').innerHTML='<strong style="color:var(--route)">'+txt('DEMOSTRACIÓN · 280 casos ficticios · 1 al 14 de diciembre de 2026','DEMONSTRAÇÃO · 280 casos fictícios · 1 a 14 de dezembro de 2026')+'</strong>';
   }else source();
   if(!demo&&invalidStore)$('importError').textContent=txt('No se pudo leer el historial local.','Não foi possível ler o histórico local.');
  }catch(err){
   console.error(err);
   $('importError').textContent=txt('No se pudo cargar el historial.','Não foi possível carregar o histórico.');
  }
  for(const id of ['dateFrom','dateTo','byTopic'])$(id).onchange=draw;
  if(!offline)return;
  $('localData').onclick=()=>source();
  $('importCSV').onclick=()=>$('csvFile').click();
  $('csvFile').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;e.target.value='';
   try{const result=readAuditCSV(await readLimitedFile(f));if(dlg.open&&e.target.isConnected)source(result)}
   catch{if(e.target.isConnected)$('importError').textContent=txt('No se encontraron eventos válidos. Revisa el formato, los ID y el límite de 5 MiB.','Nenhum evento válido. Confira o formato e os IDs.')}
  }
 };
 dlg.addEventListener('keydown',e=>e.stopPropagation());
 if(demo)$('analytics').click();
 dlg.onclose=()=>{if(dlg.open)return;data=[];showRatings=null;dlg.replaceChildren()};
})();




