// Métricas de uso (29 nov 2026): medir si la herramienta afecta CSAT/DSAT cruzando por número de caso.
// TR decidió: analista anónimo (un ID por navegador) y el número de caso SÍ se guarda aquí (es un ID interno del caso,
// no un dato de la cuenta del cliente). Los IDs de cuenta y el texto del cliente nunca entran en un evento.
// Cada evento se envía solo al formulario de la empresa (abajo); la cola de este navegador y "Copiar filas pendientes"
// quedan como respaldo por si el envío falla.
const demoMode=typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='1';
const V2=typeof location!=='undefined'&&/\/v2\//.test(location.pathname),memOnly=demoMode||V2;
const MK='waRuta.codex.ev',MCAP=3000,memEv=[];
// Subir VER junto con ?v= de index.html en cada despliegue: separa en la hoja las filas de prueba y de cada versión.
const VER='2026-12-16w';
// randomUUID solo existe en https/localhost; sin él todos los analistas quedaban como "sin-almacen".
const rid=()=>crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36);
let AID='';
try{if(demoMode)AID='demo';else AID=localStorage.getItem('waRuta.aid')||'';if(!AID){AID=rid().slice(0,8);localStorage.setItem('waRuta.aid',AID)}}catch(e){AID=AID||rid().slice(0,8)}
let invalidStore=false;
function evGet(){
 if(memOnly)return memEv;
 try{
  const rows=JSON.parse(localStorage.getItem(MK)||'[]');
  if(!Array.isArray(rows))throw Error();
  invalidStore=false;
  return rows.filter(r=>r&&typeof r==='object'&&!Array.isArray(r));
 }catch(e){invalidStore=true;return memEv}
}
// Borra los comentarios libres que hayan quedado en este navegador antes del 2 dic 2026, para que no salgan en un envío pendiente.
// La columna "comentario" se queda vacía en vez de quitarse: quitarla correría id y version en la hoja ya creada.
const capEv=a=>{let n=a.length-MCAP;return n>0?a.filter(e=>!(e.x&&n>0&&n--)).slice(-MCAP):a};
function evSet(a){a=capEv(a);try{if(memOnly||invalidStore){memEv.splice(0,memEv.length,...a);return}localStorage.setItem(MK,JSON.stringify(a))}catch(e){memEv.splice(0,memEv.length,...a)}}
// x: 1 cuando la fila ya se copió para la hoja.
// Envío automático a un Google Form vinculado a la hoja, para que el analista no tenga que pegar (pedido de TR, 29 nov 2026).
// El formulario tiene UNA pregunta ("fila") que recibe todas las columnas separadas por "|": agregar una columna no obliga
// a tocar el formulario. En la hoja, =SPLIT(B2;"|";VERDADERO;FALSO) la reparte en MCOLS. Un "|" dentro de un valor se cambia por "/".
// shortcut: con mode 'no-cors' el navegador no deja leer la respuesta, así que no hay confirmación de que llegó;
// la cola local y "Copiar filas pendientes" siguen como respaldo hasta medir que el envío no pierde filas.
// Formulario de la cuenta Workspace de la empresa (TR, 30 nov 2026). Respuestas abiertas a "cualquiera con el enlace":
// con restricción de dominio el envío no-cors no lleva sesión y se perdería sin aviso. Vacía url para desactivar el envío.
const FORM={url:'https://docs.google.com/forms/d/e/1FAIpQLSfyXXsJfp1_QZpi1OUwhNVlVUIS5yOqGO6iW8kOx0p8ILHZIw/formResponse',field:'entry.1322133025'};
const rowPipe=e=>MKEYS.map(k=>cellTsv(k,e[k]).replace(/\|/g,'/')).join('|');
// Si el envío no falla por red, la fila se da por enviada (x=1) y ya no cuenta como pendiente: así el respaldo manual
// solo copia lo que no salió y no duplica filas en la hoja. Un rechazo de Google (p. ej. formulario cerrado) no se detecta.
// inFlight evita mandar dos veces el mismo id mientras su envío sigue en curso (p. ej. carga + evento "online").
const inFlight=new Set();
// En local (servidor de pruebas) no se envía nada: cada sesión de prueba dejaba una fila «abrir» en la hoja real (6 dic 2026).
const LOCAL=typeof location!=='undefined'&&(demoMode||location.protocol!=='https:'||location.host!=='notashelpcenter-stack.github.io'||!/^\/ruta-whatsapp-api\/(beta\/)?(index\.html)?$/.test(location.pathname));
const VEV=VER+(V2?'-v2':typeof location!=='undefined'&&/\/beta\//.test(location.pathname)?'-beta':'');
function sendForm(e){
  if(!FORM.url||LOCAL||inFlight.has(e.id))return Promise.resolve();
  inFlight.add(e.id);
  return fetch(FORM.url,{method:'POST',mode:'no-cors',keepalive:true,body:new URLSearchParams({[FORM.field]:rowPipe(e)})})
    .then(()=>{evSet(evGet().map(x=>x.id===e.id?Object.assign(x,{x:1}):x));if(typeof renderLog==='function')renderLog()})
    .catch(()=>{}).finally(()=>inFlight.delete(e.id));
}
// Reintento automático (6 dic 2026): con el Registro oculto nadie ve ni copia los pendientes; se reenvían al cargar
// y al volver la conexión. Tope por tanda para no disparar miles de envíos de golpe. Puede duplicar alguna fila
// si Google la recibió pero la red falló al responder: la hoja quita duplicados por id.
function retryPending(){
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return Promise.resolve();
  const n=pending().length;
  return Promise.all(pending().slice(0,50).map(sendForm)).then(()=>{const m=pending().length;if(m&&m<n)return retryPending()});
}
// Tras cada evento se redibuja el Registro (si app.js ya cargó) para que el contador de filas pendientes no quede atrasado.
// Los eventos ya enviados (x=1) se guardan 7 días: alcanzan para no duplicar la fila "respuesta" al recargar y no dejan
// meses de números de caso en el navegador (auditoría 2 dic 2026). Los pendientes duran 30 días y, al llegar al tope, se descartan antes los enviados.
const auditText=new Map([
  ['caso','ID registrado. Sin valoración en este evento.'],
  ['guia','Guía mostrada. No confirma resolución.'],
  ['respuesta','Respuesta copiada. No confirma envío ni resolución.'],
  ['nota','Nota copiada. No confirma resolución.'],
  ['util','El analista indicó que la guía le sirvió.'],
  ['no_resuelto','El analista reportó una dificultad. Ver motivo.']
]);
const KEEP=7*864e5,KEEP_P=30*864e5;
try{const a=evGet(),now=Date.now(),b=a.filter(e=>now-Date.parse(e.t)<(e.x?KEEP:KEEP_P)).map(({comentario,...e})=>comentario&&comentario===auditText.get(e.ev)?{...e,comentario}:e);if(b.length!==a.length||a.some(e=>'comentario' in e))evSet(b)}catch(e){}
// id correlativo (6 dic 2026, pedido de TR): "analista-sesión-n", con n=1,2,3… en cada carga de la página.
// Con no-cors una fila perdida no se ve; con n seguido la hoja detecta el hueco (n=41 y 43 → falta 42).
// La sesión (hora de carga + azar) y el contador en memoria hacen el id único aunque haya dos pestañas: un contador
// compartido en localStorage podía repetir número entre pestañas, y la hoja borraría la segunda fila como duplicada.
// shortcut: si se pierden las últimas filas de una sesión no hay hueco que las delate; aceptable mientras sean pocas.
const SES=Date.now().toString(36)+rid().slice(0,4);let SEQ=0;
function track(ev,data){
  // id: quita duplicados entre el formulario y el respaldo manual (un envío que llegó pero no se marcó, o un pegado doble).
  const e=Object.assign({t:new Date().toISOString(),aid:AID,ev,x:0,id:AID+'-'+SES+'-'+(++SEQ),v:VEV},data),a=evGet();if(auditText.has(ev))e.comentario=auditText.get(ev);a.push(e);evSet(a);sendForm(e);
  if(typeof renderLog==='function')renderLog();
}
if(typeof addEventListener==='function'){addEventListener('online',retryPending);setTimeout(retryPending,3000)}
const MCOLS=['fecha','analista','evento','tema','caso','idioma','largo','confianza','origen','motivo','comentario','id','version'];
const MKEYS=['t','aid','ev','tema','caso','idioma','largo','conf','origen','motivo','comentario','id','v'];
// Fecha local "AAAA-MM-DD HH:MM:SS", que Sheets reconoce como fecha. Tabulaciones y saltos de línea se vuelven espacios
// porque partirían la fila al pegar; lo que empieza con = + - @ lleva apóstrofo para que Sheets no lo tome como fórmula.
function cellTsv(k,v){
  if(k==='t'){const d=new Date(v),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`}
  v=String(v??'').replace(/[\t\r\n]+/g,' ').trim();
  return /^[=+\-@]/.test(v)?"'"+v:v;
}
const rowsTsv=list=>list.map(e=>MKEYS.map(k=>cellTsv(k,e[k])).join('\t')).join('\n');
const pending=()=>evGet().filter(e=>!e.x);
function markCopied(){evSet(evGet().map(e=>Object.assign(e,{x:1})))}
// Panel del equipo (6 dic 2026, pedido de TR): el sitio lee la pestaña "panel" de la hoja publicada en la web como CSV.
// Solo trae totales (consultas, analistas de hoy y «Me sirvió» por tema): ningún número de caso ni id de analista,
// porque lo publicado en la web lo puede abrir cualquiera que tenga el enlace. url vacía = no se muestra nada.
// "analistas_hoy" vuelve a 0 cada día porque la hoja usa TODAY() con la zona de São Paulo; "consultas" acumula.
// El CSV publicado redirige (307) a doc-…-sheets.googleusercontent.com: por eso la CSP permite ese dominio en connect-src.
const PANEL={url:'',cada:5*60e3};
let PANELD=null;
// Celdas entre comillas por si la hoja agrega separador de miles ("1,234"): se quedan solo los dígitos.
function parsePanel(csv){
  const d={};
  for(const l of String(csv).split(/\r?\n/).slice(1)){const m=/^"?([^",]+)"?,"?([^"]*)"?$/.exec(l.trim());if(m)d[m[1]]=m[1]==='actualizado'?m[2]:+(m[2].replace(/\D/g,'')||0)}
  return d;
}
function loadPanel(){
  if(!PANEL.url)return Promise.resolve();
  return fetch(PANEL.url,{cache:'no-store'}).then(r=>r.ok?r.text():Promise.reject(r.status))
    .then(t=>{const d=parsePanel(t);if('consultas' in d){PANELD=d;if(typeof renderPanel==='function')renderPanel()}}).catch(()=>{});
}
if(typeof setInterval==='function'&&typeof document!=='undefined'){setTimeout(loadPanel,500);setInterval(loadPanel,PANEL.cada)}


