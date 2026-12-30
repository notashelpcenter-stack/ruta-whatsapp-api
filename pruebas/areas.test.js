const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../areas.js'),'utf8');
const inicio=src.match(/^let areaIndex=.*$/m)[0],elegir=src.match(/^const pickTab=.*$/m)[0];
const probar=sessionStorage=>{
 let dibujos=0,foco='';
 const r=new Function('sessionStorage','library','$',inicio+'\n'+elegir+'\nconst antes=tab;pickTab(3);return [antes,tab]')(sessionStorage,()=>dibujos++,id=>({focus(){foco=id}}));
 return [...r,dibujos,foco]
};
const bloqueado={getItem(){throw Error('SecurityError')},setItem(){throw Error('SecurityError')}};
assert.deepEqual(probar(bloqueado),[0,3,1,'tab3']);
const datos={rutaTab:'2'};
assert.deepEqual(probar({getItem:k=>datos[k]??null,setItem(k,v){datos[k]=String(v)}}),[2,3,1,'tab3']);
assert.equal(datos.rutaTab,'3');
const clic=src.match(/^ if\(.*\)refreshShell\(\);$/m)[0];
const repone=ids=>{let n=0;new Function('e','refreshShell',clic)({target:{closest:()=>null},composedPath:()=>ids.map(id=>({id}))},()=>n++);return n};
assert.equal(repone(['','','theme','']),1,'el icono borrado durante el clic no se repone');
assert.equal(repone(['uilang','']),1);
assert.equal(repone(['analytics','']),0);
console.log('Areas OK');
