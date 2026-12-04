"use strict";
const {norm,porPosicion}=require("../comunes/base.cjs");
const duraciones=Object.freeze([10,15,30]),duracionInicial=15,baseMultilanzamiento=1;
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
 return pieces.filter(o=>types.some(t=>{
  if(t==="item"||t==="items")return true;
  if(sizes[t])return cards.get(o.id).size===sizes[t];
  if(t==="item encantado")return Boolean(o.ench);
  const known=t.replace(/^items? /,"");
  if(!Object.hasOwn(relationTags,known))return false;
  const tag=relationTags[known];
  return cards.get(o.id).tags.includes(tag)||extraTags.get(o.key)?.has(tag);
 }));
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
 const line=norm(text),m=line.match(/^cuando (esto|tus items|uno de tus items|una de tus armas) (empieza(?:n)? a volar|comienza(?:n)? a volar|empieza(?:n)? o deja(?:n)? de volar|comienza(?:n)? o deja(?:n)? de volar|deja(?:n)? de volar)(?:,| →)/);
 if(!m)return null;
 return {self:m[1]==="esto",weapon:m[1]==="una de tus armas",starts:!m[2].startsWith("deja"),stops:m[2].includes("deja")};
}
const distinct=items=>[...new Map(items.map(o=>[o.key,o])).values()];
const isActive=o=>pieceEffects(o).some(([type])=>type==="Active");
const tier=o=>cards.get(o.id).tiers[o.tier];
const metricas=["dano","veneno","quemadura"];
const medida={dano:"Daño",curacion:"Curación",escudo:"Escudo",veneno:"Veneno",quemadura:"Quemadura",regeneracion:"Regeneración",municion:"Munición",multilanzamiento:"Multilanzamiento"};
const efectoPorVerbo={cura:"curacion",escuda:"escudo",envenena:"veneno",quema:"quemadura",regenera:"regeneracion"};
function cantidadActiva(line){
 const cifra=line.match(/^(dano|curacion|escudo|veneno|quemadura|regeneracion):\s*(\d+)$/);
 const verbo=line.match(/^(cura|escuda|envenena|quema|regenera) (\d+)$/);
 if(cifra||verbo)return {stat:cifra?.[1]||efectoPorVerbo[verbo[1]],amount:Number((cifra||verbo)[2])};
 const dano=line.match(/^(?:inflige|hace) (\d+) de dano$/);
  if(dano)return {stat:"dano",amount:Number(dano[1])};
 const salud=line.match(/^reduce la salud maxima de un enemigo en (\d+)%$/);
 return salud?{stat:"saludmaxima",amount:Number(salud[1])}:null;
}
function partesDeEfecto(text){return text.split(/\n+|\.\s+/).map(parte=>parte.trim().replace(/\.$/,"")).filter(Boolean);}
function accionesDeCarta(o){
 return pieceEffects(o).flatMap(([type,text])=>{
  if(type!=="Active"&&!(type==="Enchant"&&isActive(o)))return [];
  return partesDeEfecto(text).flatMap(parte=>{
   const line=norm(parte);
   const condicion=line.match(/^si esto es adyacente a un item de (regeneracion|quemadura|veneno|curacion|escudo), (.+)$/);
   const efecto=cantidadActiva(condicion?.[2]||line);
   return efecto?.amount>0?[{...efecto,requiere:condicion?.[1],texto:parte}]:[];
  });
 });
}
function encantoCritico(piece){return cards.get(piece.id).criticoEncantos?.[piece.ench];}
function puedeCriticar(piece){
 const datos=tier(piece);
 return datos.segundos>0&&Boolean(datos.accion_critica||encantoCritico(piece)?.accion_critica);
}
function aplicarCritico(p,board,tags,add){
 let temperaturas;
 function pasaFiltro(piece,filtro){
  if(filtro.tipo==="critico")return puedeCriticar(piece);
  if(filtro.tipo==="temperatura"){
   temperaturas??=temperatureMap(p);
   return temperaturas.get(piece.key)?.has(filtro.valor)===filtro.presente;
  }
  if(filtro.tipo!=="etiquetas")return false;
  const propias=cards.get(piece.id).tags;
  const coincide=tag=>propias.includes(tag)||tags.get(piece.key)?.has(tag);
  if(filtro.operador==="All")return filtro.valores.every(coincide);
  if(filtro.operador==="None")return !filtro.valores.some(coincide);
  return filtro.valores.some(coincide);
 }
 function candidatos(source,destino){
  let grupo;
  if(destino.zona==="tablero")grupo=board.filter(o=>!destino.excluir||o.key!==source.key);
  else if(destino.zona==="propio")grupo=Number.isInteger(source.start)?[source]:[];
  else if(Number.isInteger(source.start)){
   grupo=neighbours(p,source);
   if(destino.zona==="izquierda")grupo=grupo.filter(o=>o.start<source.start);
   if(destino.zona==="derecha")grupo=grupo.filter(o=>o.start>source.start);
  }else grupo=[];
  const coincidencias=grupo.filter(o=>destino.filtros.every(filtro=>pasaFiltro(o,filtro)));
  if(destino.extremo)return destino.extremo==="primero"?coincidencias.slice(0,1):coincidencias.slice(-1);
  return coincidencias;
 }
 for(const source of [...board,...p.skills]){
  const base=tier(source),c=cards.get(source.id),encanto=encantoCritico(source);
  const origenes=[
   {reglas:base.reglas_critico||[],textos:base.efectos.map(([,text])=>text)},
   {reglas:encanto?.reglas_critico?.[source.tier]||[],textos:c.ench?.[source.ench]?.[source.tier]||[]}
  ];
  for(const {reglas,textos} of origenes)for(const regla of reglas){
   const contados=regla.por?candidatos(source,regla.por):[];
   const amount=regla.valor*(regla.por?contados.length:1);
   const to=candidatos(source,regla.destino).filter(puedeCriticar);
   const text=textos[regla.linea]||"Modifica el crítico de los objetos elegibles.";
   if(!amount||!to.length)continue;
   add([source],to,"bonus","critico",amount,text,`${amount>0?"+":""}${amount} p. p. de crítico`);
   add(contados,[source],"condition","critico",0,text,"Cuenta para el crítico");
  }
 }
}
function contribucionesPosicionales(p){
 const board=orderedBoard(p),positional=tagsPosicionales(p,board);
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
    const sources=ofTypes(neighbours(p,source),multi[2],positional.tags);
    add(sources,[source],"multi","multilanzamiento",Number(multi[1])*sources.length,text);
   }
   const composicion=line.match(/^esto (?:tiene|gana) \+(\d+) (?:de )?multilanzamiento por cada otr[ao] (.+) que tengas$/);
   if(composicion&&declared.has(source.key)){
    const sources=ofTypes(board.filter(o=>o.key!==source.key),composicion[2],positional.tags);
    add(sources,[source],"multi","multilanzamiento",Number(composicion[1])*sources.length,text);
   }
   const global=line.match(/^tus (otros )?items(?: de (veneno|quemadura))? tienen \+(\d+) de (dano|veneno|quemadura|escudo|curacion|regeneracion|municion maxima)$/);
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
 aplicarCritico(p,board,positional.tags,add);
 return {effects,relations,positional};
}
function lanzamiento(piece,{effects,relations}){
 const base=tier(piece),bonuses=relations.filter(r=>r.to.some(target=>target.key===piece.key));
 const bonus=(kind,stat)=>bonuses.filter(r=>r.kind===kind&&r.stat===stat).reduce((total,r)=>total+r.amount,0);
 const amounts={};
 for(const {stat,amount} of effects.get(piece.key))amounts[stat]=(amounts[stat]||0)+amount+bonus("bonus",stat);
 let multi=(base.multilanzamiento||baseMultilanzamiento)+bonus("multi","multilanzamiento");
 for(const [type,text] of pieceEffects(piece)){
  if(type!=="Enchant")continue;
  const line=norm(text).replace(/\.$/,"");
  const extra=line.match(/^esto tiene \+(\d+) (?:de )?multilanzamiento$/);
  if(extra)multi+=Number(extra[1]);
  const derived=line.match(/^(cura|escuda) igual al (dano|escudo|veneno) de este item$/);
  if(derived&&isActive(piece)&&amounts[derived[2]]){
   const stat=efectoPorVerbo[derived[1]];
   amounts[stat]=(amounts[stat]||0)+amounts[derived[2]]+bonus("bonus",stat);
  }
 }
 const critico=puedeCriticar(piece)?Math.max(0,(base.criticoBase||0)+bonus("bonus","critico")):0;
 return {amounts,multi,critico,ammo:base.municion?base.municion+bonus("bonus","municion"):null};
}
function estimate(p,seconds=duracionInicial){
 if(!duraciones.includes(seconds))throw new RangeError("Duración de simulación no admitida.");
 const posicion=contribucionesPosicionales(p),{relations}=posicion;
 const totals=Object.fromEntries(metricas.map(stat=>[stat,0]));
 const timing=orderedBoard(p).filter(isActive).map(o=>{
  const base=tier(o),{amounts,multi,ammo}=lanzamiento(o,posicion);
  const timed=Number.isFinite(base.segundos)&&base.segundos>0;
  let cycles=timed?Math.floor(seconds/base.segundos+Number.EPSILON*seconds):0;
  if(ammo!==null)cycles=Math.min(cycles,ammo);
  return {piece:o,cycles,multi,tick:Math.round((base.segundos||0)*1000),amounts};
 });
 const byKey=new Map(timing.map(o=>[o.piece.key,o]));
 const pieces=timing.map(({piece,cycles,multi,tick,amounts})=>{
  const growth=relations.filter(r=>r.kind==="growth"&&r.to[0].key===piece.key);
  const values=Object.fromEntries(metricas.map(stat=>{
   const sum=amounts[stat]||0;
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
function analizarRelaciones(p,posicion=contribucionesPosicionales(p)){
 const indicadores=new Map();
 function registrarIndicador(piece,stat,value,conditional=false){
  if(!indicadores.has(piece.key))indicadores.set(piece.key,[]);
  indicadores.get(piece.key).push({stat,value,conditional});
 }
 const registrarTiempo=(piece,stat,seconds,conditional)=>registrarIndicador(piece,stat,Number(seconds.replace(",",".")),conditional);
 const board=orderedBoard(p),states=temperatureMap(p),{tags,relations:tagRelations}=posicion.positional,relations=[...posicion.relations],flights=[],hasteTargets=[],burners=board.filter(burns);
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
    const timed=line.match(/^(carga|apresura) (?:los |las |la |un )?(.+?) adyacentes? (\d+(?:[,.]\d+)?) (?:s|segundos?)$/);
    if(timed){
     const prisa=timed[1]==="apresura",singular=line.startsWith("apresura un item adyacente");
     const targets=ofTypes(near,timed[2],tags);
     add([o],targets,prisa?"haste":"charge",prisa?(singular?"Prisa adyacente":"Prisa"):"Carga",text,singular&&targets.length>1);
     if(prisa)hasteTargets.push({source:o,targets});
     if(targets.some(isActive))registrarTiempo(o,prisa?"prisa":"carga",timed[3]);
    }
    const randomHaste=line.match(/^apresura (?:un item|\d+ item\(s\)) (\d+(?:[,.]\d+)?) (?:s|segundos?)$/);
    if(randomHaste){
     add([o],board,"haste","Prisa · destino posible",text,true);
     hasteTargets.push({source:o,targets:board});
     if(board.some(isActive))registrarTiempo(o,"prisa",randomHaste[1]);
    }
    const core=line.match(/^apresura tu nucleo (\d+(?:[,.]\d+)?) (?:s|segundos?)$/);
    if(core){
     const targets=board.filter(n=>isActive(n)&&cards.get(n.id).tags.includes("Core"));
     add([o],targets,"haste","Prisa al núcleo",text,targets.length>1);
     if(targets.length){registrarTiempo(o,"prisa",core[1]);hasteTargets.push({source:o,targets});}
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
   const quemadura=line.match(/(?:,| →) quema (\d+)(?: y |\.?$)/);
   const label=quemadura?`${quemadura[1]} de quemadura al despegar`:"Reacción al vuelo";
   add(distinct(sources.map(f=>f.source)),[listener],"flight",label,text,true);
   if(quemadura&&sources.length)registrarIndicador(listener,"quemadura",Number(quemadura[1]),true);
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
   const charges=line.match(/(?:,| →) carga esto (\d+(?:[,.]\d+)?) (?:s\b|segundos?\b)/);
   const knownGrowth=relations.some(r=>r.kind==="growth"&&r.to[0].key===listener.key&&r.text===text);
   if(!knownGrowth)add(users,[listener],charges?"charge":"use",charges?"Carga al usar":"Al usar",text,true);
   if(charges&&users.length)registrarTiempo(listener,"carga",charges[1],true);
   const bridge=line.match(/apresura el otro item adyacente (\d+(?:[,.]\d+)?) (?:s|segundos?)$/);
   if(bridge){
    let activeTarget=false;
    for(const user of users){
     const target=neighbours(p,listener).filter(o=>o.key!==user.key);
     add([user],target,"haste","Prisa a través del vecino",text,true);
     if(target.length)hasteTargets.push({source:listener,targets:target});
     activeTarget||=target.some(isActive);
    }
    if(activeTarget)registrarTiempo(listener,"prisa",bridge[1],true);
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
 return {relations,indicadores};
}
function boardRelations(p){return analizarRelaciones(p).relations;}
function boardChips(p){
 const posicion=contribucionesPosicionales(p);
 const {indicadores}=analizarRelaciones(p,posicion);
 return new Map(orderedBoard(p).map(piece=>{
  const {amounts,multi,ammo,critico}=lanzamiento(piece,posicion);
  const chips=Object.entries(amounts).filter(([,value])=>value>0).map(([stat,value])=>({stat,value,conditional:false}));
  if(critico)chips.push({stat:"critico",value:critico,conditional:false});
  if(ammo)chips.push({stat:"municion",value:ammo,conditional:false});
  if(multi>baseMultilanzamiento)chips.push({stat:"multilanzamiento",value:multi,conditional:false});
  return [piece.key,[...chips,...(indicadores.get(piece.key)||[])]];
 }));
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
return Object.freeze({temperatureMap,boardRelations,boardChips,grafo,activationGroups,estimate,duraciones,duracionInicial,baseMultilanzamiento});
}
module.exports={crearLectura};
