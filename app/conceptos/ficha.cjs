"use strict";
const {clonar,exito,fallo}=require("../comunes/base.cjs");
function crearFicha({validarVariante}){let estado=null;
 function abrir({variante,contexto,soloConsulta=false}){
  if(!variante||!validarVariante(variante))return fallo("variante_invalida","Variante no válida.");
  const {id,tier,ench}=variante;estado={id,tier,ench,context:contexto,routeInspect:soloConsulta};return exito({ficha:clonar(estado)});
 }
 function cambiar({tier,ench,soloConsulta}){
  if(!estado)return fallo("ficha_ausente","La ficha ya no está abierta.");
  const variante={id:estado.id,tier:tier===undefined?estado.tier:tier,ench:ench===undefined?estado.ench:ench};
  if(!validarVariante(variante))return fallo("variante_invalida","Variante no válida.");
  estado={...estado,...variante,...(soloConsulta!==undefined?{routeInspect:soloConsulta}:{})};return exito({ficha:clonar(estado)});
 }
 function cerrar(){estado=null;return exito({ficha:null});}
 return Object.freeze({consultar:()=>clonar(estado),abrir,cambiar,cerrar});
}
module.exports={crearFicha};
