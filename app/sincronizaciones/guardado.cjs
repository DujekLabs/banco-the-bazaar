"use strict";
const {exito,fallo,clonar}=require("../comunes/base.cjs");
const prefijo="banco-the-bazaar-v1-",claves=Object.freeze(["mesa","builds"]);
const mensajes={
 conflicto:"Otra pestaña ha cambiado los datos guardados. No se harán más cambios desde esta sesión hasta recargar los datos.",
 no_disponible:"No se puede acceder a los datos del navegador. La mesa y las builds visibles pueden no ser las guardadas. No se puede escribir; permite el almacenamiento y recarga los datos.",
 recuperacion:"No se han podido leer todos los datos guardados. La copia original sigue en el navegador; descarga los originales y decide si quieres continuar con los datos compatibles.",
 error_escritura:"No se pudo guardar. Los datos no guardados no se han aplicado. Revisa el almacenamiento y vuelve a intentarlo.",
 borrado_parcial:"La mesa ya se ha borrado, pero no se pudo completar el borrado del archivo de builds. Recarga antes de continuar."
};
// La base son las cadenas exactas leídas o escritas por esta sesión, no una copia del dominio.
function crearGuardado({storage}){
 let base=null,bloqueo=null,errorEscritura=null,pendientes=[],originales=null,detalle=[],recuperadas=[];
 function leer(){
  try{return exito({valores:Object.fromEntries(claves.map(clave=>[clave,storage.getItem(prefijo+clave)]))});}
  catch{bloqueo="no_disponible";return fallo("almacenamiento_no_disponible",mensajes.no_disponible);}
 }
 function cargar(){
  const r=leer();if(!r.ok)return r;
  base=r.valores;bloqueo=null;errorEscritura=null;pendientes=[];originales=null;detalle=[];recuperadas=[];
  return exito({valores:clonar(base)});
 }
 function marcarRecuperacion({problemas,avisos}){
  detalle=[...avisos];
  pendientes=claves.filter(clave=>problemas.includes(clave));
  if(pendientes.length)originales=clonar(base);
 }
 function mensajeRecuperacion(){return recuperadas.length?"Se ha recuperado una parte. Los originales completos se pueden descargar en esta sesión: descárgalos antes de recargar. Los datos incompatibles restantes siguen guardados.":mensajes.recuperacion;}
 function estado(){
  const modo=bloqueo||(pendientes.length?"recuperacion":errorEscritura?"error_escritura":"listo");
  return {modo,mensaje:modo==="recuperacion"?mensajeRecuperacion():modo==="error_escritura"?errorEscritura:mensajes[modo]||"",pendientes:[...pendientes],detalle:pendientes.length?[...detalle]:[],puedeExportarOriginales:originales!==null};
 }
 function verificar({permitirRecuperacion=false}={}){
  if(bloqueo==="borrado_parcial")return fallo("borrado_parcial",mensajes.borrado_parcial);
  if(bloqueo==="conflicto")return fallo("conflicto_guardado",mensajes.conflicto);
  if(bloqueo==="no_disponible"||base===null)return fallo("almacenamiento_no_disponible",mensajes.no_disponible);
  const r=leer();if(!r.ok)return r;
  if(claves.some(clave=>r.valores[clave]!==base[clave])){bloqueo="conflicto";return fallo("conflicto_guardado",mensajes.conflicto);}
  if(!permitirRecuperacion&&pendientes.length)return fallo("recuperacion_pendiente",mensajeRecuperacion());
  return exito({});
 }
 function actualizarBase(clave,valor){
  base[clave]=valor;errorEscritura=null;pendientes=pendientes.filter(k=>k!==clave);
  if(!pendientes.length)originales=null;
 }
 function guardar({clave,valor,recuperacion=false}){
  if(!claves.includes(clave))return fallo("clave_invalida","La clave de almacenamiento no existe.");
  const r=verificar({permitirRecuperacion:recuperacion});if(!r.ok)return r;
  if(recuperacion&&!pendientes.includes(clave))return fallo("recuperacion_invalida","Esa clave no necesita recuperación.");
  try{const serializado=JSON.stringify(valor);storage.setItem(prefijo+clave,serializado);if(recuperacion)recuperadas.push(clave);actualizarBase(clave,serializado);return exito({});}
  catch{errorEscritura=mensajes.error_escritura;return fallo("guardado_fallido",errorEscritura);}
 }
 function borrar({clave}){
  if(!claves.includes(clave))return fallo("clave_invalida","La clave de almacenamiento no existe.");
  const r=verificar({permitirRecuperacion:true});if(!r.ok)return r;
  try{storage.removeItem(prefijo+clave);if(originales)originales[clave]=null;actualizarBase(clave,null);return exito({});}
  catch{errorEscritura="No se pudo borrar el almacenamiento. Los datos restantes se conservan; revisa el almacenamiento y vuelve a intentarlo.";return fallo("borrado_fallido",errorEscritura);}
 }
 return {cargar,marcarRecuperacion,marcarBorradoParcial:()=>{bloqueo="borrado_parcial";},estado,verificar,guardar,borrar,originales:()=>clonar(originales),esClave:key=>key===null||claves.some(clave=>prefijo+clave===key)};
}
// En navegadores con Web Locks, cada petición de escritura usa el mismo bloqueo de origen.
// La verificación de obsolescencia del guardado sigue siendo necesaria dentro del bloqueo.
function serializarEscritura({locks,ejecutar}){
 if(typeof locks?.request!=="function")return ejecutar();
 return locks.request(prefijo+"escrituras",{mode:"exclusive"},ejecutar);
}
module.exports={crearGuardado,serializarEscritura};
