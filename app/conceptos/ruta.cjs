"use strict";
const {clonar,congelar,exito,fallo,uid}=require("../comunes/base.cjs");
const routeGuide=congelar(require("./ruta-datos.cjs"));
function crearRuta({referencias,rarezas:tierNames,validarVariante,version}){
const cards=new Map(referencias.map(c=>[c.id,c]));
const routeKeys=new Map(Object.entries(routeGuide.items).map(([key,item])=>[item.id,key]));
const routeCard=key=>cards.get(routeGuide.items[key]?.id);
function comprobarGuia(){
 const items=Object.entries(routeGuide.items),skills=routeGuide.skills;
 const compatible=items.every(([key,item])=>{const c=routeCard(key);return c?.tipo==="Objeto"&&Number.isInteger(c.size)&&c.size>=1&&c.size<=3&&validarVariante({id:c.id,tier:c.base,ench:""})&&(item.alts||[]).every(k=>Object.hasOwn(routeGuide.items,k));})&&
  skills.every(({id})=>{const c=cards.get(id);return c?.tipo==="Habilidad"&&validarVariante({id,tier:c.base,ench:""});})&&
  routeGuide.layouts.every(l=>l.order.every(k=>routeCard(k))&&l.order.reduce((s,k)=>s+routeCard(k).size,0)===l.cap);
 return Object.freeze({compatible,versionDistinta:version!==routeGuide.version});
}
const estadoGuia=comprobarGuia();
function validRouteSelection(route,hero){
 return route==null||(typeof route==="object"&&!Array.isArray(route)&&estadoGuia.compatible&&hero===routeGuide.hero&&route.id===routeGuide.id&&typeof route.branch==="string"&&Object.hasOwn(routeGuide.branches,route.branch)&&
  (route.variant==null||routeGuide.layouts.some(l=>l.id===route.variant&&!l.experimental)));
}
function routeOwned(p){return p.posesiones;}
function ownsRouteCard(p,key){return routeOwned(p).some(({o})=>o.id===routeGuide.items[key].id);}
function automaticRouteBranch(p){
 if(p.capacidad>=8&&ownsRouteCard(p,"pill")&&ownsRouteCard(p,"anem"))return "colchinilla";
 if(p.capacidad>=9&&ownsRouteCard(p,"dagger")&&!ownsRouteCard(p,"delta"))return "daga";
 return p.capacidad>=9?"delta":"core";
}
function routeBranchName(branch){return routeGuide.branches[branch]||"Núcleo inicial";}
function routeHasShiny(p){return routeOwned(p).some(({o})=>["disc","plane"].includes(routeKeys.get(o.id))&&o.ench==="Shiny");}
function routeOptions(p,branch){
 return routeGuide.layouts.filter(l=>l.cap===p.capacidad&&!l.experimental&&(l.branch===branch||l.branch==="core"));
}
function routePlan(p){
 const branch=p.eleccion?.branch&&p.eleccion.branch!=="auto"?p.eleccion.branch:automaticRouteBranch(p);
 const choices=routeOptions(p,branch);
 const plan=choices.find(l=>l.id===p.eleccion?.variant&&(!l.condition||routeHasShiny(p)))||
  choices.find(l=>l.branch===branch&&!l.alternate)||choices.find(l=>!l.alternate)||choices[0];
 return {plan,choices,branch};
}
function desiredRouteTier(key,cap){
 const card=routeCard(key),base=tierNames.indexOf(card.base);
 let desired=base;
 if(["sim","plane"].includes(key))desired=cap>=9?3:cap>=7?2:cap>=5?1:0;
 else if(["gyro","disc","head","glue"].includes(key))desired=cap>=9?2:cap>=5?1:0;
 else if(["delta","dagger","pill","anem","nikola"].includes(key))desired=cap===10?3:cap>=8?2:base;
 const available=tierNames.filter(t=>card.tiers.includes(t));
 return available.find(t=>tierNames.indexOf(t)>=Math.max(base,desired))||available.at(-1);
}
function routeTargets(plan){
 let start=0;
 return plan.order.map(key=>{
  const c=routeCard(key),entry={key,id:c.id,tier:desiredRouteTier(key,plan.cap),start,size:c.size};start+=c.size;return entry;
 });
}
function sortOwned(items){return [...items].sort((a,b)=>tierNames.indexOf(b.o.tier)-tierNames.indexOf(a.o.tier)||Number(b.zone==="board")-Number(a.zone==="board"));}
function targetMatchIndex(pool,target,plan){
 const matches=item=>item.o.id===target.id;
 if(plan.condition==="shiny"&&["disc","plane"].includes(target.key)){
  const enchanted=pool.findIndex(item=>matches(item)&&item.o.ench==="Shiny");if(enchanted>=0)return enchanted;
 }
 return pool.findIndex(matches);
}
function compatibleAlternatives(target){
 return (routeGuide.items[target.key].alts||[]).filter(key=>routeCard(key).size<=target.size);
}
function routeMatches(p,plan,substitute=null){
 const available=sortOwned(routeOwned(p));
 // Reserve exact instances for the entire layout before considering substitutions.
 const matches=routeTargets(plan).map(target=>{
  const index=targetMatchIndex(available,target,plan),owned=index>=0?available.splice(index,1)[0]:null;
  return {...target,owned,alternative:null,alternatives:compatibleAlternatives(target),needsUpgrade:Boolean(owned&&tierNames.indexOf(owned.o.tier)<tierNames.indexOf(target.tier))};
 });
 const missing=matches.filter(t=>!t.owned).sort((a,b)=>routeUrgency(p,a.key)-routeUrgency(p,b.key));
 function assign(target,preferred=null){
  const key=preferred||target.alternatives.find(k=>available.some(({o})=>o.id===routeCard(k).id));
  const index=key?available.findIndex(({o})=>o.id===routeCard(key).id):-1;
  if(index>=0)target.alternative=available.splice(index,1)[0];
 }
 // A preview of a specific purchase can prefer that card, but never steal an exact
 // match or replace a higher-tier copy of the same card.
 if(substitute){
  const target=missing.find(t=>t.key===substitute.target),piece=available.find(v=>v.o.key===substitute.piece);
  const key=routeKeys.get(piece?.o.id);
  if(target?.alternatives.includes(key))assign(target,key);
 }
 for(const target of missing)if(!target.alternative)assign(target);
 return matches;
}
function routeHasWeapon(p){return routeOwned(p).some(({o})=>cards.get(o.id).tags.includes("Weapon"));}
function routeUrgency(p,key){return routeGuide.items[key].rank-(!routeHasWeapon(p)&&routeCard(key).tags.includes("Weapon")?20:0);}
function routePurchaseList(p,plan){
 return routeMatches(p,plan).filter(t=>!t.owned).sort((a,b)=>Number(Boolean(a.alternative))-Number(Boolean(b.alternative))||routeUrgency(p,a.key)-routeUrgency(p,b.key));
}
function routeUpgradeList(p,plan){
 return routeMatches(p,plan).filter(t=>t.needsUpgrade).sort((a,b)=>(routeGuide.items[a.key].upgrade||10)-(routeGuide.items[b.key].upgrade||10));
}
function routeFutureList(p,plan){
 const current=new Set(plan.order);
 const futureKeys=new Set(routeGuide.layouts.filter(l=>l.cap>p.capacidad&&!l.experimental&&!l.alternate).flatMap(l=>l.order));
 return Object.entries(routeGuide.items).filter(([key,item])=>!current.has(key)&&!ownsRouteCard(p,key)&&item.rank<99&&
  (futureKeys.has(key)&&p.capacidad>=item.from||["polish","toolbox","meal"].includes(key)&&p.capacidad>=item.from))
  .sort((a,b)=>a[1].rank-b[1].rank).slice(0,6).map(([key,item])=>({key,...item}));
}
function routeAlternative(p,plan,key){
 const card=routeCard(key);
 if(!card)return null;
 return routePurchaseList(p,plan).find(t=>t.alternatives.includes(key))||null;
}
function routeOfferAdvice(p,plan,offer){
 const key=routeKeys.get(offer.id),item=routeGuide.items[key];
 if(!item)return {score:0,label:"Fuera de la ruta",reason:"No hay una recomendación editorial para esta carta."};
 if(key==="radar")return {score:0,label:"Por verificar",reason:item.why};
 const missing=routePurchaseList(p,plan).find(t=>t.key===key);
 if(missing)return {score:100-routeUrgency(p,key)-(missing.alternative?25:0),label:missing.alternative?"Objetivo con alternativa":"Objetivo pendiente",reason:missing.alternative?`Ya tienes ${cards.get(missing.alternative.o.id).es} como sustituto temporal. ${item.why}`:!routeHasWeapon(p)&&routeCard(key).tags.includes("Weapon")?`Aún no tienes ninguna arma. ${item.why}`:item.why};
 const match=routeMatches(p,plan).find(t=>t.key===key&&t.owned);
 if(match&&tierNames.indexOf(offer.tier)>tierNames.indexOf(match.owned.o.tier))return {score:75-item.rank,label:"Copia de mayor rareza",reason:`Ya tienes ${match.owned.o.tier}; registra esta copia solo si la compras. ${item.why}`};
 const alternative=routeAlternative(p,plan,key);
 if(alternative){
  if(alternative.alternative){
   const current=alternative.alternative.o,better=current.id===offer.id&&tierNames.indexOf(offer.tier)>tierNames.indexOf(current.tier);
   return {score:better?45-item.rank:1,label:better?"Mejora de alternativa":"Ya tienes un sustituto",reason:`Ya tienes ${cards.get(current.id).es} para ${routeCard(alternative.key).es}. ${item.why}`};
  }
  const firstWeapon=!routeHasWeapon(p)&&routeCard(key).tags.includes("Weapon");
  return {score:firstWeapon?108-item.rank/10:60-item.rank,label:firstWeapon?"Alternativa de daño":"Alternativa",reason:`Sustituye temporalmente a ${routeCard(alternative.key).es}. ${item.why}`};
 }
 const completesPair=(key==="pill"&&ownsRouteCard(p,"anem"))||(key==="anem"&&ownsRouteCard(p,"pill"));
 const branchPiece=["delta","dagger"].includes(key)||completesPair;
 if(branchPiece&&p.capacidad>=6&&!ownsRouteCard(p,key))return {score:82-item.rank,label:"Abre una rama",reason:item.why};
 if(!ownsRouteCard(p,key)&&p.capacidad>=item.from)return {score:Math.max(1,40-item.rank),label:"Reserva o situacional",reason:item.why};
 return {score:1,label:ownsRouteCard(p,key)?"Ya tienes una copia":"Para más adelante",reason:item.why};
}
function rankedRouteOffers(p,plan,offers){
 return offers.map((offer,index)=>({offer,index,...routeOfferAdvice(p,plan,offer)})).sort((a,b)=>b.score-a.score||a.index-b.index);
}


function intenciones(p,plan,substitute=null){
 return routeMatches(p,plan,substitute).flatMap(target=>{
  const match=target.owned||target.alternative;
  return match?[{key:match.o.key,start:target.start}]:[];
 });
}
const limiteOfertas=8;
let seleccion=null,ofertas=[];
const consultar=()=>clonar(seleccion);
const consultarOfertas=()=>clonar(ofertas);
function validar({eleccion,hero}){
 if(!validRouteSelection(eleccion,hero))return fallo("ruta_incompatible","Esta ruta no es compatible.");
 return exito({seleccion:eleccion==null?null:congelar({id:eleccion.id,branch:eleccion.branch,...(Object.hasOwn(eleccion,"variant")?{variant:eleccion.variant??null}:{})})});
}
function seleccionar({eleccion,hero}){const r=validar({eleccion,hero});if(!r.ok)return r;seleccion=r.seleccion;return exito({seleccion:consultar()});}
function oferta({accion,id,key,tier,ench}){
 if(accion==="limpiar"){ofertas=[];return exito({ofertas:consultarOfertas()});}
 if(accion==="añadir"){
  const c=cards.get(id);if(c?.tipo!=="Objeto"||ofertas.length>=limiteOfertas)return fallo("oferta_invalida",`La oferta no es válida o ya hay ${limiteOfertas}.`);
  ofertas.push({key:uid(),id,tier:c.base,ench:""});
 }else if(accion==="quitar")ofertas=ofertas.filter(o=>o.key!==key);
 else if(accion==="editar"){
  const o=ofertas.find(v=>v.key===key),c=cards.get(o?.id);if(!o||!c)return fallo("oferta_ausente","La oferta ya no existe.");
  const variante={id:o.id,tier:tier===undefined?o.tier:tier,ench:ench===undefined?o.ench:ench};
  if(!validarVariante(variante))return fallo("variante_invalida","Variante no válida.");
  o.tier=variante.tier;o.ench=variante.ench;
 }else return fallo("accion_desconocida","Acción de oferta no válida.");
 return exito({ofertas:consultarOfertas()});
}
return Object.freeze({limiteOfertas,estadoGuia,guia:()=>routeGuide,consultar,consultarOfertas,seleccionar,oferta,validar,ownsRouteCard,automaticRouteBranch,routeBranchName,routeHasShiny,routePlan,routeTargets,routeMatches,routePurchaseList,routeUpgradeList,routeFutureList,routeAlternative,rankedRouteOffers,intenciones});
}
module.exports={crearRuta};

