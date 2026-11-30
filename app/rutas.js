"use strict";

const routeKeys=new Map(Object.entries(routeGuide.items).map(([key,item])=>[item.id,key]));
const routeCard=key=>cards.get(routeGuide.items[key]?.id);
function validRouteSelection(route,hero){
 return route==null||(hero===routeGuide.hero&&route.id===routeGuide.id&&Object.hasOwn(routeGuide.branches,route.branch)&&
  (route.variant==null||routeGuide.layouts.some(l=>l.id===route.variant&&!l.experimental)));
}
function routeOwned(p){return [...p.board.map(o=>({o,zone:"board"})),...p.stash.map(o=>({o,zone:"stash"}))];}
function ownsRouteCard(p,key){return routeOwned(p).some(({o})=>o.id===routeGuide.items[key].id);}
function automaticRouteBranch(p){
 if(p.capacity>=8&&ownsRouteCard(p,"pill")&&ownsRouteCard(p,"anem"))return "colchinilla";
 if(p.capacity>=9&&ownsRouteCard(p,"dagger")&&!ownsRouteCard(p,"delta"))return "daga";
 return p.capacity>=9?"delta":"core";
}
function routeBranchName(branch){return routeGuide.branches[branch]||"Núcleo inicial";}
function routeHasShiny(p){return routeOwned(p).some(({o})=>["disc","plane"].includes(routeKeys.get(o.id))&&o.ench==="Shiny");}
function routeOptions(p,branch){
 return routeGuide.layouts.filter(l=>l.cap===p.capacity&&!l.experimental&&(l.branch===branch||l.branch==="core"));
}
function routePlan(p){
 const branch=p.route?.branch&&p.route.branch!=="auto"?p.route.branch:automaticRouteBranch(p);
 const choices=routeOptions(p,branch);
 const plan=choices.find(l=>l.id===p.route?.variant&&(!l.condition||routeHasShiny(p)))||
  choices.find(l=>l.branch===branch&&!l.alternate)||choices.find(l=>!l.alternate)||choices[0];
 return {plan,choices,branch};
}
function desiredRouteTier(key,cap){
 const card=routeCard(key),base=tierNames.indexOf(card.base);
 let desired=base;
 if(["sim","plane"].includes(key))desired=cap>=9?3:cap>=7?2:cap>=5?1:0;
 else if(["gyro","disc","head","glue"].includes(key))desired=cap>=9?2:cap>=5?1:0;
 else if(["delta","dagger","pill","anem","nikola"].includes(key))desired=cap===10?3:cap>=8?2:base;
 const available=tierNames.filter(t=>Object.hasOwn(card.tiers,t));
 return available.find(t=>tierNames.indexOf(t)>=Math.max(base,desired))||available.at(-1);
}
function routeTargets(plan){
 let start=0;
 return plan.order.map(key=>{
  const c=routeCard(key),entry={key,id:c.id,tier:desiredRouteTier(key,plan.cap),start,size:c.size};start+=c.size;return entry;
 });
}
function sortOwned(items){return [...items].sort((a,b)=>tierNames.indexOf(b.o.tier)-tierNames.indexOf(a.o.tier)||Number(b.zone==="board")-Number(a.zone==="board"));}
function targetMatchIndex(pool,target,plan,usedKeys=new Set()){
 const matches=item=>!usedKeys.has(item.o.key)&&item.o.id===target.id;
 if(plan.condition==="shiny"&&["disc","plane"].includes(target.key)){
  const enchanted=pool.findIndex(item=>matches(item)&&item.o.ench==="Shiny");if(enchanted>=0)return enchanted;
 }
 return pool.findIndex(matches);
}
function routeMatches(p,plan){
 const available=sortOwned(routeOwned(p));
 return routeTargets(plan).map(target=>{
  const index=targetMatchIndex(available,target,plan),owned=index>=0?available.splice(index,1)[0]:null;
  return {...target,owned,needsUpgrade:Boolean(owned&&tierNames.indexOf(owned.o.tier)<tierNames.indexOf(target.tier))};
 });
}
function routeHasWeapon(p){return routeOwned(p).some(({o})=>cards.get(o.id).tags.includes("Weapon"));}
function routeUrgency(p,key){return routeGuide.items[key].rank-(!routeHasWeapon(p)&&routeCard(key).tags.includes("Weapon")?20:0);}
function routePurchaseList(p,plan){
 return routeMatches(p,plan).filter(t=>!t.owned).sort((a,b)=>routeUrgency(p,a.key)-routeUrgency(p,b.key));
}
function routeUpgradeList(p,plan){
 return routeMatches(p,plan).filter(t=>t.needsUpgrade).sort((a,b)=>(routeGuide.items[a.key].upgrade||10)-(routeGuide.items[b.key].upgrade||10));
}
function routeFutureList(p,plan){
 const current=new Set(plan.order);
 const futureKeys=new Set(routeGuide.layouts.filter(l=>l.cap>p.capacity&&!l.experimental&&!l.alternate).flatMap(l=>l.order));
 return Object.entries(routeGuide.items).filter(([key,item])=>!current.has(key)&&!ownsRouteCard(p,key)&&item.rank<99&&
  (futureKeys.has(key)&&p.capacity>=item.from||["polish","toolbox","meal"].includes(key)&&p.capacity>=item.from))
  .sort((a,b)=>a[1].rank-b[1].rank).slice(0,6).map(([key,item])=>({key,...item}));
}
function routeAlternative(p,plan,key){
 const card=routeCard(key);
 if(!card)return null;
 return routePurchaseList(p,plan).find(t=>routeGuide.items[t.key].alts?.includes(key)&&card.size<=t.size)||null;
}
function routeOfferAdvice(p,plan,offer){
 const key=routeKeys.get(offer.id),item=routeGuide.items[key];
 if(!item)return {score:0,label:"Fuera de la ruta",reason:"No hay una recomendación editorial para esta carta."};
 if(key==="radar")return {score:0,label:"Por verificar",reason:item.why};
 const missing=routePurchaseList(p,plan).find(t=>t.key===key);
 if(missing)return {score:100-routeUrgency(p,key),label:"Objetivo pendiente",reason:!routeHasWeapon(p)&&routeCard(key).tags.includes("Weapon")?`Aún no tienes ninguna arma. ${item.why}`:item.why};
 const match=routeMatches(p,plan).find(t=>t.key===key&&t.owned);
 if(match&&tierNames.indexOf(offer.tier)>tierNames.indexOf(match.owned.o.tier))return {score:75-item.rank,label:"Copia de mayor rareza",reason:`Ya tienes ${match.owned.o.tier}; registra esta copia solo si la compras. ${item.why}`};
 const alternative=routeAlternative(p,plan,key);
 if(alternative){const firstWeapon=!routeHasWeapon(p)&&routeCard(key).tags.includes("Weapon");return {score:firstWeapon?108-item.rank/10:60-item.rank,label:firstWeapon?"Alternativa de daño":"Alternativa",reason:`Sustituye temporalmente a ${routeCard(alternative.key).es}. ${item.why}`};}
 const completesPair=(key==="pill"&&ownsRouteCard(p,"anem"))||(key==="anem"&&ownsRouteCard(p,"pill"));
 const branchPiece=["delta","dagger"].includes(key)||completesPair;
 if(branchPiece&&p.capacity>=6&&!ownsRouteCard(p,key))return {score:82-item.rank,label:"Abre una rama",reason:item.why};
 if(!ownsRouteCard(p,key)&&p.capacity>=item.from)return {score:Math.max(1,40-item.rank),label:"Reserva o situacional",reason:item.why};
 return {score:1,label:ownsRouteCard(p,key)?"Ya tienes una copia":"Para más adelante",reason:item.why};
}
function rankedRouteOffers(p,plan,offers){
 return offers.map((offer,index)=>({offer,index,...routeOfferAdvice(p,plan,offer)})).sort((a,b)=>b.score-a.score||a.index-b.index);
}

function routeArrangement(p,plan,substitute=null){
 const next={...structuredClone(p),board:[],stash:[]},pool=sortOwned(routeOwned(p));
 const usedKeys=new Set();
 function place(item,start){if(!item||!fits(next,item.o,start))return false;next.board.push({...item.o,start});usedKeys.add(item.o.key);return true;}
 for(const target of routeTargets(plan)){
  const exact=pool[targetMatchIndex(pool,target,plan,usedKeys)];
  const alternate=substitute?.target===target.key?pool.find(item=>item.o.key===substitute.piece&&!usedKeys.has(item.o.key)):null;
  place(exact||alternate,target.start);
 }
 // Preserve existing non-target pieces whenever they still fit; never invent or sell one.
 for(const o of orderedBoard(p))if(!usedKeys.has(o.key)){
  const pos=fits(next,o,o.start)?o.start:freePos(next,o);
  if(pos>=0)place({o},pos);
 }
 next.board=orderedBoard(next);
 next.stash=[...p.stash,...p.board].filter(o=>!usedKeys.has(o.key)).map(({start,...o})=>o);
 if(!validateRun(next))throw Error("La propuesta no es una partida válida");
 return next;
}
function projectRoutePurchase(p,offer){
 const card=cards.get(offer.id);
 if(!card||card.tipo!=="Objeto"||!Object.hasOwn(card.tiers,offer.tier)||!(offer.ench===""||Object.hasOwn(card.ench,offer.ench)))throw Error("Oferta no válida");
 const acquired=piece(card,offer.tier,offer.ench),withPurchase={...structuredClone(p),stash:[...p.stash.map(o=>({...o})),acquired]};
 const {plan}=routePlan(withPurchase),key=routeKeys.get(card.id);
 const alternative=routeAlternative(p,plan,key);
 const wanted=plan.order.includes(key);
 const next=wanted||alternative?routeArrangement(withPurchase,plan,alternative?{target:alternative.key,piece:acquired.key}:null):withPurchase;
 if(!validateRun(next))throw Error("La propuesta no es una partida válida");
 return {acquired,next,stashOnly:withPurchase,plan};
}
function routeChanges(before,after){
 const was=new Set(before.board.map(o=>o.key)),now=new Set(after.board.map(o=>o.key));
 return {toBoard:after.board.filter(o=>!was.has(o.key)),toStash:after.stash.filter(o=>was.has(o.key)&&!now.has(o.key))};
}
