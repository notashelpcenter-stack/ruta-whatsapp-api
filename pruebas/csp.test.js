// La CSP de index.html permite los <script> en línea solo por su sha256 (2 dic 2026). Si alguien edita uno sin
// recalcular, el navegador lo bloquea en silencio (el tema o la tabla dejan de funcionar). Uso: node pruebas/csp.test.js
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const csp=h.match(/Content-Security-Policy" content="([^"]+)"/)[1];
for(const [,s] of h.matchAll(/<script>([\s\S]*?)<\/script>/g)){const d="'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'";assert.ok(csp.includes(d),'falta en la CSP: '+d+' para '+s.slice(0,40))}
assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(h),'sin Google Fonts');
for(const m of h.matchAll(/<script src="([^"?]+)/g))assert.ok(fs.existsSync(path.join(__dirname,'..',m[1])),'script local '+m[1]);
assert.ok(fs.existsSync(path.join(__dirname,'..','fuentes','overpass-latin.woff2')),'fuente local');
const url=fs.readFileSync(path.join(__dirname,'..','metricas.js'),'utf8').match(/url:'(https:\/\/[^/']+)/);
if(url)assert.ok(csp.includes('connect-src '+url[1]),'la CSP permite el envío al formulario');
console.log('csp.test: OK');
// Panel (6 dic 2026): si hay CSV publicado, la CSP debe permitir el dominio al que Google lo redirige; si no, falla en silencio.
if(/PANEL=\{url:'https/.test(fs.readFileSync(path.join(__dirname,'..','metricas.js'),'utf8')))assert.ok(csp.includes('https://*.googleusercontent.com'),'la CSP permite leer el panel publicado');
console.log('csp.test: panel OK');
