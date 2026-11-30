"use strict";
const {norm,porPosicion}=require("../comunes/base.cjs");
function crearLectura({fichas}){
const cards=new Map(fichas.map(c=>[c.id,c]));
const orderedBoard=p=>porPosicion(p.board);
function neighbours(p,o){return orderedBoard(p).filter(q=>q.key!==o.key&&(q.start+cards.get(q.id).size===o.start||o.start+cards.get(o.id).size===q.start));}
function pieceEffects(o){const c=cards.get(o.id);return [...c.tiers[o.tier].efectos,...(c.ench?.[o.ench]?.[o.tier]||[]).map(text=>["Enchant",text])];}

function temperatureRules(o){
 return pieceEffects(o).flatMap(([type,text])=>{
  const line=norm(text),match=line.match(/(?:^|: | y )los items adyacentes estan (enfriados|calentados)$/);
  if(type!=="Passive"||!match)return [];
  return [{state:match[1]==="enfriados"?"frío":"calor",requiresCold:line.startsWith("enfriado:"),text}];
 });
}
function temperatureMap(p){
 const states=new Map(p.board.map(o=>[o.key,new Set()]));
 if(p.hero!=="Jules")return states;
 for(const o of p.board)for(let i=o.start;i<o.start+cards.get(o.id).size;i++){
  const value=p.sockets[i];if(value==="frío"||value==="calor")states.get(o.key).add(value);
 }
 let changed=true;
 while(changed){
  changed=false;
  for(const o of p.board)for(const rule of temperatureRules(o)){
   if(rule.requiresCold&&!states.get(o.key).has("frío"))continue;
   for(const n of neighbours(p,o))if(!states.get(n.key).has(rule.state)){
    states.get(n.key).add(rule.state);changed=true;
   }
  }
 }
 return states;
}

const relationTags={arma:"Weapon",armas:"Weapon",herramienta:"Tool",herramientas:"Tool",comida:"Food",comidas:"Food",dron:"Drone",drones:"Drone",vehiculo:"Vehicle",vehiculos:"Vehicle",propiedad:"Property",propiedades:"Property",amigo:"Friend",amigos:"Friend",reliquia:"Relic",reliquias:"Relic",juguete:"Toy",juguetes:"Toy",acuatico:"Aquatic",dragon:"Dragon",dragones:"Dragon"};
function ofTypes(pieces,description){
 const types=description.split(/ o |, /).map(x=>x.trim());
 if(types.some(t=>t==="item"||t==="items"))return pieces;
 if(types.some(t=>!relationTags[t]))return [];
 return pieces.filter(o=>types.some(t=>cards.get(o.id).tags.includes(relationTags[t])));
}
function flightAction(p,o,text){
 const line=norm(text),all=orderedBoard(p),near=neighbours(p,o);
 const suffix="(comienzan a volar|comienzan o dejan de volar|dejan de volar)";
 let match=line.match(new RegExp(`^los items(?: (pequenos|medianos|grandes))? adyacentes ${suffix}$`));
 if(match){
  const size={pequenos:1,medianos:2,grandes:3}[match[1]];
  return {targets:near.filter(n=>!size||cards.get(n.id).size===size),starts:match[2]!=="dejan de volar",stops:match[2]!=="comienzan a volar",direct:true};
 }
 match=line.match(new RegExp(`^tus (otros )?items ${suffix}$`));
 if(match)return {targets:match[1]?all.filter(n=>n.key!==o.key):all,starts:match[2]!=="dejan de volar",stops:match[2]!=="comienzan a volar",direct:true};
 if(/^esto (comienza|empieza) a volar$/.test(line))return {targets:[o],starts:true,stops:false,direct:false,self:true};
 if(/^esto (comienza|empieza) o deja de volar$/.test(line))return {targets:[o],starts:true,stops:true,direct:false,self:true};
 if(/^esto deja de volar$/.test(line))return {targets:[o],starts:false,stops:true,direct:false,self:true};
 if(/^un item adyacente (comienza|empieza) a volar$/.test(line))return {targets:near,starts:true,stops:false,direct:false};
 if(/^un item (comienza|empieza) a volar$/.test(line))return {targets:all,starts:true,stops:false,direct:false};
 if(/^esto y un item adyacente comienzan a volar$/.test(line))return {targets:[o,...near],starts:true,stops:false,direct:false};
 if(/^(?:\d+ item\(s\) dejan|\d+ de tus items deja[n]?) de volar$/.test(line))return {targets:all,starts:false,stops:true,direct:false};
 return null;
}
function flightTrigger(text){
 const line=norm(text),m=line.match(/^cuando (esto|tus items|uno de tus items|una de tus armas) (empieza(?:n)? a volar|comienza(?:n)? a volar|empieza(?:n)? o deja(?:n)? de volar|comienza(?:n)? o deja(?:n)? de volar|deja(?:n)? de volar),/);
 if(!m)return null;
 return {self:m[1]==="esto",weapon:m[1]==="una de tus armas",starts:!m[2].startsWith("deja"),stops:m[2].includes("deja")};
}
const distinct=items=>[...new Map(items.map(o=>[o.key,o])).values()];
const isActive=o=>pieceEffects(o).some(([type])=>type==="Active");
const burns=o=>pieceEffects(o).some(([,text])=>/(?:^|, | y )quema \d+/.test(norm(text)));
function flightSources(flights,trigger,listener){
 return flights.flatMap(f=>{
  const targets=f.targets.filter(o=>(!trigger.self||o.key===listener.key)&&(!trigger.weapon||cards.get(o.id).tags.includes("Weapon")));
  return targets.length&&((trigger.starts&&f.starts)||(trigger.stops&&f.stops))?[{...f,targets}]:[];
 });
}
function possibleUsers(p,listener,description,states,flyers=[]){
 let pool=orderedBoard(p).filter(isActive);
 if(description.endsWith(" adyacente")){
  const near=new Set(neighbours(p,listener).map(o=>o.key));
  pool=pool.filter(o=>near.has(o.key));description=description.slice(0,-10).trim();
 }
 if(description.endsWith(" volador")){const possible=new Set(flyers.map(o=>o.key));pool=pool.filter(o=>possible.has(o.key));description=description.slice(0,-8).trim();}
 const temperature=description.match(/ (enfriad[oa]|calentad[oa])$/);
 if(temperature){
  const state=temperature[1].startsWith("enfriad")?"frío":"calor";
  pool=pool.filter(o=>states.get(o.key).has(state));description=description.slice(0,temperature.index);
 }
 return ofTypes(pool,description);
}
function boardRelations(p){
 const board=orderedBoard(p),states=temperatureMap(p),relations=[],flights=[],hasteTargets=[],burners=board.filter(burns);
 const add=(from,to,kind,label,text,conditional=false)=>{
  if(from.length&&to.length)relations.push({from,to,kind,label,text,conditional});
 };
 for(const o of board){
  const near=neighbours(p,o);
  if(p.hero==="Jules")for(const rule of temperatureRules(o)){
   if(!rule.requiresCold||states.get(o.key).has("frío"))add([o],near,rule.state==="frío"?"cold":"heat",rule.state==="frío"?"Enfriado":"Calentado",rule.text);
  }
  for(const [type,text] of pieceEffects(o)){
   const line=norm(text);
   if(type==="Passive"&&/^al inicio de cada combate, esto (empieza|comienza) a volar$/.test(line))flights.push({source:o,targets:[o],starts:true,stops:false,direct:false,self:true,text});
   if(type==="Active"){
    const fly=flightAction(p,o,text);
    if(fly){flights.push({...fly,source:o,text});if(fly.direct)add([o],fly.targets,"flight",fly.starts&&fly.stops?"Despegue / aterrizaje":fly.starts?"Despegue":"Aterrizaje",text);}
    const timed=line.match(/^(carga|apresura) (?:los |las |la )?(.+?) adyacentes? \d+(?:[,.]\d+)? segundos?$/);
    if(timed){const targets=ofTypes(near,timed[2]);add([o],targets,timed[1]==="carga"?"charge":"haste",timed[1]==="carga"?"Carga":"Prisa",text);if(timed[1]==="apresura")hasteTargets.push({source:o,targets});}
    const randomHaste=line.match(/^apresura (?:un item|\d+ item\(s\)) \d+(?:[,.]\d+)? segundos?$/);
    if(randomHaste){add([o],board,"haste","Prisa · destino posible",text,true);hasteTargets.push({source:o,targets:board});}
    if(/^duplica la quemadura de un item$/.test(line))add([o],burners,"burn","Duplica quemadura",text,true);
   }
   const multi=line.match(/^esto (?:tiene|gana) \+(\d+) de multilanzamiento por cada (.+) adyacente$/);
   if(type==="Passive"&&multi){
    const sources=ofTypes(near,multi[2]);add(sources,[o],"multi",`+${Number(multi[1])*sources.length} Multilanzamiento`,text);
   }
  }
 }
 const flyers=distinct(flights.filter(f=>f.starts).flatMap(f=>f.targets));
 const listeners=[...board,...p.skills];
 for(const listener of listeners)for(const [type,text] of pieceEffects(listener)){
  const line=norm(text);
  if(/^envenena igual a la quemadura de este item$/.test(line))add([listener],[listener],"poison","Veneno según quemadura",text,true);
  if(type==="Active"){
   const buff=line.match(/^tus (items|armas)( voladoras)? ganan (\d+) de (dano|quemadura|veneno|escudo)$/);
   if(buff){const targets=ofTypes(buff[2]?flyers:board,buff[1]);add([listener],targets,buff[4]==="quemadura"?"burn":"scale",`+${buff[3]} ${buff[4]==="dano"?"daño":buff[4]}`,text,Boolean(buff[2]));}
   continue;
  }
  if(type!=="Passive")continue;
  const trigger=flightTrigger(text);
  if(trigger){
   const sources=flightSources(flights,trigger,listener),targets=distinct(sources.flatMap(f=>f.targets));
   add(distinct(sources.map(f=>f.source)),[listener],"flight","Reacción al vuelo",text,true);
   if(/, apresural[oa]s? \d+/.test(line)){add([listener],targets,"haste","Prisa al cambiar vuelo",text,true);hasteTargets.push({source:listener,targets});}
   if(trigger.weapon&&/, gana \d+ de dano$/.test(line))add([listener],targets,"scale","Daño al despegar",text,true);
  }
  const use=line.match(/^cuando usas (?:un |una )(.+?),/);
  if(use){
   const users=possibleUsers(p,listener,use[1],states,flyers);
   add(users,[listener],"use","Al usar",text,true);
   if(/, tus items ganan \d+ de quemadura$/.test(line)&&users.length)add([listener],board,"burn","Quemadura al usar",text,true);
  }
  if(/^cuando quemas o usas un item volador, carga esto \d+ segundos?$/.test(line))add(distinct([...burners,...flyers.filter(isActive)]),[listener],"charge","Carga por quemadura o vuelo",text,true);
  if(/^la primera vez que bajes de la mitad de salud, el enfriamiento de tus items de quemadura se reduce a la mitad$/.test(line))add([listener],burners,"charge","Reduce enfriamiento con salud baja",text,true);
 }
 // Possible flight destinations are distinct from observed/positional relations.
 for(const flight of flights)if(!flight.direct&&!flight.self)add([flight.source],flight.targets,"flight-target","Destino de vuelo posible",flight.text,true);
 for(const listener of listeners)for(const [type,text] of pieceEffects(listener)){
  const line=norm(text);
  if(type!=="Passive")continue;
  if(/^cuando apresuras un item de quemadura, gana \d+ de quemadura$/.test(line)){
   const possible=burners.filter(o=>hasteTargets.some(h=>h.targets.some(t=>t.key===o.key)));
   add(distinct(hasteTargets.filter(h=>h.targets.some(t=>possible.some(o=>o.key===t.key))).map(h=>h.source)),[listener],"haste","Reacción a prisa",text,true);
   add([listener],possible,"burn","Quemadura al apresurar",text,true);
  }
  if(/^cuando apresuras esto, gana \d+ de escudo$/.test(line))add(distinct(hasteTargets.filter(h=>h.targets.some(t=>t.key===listener.key)).map(h=>h.source)),[listener],"shield","Escudo con prisa",text,true);
 }
 return relations;
}

function grafo(p){
 const nodes=[...orderedBoard(p),...p.skills],relations=boardRelations(p);
 const edges=relations.flatMap((relation,index)=>relation.from.flatMap(from=>relation.to.map(to=>({from:from.key,to:to.key,kind:relation.kind,label:relation.label,text:relation.text,conditional:relation.conditional,relation:index+1}))));
 return {nodes,relations,edges};
}
function activationGroups(p){
 const times=new Map(),withoutTime=[];
 for(const o of orderedBoard(p)){
  const seconds=cards.get(o.id).tiers[o.tier].segundos;
  if(!Number.isFinite(seconds)||seconds<=0||!pieceEffects(o).some(([type])=>type==="Active")){withoutTime.push(o);continue;}
  if(!times.has(seconds))times.set(seconds,[]);
  times.get(seconds).push(o);
 }
 return {groups:[...times].sort(([a],[b])=>a-b).map(([seconds,pieces])=>({seconds,pieces})),withoutTime};
}
return Object.freeze({temperatureMap,boardRelations,grafo,activationGroups});
}
module.exports={crearLectura};
