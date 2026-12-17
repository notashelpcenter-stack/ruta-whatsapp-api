const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8').replace(/\r\n/g,'\n');
const {guideHost,catalogUrls,L}=new Function(read('enlaces.js')+'\n'+read('seguridad.js')+';return {guideHost,catalogUrls,L}')();
for(const [,url] of Object.values(L))assert.ok(catalogUrls.has(url),url);
for(const url of ['http://developers.facebook.com/apps','https://example.invalid/','https://example.invalid@developers.facebook.com/apps','https://developers.facebook.com:8443/apps','https://developers.facebook.com/apps?source=test'])assert.equal(guideHost(url),'');
assert.ok(!catalogUrls.has('https://developers.facebook.com/unlisted'));
const src=read('metricas.js');
const base={protocol:'https:',host:'notashelpcenter-stack.github.io',pathname:'/ruta-whatsapp-api/'};
function simulate(changes){
 let calls=0,reads=0,writes=0;
 const model=new Function('location','fetch','localStorage',src+';return {track,retryPending}')({...base,...changes},()=>{calls++;return Promise.resolve()},{
  getItem(){reads++;return null},setItem(){writes++}
 });
 model.track('caso',{caso:'900000000000001'});
 return {calls,reads,writes};
}
assert.equal(simulate({}).calls,1);
assert.equal(simulate({pathname:'/ruta-whatsapp-api/beta/index.html'}).calls,1);
assert.deepEqual(simulate({search:'?demo=1'}),{calls:0,reads:0,writes:0});
for(const loc of [{protocol:'file:'},{protocol:'http:'},{host:'localhost'},{pathname:'/otra/'}])assert.equal(simulate(loc).calls,0);
const endpoint=/FORM=\{url:'([^']+)'/.exec(src)[1];
assert.equal(/connect-src ([^;]+)/.exec(read('index.html'))[1],endpoint);
assert.equal(simulate({pathname:'/ruta-whatsapp-api/v2/'}).calls,0);
assert.equal(simulate({pathname:'/ruta-whatsapp-api/v2/index.html'}).calls,0);
const parse=new Function(read('panel.js').split('(()=>{')[0]+';return parseTable')();
assert.throws(()=>parse('x'.repeat(8193)),RangeError);
assert.throws(()=>parse(','.repeat(101)),RangeError);
console.log('Seguridad OK · catálogo, envío simulado, aislamiento, CSP y límites de CSV');
