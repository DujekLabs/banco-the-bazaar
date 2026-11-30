"use strict";
const {clonar,congelar,exito,fallo,uid}=require("../comunes/base.cjs");
function crearArchivo(){
 let estado=[];
 const consultar=()=>clonar(estado);
 function preparar({instantanea}){if(!instantanea)return fallo("instantanea_ausente","No hay partida que guardar.");return exito({archivo:[{key:uid(),run:clonar(instantanea)},...consultar()]});}
 function validarEntrada({entrada}){
  if(typeof entrada?.key!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(entrada.key)||!entrada.run)return fallo("entrada_invalida","La build guardada no tiene una clave o composición válida.");
  return exito({entrada:{key:entrada.key,run:entrada.run}});
 }
 function aplicar({archivo}){
  if(!Array.isArray(archivo))return fallo("archivo_invalido","El archivo de builds no es válido.");
  const entradas=archivo.map(entrada=>validarEntrada({entrada}));
  if(entradas.some(r=>!r.ok))return fallo("archivo_invalido","El archivo contiene una entrada no válida.");
  estado=congelar(clonar(entradas.map(r=>r.entrada)));return exito({archivo:consultar()});
 }
 return Object.freeze({consultar,preparar,validarEntrada,aplicar});
}
module.exports={crearArchivo};
