// Pruebas de rutascod.js (5 dic 2026). Uso: node pruebas/rutascod.test.js
// Cada código de la tabla debe tener ruta completa en es/pt/en, sin pasos ni enlaces inexistentes, y sin tocar el triaje.
const fs=require('fs'),path=require('path'),assert=require('assert');
const R=path.join(__dirname,'..');
const files=['enlaces','temas1','temas2','temas3','temas4','temas5','codigos','pt1','pt2','pt3','pt4','triaje'];
const load=extra=>new Function(files.concat(extra).map(f=>fs.readFileSync(path.join(R,f+'.js'),'utf8')).join('\n;\n')+';return {C,L,CODES,CPT,CS,CRT,rank}')();
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};

const base=new Function(files.map(f=>fs.readFileSync(path.join(R,f+'.js'),'utf8')).join('\n;\n')+';return {C,rank}')();
const D=load(['rutascod']);
const routes=D.C.filter(c=>c.cod);

// Cobertura: un código, una ruta.
for(const r of D.CODES)ok(routes.some(c=>c.cod===r[0]),`falta la ruta del código ${r[0]}`);
ok(routes.length===D.CODES.length,`rutas ${routes.length} ≠ códigos ${D.CODES.length}`);

// Pasos y enlaces existen; cada respuesta tiene pasos numerados y no deja marcadores sin resolver.
for(const [k,x] of Object.entries(D.CRT)){
  ok(D.CODES.some(r=>r[0]===k),`CRT tiene un código que no está en la tabla: ${k}`);
  for(const s of x[3])ok(D.CS[s]&&D.CS[s].length===3&&D.CS[s].every(t=>t&&t.length>10),`paso ${s} del código ${k} falta o está incompleto`);
  ok(typeof x[5]==='string'&&x[5].length>10,`falta el significado en inglés de ${k}`);
}
for(const c of routes){
  ok(c.hide&&c.k.length===0,`${c.id} debe estar oculta y sin palabras clave`);
  ok(D.CPT[c.id]&&['t','what','ask','avoid'].every(f=>D.CPT[c.id][f]),`${c.id} sin traducción PT completa`);
  for(const l of ['es','pt','en']){
    const t=c.r[l];
    ok(/\n1\. /.test(t),`${c.id}/${l} sin pasos numerados`);
    const keys=[...t.matchAll(/\{([a-z]\w*)\}/g)].map(m=>m[1]);
    ok(keys.length>0&&keys.every(k=>D.L[k]),`${c.id}/${l} con enlace inexistente: ${keys.filter(k=>!D.L[k])}`);
    ok(!/undefined|null/.test(t),`${c.id}/${l} con undefined/null`);
    ok(!/(Guía oficial|Guia oficial|Official guide):\n[^{]/.test(t),`${c.id}/${l} con «Guía oficial:» sin enlace`);
  }
}
const cau=routes.filter(c=>c.cau);
ok(cau.length>=6,`solo ${cau.length} códigos con causas posibles`);
for(const c of cau){
  const pasos=(c.r.es.match(/\n\d+\. /g)||[]).length,pt=D.CPT[c.id].cau;
  ok(c.cau.length>=2&&pt&&pt.length===c.cau.length,`${c.id}: causas incompletas o sin PT`);
  for(const [i,[t,p]] of c.cau.entries()){
    ok(t.length>5&&pt[i][0].length>5&&pt[i][0]!==t,`${c.id}: causa ${i+1} vacía o sin traducir`);
    ok((p.length>0||c.alt)&&p.every(x=>x>=1&&x<=pasos)&&JSON.stringify(pt[i][1])===JSON.stringify(p),`${c.id}: causa ${i+1} apunta a un paso inexistente`);
  }
}
const r91=routes.find(c=>c.cod==='2388091');
ok(['3','4','8'].every(i=>JSON.stringify(D.CRT['2388091'][i])===JSON.stringify(D.CRT['2388093'][i])),'2388091 y 2388093 comparten la fila oficial: deben tener la misma ruta');
ok(!D.CODES.some(r=>/\(Igual para/.test(r[2]))&&!routes.some(c=>/\(Igual para/.test(c.r.es+c.r.pt+c.what+D.CPT[c.id].what)),'la nota interna «(Igual para…)» no debe verse');
ok(r91.why&&r91.why.length===5&&r91.alt,'2388091 debe traer el porqué de sus 4 pasos y de la alternativa');
for(const c of routes.filter(c=>c.why)){
  ok(D.CPT[c.id].why&&D.CPT[c.id].why.length===c.why.length,`${c.id}: porqué sin PT`);
  for(const [,t,src] of c.why){
    ok(!c.r.es.includes(t),`${c.id}: el porqué es para el analista, no va en la respuesta`);
    ok(src&&src.length&&src.every(k=>D.L[k]),`${c.id}: porqué sin fuente o con enlace inexistente`);
  }
  const temas=(txt,tit)=>[...txt.matchAll(/«([^»]{15,})»/g)].map(m=>m[1]).filter(t=>!D.C.some(x=>!x.hide&&tit(x)===t));
  for(const [i,[,t]] of c.why.entries()){
    ok(!temas(t,x=>x.t).length,`${c.id}: el porqué nombra un tema que no existe: ${temas(t,x=>x.t)}`);
    ok(!temas(D.CPT[c.id].why[i][1],x=>(D.CPT[x.id]||{}).t).length,`${c.id}: el porqué PT nombra un tema que no existe: ${temas(D.CPT[c.id].why[i][1],x=>(D.CPT[x.id]||{}).t)}`);
  }
}
ok(/\n   a\) .*\{waDel\}/.test(D.CS.regApp[0])&&!/respalde/.test(r91.r.es),'2388091: eliminar la cuenta borra la copia; se exporta, no se respalda');
const r67=routes.find(c=>c.cod==='3441067');
ok(r67&&r67.why&&r67.why.length===4&&r67.alt&&r67.cau.length===3,'3441067 debe traer 3 pasos, la alternativa, sus porqués y 3 causas');
ok(r67&&/\n   a\) .*\{bmPeople\}/.test(D.CS.esAsk[0])&&/\n   b\) .*\{pnDel\}/.test(D.CS.esAsk[0])&&/30 d/.test(D.CS.esAsk[1]),'3441067: opciones a) acceso y b) eliminar, con el límite de 30 días');
ok(/#phone-setup-errors$/.test((D.L.eseTel||[])[1])&&/#deleting-business-phone-numbers-via-whatsapp-manager$/.test((D.L.pnDel||[])[1]),'3441067: fuentes con ancla de la sección exacta');
ok(r67&&/Cadastro incorporado/.test(r67.r.pt)&&/Embedded Signup/.test(r67.r.en),'3441067: nombre oficial del alta en cada idioma');
// El significado de 130403 se corrigió según la tabla oficial: la empresa bloqueó al usuario, no al revés.
ok(/empresa bloque/i.test(routes.find(c=>c.cod==='130403').r.es),'130403 debe decir que la empresa bloqueó al usuario');

// El triaje no cambia: mismos resultados con y sin rutas de código.
for(const m of ['mi plantilla fue rechazada','error 131047 al enviar','meu número foi bloqueado na API','pago rechazado tarjeta','token vencido 190','quiero mover mi número a otro business manager']){
  const a=base.rank(m),b=D.rank(m);
  ok(JSON.stringify(a.sc.map(x=>[x.c.id,x.s]))===JSON.stringify(b.sc.map(x=>[x.c.id,x.s])),`el triaje cambió para "${m}"`);
  ok(JSON.stringify(a.codes)===JSON.stringify(b.codes),`los códigos detectados cambiaron para "${m}"`);
}
console.log(`rutascod.test: ${n} comprobaciones OK (${routes.length} rutas de código)`);
