const guideHosts=new Set(['developers.facebook.com','business.facebook.com','www.facebook.com','faq.whatsapp.com','metastatus.com']);
function guideHost(raw){
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||!guideHosts.has(u.hostname))return '';
  if(raw!==u.href&&raw+'/'!==u.href)return '';
  return u.hostname;
 }catch{return ''}
}
const catalogUrls=new Map(Object.entries(L).filter(([,entry])=>guideHost(entry[1])).map(([k,entry])=>[entry[1],k]));
function communityLink(raw,title){
 try{
  const u=new URL(raw);
  if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port)return '<a href="'+esc(raw)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' <small class="domain">'+esc(u.hostname)+'</small></a>';
 }catch{}
 return referenceLink(raw,title);
}
function referenceLink(raw,title){
 const host=guideHost(raw);
 if(!host)return '<span class="hint">'+esc(title)+' · '+(ui==='pt'?'Referência sem link':'Referencia sin enlace')+'</span>';
 return '<a href="'+esc(raw)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' <small class="domain">'+host+'</small></a>';
}
