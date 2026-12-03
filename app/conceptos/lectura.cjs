"use strict";
const {norm,porPosicion}=require("../comunes/base.cjs");
const duraciones=Object.freeze([10,15,30]),duracionInicial=15;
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

const relationTags={arma:"Weapon",armas:"Weapon",herramienta:"Tool",herramientas:"Tool",comida:"Food",comidas:"Food",dron:"Drone",drones:"Drone",vehiculo:"Vehicle",vehiculos:"Vehicle",propiedad:"Property",propiedades:"Property",amigo:"Friend",amigos:"Friend",reliquia:"Relic",reliquias:"Relic",dinosaurio:"Dinosaur",dinosaurios:"Dinosaur",tecnologico:"Tech",tech:"Tech",pocion:"Potion",pociones:"Potion",reactivo:"Reagent",reactivos:"Reagent",juguete:"Toy",juguetes:"Toy",acuatico:"Aquatic",dragon:"Dragon",dragones:"Dragon"};
function ofTypes(pieces,description,extraTags=new Map()){
 const types=description.split(/ o |, /).map(x=>x.trim());
 const sizes={"item pequeno":1,"item mediano":2,"item grande":3};
 return pieces.filter(o=>types.some(t=>t==="item"||t==="items"||
  (sizes[t]&&cards.get(o.id).size===sizes[t])||(t==="item encantado"&&o.ench)||
  (Object.hasOwn(relationTags,t)&&(cards.get(o.id).tags.includes(relationTags[t])||extraTags.get(o.key)?.has(relationTags[t])))));
}
function tagsPosicionales(p,board){
 const tags=new Map(),relations=[];
 for(const o of board)for(const [type,text] of pieceEffects(o)){
  const rule=norm(text).match(/^los items adyacentes son (reliquias|dinosaurios)$/);
  if(type!=="Passive"||!rule)continue;
  const to=neighbours(p,o);
  if(!to.length)continue;
  const tag=relationTags[rule[1]];
  for(const target of to){
   if(!tags.has(target.key))tags.set(target.key,new Set());
   tags.get(target.key).add(tag);
  }
  relations.push({from:[o],to,kind:"type",label:tag==="Relic"?"Añade tipo Reliquia":"Añade tipo Dinosaurio",text,conditional:false});
 }
 return {tags,relations};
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
const tier=o=>cards.get(o.id).tiers[o.tier];
const metricas=["dano","veneno","quemadura"];
const medida={dano:"Daño",veneno:"Veneno",quemadura:"Quemadura",regeneracion:"Regeneración",municion:"Munición",multilanzamiento:"Multilanzamiento"};
const efectoActivo=/^(?:(dano|veneno|quemadura|regeneracion):|(?:inflige|hace) (\d+) de (dano)|(?:(envenena|quema|regenera)))\s*(\d*)$/;
function cantidadActiva(line){
 const m=line.match(efectoActivo);
 if(!m)return null;
 const stat=m[1]||m[3]||{envenena:"veneno",quema:"quemadura",regenera:"regeneracion"}[m[4]];
 const amount=Number(m[2]||m[5]);
 return amount>0?{stat,amount}:null;
}
function partesDeEfecto(text){return text.split(/\n+|\.\s+/).map(parte=>parte.trim().replace(/\.$/,"")).filter(Boolean);}
function accionesDeCarta(o){
 return pieceEffects(o).flatMap(([type,text])=>{
  if(type!=="Active")return [];
  return partesDeEfecto(text).flatMap(parte=>{
   const line=norm(parte);
   const condicion=line.match(/^si esto es adyacente a un item de (regeneracion|quemadura|veneno), (.+)$/);
   const efecto=cantidadActiva(condicion?.[2]||line);
   return efecto?[{...efecto,requiere:condicion?.[1],texto:parte}]:[];
  });
 });
}
function contribucionesPosicionales(p){
 const board=orderedBoard(p);
 const declared=new Map(board.map(o=>[o.key,accionesDeCarta(o)]));
 const effects=new Map(board.map(o=>[o.key,[]])), relations=[];
 const add=(from,to,kind,stat,amount,text,label= `+${amount} ${medida[stat]}`)=>{
  if(from.length&&to.length)relations.push({from,to,kind,label,text,conditional:false,stat,amount});
 };
 const accepts=(o,stat)=>stat==="municion"?Boolean(tier(o).municion):effects.get(o.key).some(action=>action.stat===stat);
 for(const o of board){
  for(const action of declared.get(o.key)){
   const sources=action.requiere?neighbours(p,o).filter(n=>declared.get(n.key).some(a=>!a.requiere&&a.stat===action.requiere)):[];
   if(!action.requiere||sources.length)effects.get(o.key).push(action);
   add(sources,[o],"adjacent",action.stat,action.amount,action.texto,`Activa ${medida[action.stat]} por adyacencia`);
  }
 }
 for(const source of [...board,...p.skills]){
  for(const [type,text] of pieceEffects(source)){
   if(type!=="Passive")continue;
   const line=norm(text).replace(/\.$/,"");
   // La localización del Globo omite los nombres de sus dos atributos.
   const globe=source.id==="6b49b81d-aac0-4fb6-95f4-5bfc32a19dd3"&&norm(text).match(/^cuando usas una pocion → esto gana (\d+) y (\d+)$/);
   if(globe){
    const from=ofTypes(board.filter(isActive),"pocion");
    if(from.length)relations.push({
     from,to:[source],kind:"growth",stat:"quemadura",amount:Number(globe[1]),
     label:`+${globe[1]} Quemadura y +${globe[2]} Regeneración por Poción`,text,conditional:true
    });
   }
   const multi=line.match(/^esto (?:tiene|gana) \+(\d+) (?:de )?multilanzamiento por cada (.+) adyacente$/);
   if(multi&&declared.has(source.key)){
    const sources=ofTypes(neighbours(p,source),multi[2]);
    add(sources,[source],"multi","multilanzamiento",Number(multi[1])*sources.length,text);
   }
   const global=line.match(/^tus (otros )?items(?: de (veneno|quemadura))? tienen \+(\d+) de (dano|veneno|quemadura|municion maxima)$/);
   if(global){
    const stat=global[4]==="municion maxima"?"municion":global[4];
    const targets=board.filter(o=>(!global[1]||o.key!==source.key)&&accepts(o,stat)&&(!global[2]||accepts(o,global[2])));
    add([source],targets,"bonus",stat,Number(global[3]),text);
   }
   const extremo=line.match(/^tu item de (veneno|quemadura) de (?:mas a )?la (derecha|izquierda) tiene \+(\d+) de (veneno|quemadura)$/);
   if(extremo){
    const [,grupo,lado,amount,stat]=extremo;
    const target=board.filter(o=>accepts(o,grupo)).at(lado==="derecha"?-1:0);
    if(target&&accepts(target,stat))add([source],[target],"bonus",stat,Number(amount),text);
   }
  }
 }
 return {effects,relations};
}
function estimate(p,seconds=duracionInicial){
 if(!duraciones.includes(seconds))throw new RangeError("Duración de simulación no admitida.");
 const {effects,relations}=contribucionesPosicionales(p);
 const totals=Object.fromEntries(metricas.map(stat=>[stat,0]));
 const timing=orderedBoard(p).filter(isActive).map(o=>{
  const base=tier(o),bonuses=relations.filter(r=>r.to.some(target=>target.key===o.key));
  const bonus=(kind,stat)=>bonuses.filter(r=>r.kind===kind&&r.stat===stat).reduce((sum,r)=>sum+r.amount,0);
  const timed=Number.isFinite(base.segundos)&&base.segundos>0;
  let cycles=timed?Math.floor(seconds/base.segundos+Number.EPSILON*seconds):0;
  if(base.municion)cycles=Math.min(cycles,base.municion+bonus("bonus","municion"));
  const extraMulti=pieceEffects(o).filter(([type])=>type==="Enchant").reduce((sum,[,text])=>{
   const match=norm(text).match(/^esto tiene \+(\d+) (?:de )?multilanzamiento$/);
   return sum+(match?Number(match[1]):0);
  },0);
  const multi=(base.multilanzamiento||1)+bonus("multi","multilanzamiento")+extraMulti;
  return {piece:o,cycles,multi,tick:Math.round((base.segundos||0)*1000),bonus};
 });
 const byKey=new Map(timing.map(o=>[o.piece.key,o]));
 const pieces=timing.map(({piece,cycles,multi,tick,bonus})=>{
  const growth=relations.filter(r=>r.kind==="growth"&&r.to[0].key===piece.key);
  const values=Object.fromEntries(metricas.map(stat=>{
   const actions=effects.get(piece.key).filter(a=>a.stat===stat);
   const sum=actions.reduce((total,a)=>total+a.amount+bonus("bonus",stat),0);
   let count=sum*cycles*multi;
   for(const rule of growth.filter(r=>r.stat===stat&&sum>0)){
    for(let cycle=1;cycle<=cycles;cycle++)for(const source of rule.from){
     const trigger=byKey.get(source.key);
     if(!trigger?.tick)continue;
     // Los empates nominales no adelantan la bonificación a este ciclo.
     const previous=Math.min(trigger.cycles,Math.floor((cycle*tick-1)/trigger.tick));
     count+=previous*trigger.multi*rule.amount*multi;
    }
   }
   totals[stat]+=count;
   return [stat,count];
  }));
  return {piece,cycles,multi,values};
 });
 return {seconds,pieces,totals};
}
const burns=o=>accionesDeCarta(o).some(a=>a.stat==="quemadura")||pieceEffects(o).some(([,text])=>/(?:^|, | y )quema \d+/.test(norm(text)));
function flightSources(flights,trigger,listener){
 return flights.flatMap(f=>{
  const targets=f.targets.filter(o=>(!trigger.self||o.key===listener.key)&&(!trigger.weapon||cards.get(o.id).tags.includes("Weapon")));
  return targets.length&&((trigger.starts&&f.starts)||(trigger.stops&&f.stops))?[{...f,targets}]:[];
 });
}
function possibleUsers(p,listener,description,states,flyers,tags){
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
 return ofTypes(pool,description,tags);
}
function boardRelations(p){
 const board=orderedBoard(p),states=temperatureMap(p),{tags,relations:tagRelations}=tagsPosicionales(p,board),{relations}=contribucionesPosicionales(p),flights=[],hasteTargets=[],burners=board.filter(burns);
 relations.push(...tagRelations);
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
    if(timed){const targets=ofTypes(near,timed[2],tags);add([o],targets,timed[1]==="carga"?"charge":"haste",timed[1]==="carga"?"Carga":"Prisa",text);if(timed[1]==="apresura")hasteTargets.push({source:o,targets});}
    const randomHaste=line.match(/^apresura (?:un item|\d+ item\(s\)) \d+(?:[,.]\d+)? segundos?$/);
    if(randomHaste){add([o],board,"haste","Prisa · destino posible",text,true);hasteTargets.push({source:o,targets:board});}
    if(/^apresura un item adyacente \d+(?:[,.]\d+)? (?:s|segundos?)$/.test(line)){
    add([o],near,"haste","Prisa adyacente",text,near.length>1);hasteTargets.push({source:o,targets:near});
   }
   if(/^duplica la quemadura de un item$/.test(line))add([o],burners,"burn","Duplica quemadura",text,true);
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
  const directional=line.match(/^cuando usas el item a la (izquierda|derecha)(?:,| →)/);
  if(directional){
   const users=neighbours(p,listener).filter(o=>isActive(o)&&(directional[1]==="izquierda"?o.start<listener.start:o.start>listener.start));
   add(users,[listener],"use","Al usar al vecino",text,true);
  }
  const use=line.match(/^cuando usas (un |una |otr[oa] )(.+?)(?:,| →)/);
  if(use){
   const users=possibleUsers(p,listener,use[2],states,flyers,tags).filter(o=>!use[1].startsWith("otr")||o.key!==listener.key);
   const charges=/(?:,| →) carga esto /.test(line);
   const knownGrowth=relations.some(r=>r.kind==="growth"&&r.to[0].key===listener.key&&r.text===text);
   if(!knownGrowth)add(users,[listener],charges?"charge":"use",charges?"Carga al usar":"Al usar",text,true);
   if(/apresura el otro item adyacente/.test(line))for(const user of users){
    const target=neighbours(p,listener).filter(o=>o.key!==user.key);
    add([user],target,"haste","Prisa a través del vecino",text,true);
    if(target.length)hasteTargets.push({source:listener,targets:target});
   }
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
return Object.freeze({temperatureMap,boardRelations,grafo,activationGroups,estimate,duraciones,duracionInicial});
}
module.exports={crearLectura};
