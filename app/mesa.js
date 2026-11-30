"use strict";
let selected=null, previewId=null, drag=null;
const temperatures={"frío":"Enfriado",calor:"Calentado","?":"Sin confirmar"};
function selectedPiece(p=run){return selected?p[selected.zone]?.find(o=>o.key===selected.key):null;}
function neighbours(p,o){return p.board.filter(q=>q.start+cards.get(q.id).size===o.start||o.start+cards.get(o.id).size===q.start).sort((a,b)=>a.start-b.start);}
function temperatureMap(p){
 const m=new Map(p.board.map(o=>[o.key,new Set()]));
 if(p.hero!=="Jules")return m;
 for(const o of p.board)for(let i=o.start;i<o.start+cards.get(o.id).size;i++){const v=p.sockets[i];if(v==="frío"||v==="calor")m.get(o.key).add(v);}
 let changed=true;
 while(changed){changed=false;for(const o of p.board){
  if(o.id!==byEnglish.get("Refrigerator").id||!m.get(o.key).has("frío"))continue;
  for(const n of neighbours(p,o))if(!m.get(n.key).has("frío")){m.get(n.key).add("frío");changed=true;}
 }}
 return m;
}
function boardHtml(p,editable){
 const states=temperatureMap(p);
 const slots=Array.from({length:p.capacity},(_,i)=>`<button class="slot" style="grid-column:${i+1}" data-pos="${i}" aria-label="Hueco ${i+1}" ${editable?"":"disabled"}>＋</button>`).join("");
 const objs=p.board.map(o=>{
  const c=cards.get(o.id),chosen=editable&&selected?.key===o.key;
  const temp=[...states.get(o.key)].map(t=>temperatures[t]).join(" y ");
  return `<button draggable="${editable}" class="board-card ${norm(o.tier)} ${chosen?"selected":""}" style="grid-column:${o.start+1}/span ${c.size}" data-piece="${o.key}" data-zone="board" data-pos="${o.start}" aria-label="${esc(c.es)}, ${o.tier}, hueco ${o.start+1}${temp?", "+temp:""}">${nativeArt(c,o.tier)}<span class="board-word">${esc(c.es)}</span>${temp?`<span class="temp-pin" title="${temp}">${temp.includes("Enfriado")?"❄":""}${temp.includes("Calentado")?"♨":""}</span>`:""}</button>`;
 }).join("");
 const labels=Array.from({length:p.capacity},(_,i)=>`<span class="num">${i+1}</span>`).join("");
 const sockets=p.hero==="Jules"?`<div class="socket-row" style="--cap:${p.capacity}">${Array.from({length:p.capacity},(_,i)=>`<button class="socket s-${norm(p.sockets[i]||"vacio")}" data-socket="${i}" ${editable?"":"disabled"} aria-label="Temperatura del hueco ${i+1}: ${temperatures[p.sockets[i]]||"sin efecto"}" title="${i+1} · ${temperatures[p.sockets[i]]||"Sin efecto"}">${({"frío":"❄",calor:"♨","?":"?"})[p.sockets[i]]||"·"}</button>`).join("")}</div>`:"";
 return `<div class="board-scroll"><div class="board-frame" style="--cap:${p.capacity}"><div class="board-track">${slots}${objs}</div><div class="slot-labels">${labels}</div>${sockets}</div></div>`;
}
function pieceStrip(p,zone,editable){
 if(!p[zone].length)return `<p class="quiet">${zone==="skills"?"Sin habilidades registradas.":"El baúl está vacío."}</p>`;
 return `<div class="strip">${p[zone].map(o=>{const c=cards.get(o.id);return `<button class="strip-card ${selected?.key===o.key&&editable?"selected":""}" draggable="${editable}" data-piece="${o.key}" data-zone="${zone}">${art(c)}<span><b>${esc(c.es)}</b><small>${esc(o.tier)}${o.ench?" · "+esc(enchantNames[o.ench]):""}</small></span></button>`;}).join("")}</div>`;
}
function synergies(p){
 const ordered=[...p.board].sort((a,b)=>a.start-b.start),states=temperatureMap(p),lines=[];
 const names=os=>os.map(o=>cards.get(o.id).es).join(" y ");
 for(const o of ordered){
  const c=cards.get(o.id),near=neighbours(p,o);
  if(c.en==="Freefall Simulator"&&near.length){
   const seconds=c.tiers[o.tier].segundos;
   lines.push(`${c.es} alterna el vuelo de ${names(near)}${seconds?` cada ${seconds} s de enfriamiento base`:""}.`);
  }
  if(c.en==="MagShield")lines.push(`${c.es} alterna el vuelo de tus objetos. ${c.tiers[o.tier].efectos.at(-1)[1]}.`);
  if(c.en==="Balloon Engine"&&ordered.length>1)lines.push(`${c.es} reacciona a los despegues. ${c.tiers[o.tier].efectos.at(-1)[1]}.`);
  if(c.en==="Refrigerator"&&near.length&&states.get(o.key).has("frío"))lines.push(`${c.es} está Enfriado y transmite el frío a ${names(near)}.`);
  if(c.en==="Skillet"){const food=near.filter(x=>cards.get(x.id).tags.includes("Food"));if(food.length)lines.push(`${c.es} tiene ${food.length} ${food.length===1?"Comida adyacente":"Comidas adyacentes"} (${names(food)}).`);}
 }
 return lines.length?`<ul class="links-list">${lines.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<p class="quiet">Consulta los efectos de cada carta para revisar sus activaciones.</p>`;
}
function editorTools(){
 const o=selectedPiece();if(!o)return "";
 const c=cards.get(o.id),z=selected.zone;
 return `<div class="selection"><div class="sel-info">${art(c)}<span><strong>${esc(c.es)}</strong><small>${esc(o.tier)}${o.ench?" · "+esc(enchantNames[o.ench]):""}</small></span></div><div class="action-row"><button class="outline" data-act="editPiece">Ver ficha y editar</button>${z!=="skills"?`<button class="icon-btn" data-nudge="-1" aria-label="Mover a la izquierda">${icon("left")}</button><button class="icon-btn" data-nudge="1" aria-label="Mover a la derecha">${icon("right")}</button><button class="outline" data-transfer="${z==="board"?"stash":"board"}">${z==="board"?"Al baúl":"A la mesa"}</button>`:""}<button class="text-btn danger" data-act="removePiece">Quitar</button></div></div>`;
}
function runEditor(){
 const p=run;
 $("#mesa").innerHTML=`<div class="page-head"><div><div class="eyebrow"><span class="rule"></span> CONSTRUCTOR</div><h1>Mi mesa</h1></div><div class="action-row"><button class="outline" data-act="export">Exportar</button><button class="outline" data-act="import">Importar</button><input id="file-import" type="file" accept=".json,application/json" hidden><button class="primary" data-act="saveBuild">${icon("book")} Guardar build</button></div></div>
 <div class="panel form-grid"><label class="field name-field">${sectionLabel("Nombre de la partida")}<input data-run="name" maxlength="100" value="${esc(p.name)}"></label><label class="field">${sectionLabel("Héroe")}<select data-run="hero">${options(["Stelle","Jules"],p.hero)}</select></label>${[["day","Día"],["level","Nivel"],["capacity","Huecos"]].map(([k,l])=>`<label class="field">${sectionLabel(l)}<input type="number" min="1" max="${k==="capacity"?10:99}" data-run="${k}" value="${p[k]??""}" placeholder="–"></label>`).join("")}</div>
 <div class="panel"><div class="panel-head"><div><h2>Tablero</h2><p>${used(p)} de ${p.capacity} huecos ocupados</p></div><button class="primary" data-picker="board">${icon("plus")} Objeto</button></div>${boardHtml(p,true)}${p.hero==="Jules"?`<p class="socket-help">Pulsa bajo cada hueco para alternar su temperatura. ❄ Enfriado · ♨ Calentado · ? Sin confirmar</p>`:""}${selected?.zone==="board"?editorTools():""}</div>
 ${[["stash","Baúl","Objeto"],["skills","Habilidades","Habilidad"]].map(([z,title,add])=>`<div class="panel" data-dropzone="${z}"><div class="panel-head"><h2>${title} <small>${p[z].length}</small></h2><button class="outline" data-picker="${z}">${icon("plus")} ${add}</button></div>${pieceStrip(p,z,true)}${selected?.zone===z?editorTools():""}</div>`).join("")}
 <div class="panel"><h2>Sinergias de la mesa</h2>${synergies(p)}</div>${goalPanel(p)}<div class="panel"><label class="field">${sectionLabel("Notas de la partida")}<textarea data-run="notes" maxlength="12000" rows="3" placeholder="Qué funcionó, qué te faltó…">${esc(p.notes)}</textarea></label></div>`;
 paintArt($("#mesa"));
}
function previewObject(){
 const def=originals.find(d=>d.id===previewId);if(def)return {p:preset(def),def};
 const custom=saved.find(b=>b.key===previewId);return custom?{p:custom.run,def:null}:null;
}
let previewRun=null;
function buildsView(){
 const v=previewObject(),el=$("#builds");previewRun=v?.p||null;
 if(v){const {p,def}=v;el.innerHTML=`<button class="text-btn back" data-act="allBuilds">${icon("left")} Todas las builds</button><div class="page-head"><div><div class="eyebrow">${esc(p.hero)} · ${def?"PARTIDA GANADORA":"BUILD GUARDADA"}</div><h1>${esc(p.name)}</h1><p>${def?`${def.wins} victorias · ${def.prestige} de prestigio · ${def.hp} de salud · `:""}Nivel ${p.level??"sin registrar"}${p.day?` · Día ${p.day}`:""}</p></div><div class="action-row"><button class="outline" data-act="goalFromBuild">Fijar como objetivo</button><button class="primary" data-act="useBuild">Usar en mi mesa ${icon("arrow")}</button></div></div><div class="panel"><div class="panel-head"><h2>Orden de la mesa</h2><span>${used(p)} / ${p.capacity} huecos</span></div>${boardHtml(p,false)}</div><div class="panel"><h2>Habilidades</h2>${pieceStrip(p,"skills",false)}</div>${p.stash.length?`<div class="panel"><h2>Baúl</h2>${pieceStrip(p,"stash",false)}</div>`:""}<div class="panel"><h2>Sinergias de la mesa</h2>${synergies(p)}</div>${p.notes?`<div class="panel"><h2>Notas de la partida</h2><p class="notes">${esc(p.notes)}</p></div>`:""}`;}
 else{
 const tile=(id,p,c,meta)=>`<button class="build-tile" data-preview="${esc(id)}"><div>${c?art(c):icon("board")}</div><section><small>${esc(p.hero)}</small><h3>${esc(p.name)}</h3><p>${esc(meta)}</p></section><span class="tile-arrow">${icon("arrow")}</span></button>`;
 el.innerHTML=`<div class="page-head"><div><div class="eyebrow"><span class="rule"></span> CUADERNO DE PARTIDAS</div><h1>Builds</h1></div><button class="primary" data-act="goMesa">Abrir mi mesa ${icon("arrow")}</button></div><h2 class="list-title">Tus partidas ganadoras</h2><div class="build-grid">${originals.map(d=>tile(d.id,d,byEnglish.get(d.cover),`${d.wins} victorias · ${d.prestige} de prestigio`)).join("")}</div><h2 class="list-title">Builds guardadas</h2>${saved.length?`<div class="build-grid">${saved.map(b=>tile(b.key,b.run,cards.get(b.run.board[0]?.id),`${used(b.run)} huecos ocupados · Nivel ${b.run.level??"sin registrar"}`)).join("")}</div>`:'<div class="empty"><h3>Aún no has guardado una build</h3><p>Usa «Guardar build» en Mi mesa para conservar una partida.</p></div>'}`;
 }
 paintArt(el);
}
function editRun(fn){const p=structuredClone(run),error=fn(p);if(typeof error==="string"){notice(error);return false;}setRun(p);runEditor();return true;}
function addCard(zone){
 const c=cards.get(detail.id),o=piece(c,detail.tier,detail.ench);
 if(!editRun(p=>{
  if(zone==="board"){
   const pos=picking==="board"&&pickPosition!==null?pickPosition:freePos(p,o);
   if(!fits(p,o,pos))return "Faltan huecos contiguos en esa posición. Puedes guardar el objeto en el baúl.";
   o.start=pos;
  }
  p[zone].push(o);
 }))return;
 selected={zone,key:o.key};$("#ficha").close();if(picking){picking=null;go("mesa");}else if(currentView()==="mesa")runEditor();
 notice(`${c.es} ${zone==="stash"?"en el baúl":zone==="board"?"en la mesa":"en tus habilidades"}.`);
}
function movePiece(source,target,pos){
 if(!source)return;
 const original=run[source.zone].find(o=>o.key===source.key);
 if(!original||cards.get(original.id).tipo==="Habilidad"||!["board","stash"].includes(target))return;
 const next={zone:target,key:source.key};
 const ok=editRun(p=>{
  const from=p[source.zone],i=from.findIndex(o=>o.key===source.key),o=from.splice(i,1)[0];
  if(target==="board"){
   const at=pos??freePos(p,o);
   if(!fits(p,o,at)){
    const other=p.board.find(n=>n.start===at);
    if(source.zone!=="board"||!other)return "El objeto no cabe en esa posición.";
    const previous=o.start,first=Math.min(at,previous),last=Math.max(at+cards.get(other.id).size,previous+cards.get(o.id).size);
    p.board=p.board.filter(x=>x.key!==other.key);
    if(previous<at){other.start=first;o.start=last-cards.get(o.id).size;}
    else{o.start=first;other.start=last-cards.get(other.id).size;}
    if(!fits(p,o,o.start))return "El objeto no cabe en esa posición.";
    p.board.push(o);if(!fits(p,other,other.start))return "Ese intercambio solaparía dos objetos.";
    p.board.push(other);return;
   }
   o.start=at;
  }else{delete o.start;}
  if(target==="stash"&&pos!=null)p.stash.splice(pos,0,o);else p[target].push(o);
 });
 if(ok){selected=next;runEditor();}
}
function nudge(dir){
 const o=selectedPiece();if(!o)return;
 if(selected.zone==="stash"){const idx=run.stash.findIndex(x=>x.key===o.key),to=idx+dir;if(to>=0&&to<run.stash.length)movePiece(selected,"stash",to);return;}
 const len=cards.get(o.id).size;
 const beside=run.board.find(other=>dir<0?other.start+cards.get(other.id).size===o.start:other.start===o.start+len);
 const to=beside?beside.start:o.start+dir;
 if(to<0||(!beside&&to+len>run.capacity))return;
 movePiece(selected,"board",to);
}
function stashBuild(p){
 const entry={key:uid(),run:structuredClone(p)};
 const all=[entry,...saved];if(!persist("builds",all))return false;saved=all;return true;
}
function replaceCurrent(p){
 if(!validateRun(p)){notice("El archivo no contiene una mesa compatible.");return;}
 if(JSON.stringify(p)===JSON.stringify(run)){go("mesa");return;}
 const meaningful=run.board.length||run.stash.length||run.skills.length||run.notes||run.goal||run.name!=="Mi partida";
 if(meaningful&&!saved.some(b=>JSON.stringify(b.run)===JSON.stringify(run))&&!stashBuild(run))return;
 setRun(structuredClone(p));selected=null;picking=null;go("mesa");runEditor();notice(meaningful?"Mesa cargada. La anterior sigue en Builds.":"Mesa cargada.");
}

function setGoal(p){
 const pieces=[...[...p.board].sort((a,b)=>a.start-b.start),...p.skills].map(({id,tier,ench})=>({id,tier,ench}));
 if(!pieces.length){notice("Esa build aún no tiene objetos ni habilidades.");return;}
 setRun({...run,goal:{name:p.name,pieces}});go("mesa");notice("Objetivo guardado en tu mesa.");
}
function goalPanel(p){
 if(!p.goal)return '<div class="panel"><div class="panel-head"><h2>Build objetivo</h2><button class="outline" data-act="chooseGoal">Elegir build</button></div><p class="quiet">Compara tu mesa y tu baúl con una de tus builds.</p></div>';
 const owned=[...p.board.map(o=>({o,zone:"En mesa"})),...p.stash.map(o=>({o,zone:"En el baúl"})),...p.skills.map(o=>({o,zone:"Adquirida"}))];
 const wanted=p.goal.pieces.map(o=>({o,match:null,exact:false}));
 // Reserve exact variants first, so a spare weaker copy cannot mask a completed target.
 for(const strict of [true,false]){
  for(const w of [...wanted].sort((a,b)=>Number(!!b.o.ench)-Number(!!a.o.ench)||tierNames.indexOf(b.o.tier)-tierNames.indexOf(a.o.tier))){
   if(w.match)continue;
   const i=owned.findIndex(({o})=>o.id===w.o.id&&(!strict||tierNames.indexOf(o.tier)>=tierNames.indexOf(w.o.tier)&&(!w.o.ench||o.ench===w.o.ench)));
   if(i>=0){w.match=owned.splice(i,1)[0];w.exact=strict;}
  }
 }
 return `<div class="panel goal"><div class="panel-head"><div><div class="eyebrow">BUILD OBJETIVO</div><h2>${esc(p.goal.name)}</h2><p>${wanted.filter(w=>w.exact).length} de ${wanted.length} piezas con la variante buscada</p></div><button class="outline" data-act="chooseGoal">Cambiar objetivo</button></div><div class="goal-list">${wanted.map((w,i)=>{const c=cards.get(w.o.id),state=w.match?w.match.zone:"Por conseguir";return `<button data-goal-index="${i}" data-card="${c.id}">${art(c)}<span><strong>${esc(c.es)}</strong><small>${esc(w.o.tier)}${w.o.ench?" · "+esc(enchantNames[w.o.ench]):""}</small><small class="goal-state">${state}${w.match&&!w.exact?" · Ajustar variante":""}</small></span></button>`;}).join("")}</div></div>`;
}
