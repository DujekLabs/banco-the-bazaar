"use strict";
const {clonar,congelar,exito,fallo,uid}=require("../comunes/base.cjs");
function crearArchivo(){
 let estado=[];
 const consultar=()=>clonar(estado);
 function preparar({instantanea}){if(!instantanea)return fallo("instantanea_ausente","No hay partida que guardar.");return exito({archivo:[{key:uid(),run:clonar(instantanea)},...consultar()]});}
 function aplicar({archivo}){if(!Array.isArray(archivo)||archivo.some(b=>typeof b?.key!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(b.key)||!b.run))return fallo("archivo_invalido","El archivo de builds no es válido.");estado=congelar(clonar(archivo));return exito({archivo:consultar()});}
 return Object.freeze({consultar,preparar,aplicar});
}
module.exports={crearArchivo};
