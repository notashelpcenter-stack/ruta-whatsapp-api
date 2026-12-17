const fs=require('fs'),path=require('path'),assert=require('assert');
const V=path.join(__dirname,'..','v2');
const read=f=>fs.readFileSync(path.join(V,f+'.js'),'utf8');
const data=['enlaces','temas1','temas2','temas3','temas4','temas5','codigos','triaje','busqueda','pt1','pt2','pt3','pt4','comunidad'].map(read).join('\n;\n');
const fields=read('app').split('\n').filter(l=>/^const (F|CR)=/.test(l)).join('\n');
const pal=read('paleta').split('function palRender')[0];
const {consultas,retos}=JSON.parse(fs.readFileSync(path.join(__dirname,'buscador-casos.json'),'utf8'));
const build=ui=>new Function('ui',data+'\n;'+fields+'\n'+pal+'\nreturn {C,CODES,F,palSearch}')(ui);
for(const ui of ['es','pt']){
 const {C,CODES,F,palSearch}=build(ui);
 const top=q=>palSearch(q).slice(0,3).map(x=>x.k==='c'?x.r[0]:x.c.id);
 const pos=consultas.filter(x=>x[2]),neg=consultas.filter(x=>!x[2]);
 const hits=pos.map(([,q,e])=>top(q).findIndex(x=>e.split(',').includes(x)));
 const top1=hits.filter(i=>i===0).length,top3=hits.filter(i=>i>=0).length;
 const ruido=neg.filter(([,q])=>top(q).length).map(([,q])=>q);
 const codes=q=>top(q).filter(x=>/^\d/.test(x));
 const fallos=retos.filter(([q,t])=>t?t.split(',').some(n=>!codes(q).includes(n)):codes(q).length>0).map(([q])=>q);
 assert.deepStrictEqual(fallos,[],ui+': retos de números que fallan');
 assert.deepStrictEqual(ruido,[],ui+': consultas negativas con resultados');
 assert.ok(top1>=31&&top3>=37,ui+': top-1 '+top1+'/'+pos.length+', top-3 '+top3+'/'+pos.length);
 for(const [id] of CODES)assert.strictEqual(palSearch(id)[0]?.r?.[0],id,ui+': código '+id);
 for(const c of C.filter(x=>!x.hide))assert.strictEqual(palSearch(F(c,'t'))[0]?.c?.id,c.id,ui+': título '+c.id);
 console.log('buscador '+ui+': top-1 '+top1+'/'+pos.length+', top-3 '+top3+'/'+pos.length+', '+neg.length+' negativos sin resultados, '+retos.length+' retos de números');
}
