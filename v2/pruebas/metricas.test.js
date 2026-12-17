// Pruebas de metricas.js (29 nov 2026). Uso: node pruebas/metricas.test.js
// Sin navegador: localStorage no existe, así que metricas.js usa su respaldo en memoria.
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','metricas.js'),'utf8');
const M=new Function('fetch',src+';FORM.url="";return {track,pending,markCopied,rowsTsv,cellTsv,rowPipe,MCOLS,MKEYS}')(()=>Promise.resolve());
assert.strictEqual(M.MCOLS.length,M.MKEYS.length,'columnas y claves alineadas');
assert.strictEqual(M.cellTsv('comentario','a\tb\nc'),'a b c','tabulaciones y saltos no parten la fila');
assert.strictEqual(M.cellTsv('comentario','=HYPERLINK("x")'),"'=HYPERLINK(\"x\")",'fórmula neutralizada');
for(const c of ['+1','-1','@a'])assert.ok(M.cellTsv('comentario',c).startsWith("'"),'fórmula '+c);
assert.match(M.cellTsv('t','2026-11-29T23:00:00.000Z'),/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/,'fecha legible por Sheets');
M.track('nota',{tema:'plantillas',caso:'CS-1'});M.track('abrir',{});
const rows=M.rowsTsv(M.pending()).split('\n');
assert.strictEqual(rows.length,2);assert.strictEqual(rows[0].split('\t').length,M.MCOLS.length,'una celda por columna');
assert.strictEqual(rows[0].split('\t')[4],'CS-1','número de caso en su columna');
M.markCopied();assert.strictEqual(M.pending().length,0,'copiadas dejan de estar pendientes');
const p=M.rowPipe({t:'2026-11-29T23:00:00Z',ev:'no_resuelto',comentario:'a|b'}).split('|');
assert.strictEqual(p.length,M.MCOLS.length,'una parte por columna aunque el comentario traiga |');
console.log('metricas.test: OK');
// id por evento para quitar duplicados entre el formulario y el respaldo manual; v separa pruebas de producción (29 nov 2026)
{M.track('respuesta',{tema:'otp',caso:'1234567'});M.track('respuesta',{tema:'otp',caso:'1234567'});const a=M.pending();assert.strictEqual(a.length,2);assert.ok(a.every(e=>e.id&&e.v),'cada evento lleva id y versión');
assert.strictEqual(new Set(a.map(e=>e.id)).size,a.length,'ids únicos');
assert.ok(M.MKEYS.includes('id')&&M.MKEYS.includes('v'),'id y versión van en la fila');}
// Sin comentario libre desde el 2 dic 2026: al cargar se borran los que quedaron guardados, así no salen en un envío pendiente.
{const st={'waRuta.codex.ev':JSON.stringify([{t:'2026-12-01T10:00:00Z',ev:'no_resuelto',caso:'1234567',comentario:'tel 5551234567'}])};
const ls={getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=String(v)}};
const L=new Function('fetch','localStorage',src+';FORM.url="";return {pending}')(()=>Promise.resolve(),ls);
assert.ok(!('comentario' in L.pending()[0]),'comentario viejo borrado');assert.ok(!st['waRuta.codex.ev'].includes('555'),'tampoco en el almacenamiento');}
// Al cargar se borran los enviados de más de 7 días y los pendientes de más de 30; el resto se queda (auditoría 2 dic 2026).
{const d=n=>new Date(Date.now()-n*864e5).toISOString();
const st={'waRuta.codex.ev':JSON.stringify([{id:'viejo',t:d(8),x:1},{id:'pendViejo',t:d(31),x:0},{id:'pend',t:d(29),x:0},{id:'reciente',t:d(1),x:1}])};
const ls={getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=String(v)}};
new Function('fetch','localStorage',src+';FORM.url=""')(()=>Promise.resolve(),ls);
assert.deepStrictEqual(JSON.parse(st['waRuta.codex.ev']).map(e=>e.id),['pend','reciente'],'se borran el enviado de 8 días y el pendiente de 31');}
// Reintento de pendientes (6 dic 2026): un envío que falla por red queda pendiente y se reenvía; nunca dos a la vez.
(async()=>{let fail=true,calls=0;const f=()=>{calls++;return fail?Promise.reject(new Error('red')):Promise.resolve()};
const R=new Function('fetch',src+';return {track,pending,retryPending}')(f);
R.track('respuesta',{tema:'otp',caso:'1234567'});await new Promise(r=>setTimeout(r,0));
assert.strictEqual(R.pending().length,1,'el envío fallido queda pendiente');
fail=false;calls=0;await Promise.all([R.retryPending(),R.retryPending()]);
assert.strictEqual(calls,1,'el mismo id no se manda dos veces a la vez');
assert.strictEqual(R.pending().length,0,'tras el reintento ya no está pendiente');
console.log('metricas.test: reintento OK')})();
// El envío nunca se publica desactivado ni con la versión de prueba del zip local (6 dic 2026).
{const url=/FORM=\{url:'([^']*)'/.exec(src)[1],ver=/const VER='([^']*)'/.exec(src)[1];
assert.match(url,/^https:\/\/docs\.google\.com\/forms\/.+\/formResponse$/,'FORM.url vacío o cambiado');
assert.match(ver,/^\d{4}-\d\d-\d\d[a-z]$/,'VER debe ser AAAA-MM-DD + letra, no '+ver);
const vs=[...new Set([...fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').matchAll(/\?v=(\w+)/g)].map(m=>m[1]))];
assert.deepStrictEqual(vs,[ver.replace(/-/g,'')],'los ?v= de index.html deben ser todos iguales a VER');
console.log('metricas.test: versión y formulario OK')}
// id correlativo (6 dic 2026, pedido de TR): "analista-sesión-n". Debe ser único aunque haya dos pestañas abiertas
// en el mismo navegador (mismo analista) y n debe ir 1,2,3… en cada carga para que la hoja vea las filas que faltan.
{const store={},ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}};
const mk=()=>new Function('fetch','localStorage',src+';FORM.url="";return {track,evGet}')(()=>Promise.resolve(),ls);
const t1=mk(),t2=mk();for(let i=0;i<3;i++){t1.track('abrir',{});t2.track('abrir',{})}
const ids=t1.evGet().map(e=>e.id);
assert.strictEqual(new Set(ids).size,6,'dos pestañas del mismo navegador no repiten id');
const re=/^([0-9a-z]{8})-([0-9a-z]+)-(\d+)$/;assert.ok(ids.every(x=>re.test(x)),'formato analista-sesión-n: '+ids[0]);
const aid=store['waRuta.aid'];assert.ok(ids.every(x=>x.startsWith(aid+'-')),'el id empieza con el analista');
const bySes={};ids.forEach(x=>{const m=re.exec(x);(bySes[m[2]]=bySes[m[2]]||[]).push(+m[3])});
assert.deepStrictEqual(Object.values(bySes),[[1,2,3],[1,2,3]],'n correlativo desde 1 en cada pestaña');
console.log('metricas.test: id correlativo OK')}
// Panel (6 dic 2026): lee el CSV publicado de la pestaña panel, con o sin comillas y separador de miles.
{const P=new Function('fetch',src+';return {parsePanel}')(()=>Promise.resolve()).parsePanel;
const d=P('clave,valor\r\nconsultas,"1,234"\r\nanalistas_hoy,10\r\nactualizado,2026-12-06 19:41\r\nutil:plantillas,2\r\n,\r\n');
assert.deepStrictEqual(d,{consultas:1234,analistas_hoy:10,actualizado:'2026-12-06 19:41','util:plantillas':2},'panel CSV');
console.log('metricas.test: panel OK')}
{const run=loc=>{let calls=0;const B=new Function('fetch','location',src+';return {track,evGet}')(()=>{calls++;return Promise.resolve()},loc);B.track('respuesta',{tema:'otp',caso:'1234567'});return {calls,v:B.evGet().pop().v}};
const ver=/const VER='([^']*)'/.exec(src)[1];
const b=run({protocol:'https:',host:'notashelpcenter-stack.github.io',pathname:'/ruta-whatsapp-api/beta/'});
assert.strictEqual(b.calls,1,'la beta envía al formulario');assert.strictEqual(b.v,ver+'-beta','las filas de la beta llevan la versión con -beta');
const r=run({protocol:'https:',host:'notashelpcenter-stack.github.io',pathname:'/ruta-whatsapp-api/'});
assert.strictEqual(r.calls,1,'el sitio principal envía');assert.strictEqual(r.v,ver,'el sitio principal lleva la versión sin sufijo');
assert.strictEqual(run({hostname:'127.0.0.1',pathname:'/'}).calls,0,'en local no se envía');
console.log('metricas.test: beta OK')}
{
  const sent=[];
  const audit=new Function('fetch','location','localStorage',src+';return {track}')((url,opts)=>{
    sent.push([...opts.body.values()][0].split('|'));
    return Promise.resolve({type:'opaque'});
  },{protocol:'https:',host:'notashelpcenter-stack.github.io',pathname:'/ruta-whatsapp-api/'},{getItem:()=>null,setItem:()=>{}});
  const caso='001234567890123456';
  for(const ev of ['caso','guia','util','no_resuelto','respuesta','nota']){
    audit.track(ev,{caso,tema:'plantillas',motivo:ev==='no_resuelto'?'Faltan pasos':''});
    const row=sent.at(-1);
    assert.strictEqual(row.length,13);
    assert.strictEqual(row[2],ev);
    assert.strictEqual(row[4],caso);
    assert.strictEqual(row[10],'');
    if(ev==='no_resuelto')assert.strictEqual(row[9],'Faltan pasos');
  }
  assert.strictEqual(sent.length,6);
  console.log('Auditoria de casos OK');
}
{const st={},ls={getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=String(v)}};
const V=new Function('fetch','localStorage','location',src+';FORM.url="";return {track,pending,VEV}')(()=>Promise.resolve(),ls,{search:'',pathname:'/ruta-whatsapp-api/v2/',protocol:'https:',host:'notashelpcenter-stack.github.io'});
V.track('respuesta',{tema:'otp',caso:'012345678901234567'});
assert.strictEqual(V.pending().length,1);assert.ok(!st['waRuta.codex.ev'],'v2 no deja eventos en la cola compartida');
assert.ok(V.VEV.endsWith('-v2'),'v2 se distingue en la columna versión');}
{const ev=[];for(let i=0;i<3000;i++)ev.push({id:'e'+i,t:new Date().toISOString(),x:i%2});
const st={'waRuta.codex.ev':JSON.stringify(ev)},ls={getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=String(v)}};
const C=new Function('fetch','localStorage',src+';FORM.url="";return {track,pending}')(()=>Promise.resolve(),ls);
for(let i=0;i<10;i++)C.track('nota',{caso:'123456789012345'});
assert.strictEqual(C.pending().length,1510,'el tope descarta primero los enviados');}
{const ev=[];for(let i=0;i<120;i++)ev.push({id:'p'+i,t:new Date().toISOString(),x:0});
const st={'waRuta.codex.ev':JSON.stringify(ev)},ls={getItem:k=>st[k]??null,setItem:(k,v)=>{st[k]=String(v)}};let calls=0;
const R=new Function('fetch','localStorage','location','navigator',src+';return {retryPending,pending}')(()=>{calls++;return Promise.resolve()},ls,{search:'',pathname:'/ruta-whatsapp-api/',protocol:'https:',host:'notashelpcenter-stack.github.io'},{onLine:true});
R.retryPending().then(()=>{assert.strictEqual(calls,120,'el reintento sigue por tandas hasta vaciar');assert.strictEqual(R.pending().length,0);console.log('metricas.test v2: OK')});}
