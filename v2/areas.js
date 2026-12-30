const areas=[{id:'wa',name:'WhatsApp API',groups:[
 ['Mensajes y plantillas','Mensagens e modelos','plantillas limites errores otp','M4 4h16v12H9l-5 4zM8 8h8M8 12h5','Mensajes','Mensagens','#6842d0,#bda7ff'],
 ['Códigos de error','Códigos de erro','','M3 5h18v14H3zM7 10l3 2-3 2M13 9v3M13 15v.01','Códigos de error','Códigos de erro','#b5361f,#ff9a85'],
 ['Cuenta y acceso','Conta e acesso','restringida revision verificacion insignia','M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-6','Cuenta y acceso','Conta e acesso','#00756a,#48ddc5'],
 ['Números y registro','Números e cadastro','numero codnum nombre propiedad portafolio','M7 2h10v20H7zM11 18h2','Números','Números','#1862bb,#87bdff'],
 ['Pagos y facturación','Pagamentos e cobrança','facturacion precios lineacredito','M3 5h18v14H3zM3 10h18M7 15h3','Pagos','Pagamentos','#94500a,#ffc571'],
 ['Configuración de la API','Configuração da API','empezar tecnico proveedor','M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16','API','API','#bb3468,#ff94bc'],
 ['WhatsApp Business','WhatsApp Business','noapi','M4 10v11h16V10M2 10l3-7h14l3 7q-3 4-5 0-3 4-5 0-3 4-5 0-2 4-5 0M9 21v-6h6v6','WhatsApp Business','WhatsApp Business','#317146,#85e0ab']
]}];
const txt=(es,pt)=>ui==='pt'?pt:es;
const glyph=(d)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
let areaIndex=0,tab=0;try{tab=Number(sessionStorage.getItem('rutaTab'))||0}catch(e){}
const areaFor=id=>areas.find(a=>a.groups.some(g=>g[2].split(' ').includes(id)))||areas[0];
function areaControl(){
 const heading=document.querySelector('.htxt h1');
 heading.textContent=areas[areaIndex].name;
 if(areas.length===1)return;
 heading.hidden=true;
 if($('areaPicker'))return;
 const picker=document.createElement('select');picker.id='areaPicker';
 picker.setAttribute('aria-label','Área');
 areas.forEach((a,i)=>picker.add(new Option(a.name,i)));
 picker.onchange=()=>{
   areaIndex=Number(picker.value);tab=0;
   library();$('library').scrollIntoView()
 };
 heading.after(picker)
}
function library(){
 const gs=areas[areaIndex].groups;if(!gs[tab])tab=0;
 const g=gs[tab];
 $('library').innerHTML=`<div class="hero"><label for="heroq">${txt('Busca una guía o pega el código de error','Busque um guia ou cole o código de erro')}</label>
 <div id="findGuide">${glyph('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6')}<input id="heroq" autocomplete="off" placeholder="${txt('Ej.: plantilla, 131047','Ex.: modelo, 131047')}"> <kbd>Ctrl K</kbd></div></div>
 <div class="topics"><div class="rail" role="tablist" aria-orientation="vertical" aria-label="${txt('Categorías','Categorias')}">${gs.map((x,i)=>`<button role="tab" id="tab${i}" aria-controls="pane" aria-selected="${i===tab}" tabindex="${i===tab?0:-1}" style="--tone:light-dark(${x[6]})">${glyph(x[3])}${txt(x[4],x[5])}</button>`).join('')}</div>
 <div class="pane" id="pane" role="tabpanel" aria-labelledby="tab${tab}" style="--tone:light-dark(${g[6]})"><h3><span>${glyph(g[3])}</span>${txt(g[0],g[1])}</h3>${g[2]?g[2].split(' ').map(id=>`<button data-c="${id}">${esc(F(C.find(c=>c.id===id),'t'))}<i>›</i></button>`).join(''):`<p>${txt('Pega o escribe el código en el buscador de arriba: los códigos aparecen primero.','Cole ou digite o código na busca acima: os códigos aparecem primeiro.')}</p><button id="allCodes">${txt(`Ver los ${CODES.length} códigos`,`Ver os ${CODES.length} códigos`)}<i>›</i></button>`}</div></div>`;
}
const pickTab=i=>{tab=i;try{sessionStorage.setItem('rutaTab',i)}catch(e){}library();$('tab'+i).focus()};
$('library').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.role==='tab')pickTab(+b.id.slice(3));
 if(b.id==='allCodes')openCodes();
};
$('library').onkeydown=e=>{
 const b=e.target.closest('[role=tab]');if(!b)return;
 const n=areas[areaIndex].groups.length,i=+b.id.slice(3),j={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:n-1}[e.key];
 if(j===undefined)return;e.preventDefault();pickTab((j+n)%n);
};
function refreshShell(){
 areaControl();
 {const h=$('home'),l=txt('Ir al inicio','Ir para o início');h.title=l;h.setAttribute('aria-label',l+': '+areas[areaIndex].name)}
 document.querySelector('[for=nlu]').textContent=txt('Otro enlace del catálogo','Outro link do catálogo');
 $('guideUrls').replaceChildren(...Array.from(catalogUrls,([u,k])=>new Option(lab(k),u)));
 $('hcase').textContent=tr('hcase');
 $('formTitle').innerHTML=glyph('M5 4h14v17H5zM9 3h6v3H9zM9 11h6M9 15h4')+txt('Datos del caso','Dados do caso');
 $('analytics').innerHTML=glyph('M4 19V9M11 19V4M18 19v-7')+txt('Estadísticas','Estatísticas');
 $('ncase').placeholder=txt('ID de 15 dígitos o más','ID de 15 dígitos ou mais');
 document.querySelector('[for=ncase]').textContent=txt('Número de caso','Número do caso');
 $('msg').placeholder=txt('Pega el mensaje o describe el problema…','Cole a mensagem ou descreva o problema…');
 document.querySelector('[data-i=hint1]').textContent=txt('Detección automática en español, portugués e inglés.','Detecção automática em espanhol, português e inglês.');
 $('uilang').textContent=txt('PT','ES');$('uilang').title=txt('Ver em português','Ver en español');
 $('theme').title=$('theme').textContent;
 $('theme').setAttribute('aria-label',$('theme').textContent);
 $('theme').innerHTML=glyph('M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11z');
 $('h2n').textContent=txt('Nota interna','Nota interna');
 library();
}
$('library').oninput=e=>{
 if(e.target.id!=='heroq'||e.isComposing)return;
 const v=e.target.value;if(!v)return;e.target.value='';palOpen(v);
};
$('library').addEventListener('compositionend',e=>{if(e.target.id==='heroq')e.target.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('click',e=>{
 if(e.composedPath().some(n=>n.id==='uilang'||n.id==='theme'))refreshShell();
 if(e.target.closest('#homeGuide')){autoCur=false;emptyRoute('');library();$('library').scrollIntoView()}
 if(e.target.closest('#home')){e.preventDefault();autoCur=false;emptyRoute('');library();scrollTo({top:0,behavior:'smooth'})}
});
new MutationObserver(()=>{
 if($('route').querySelector('.route-h')&&!$('homeGuide')){
 const b=document.createElement('button');b.id='homeGuide';b.textContent=txt('← Explorar temas','← Explorar temas');$('route').prepend(b);
 }
}).observe($('route'),{childList:true});
refreshShell();

$('analytics').addEventListener('click',function(){
 if(this.onclick||this.disabled)return;
 this.disabled=true;
 const script=document.createElement('script');
 script.src='panel.js?retry='+Date.now();
 script.onload=script.onerror=()=>{
  this.disabled=false;
  if(this.onclick)this.click();
  else alert(txt('No se pudo cargar el panel. Recarga la página e inténtalo de nuevo.','Não foi possível carregar o painel. Recarregue a página e tente novamente.'));
 };
 document.head.append(script);
});
