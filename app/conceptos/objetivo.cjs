"use strict";
const {clonar,congelar,exito,fallo}=require("../comunes/base.cjs");
function crearObjetivo({referencias,rarezas}){
 const fichas=new Map(referencias.map(c=>[c.id,c]));let estado=null;
 function validar({objetivo:g}){if(g==null)return exito({objetivo:null});
  if(typeof g.name!=="string"||g.name.length>100||!Array.isArray(g.pieces)||g.pieces.length>1010||!g.pieces.every(o=>{const c=fichas.get(o?.id);return c&&c.tiers.includes(o.tier)&&(o.ench===""||c.ench.includes(o.ench));}))return fallo("objetivo_incompatible","El objetivo no es compatible.");
  return exito({objetivo:congelar({name:g.name,pieces:g.pieces.map(({id,tier,ench})=>({id,tier,ench}))})});}
 function aplicar({objetivo}){const r=validar({objetivo});if(r.ok)estado=r.objetivo;return r;}
 function comparar({objetivo,posesiones}){
  const owned=clonar(posesiones),wanted=objetivo.pieces.map((o,index)=>({o,index,match:null,exact:false}));
  for(const strict of [true,false])for(const w of [...wanted].sort((a,b)=>Number(!!b.o.ench)-Number(!!a.o.ench)||rarezas.indexOf(b.o.tier)-rarezas.indexOf(a.o.tier))){
   if(w.match)continue;const i=owned.findIndex(({o})=>o.id===w.o.id&&(!strict||rarezas.indexOf(o.tier)>=rarezas.indexOf(w.o.tier)&&(!w.o.ench||o.ench===w.o.ench)));
   if(i>=0){w.match=owned.splice(i,1)[0];w.exact=strict;}
  }return wanted;
 }
 return Object.freeze({consultar:()=>clonar(estado),validar,aplicar,comparar});
}
module.exports={crearObjetivo};
