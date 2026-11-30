"use strict";
const {clonar,exito,fallo}=require("../comunes/base.cjs");
function crearFicha(){let estado=null;
 const rareza=(c,preferida)=>Object.hasOwn(c.tiers,preferida)?preferida:c.base;
 function abrir({carta,preferida,variante,contexto,soloConsulta=false}){estado={id:carta.id,tier:rareza(carta,variante?.tier||preferida),ench:variante?.ench||"",context:contexto,routeInspect:soloConsulta};return exito({ficha:clonar(estado)});}
 function cambiar({carta,tier,ench,soloConsulta}){if(!estado||estado.id!==carta.id)return fallo("ficha_ausente","La ficha ya no está abierta.");if(tier!==undefined&&!Object.hasOwn(carta.tiers,tier)||ench!==undefined&&ench!==""&&!Object.hasOwn(carta.ench,ench))return fallo("variante_invalida","Variante no válida.");estado={...estado,...(tier!==undefined?{tier}:{}),...(ench!==undefined?{ench}:{}),...(soloConsulta!==undefined?{routeInspect:soloConsulta}:{})};return exito({ficha:clonar(estado)});}
 function cerrar(){estado=null;return exito({ficha:null});}
 return Object.freeze({consultar:()=>clonar(estado),abrir,cambiar,rareza,cerrar});
}
module.exports={crearFicha};
