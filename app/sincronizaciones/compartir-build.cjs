"use strict";
const {exito,fallo}=require("../comunes/base.cjs");
const sinTraza=(_,ejecutar)=>ejecutar((_concepto,_accion,act)=>act());

function crearCompartirBuild({intercambio,validar,banco,flujo=sinTraza}){
 function codificarEntrada(entrada,paso){
  const {mesa,pendientes}=entrada;
  if(!mesa||mesa.version!=null&&(typeof mesa.version!=="string"||mesa.version.length>160)){
   return fallo("mesa_invalida","El código no contiene una mesa válida.");
  }
  const r=paso("Partida","validar",()=>validar({partida:mesa}));
  if(!r.ok)return r;
  return paso("Intercambio de build","codificar",()=>intercambio.codificar({mesa:r.partida,pendientes}));
 }
 function leerCodigo(codigo,paso){
  const entrada=paso("Intercambio de build","leer",()=>intercambio.leer(codigo));
  return entrada.ok?codificarEntrada(entrada,paso):entrada;
 }
 function validarPublicacion(publicacion,paso){
  const r=leerCodigo(publicacion.codigo,paso);
  return r.ok?{...r,numero:publicacion.numero}:null;
 }
 const leer=codigo=>flujo("importar build",paso=>leerCodigo(codigo,paso));
 const codificar=entrada=>flujo("copiar código de build",paso=>codificarEntrada(entrada,paso));
 const consultar=pagina=>flujo("consultar banco de builds",async paso=>{
  const r=await paso("Banco de builds","consultar",()=>banco.consultar(pagina));
  return r.ok?exito({builds:r.builds.map(p=>validarPublicacion(p,paso)).filter(Boolean),mas:r.mas}):r;
 });
 const abrir=numero=>flujo("abrir build pública",async paso=>{
  const r=await paso("Banco de builds","abrir",()=>banco.abrir(numero));
  if(!r.ok)return r;
  const build=validarPublicacion(r.build,paso);
  return build?exito({build}):fallo("build_incompatible","Esta build pertenece a una versión del catálogo incompatible.");
 });
 const publicar=codigo=>flujo("publicar build",async paso=>{
  const build=leerCodigo(codigo,paso);
  if(!build.ok)return build;
  if(!build.mesa.board.length&&!build.mesa.skills.length){
   return fallo("build_vacia","La build necesita al menos una pieza identificada.");
  }
  const r=await paso("Banco de builds","publicar",()=>banco.publicar(build.codigo));
  return r.ok?exito({build:{...build,numero:r.build.numero}}):r;
 });
 return Object.freeze({leer,codificar,consultar,abrir,publicar,maxCodigo:intercambio.maxCodigo});
}

module.exports={crearCompartirBuild};
