const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');
const src=['enlaces','temas1','temas2','temas3','temas4','temas5','cortas','pt1','pt2','pt3','pt4','comunidad'].map(f=>fs.readFileSync(path.join(R,f+'.js'),'utf8')).join('\n;\n');
const D=new Function('window','document',src+';return {L,C,COM,RS:typeof RS!=="undefined"?RS:{},CPT:typeof CPT!=="undefined"?CPT:{}}')({},{});
const META=/^https:\/\/((www|business|developers)\.facebook\.com|faq\.whatsapp\.com|metastatus\.com|business\.whatsapp\.com)\//;
let fallos=0;const ok=(c,m)=>{if(!c){fallos++;console.error('FALLA:',m)}};
for(const[k,[,u]] of Object.entries(D.L))ok(META.test(u),`L.${k} no es de Meta: ${u}`);
ok(!D.L.com,'L.com (foro de la comunidad) sigue en enlaces.js');
for(const[id,arr] of Object.entries(D.COM))for(const x of arr){
  ok(x.src.length>0,`COM.${id} «${x.p.es}» quedó sin fuentes`);
  for(const[t,u,o] of x.src){ok(o==='m',`COM.${id}: fuente sin marca de Meta: ${t}`);ok(META.test(u),`COM.${id}: enlace que no es de Meta: ${u}`)}
}
const textos=[];
for(const c of D.C){textos.push(...Object.values(c.r||{}));ok(!(c.links||[]).includes('com'),`tema ${c.id}: links incluye com`)}
for(const v of Object.values(D.RS))textos.push(...Object.values(v));
for(const v of Object.values(D.CPT))if(v&&v.r)textos.push(v.r);
for(const t of textos)ok(!/\{com\}|foro de desarrolladores|fórum de desenvolvedores|developer forum/i.test(t),`respuesta con el foro: ${t.slice(0,80)}`);
if(fallos){console.error(fallos+' fallos');process.exit(1)}
console.log('fuentes: ok');
