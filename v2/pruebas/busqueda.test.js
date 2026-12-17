// Pruebas de busqueda.js y cortas.js (29 nov 2026). Uso: node pruebas/busqueda.test.js
// shortcut: mensajes redactados por Claude, no reales; sumar mensajes reales de analistas cuando estén.
const fs=require('fs'),path=require('path'),assert=require('assert');
const R=path.join(__dirname,'..');
const src=['enlaces','temas1','temas2','temas3','temas4','temas5','codigos','cortas','triaje','busqueda'].map(f=>fs.readFileSync(path.join(R,f+'.js'),'utf8')).join('\n;\n');
const {rank,near,codePrefix,detectLang,C,L,RS}=new Function(src+';return {rank,near,codePrefix,detectLang,C,L,RS}')();
let n=0;const ok=(cond,msg)=>{assert.ok(cond,msg);n++};
const ids=m=>near(m,rank(m).sc.map(x=>x.c.id)).map(x=>x.c.id);

// Idioma
for(const [m,l] of [
  ['mi plantilla fue rechazada y no sé por qué','es'],['hola, necesito ayuda con mi cuenta','es'],['¿cómo verifico la empresa?','es'],
  ['meu número foi bloqueado na API','pt'],['o modelo foi recusado','pt'],['não consigo verificar minha empresa','pt'],
  ['my template was paused','en'],['how do I get access to the cloud api','en'],['we cant add our number','en'],
  ['error 131047',null],['131026',null],['',null]])
  ok(detectLang(m)===l,`idioma de "${m}": esperado ${l}, obtuvo ${detectLang(m)}`);

// Parecidos: prefijo, tipeo y que nunca repitan un tema exacto
ok(ids('plant').includes('plantillas'),'prefijo "plant" → plantillas');
ok(ids('mi plantila fue recahzada').length===0||!ids('mi plantila fue recahzada').includes(rank('mi plantila fue recahzada').sc[0]?.c.id),'un parecido no repite el exacto');
ok(ids('limte de mensajes').includes('limites'),'tipeo: limte → limites');
ok(ids('webhok no funciona').includes('tecnico'),'tipeo: webhok → tecnico');
for(const m of ['mi plantilla fue rechazada','quiero la insignia azul','me cobraron de mas']){
  const ex=rank(m).sc.map(x=>x.c.id),p=near(m,ex);
  ok(p.every(x=>!ex.includes(x.c.id)),`"${m}": parecido repite exacto`);
  if(ex.length)ok(p.length<=2&&p.every(x=>x.s>=2),`"${m}": con exacto, máx. 2 parecidos fuertes`);
}
ok(!ids('hola, mi plantilla de marketing fue rechazada otra vez').includes('facturacion'),'palabras ya explicadas no suman parecidos');
ok(ids('gracias por la ayuda').length===0,'cortesía no sugiere temas');

// Códigos incompletos
const cp=codePrefix('me sale el error 1310');
ok(cp&&cp.n==='1310'&&cp.list.length>1&&cp.list.every(c=>c.startsWith('1310')),'1310 → lista de 1310xx');
ok(cp.list.join()===[...cp.list].sort((a,b)=>a-b).join(),'lista ordenada');
ok(codePrefix('error 131047')===null,'código completo no es prefijo');
ok(codePrefix('mi WABA es 131045678901234')===null,'un ID largo no dispara prefijos');

// Cortas: los 18 temas en 3 idiomas, y cada {clave} existe y está entre los enlaces del tema (si no, no se marca en la nota)
for(const c of C){
  ok(RS[c.id],`falta corta de ${c.id}`);
  for(const l of ['es','pt','en']){
    const t=RS[c.id][l];ok(t&&t.length<520,`corta ${c.id}/${l} vacía o larga (${t&&t.length})`);
    for(const [,k] of t.matchAll(/\{(\w+)\}/g))ok(L[k]&&c.links.includes(k),`corta ${c.id}/${l}: {${k}} no está en los enlaces del tema`);
  }
}
console.log(`busqueda.test: ${n} comprobaciones OK`);
// "mas" sin tilde es muy común en español escrito rápido: no debe marcar portugués (auditoría 29 nov 2026)
ok(detectLang('me llegan mas cobros')!=='pt','"mas" no vuelve portugués un mensaje en español');
ok(detectLang('me cobraron de mas')!=='pt','"de mas" sigue en español');
