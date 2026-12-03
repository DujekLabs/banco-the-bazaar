"use strict";
const {exito,fallo,porPosicion}=require("../comunes/base.cjs");

const prefijo="TB1.";
const maxCodigo=48_000;

function codificarBytes(texto){
 const bytes=new TextEncoder().encode(texto);
 return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}

function crearIntercambioBuild({referencia}){
 function preparar({mesa,pendientes=[]}={}){
  if(!mesa||typeof mesa!=="object"||mesa.version!=null&&
   (typeof mesa.version!=="string"||mesa.version.length>160)){
   return fallo("mesa_invalida","El código no contiene una mesa válida.");
  }
  const partida=mesa;
  if(!Array.isArray(pendientes)||pendientes.length>partida.capacity){
   return fallo("pendientes_invalidos","Revisa los huecos pendientes.");
  }
  const ocupados=new Set();
  for(const pieza of partida.board){
   for(let i=pieza.start;i<pieza.start+referencia(pieza.id).size;i++)ocupados.add(i);
  }
  const sinConfirmar=[];
  for(const pendiente of pendientes){
   const {start,size,id}=pendiente||{};
   if(!Number.isInteger(start)||start<0||!Number.isInteger(size)||size<1||size>3||
    start+size>partida.capacity||id!=null&&(typeof id!=="string"||referencia(id)?.size!==size)){
    return fallo("pendientes_invalidos","Revisa los huecos pendientes.");
   }
   for(let i=start;i<start+size;i++){
    if(ocupados.has(i))return fallo("huecos_solapados","Dos piezas ocupan el mismo hueco.");
    ocupados.add(i);
   }
   sinConfirmar.push({start,size,...(id?{id}:{})});
  }
  const {name,hero,day,level,capacity,sockets,notes,version}=partida;
  const pieza=(o,key)=>({key,id:o.id,tier:o.tier,ench:o.ench??""});
  return exito({
   mesa:{
    name,hero,day,level,capacity,
    board:porPosicion(partida.board).map((o,i)=>({...pieza(o,`m${i}`),start:o.start})),
    stash:partida.stash.map((o,i)=>pieza(o,`b${i}`)),
    skills:partida.skills.map((o,i)=>pieza(o,`h${i}`)),
    sockets,notes,version
   },
   pendientes:porPosicion(sinConfirmar)
  });
 }
 function codificar(entrada){
  const r=preparar(entrada);
  if(!r.ok)return r;
  const contenido={mesa:r.mesa,...(r.pendientes.length?{pendientes:r.pendientes}:{})};
  const texto=JSON.stringify(contenido);
  if(new TextEncoder().encode(texto).length>Math.floor((maxCodigo-prefijo.length)*3/4)){
   return fallo("codigo_largo","La build supera el tamaño admitido por el código.");
  }
  const codigo=prefijo+codificarBytes(texto);
  return exito({...contenido,pendientes:r.pendientes,codigo});
 }
 function leer(entrada){
  if(typeof entrada!=="string"||entrada.length>maxCodigo+64){
   return fallo("codigo_largo","El código supera el tamaño admitido.");
  }
  const codigo=entrada.trim();
  if(!codigo.startsWith(prefijo))return fallo("version_codigo","Pega un código de build que empiece por TB1.");
  const datos=codigo.slice(prefijo.length);
  if(codigo.length>maxCodigo||!/^[A-Za-z0-9_-]+$/.test(datos)){
   return fallo("codigo_invalido","El código está incompleto o contiene caracteres inválidos.");
  }
  try{
   const bytes=Uint8Array.from(atob(datos.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
   const contenido=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
   if(!contenido||typeof contenido!=="object"||Array.isArray(contenido)){
    return fallo("codigo_invalido","El código no contiene una build.");
   }
   return exito({mesa:contenido.mesa,pendientes:contenido.pendientes});
  }catch{
   return fallo("codigo_invalido","El código está incompleto o dañado.");
  }
 }
 return Object.freeze({leer,codificar,maxCodigo});
}

module.exports={crearIntercambioBuild};
