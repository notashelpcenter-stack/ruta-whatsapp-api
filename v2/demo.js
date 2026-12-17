function demoReport(){
 const data=[],ratings=[];
 const groups=[['plantillas',76,50,44],['restringida',60,40,24],['verificacion',48,32,22],['numero',40,30,25],['facturacion',30,20,18],['otp',26,18,15]];
 const reasons=txt(['Faltan pasos','La guía no resolvió el problema','Tema incorrecto','Enlace desactualizado'],['Faltam passos','O guia não resolveu o problema','Tema incorreto','Link desatualizado']);
 let n=0;
 for(const [tema,total,rated,positive] of groups){
  for(let i=0;i<total;i++){
   const caso=String(900000000000000+(++n)),t='2026-12-'+String(1+(n*9)%14).padStart(2,'0')+' 12:00:00';
   const add=(ev,motivo='')=>data.push({caso,t,tema,ev,motivo});
   add('caso');add('guia');
   if(n%7)add('respuesta');
   if(n%7&&n%4)add('nota');
   if(i<rated)ratings.push([caso,i<positive?'+':'-']);
   if(n%5){
    if(i>=positive&&i<rated&&n%3||n%13===0)add('no_resuelto',reasons[(n%7)%4]);
    else add('util');
   }
  }
 }
 return {data,ratings};
}
