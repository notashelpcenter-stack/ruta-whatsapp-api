// Solo datos locales. No se inicializan la interfaz ni las métricas.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8');
const data=['enlaces','temas1','temas2','temas3','temas4','temas5','codigos','triaje','busqueda','pt1','pt2','pt3','pt4'].map(read).join('\n;\n');
const fields=read('app').split('\n').filter(l=>/^const (F|CR)=/.test(l)).join('\n');
const source=read('paleta').split('function palRender')[0];
for(const ui of ['es','pt']){
  const {C,CODES,F,palSearch}=new Function('ui',data+'\n;'+fields+'\n'+source+'\nreturn {C,CODES,F,palSearch}')(ui);
  const first=q=>{const x=palSearch(q)[0];return x?.r?.[0]??x?.c?.id};
  for(const [n] of CODES)assert.equal(first(n),n,n);
  const topics=C.filter(c=>!c.hide);
  for(const c of topics)assert.equal(first(F(c,'t')),c.id,F(c,'t'));
  for(const [q,n] of [
    ['Error 131047 después de 24 horas','131047'],['erro 131047 24h','131047'],
    ['{"error":{"code":2388091,"fbtrace_id":"a234"}}','2388091'],
    ['código 190 token vencido','190'],['WhatsApp API error 131047','131047'],
    ['200–299','200-299'],['coexistência','numero'],['OTP','otp']
  ])assert.equal(first(q),n,q);
  if(ui==='es')assert.equal(first('plantila rechazada'),'plantillas');
  for(const q of ['token vencido','token expirado'])assert.ok(palSearch(q).some(x=>x.r?.[0]==='190'));
  assert.ok(palSearch('13104').some(x=>x.r?.[0]==='131047'));
  assert.ok(!palSearch('24 horas').some(x=>x.r?.[0]==='2494100'));
  for(const q of ['1310488','123456789012345','!!!'])assert.equal(palSearch(q).length,0,q);
  console.log(ui,CODES.length,'códigos y',topics.length,'títulos OK');
}
