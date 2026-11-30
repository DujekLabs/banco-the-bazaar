"use strict";

function orderedBoard(p){return [...p.board].sort((a,b)=>a.start-b.start);}
function neighbours(p,o){return orderedBoard(p).filter(q=>q.key!==o.key&&(q.start+cards.get(q.id).size===o.start||o.start+cards.get(o.id).size===q.start));}
function pieceEffects(o){return cards.get(o.id).tiers[o.tier].efectos;}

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
 match=line.match(new RegExp(`^tus items ${suffix}$`));
 if(match)return {targets:all,starts:match[1]!=="dejan de volar",stops:match[1]!=="comienzan a volar",direct:true};
 if(/^esto (comienza|empieza) a volar$/.test(line))return {targets:[o],starts:true,stops:false,direct:false};
 if(/^un item adyacente (comienza|empieza) a volar$/.test(line))return {targets:near,starts:true,stops:false,direct:false};
 if(/^un item (comienza|empieza) a volar$/.test(line))return {targets:all,starts:true,stops:false,direct:false};
 if(/^esto y un item adyacente comienzan a volar$/.test(line))return {targets:[o,...near],starts:true,stops:false,direct:false};
 if(/^\d+ item\(s\) dejan de volar$/.test(line))return {targets:all,starts:false,stops:true,direct:false};
 return null;
}
function flightTrigger(text){
 const line=norm(text);
 const self=line.match(/^cuando esto (empieza a volar|comienza a volar|deja de volar),/);
 if(self)return {self:true,starts:self[1]!=="deja de volar",stops:self[1]==="deja de volar"};
 if(/^cuando tus items (empiezan|comienzan) a volar,/.test(line))return {self:false,starts:true,stops:false};
 if(/^cuando uno de tus items comienza o deja de volar,/.test(line))return {self:false,starts:true,stops:true};
 return null;
}
function possibleUsers(p,listener,description,states){
 let pool=orderedBoard(p).filter(o=>pieceEffects(o).some(([type])=>type==="Active"));
 if(description.endsWith(" adyacente")){
  const near=new Set(neighbours(p,listener).map(o=>o.key));
  pool=pool.filter(o=>near.has(o.key));description=description.slice(0,-10).trim();
 }
 const temperature=description.match(/ (enfriad[oa]|calentad[oa])$/);
 if(temperature){
  const state=temperature[1].startsWith("enfriad")?"frío":"calor";
  pool=pool.filter(o=>states.get(o.key).has(state));description=description.slice(0,temperature.index);
 }
 return ofTypes(pool,description);
}
function boardRelations(p){
 const board=orderedBoard(p),states=temperatureMap(p),relations=[],flights=[];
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
   if(type==="Active"){
    const fly=flightAction(p,o,text);
    if(fly){flights.push({...fly,source:o});if(fly.direct)add([o],fly.targets,"flight","Vuelo",text);}
    const timed=line.match(/^(carga|apresura) (?:los |las |la )?(.+?) adyacentes? \d+(?:[,.]\d+)? segundos?$/);
    if(timed)add([o],ofTypes(near,timed[2]),timed[1]==="carga"?"charge":"haste",timed[1]==="carga"?"Carga":"Prisa",text);
   }
   const multi=line.match(/^esto (?:tiene|gana) \+(\d+) de multilanzamiento por cada (.+) adyacente$/);
   if(type==="Passive"&&multi){
    const sources=ofTypes(near,multi[2]);add(sources,[o],"multi",`+${Number(multi[1])*sources.length} Multilanzamiento`,text);
   }
  }
 }
 for(const listener of [...board,...p.skills])for(const [type,text] of pieceEffects(listener)){
  if(type!=="Passive")continue;
  const trigger=flightTrigger(text);
  if(trigger){
   const sources=flights.filter(f=>f.targets.length&&((trigger.starts&&f.starts)||(trigger.stops&&f.stops))&&(!trigger.self||f.targets.some(o=>o.key===listener.key))).map(f=>f.source);
   const unique=[...new Map(sources.map(o=>[o.key,o])).values()];
   add(unique,[listener],"flight","Reacción al vuelo",text,true);
  }
  const use=norm(text).match(/^cuando usas (?:un |una )(.+?),/);
  if(use)add(possibleUsers(p,listener,use[1],states),[listener],"use","Al usar",text,true);
 }
 return relations;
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
function readingChip(o,editable){
 const c=cards.get(o.id),zone=c.tipo==="Habilidad"?"skills":"board";
 return `<button class="reading-chip ${norm(o.tier)}" data-piece="${esc(o.key)}" data-zone="${zone}" ${editable?`data-locate="${esc(o.key)}" data-location="${zone}"`:""} aria-label="${esc(c.es)}, ${esc(o.tier)}">${art(c)}<span>${esc(c.es)}</span></button>`;
}
function relationHtml(relation,editable){
 const chips=os=>os.map(o=>readingChip(o,editable)).join("");
 return `<li class="relation-row relation-${relation.kind}"><div class="relation-pieces">${chips(relation.from)}</div><div class="relation-arrow"><span>${esc(relation.label)}</span>${icon("arrow")}</div><div class="relation-pieces">${chips(relation.to)}</div><p>${relation.conditional?"Posible desencadenante · ":""}${effectText(relation.text)}</p></li>`;
}
function readingPanel(p,editable){
 const relations=boardRelations(p),order=activationGroups(p),chips=os=>os.map(o=>readingChip(o,editable)).join("");
 if(!p.board.length)return '<h2>Sinergias de la mesa</h2><p class="quiet">Añade objetos a la mesa para consultar sus relaciones y tiempos base.</p>';
 return `<h2>Mapa de sinergias</h2><p class="reading-help">${relations.length} ${relations.length===1?"relación reconocida":"relaciones reconocidas"}. Las flechas indican qué piezas influyen en otras; el texto explica el efecto. No incluye todas las mecánicas ni los encantamientos.</p>
 ${relations.length?`<ul class="relations-list">${relations.map(r=>relationHtml(r,editable)).join("")}</ul>`:'<p class="quiet">No se han identificado relaciones con las reglas actuales. Consulta los efectos de las cartas.</p>'}
 <div class="activation-reading"><h3>Orden base de activación</h3><p class="reading-help">Tiempos sin modificadores. No es el orden real del combate: la prisa, la carga, las activaciones por evento y el rival pueden cambiarlo.</p>
 ${order.groups.length?`<ol class="activation-grid">${order.groups.map(({seconds,pieces})=>`<li><strong>${seconds.toLocaleString("es-ES",{maximumFractionDigits:3})} s</strong>${pieces.length>1?'<small>Empate nominal</small>':""}<div class="relation-pieces">${chips(pieces)}</div></li>`).join("")}</ol>`:'<p class="quiet">No hay objetos con un tiempo base conocido.</p>'}
 ${order.withoutTime.length?`<h4>Sin tiempo base</h4><div class="relation-pieces">${chips(order.withoutTime)}</div>`:""}</div>`;
}
