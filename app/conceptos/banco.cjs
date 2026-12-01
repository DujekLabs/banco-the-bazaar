"use strict";
const {congelar,exito,fallo}=require("../comunes/base.cjs");
const rarezas=Object.freeze(["Bronce","Plata","Oro","Diamante","Legendaria"]);
function crearBanco(lote){
 const datos=congelar(lote);
 const fichas=new Map(datos.cartas.map(c=>[c.id,c]));
 // El validador es una regla pura del lote inmutable, no una consulta a estado de otra instancia.
 function validarVariante(variante){
  const {id,tier,ench}=variante??{};
  const c=fichas.get(id);
  return Boolean(c&&typeof tier==="string"&&Object.hasOwn(c.tiers,tier)&&typeof ench==="string"&&(ench===""||Object.hasOwn(c.ench,ench)&&Object.hasOwn(c.ench[ench],tier)));
 }
 function resolverVariante({id,preferida,variante}){
  const c=fichas.get(id);if(!c)return fallo("carta_ausente","La carta ya no está disponible.");
  const tier=variante&&Object.hasOwn(variante,"tier")?variante.tier:(validarVariante({id,tier:preferida,ench:""})?preferida:c.base),ench=variante&&Object.hasOwn(variante,"ench")?variante.ench:"";
  return validarVariante({id,tier,ench})?exito({variante:{id,tier,ench}}):fallo("variante_invalida","Variante no válida.");
 }
 return Object.freeze({consultar:()=>datos,validarVariante,resolverVariante,referencias:()=>datos.cartas.map(c=>congelar({id:c.id,es:c.es,size:c.size,tipo:c.tipo,base:c.base,tags:[...c.tags],tiers:Object.keys(c.tiers),ench:Object.keys(c.ench)})),rarezas});
}
module.exports={crearBanco};

