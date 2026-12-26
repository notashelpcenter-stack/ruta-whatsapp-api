const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');
const src=['enlaces','temas1','temas2','temas3','temas4','temas5','codigos','pt1','pt2','pt3','pt4','triaje','rutascod','comunidad'].map(f=>fs.readFileSync(path.join(R,f+'.js'),'utf8')).join('\n;\n');
const D=new Function(src+';return {L,CS,CRT,CY,CODES,CODESPT,COM,CODCOM,C}')();
const ATR=/^(Según|Segundo a|360dialog y|A 360dialog e)/;
let fallos=0;const ok=(c,m)=>{if(!c){fallos++;console.error('FALLA:',m)}};
for(const r of D.CODES)ok(!r[4],`código ${r[0]}: sigue la sugerencia de comunidad «${r[4]}»`);
for(const[k,v] of Object.entries(D.CODESPT))ok(!v[2],`código ${k}: sigue la sugerencia de comunidad en PT`);
for(const[id,arr] of Object.entries(D.COM))for(const x of arr){
  ok(x.s.es.length===x.s.pt.length,`COM.${id} «${x.p.es}»: pasos es/pt distintos`);
  const nc=x.src.filter(s=>!s[2]).length;
  for(const l of ['es','pt'])x.s[l].forEach((s,i)=>{if(s.startsWith('M:'))return;ok(ATR.test(s),`COM.${id} paso ${i+1} (${l}) de comunidad sin atribución: ${s.slice(0,60)}`);ok(nc>=2,`COM.${id} paso ${i+1}: comunidad con menos de 2 fuentes`)});
}
for(const k of ['0','10','190','368','131031','2388019','130429','131048','100','131026','131042','132001','133005','133010']){
  const x=D.CRT[k];ok(x[9]&&x[9].length===3,`${k}: falta el contexto en es/pt/en`);
  for(const s of [...x[3],...(x[8]||[])]){
    for(const t of D.CS[s])ok(/\{[a-z]\w*\}$/.test(t.trim())&&[...t.matchAll(/\{([a-z]\w*)\}/g)].every(m=>D.L[m[1]]&&/#|throughput$/.test(D.L[m[1]][1])),`${k}/${s}: el paso no termina con el enlace a la sección exacta`);
    ok(D.CY[s],`${k}/${s}: falta «Por qué cada paso»`);
  }
}
for(const[k,v] of Object.entries(D.CODCOM)){
  ok(D.CODES.some(r=>r[0]===k),`CODCOM.${k}: el código no existe`);
  ok(v.es.length&&v.es.length===v.pt.length,`CODCOM.${k}: es/pt distintos`);
  for(const s of [...v.es,...v.pt])ok(ATR.test(s),`CODCOM.${k}: sin atribución`);
  ok(v.src.length>=2&&v.src.every(s=>/^https:\/\//.test(s[1])&&!/facebook\.com|whatsapp\.com/.test(s[1])),`CODCOM.${k}: necesita 2 fuentes externas`);
  ok(/^\d{4}-\d\d-\d\d$/.test(v.rev),`CODCOM.${k}: falta rev`);
}
const resp=JSON.stringify(D.C.map(c=>c.r));
for(const f of [/Según (?!Meta)[A-Z]/,/Segundo a (?!Meta)[A-Z]/])ok(!f.test(resp),'una sugerencia de comunidad entró en la respuesta al cliente: '+f);
const todo=JSON.stringify([D.CS,D.CY]);
for(const f of [/sin "\+"/,/sem "\+"/,/token permanente/i,/hasta 250 plantillas/])ok(!f.test(todo),`queda un dato descartado: ${f}`);
if(fallos){console.error(fallos+' fallos');process.exit(1)}
console.log('comunidad: ok');
