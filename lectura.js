const lectura=(()=>{
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const URL_RE=/(https?:\/\/[^\s]*[^\s).,;:])/;
const WARN=/no se puede deshacer|n[ãa]o pode ser desfeit[oa]|can(?:no|')t be undone/i;
const IC={
 link:'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/></svg>',
 out:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg>',
 table:'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 9h18M3 14h18M9 9v11"/></svg>',
 book:'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'
};
const sentences=t=>t.match(/(?:[^.]|\.(?!\s|$))+(?:\.|$)\s*/g)||[t];
function split(t){
 const s=sentences(t),first=s[0]||'';
 if(first.length<=110)return [first,s.slice(1).join('')];
 let d=0;
 for(let j=0;j<first.length-1;j++){const ch=first[j];d+=ch==='('?1:ch===')'?-1:0;if(!d&&/[,:;]/.test(ch)&&first[j+1]===' ')return [first.slice(0,j+1),first.slice(j+1)+s.slice(1).join('')]}
 return [first,s.slice(1).join('')];
}
return function(text,label){
 const chip=u=>{let l=label&&label(u);if(!l){try{const x=new URL(u);l=x.host.replace(/^www\./,'')+(x.hash?' · '+x.hash.slice(1):(x.pathname.split('/').filter(Boolean).at(-1)?' · '+x.pathname.split('/').filter(Boolean).at(-1):''))}catch(e){l=u}}
  return `<a class="rl" href="${E(u)}" target="_blank" rel="noopener noreferrer" title="${E(u)}">${IC.link}<span>${E(l)}</span>${IC.out}</a>`};
 const prose=t=>{
  const out=[];let cur='';
  for(const p of t.split(URL_RE)){
   if(/^https?:\/\//.test(p)){cur+=chip(p);out.push(cur);cur='';continue}
   for(const s of sentences(p)){
    if(WARN.test(s)){if(cur.trim())out.push(cur);out.push('<aside>'+E(s.trim())+'</aside>');cur='';continue}
    cur+=E(s)}
  }
  if(cur.trim())out.push(cur);
  return out.map(h=>h.startsWith('<aside>')?h:'<p>'+h+'</p>').join('');
 };
 const inl=t=>t.split(URL_RE).map(p=>/^https?:\/\//.test(p)?chip(p):E(p)).join("");const head=(t,tag)=>{const [a,b]=split(t);return [`<${tag}>${inl(a.trim())}</${tag}>`,b.trim()?prose(b.trim()):'']};
 const blocks=text.split(/\n\s*\n/);
 return blocks.map((b,bi)=>{
  const L=b.split('\n').filter(l=>l.trim());
  if(!L.length)return '';
  if(bi===blocks.length-1&&bi>0&&L.length===1&&!URL_RE.test(L[0]))return `<div class="r-end">${prose(L[0])}</div>`;
  if(L.length>1&&L.every(l=>URL_RE.test(l.trim())?/^https?:\/\/\S+$/.test(l.trim()):l.trim().length<80&&/:$/.test(l.trim()))&&L.some(l=>/^https?:\/\//.test(l.trim()))){
   let h='<div class="r-src">',open=false;
   const T=L.map(l=>l.trim());
   T.forEach((l,i)=>{
    if(/^https?:\/\//.test(l)){if(!open){h+='<div class="r-grp"><div class="r-links">';open=true}h+=chip(l);return}
    let j=i+1;while(j<T.length&&/^https?:\/\//.test(T[j]))j++;
    const icon=T.slice(i+1,j).some(u=>/\/error-codes\b/.test(u))?IC.table:IC.book;
    if(open)h+='</div></div>';h+=`<div class="r-grp"><h4>${icon}${E(l)}</h4><div class="r-links">`;open=true;
   });
   return h+(open?'</div></div>':'')+'</div>';
  }
  let h='',inSteps=false,step=null;
  const close=()=>{if(step){h+='</div></details>';step=null}};
  L.forEach((line,li)=>{
   let m;
   if(bi===0&&li===0&&!/^\s*(\d{1,2}[.)]|[a-z]\))\s/.test(line)){
    const [a,r]=split(line);
    h+=a.length<line.length&&r.trim()?`<section class="r-intro"><h3>${inl(a.trim())}</h3>${prose(r.trim())}</section>`:`<section class="r-intro">${prose(line)}</section>`;return}
   if(m=line.match(/^\s*(\d{1,2})[.)]\s+(.*)$/)){
    close();if(!inSteps){h+='<div class="r-steps">';inSteps=true}
    const [s,r]=head(m[2],'span');h+=`<details open class="r-step"><summary><b>${m[1]}</b>${s}</summary><div class="r-body">${r}`;step=true;return}
   if(m=line.match(/^\s*([a-z])\)\s+(.*)$/)){
    const [s,r]=head(m[2],'span');h+=`<div class="r-opt"><h4><b>${m[1]}</b>${s}</h4>${r}</div>`;return}
   if(m=line.match(/^\s*[-•]\s+(.*)$/)){h+=`<div class="r-bul">${prose(m[1])}</div>`;return}
   if(step){h+=prose(line.trim());return}
   if(inSteps){h+='</div>';inSteps=false}
   if(line.trim().length<90&&/:\s*$/.test(line)&&!URL_RE.test(line)){h+=`<h3 class="r-title">${E(line.trim())}</h3>`;return}
   if(m=line.match(/^([^:\n]{3,40}):\s+(.+)$/)){if(!URL_RE.test(m[1])&&bi>0){h+=`<div class="r-who">${prose(m[2]).replace(/^<p>/,`<p><strong>${E(m[1])}:</strong> `)}</div>`;return}}
   h+=prose(line.trim());
  });
  close();if(inSteps)h+='</div>';
  return h;
 }).join('');
};
})();
if(typeof module!=='undefined')module.exports=lectura;
