// Complementos del triaje (29 nov 2026). No cambian rank(): lo que se encuentra aquí es PARECIDO y nunca abre una respuesta solo.
// Usa norm, words y hit de triaje.js, y C y CODES de los datos.

// Distancia de edición con corte: devuelve true si a y b difieren en max cambios o menos.
function cerca(a,b,max){
  if(Math.abs(a.length-b.length)>max)return false;
  let prev=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){
    const row=[i];let best=i;
    for(let j=1;j<=b.length;j++){row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));best=Math.min(best,row[j])}
    if(best>max)return false;
    prev=row;
  }
  return prev[b.length]<=max;
}
// Palabras de las claves de cada tema. Las que aparecen en 4 temas o más ("whatsapp", "cuenta") no distinguen nada.
let KWI=null;
function kwIndex(){
  const df={},per=C.map(c=>{const s=new Set(c.k.flatMap(k=>words(k).split(' ')).filter(w=>w.length>=4));s.forEach(w=>df[w]=(df[w]||0)+1);return [c,s]});
  return per.map(([c,s])=>[c,[...s].filter(w=>df[w]<4)]);
}
// Un token coincide con una palabra clave si es su prefijo (4+ letras, para "plant" mientras se escribe)
// o si tiene un error de tipeo (1 en palabras de 6+ letras, 2 en las de 9+).
const parece=(tk,w)=>w===tk||(tk.length>=4&&w.length>tk.length&&w.startsWith(tk))||(tk.length>=5&&w.length>=6&&cerca(tk,w,w.length>=9?2:1));
// exact = ids que ya devolvió rank(). Con un tema exacto solo se muestran hasta 2 parecidos fuertes (2+ palabras).
function near(msg,exact){
  KWI=KWI||kwIndex();
  const t=' '+words(msg)+' ',ex=KWI.filter(([c])=>exact.includes(c.id)).flatMap(([,ws])=>ws);
  // Una palabra que ya explica un tema exacto no vuelve a contar: "plantilla rechazada" sumaba "Método de pago" como parecido.
  const toks=[...new Set(t.trim().split(' ').filter(w=>w.length>=4&&!/^\d+$/.test(w)&&!ex.some(e=>parece(w,e))))];
  const out=[];
  for(const [c,ws] of KWI){
    if(exact.includes(c.id)||(c.x&&c.x.some(k=>hit(t,words(k)))))continue;
    const s=toks.filter(tk=>ws.some(w=>parece(tk,w))).length;
    if(s)out.push({c,s});
  }
  out.sort((a,b)=>b.s-a.s);
  return exact.length?out.filter(x=>x.s>=2).slice(0,2):out.slice(0,4);
}
// Código incompleto: "1310" → códigos que empiezan así. Solo números sueltos de 3 a 5 dígitos:
// un ID de cuenta o un teléfono pegado en el mensaje es más largo y no debe disparar esto.
function codePrefix(msg){
  for(const n of (' '+msg+' ').match(/(?<![\w-])\d{3,5}(?![\w-])/g)||[]){
    if(CODES.some(x=>x[0]===n))continue;
    const list=CODES.map(x=>x[0]).filter(x=>x.startsWith(n)).sort((a,b)=>parseInt(a)-parseInt(b));
    if(list.length)return {n,list};
  }
  return null;
}
// Idioma del cliente por palabras que solo usa cada idioma ("que", "para", "no" están en los tres y no cuentan).
const LW={
  es:' el los las mi mis tengo quiero puedo pero una del estoy hola gracias usted ayuda fue hay muy con cuenta yo tiene necesito ',
  pt:' meu minha voce nao estou ola obrigado obrigada conta um uma dos das ao na nas com isso ja foi tem quero consigo ajuda pra eu tenho posso nosso nossa preciso ',
  en:' the my is i to and not we our you how what have account please hi hello with from do does dont doesnt cant can it this when get got are was need '
};
function detectLang(msg){
  const raw=(msg||'').toLowerCase(),toks=words(msg).split(' ').filter(Boolean),s={es:0,pt:0,en:0};
  for(const l in LW)for(const w of toks)if(LW[l].includes(' '+w+' '))s[l]++;
  s.pt+=/[ãõç]/.test(raw)?2:0;
  s.es+=(/[ñ¿¡]/.test(raw)?2:0);
  const [a,b]=Object.entries(s).sort((x,y)=>y[1]-x[1]);
  return a[1]>0&&a[1]>b[1]?a[0]:null;
}
