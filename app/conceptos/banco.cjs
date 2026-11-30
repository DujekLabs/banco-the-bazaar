"use strict";
const {congelar}=require("../comunes/base.cjs");
const rarezas=Object.freeze(["Bronce","Plata","Oro","Diamante","Legendaria"]);
function crearBanco(lote){
 const datos=congelar(lote);
 return Object.freeze({consultar:()=>datos,referencias:()=>datos.cartas.map(c=>congelar({id:c.id,es:c.es,size:c.size,tipo:c.tipo,base:c.base,tags:[...c.tags],tiers:Object.keys(c.tiers),ench:Object.keys(c.ench)})),rarezas});
}
module.exports={crearBanco};

