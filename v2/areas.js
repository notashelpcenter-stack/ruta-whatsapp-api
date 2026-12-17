const areas=[{id:'wa',name:'WhatsApp API',groups:[
 ['Mensajes y plantillas','Mensagens e modelos','plantillas limites errores otp','M4 4h16v12H9l-5 4zM8 8h8M8 12h5'],
 ['Cuenta y acceso','Conta e acesso','restringida revision verificacion insignia','M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-6'],
 ['Números y registro','Números e cadastro','numero codnum nombre propiedad portafolio','M7 2h10v20H7zM11 18h2'],
 ['Pagos y facturación','Pagamentos e cobrança','facturacion precios lineacredito','M3 5h18v14H3zM3 10h18M7 15h3'],
 ['Configuración de la API','Configuração da API','empezar tecnico proveedor','M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16'],
 ['WhatsApp Business','WhatsApp Business','noapi','M4 10v11h16V10M2 10l3-7h14l3 7q-3 4-5 0-3 4-5 0-3 4-5 0-2 4-5 0M9 21v-6h6v6']
]}];
const txt=(es,pt)=>ui==='pt'?pt:es;
const glyph=(d)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
let groupIndex=-1,areaIndex=0;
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
   areaIndex=Number(picker.value);groupIndex=-1;
   library();$('library').scrollIntoView()
 };
 heading.after(picker)
}
function library(){
 const area=areas[areaIndex],g=area.groups[groupIndex];
 $('library').innerHTML=`<div class="hero"><div class="eyebrow">${txt('CENTRO DE SOPORTE','CENTRAL DE SUPORTE')}</div><h2>${txt('¿Qué necesitas resolver?','O que você precisa resolver?')}</h2>
 <button id="findGuide">${glyph('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6')}${txt('Buscar tema o código de error','Buscar tema ou código de erro')} <kbd>Ctrl K</kbd></button></div>
 <div class="shelf"><h2>${g?esc(g[ui==='pt'?1:0]):txt('Explorar por tema','Explorar por tema')}</h2><button id="browse">${g?txt('← Volver','← Voltar'):txt('Ver todas las guías','Ver todos os guias')} ${g?'':'→'}</button></div>
 <div class="topics">${g?g[2].split(' ').map(id=>`<button data-c="${id}">${esc(F(C.find(c=>c.id===id),'t'))}<i>›</i></button>`).join(''):area.groups.map(([es,pt,ids,d],i)=>`<button data-group="${i}"><span>${glyph(d)}</span><b>${txt(es,pt)}<small>${ids.split(' ').length} ${ids.includes(' ')?txt('guías','guias'):txt('guía','guia')}</small></b><i>›</i></button>`).join('')}</div>`;
}
function refreshShell(){
 areaControl();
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
$('library').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='findGuide')$('palb').click();
 if(b.id==='browse'&&groupIndex<0){$('allbox').open=true;$('allbox').scrollIntoView();return}
 if(b.id==='browse'||b.hasAttribute('data-group')){groupIndex=Number(b.dataset.group??-1);library();$('browse').focus({preventScroll:true})}
};
document.addEventListener('click',e=>{
 if(e.target.closest('#uilang,#theme'))refreshShell();
 if(e.target.closest('#homeGuide')){autoCur=false;emptyRoute('');groupIndex=-1;library();$('library').scrollIntoView()}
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
