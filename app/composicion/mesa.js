"use strict";
let selected=null, previewId=null, drag=null, movePreview=null;
const temperatures={"frío":"Enfriado",calor:"Calentado","?":"Sin confirmar"};
function selectedPiece(p=run){return selected?p[selected.zone]?.find(o=>o.key===selected.key):null;}
const boardEffectStyles={
 dano:["Daño","damage"],curacion:["Curación","heal"],escudo:["Escudo","shield"],
 quemadura:["Quemadura","burn"],veneno:["Veneno","poison"],regeneracion:["Regeneración","regen"],
 critico:["Probabilidad de crítico","crit"," %"],saludmaxima:["Reducción de salud máxima","healthLoss"," %"],prisa:["Prisa","haste"," s"],carga:["Carga","charge"," s"],
 multilanzamiento:["Multilanzamiento","repeat"],municion:["Munición inicial","ammo"]
};
function chipValue(stat,value){return stat==="multilanzamiento"?`×${value}`:combatNumber(value)+(boardEffectStyles[stat][2]||"");}
function chipLabel({stat,value,conditional,previous}){
 const nombre=boardEffectStyles[stat][0];
 const change=previous===undefined?"":`, antes ${chipValue(stat,previous)}`;
 return `${nombre} ${chipValue(stat,value)}${conditional?", con condición":""}${change}`;
}
function chipMarkup(chips){
 const ordered=Object.keys(boardEffectStyles).flatMap(stat=>chips.filter(effect=>effect.stat===stat));
 return ordered.map(chip=>{
  const {stat,value,conditional,previous}=chip;
  const delta=previous===undefined?0:value-previous;
  return `<span class="board-chip chip-${stat}${delta?" chip-changed":""}" data-board-effect="${stat}" title="${esc(chipLabel(chip))}">
   ${icon(boardEffectStyles[stat][1])}<b>${chipValue(stat,value)}${conditional?"*":""}</b>${delta?`<small>${delta>0?"+":""}${combatNumber(delta)}</small>`:""}</span>`;
 }).join("");
}
function compareBoardEffects(previous=[],next){
 if(next===undefined)return previous;
 const past=[...previous];
 const compared=next.map(chip=>{
  const index=past.findIndex(item=>item.stat===chip.stat&&item.conditional===chip.conditional);
  const value=index>=0?past.splice(index,1)[0].value:chip.stat==="multilanzamiento"?baseBoardMulticast:0;
  return value===chip.value?chip:{...chip,previous:value};
 });
 return [...compared,...past.map(chip=>({...chip,previous:chip.value,value:chip.stat==="multilanzamiento"?baseBoardMulticast:0}))];
}
function paintBoardPreview(frame,after){
 if(!frame)return;
 const note=$("#mesa [data-board-preview-note]");
 if(note)note.hidden=!after;
 const before=boardEffects(run),next=after?boardEffects(after):null;
 const changed=[];
 for(const card of frame.querySelectorAll(".board-card[data-piece]")){
  const key=card.dataset.piece;
  const chips=compareBoardEffects(before.get(key),next?.get(key));
  const differences=chips.filter(chip=>chip.previous!==undefined);
  card.querySelector("[data-board-chips]").innerHTML=chipMarkup(chips);
  card.querySelector(".board-effect-description").textContent=chips.map(chipLabel).join(". ");
  if(differences.length)changed.push({key,chips:differences});
 }
 if(next)for(const piece of after.board){
  if(before.has(piece.key))continue;
  const chips=next.get(piece.key);
  if(chips?.length)changed.push({key:piece.key,chips});
 }
 return changed;
}
function boardLines(p,graph,key,visible=p){
 const focus=activeGraphPiece(graph,key);
 if(!focus)return {svg:"",label:""};
 const width=p.capacity*100;
 const points=new Map([...p.board,...visible.board].map(piece=>[piece.key,{x:(piece.start+cards.get(piece.id).size/2)*100,y:6}]));
 const edges=graph.edges.filter(({from,to})=>from!==to&&(from===focus.key||to===focus.key));
 const endpoints=new Set(edges.flatMap(({from,to})=>[from,to]));
 const skills=p.skills.filter(piece=>endpoints.has(piece.key));
 skills.forEach((piece,i)=>points.set(piece.key,{x:width*(i+1)/(skills.length+1),y:51}));
 const pairs=new Map();
 for(const {from,to,conditional} of edges){
  const a=points.get(from),b=points.get(to);
  if(!a||!b||a.x===b.x&&a.y===b.y)continue;
  const pair=JSON.stringify([from,to]),existing=pairs.get(pair);
  if(existing&&!existing.conditional)continue;
  pairs.set(pair,{a,b,conditional});
 }
 if(!pairs.size)return {svg:"",label:""};
 const paths=[...pairs.values()].map(({a,b,conditional})=>{
  const peak=Math.min(43,18+Math.abs(a.x-b.x)/13);
  const control=a.y===b.y?`Q ${(a.x+b.x)/2} ${peak*2} `:"L ";
  return `<path class="${conditional?"board-line-conditional":""}" d="M ${a.x} ${a.y} ${control}${b.x} ${b.y}" marker-end="url(#mesa-line-arrow)"/>`;
 }).join("");
 const conditional=[...pairs.values()].some(p=>p.conditional);
 const svg=`<svg viewBox="0 0 ${width} 58" preserveAspectRatio="none" focusable="false" aria-hidden="true">
 <defs><marker id="mesa-line-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 8 4 0 8z"/></marker></defs>${paths}</svg>`;
 const label=[visible!==p?"Conexiones en la vista previa":"",cards.get(focus.id).es,...skills.filter(piece=>piece.key!==focus.key).map(piece=>cards.get(piece.id).es),
  conditional?"Línea discontinua para efectos condicionales":""].filter(Boolean).join(" · ");
 return {svg,label};
}
function paintBoardLines(frame,p=run,graph=graphData(p),key=selected?.key){
 const root=frame?.querySelector("[data-board-links]");
 const legend=$("#mesa [data-board-links-label]");
 if(!root||!legend)return;
 const {svg,label}=boardLines(p,graph,key,run);
 root.innerHTML=svg;
 legend.textContent=label;
}
function boardHtml(p,editable,pendientes=[],graph){
 const states=temperatureMap(p),effects=boardEffects(p);
 const slots=Array.from({length:p.capacity},(_,i)=>{
  const ocupado=p.board.some(o=>i>=o.start&&i<o.start+cards.get(o.id).size);
  return editable&&!ocupado?`<button class="slot" style="grid-column:${i+1}" data-pos="${i}" aria-label="Hueco ${i+1}">＋</button>`:`<span class="slot" style="grid-column:${i+1}" aria-hidden="true"></span>`;
 }).join("");
 const objs=p.board.map(o=>{
  const c=cards.get(o.id),chosen=editable&&selected?.key===o.key;
  const temp=[...states.get(o.key)].map(t=>temperatures[t]).join(" y ");
  const chips=effects.get(o.key)||[],description=`board-effects-${editable?"mesa":"build"}-${esc(o.key)}`;
  const pin=temp?`<span class="temp-pin" title="${temp}">${temp.includes("Enfriado")?"❄":""}${temp.includes("Calentado")?"♨":""}</span>`:"";
  const overlay=`<span class="board-overlay" aria-hidden="true">${pin}<span class="board-chip-stack" data-board-chips>${chipMarkup(chips)}</span></span><span class="board-effect-description" id="${description}">${esc(chips.map(chipLabel).join(". "))}</span>`;
  return `<button draggable="${editable}" class="board-card ${norm(o.tier)} ${chosen?"selected":""}" style="grid-column:${o.start+1}/span ${c.size}" data-piece="${o.key}" data-zone="board" data-pos="${o.start}" ${editable?`aria-pressed="${chosen}"`:""} aria-describedby="${description}" aria-label="${esc(c.es)}, ${o.tier}, hueco ${o.start+1}${temp?", "+temp:""}">${nativeArt(c,o.tier)}${overlay}<span class="board-word">${esc(c.es)}</span></button>`;
 }).join("");
 const labels=Array.from({length:p.capacity},(_,i)=>`<span class="num">${i+1}</span>`).join("");
 const sockets=p.hero==="Jules"?`<div class="socket-row" style="--cap:${p.capacity}">${Array.from({length:p.capacity},(_,i)=>`<button class="socket s-${norm(p.sockets[i]||"vacio")}" data-socket="${i}" ${editable?"":"disabled"} aria-label="Temperatura del hueco ${i+1}: ${temperatures[p.sockets[i]]||"sin efecto"}" title="${i+1} · ${temperatures[p.sockets[i]]||"Sin efecto"}">${({"frío":"❄",calor:"♨","?":"?"})[p.sockets[i]]||"·"}</button>`).join("")}</div>`:"";
 const lines=editable?boardLines(p,graph||graphData(p),selected?.key):null;
 const inciertas=pendientes.map(({start,size,id})=>`<span class="board-card build-pendiente" style="grid-column:${start+1}/span ${size}">${id?esc(cards.get(id).es):"Sin identificar"}</span>`).join("");
 return `<div class="board-scroll"><div class="board-frame" style="--cap:${p.capacity}"><div class="board-track">${slots}${objs}${inciertas}</div><div class="slot-labels">${labels}</div>${sockets}${editable?`<div class="board-connections" data-board-links>${lines.svg}</div>`:""}</div></div>${lines?`<p class="board-connections-label" data-board-links-label>${esc(lines.label)}</p>`:""}${p.board.length?'<p class="board-effects-note">Valores iniciales calculados por uso · munición inicial · * depende de una condición<span data-board-preview-note hidden> · <strong>Vista previa</strong> · +/− cambio respecto a tu mesa</span></p>':""}`;
}
function pieceStrip(p,zone,editable,{arrastrar=editable}={}){
 if(!p[zone].length)return `<p class="quiet">${zone==="skills"?"Sin habilidades registradas.":"El baúl está vacío."}</p>`;
 return `<div class="strip">${p[zone].map(o=>{const c=cards.get(o.id);return `<button class="strip-card size-${c.size} ${selected?.key===o.key&&editable?"selected":""}" draggable="${editable&&arrastrar}" data-piece="${o.key}" data-zone="${zone}" ${editable?`aria-pressed="${selected?.key===o.key}"`:""}><span class="inventory-art">${nativeArt(c,o.tier)}</span><span><b>${esc(c.es)}</b><small>${esc(o.tier)}${o.ench?" · "+esc(enchantNames[o.ench]):""}</small></span></button>`;}).join("")}</div>`;
}
function tryBoardMove(p,source,pos){
 if(!source||source.zone==="skills")return null;
 const moved=partida.preparar({accion:"mover",datos:{source,target:"board",pos},desde:p});
 if(!moved.ok)return null;
 const change=partida.compararDisposicion({antes:p,despues:moved.partida});
 return change.changed?{after:moved.partida,change}:null;
}
function moveChoices(p,source){
 const seen=new Set(),results=[];
 for(let pos=0;pos<p.capacity;pos++){
  const proposal=tryBoardMove(p,source,pos);
  if(!proposal)continue;
  const signature=JSON.stringify(proposal.after.board.map(({key,start})=>[key,start]).sort());
  if(seen.has(signature))continue;
  seen.add(signature);
  const piece=proposal.after.board.find(o=>o.key===source.key);
  const swapped=proposal.change.moved.find(o=>o.piece.key!==source.key);
  results.push({pos,start:piece.start,label:graphPieceLabel(piece)+(swapped?` · con ${cards.get(swapped.piece.id).es}`:"")});
 }
 return results.sort((a,b)=>a.start-b.start);
}
function moveComparison({after,change},updatedChips=[]){
 const before=estimateCombat(run,combatSeconds).totals,applied=estimateCombat(after,combatSeconds).totals;
 const stats=combatMetrics.filter(([key])=>applied[key]!==before[key]).map(([key,label])=>{
  const delta=applied[key]-before[key];
  return `${label} ${combatNumber(before[key])} → ${combatNumber(applied[key])} (${delta>0?"+":""}${combatNumber(delta)})`;
 }).join(" · ");
 const graphs=[graphData(run),graphData(after)];
 const identity=e=>JSON.stringify([e.from,e.to,e.kind,e.text]);
 const lists=graphs.map(({edges,nodes},i)=>{
  const present=new Set(graphs[1-i].edges.map(identity));
  const names=new Map(nodes.map(o=>[o.key,cards.get(o.id).es]));
  return edges.filter(e=>!present.has(identity(e))).map(e=>`${names.get(e.from)} → ${names.get(e.to)} · ${e.label}`);
 });
 const pieces=[...change.toBoard,...change.moved.map(o=>o.piece)];
 const changes=pieces.map(piece=>`${cards.get(piece.id).es} a ${graphPieceLabel(piece).toLowerCase()}`);
 return `<p id="move-summary"><strong>${esc(changes.join(" · "))}</strong><br>${stats?`${combatSeconds} s · ${stats}`:`La estimación a ${combatSeconds} s se mantiene.`}</p>
 ${updatedChips.length?`<p>${updatedChips.map(({key,chips})=>esc(cards.get(after.board.find(o=>o.key===key).id).es+" · "+chips.map(chipLabel).join(", "))).join(" · ")}</p>`:""}
 ${lists.some(items=>items.length)?`<div class="move-relations">${lists.map((items,i)=>items.length?`<div><strong>${i?"Conexiones nuevas":"Conexiones perdidas"}</strong><ul>${items.map(item=>`<li>${esc(item)}</li>`).join("")}</ul></div>`:"").join("")}</div>`:"<p>Las conexiones reconocidas se conservan.</p>"}`;
}
function moveContext(p){
 const {hero,capacity,board,stash,skills,sockets}=p;
 return JSON.stringify([hero,capacity,board,stash,skills,sockets]);
}
function currentMovePreview(){
 return movePreview?.source===selected&&movePreview?.context===moveContext(run)?movePreview:null;
}
function moveControl(){
 if(!currentMovePreview())return "";
 return `<div class="move-control"><div class="action-row"><label for="move-board-position">Destino</label><select id="move-board-position" data-move-position>
 <option value="">Elige una posición</option>${moveChoices(run,selected).map(c=>`<option value="${c.pos}" ${c.pos===movePreview.pos?"selected":""}>${esc(c.label)}</option>`).join("")}</select></div>
 <div class="move-comparison" role="status" data-move-comparison></div><div class="action-row move-actions">
 <button class="primary" data-act="confirmMove" aria-describedby="move-summary" disabled>Aplicar movimiento</button>
 <button class="outline" data-act="cancelMove">Cancelar</button></div></div>`;
}
function propuestaMovimientoActual(){
 const preview=currentMovePreview();
 return preview&&preview.pos!==null?tryBoardMove(run,preview.source,preview.pos):null;
}
function refreshMovePreview(){
 const panel=$("#mesa [data-move-comparison]");
 if(!panel||!currentMovePreview())return;
 const proposal=propuestaMovimientoActual();
 const frame=$("#mesa .board-frame");
 const chipChanges=paintBoardPreview(frame,proposal?.after);
 const focused=$('#mesa [data-graph-node][aria-pressed="true"]')?.dataset?.graphNode;
 paintBoardLines(frame,proposal?.after||run,undefined,focused);
 panel.innerHTML=proposal?moveComparison(proposal,chipChanges):"";
 $('#mesa [data-act="confirmMove"]').disabled=!proposal;
 const destination=proposal?.after.board.find(o=>o.key===movePreview.source.key);
 showMoveFootprint(frame,destination);
 if(destination){
  const scroll=frame.closest(".board-scroll"),bounds=scroll.getBoundingClientRect();
  const labels=frame.querySelectorAll(".num");
  const first=labels[destination.start].getBoundingClientRect();
  const last=labels[destination.start+cards.get(destination.id).size-1].getBoundingClientRect();
  if(first.left<bounds.left)scroll.scrollLeft+=first.left-bounds.left;
  else if(last.right>bounds.right)scroll.scrollLeft+=last.right-bounds.right;
 }
}
function showMoveFootprint(frame,piece){
 if(!frame)return;
 frame.querySelectorAll(".num").forEach((el,i)=>el.classList.toggle("move-footprint",Boolean(piece&&piece.start<=i&&i<piece.start+cards.get(piece.id).size)));
}
function beginMovePreview(){
 if(!selected||!moveChoices(run,selected).length)return;
 movePreview={context:moveContext(run),source:selected,pos:null};
 runEditor();
 $("#mesa [data-move-position]")?.focus();
}
function cancelMovePreview(){
 movePreview=null;
 runEditor();
 $('#mesa [data-act="previewMove"]')?.focus();
}
function confirmMovePreview(){
 if(!currentMovePreview()||movePreview.pos===null)return;
 const {source,pos}=movePreview;
 if(tryBoardMove(run,source,pos))movePiece(source,"board",pos,true);
}
function editorTools(){
 const o=selectedPiece();if(!o)return "";
 const c=cards.get(o.id),z=selected.zone;
 const next=nextRarity(o);
 const preview=currentView()==="mesa"&&z!=="skills"?`<button class="outline" data-act="previewMove" ${moveChoices(run,selected).length?"":"disabled"}>Probar posición</button>`:"";
 const izquierda=nudgeTarget(run,selected,-1),derecha=nudgeTarget(run,selected,1);
 return `<div class="selection"><div class="sel-info">${thumbArt(c,o.tier)}<span><strong>${esc(c.es)}</strong><small>${z==="board"?"Mesa · hueco "+(o.start+1):z==="stash"?"Baúl":"Habilidad"} · ${esc(o.tier)}${o.ench?" · "+esc(enchantNames[o.ench]):""}</small></span></div><div class="action-row">${next?`<button class="primary" data-act="upgradePiece">${icon("spark")} Subir a ${next}</button>`:""}<button class="outline" data-act="editPiece">Ver ficha y editar</button>${preview}${z!=="skills"?`<button class="icon-btn" data-nudge="-1" aria-label="Mover a la izquierda" ${izquierda===null?"disabled":""}>${icon("left")}</button><button class="icon-btn" data-nudge="1" aria-label="Mover a la derecha" ${derecha===null?"disabled":""}>${icon("right")}</button><button class="outline" data-transfer="${z==="board"?"stash":"board"}">${z==="board"?"Al baúl":"A la mesa"}</button>`:""}<button class="text-btn danger" data-act="removePiece">Quitar</button></div></div>${currentView()==="mesa"?moveControl():""}`;
}
function nextRarity(o){
 return partida.siguienteRareza({pieza:o});
}
function upgradeSelected(){
 const o=selectedPiece();if(!o)return;
 const next=nextRarity(o);if(!next)return;
 const {zone,key}=selected;
 if(editarPartida('subir',{zone,key},false)){
  redrawInventory();
  const view=currentView();
  const button=$(`#${view} [data-act="upgradePiece"]`)||$(`#${view} [data-act="editPiece"]`);
  button?.focus({preventScroll:true});
 }
}
function redrawInventory(){if(currentView()==="rutas")rutasView();else runEditor();}
function selectMesaPiece(zone,key,locate=false){
 if(!["board","stash","skills"].includes(zone)||!run[zone].some(o=>o.key===key))return;
 selected={zone,key};
 redrawInventory();
 const button=document.querySelector(`#${currentView()} [data-zone="${zone}"][data-piece="${key}"]`);
 if(locate)button?.scrollIntoView({block:"center",inline:"nearest"});
 button?.focus({preventScroll:true});
}
function runField({key,label,control,clase=""}){
 return `<div class="field ${clase}"><label class="filter-label" for="run-${key}">${label}</label>${control}<span id="run-${key}-error" class="field-error" role="alert"></span></div>`;
}
function runNumberField(p,key,label){
 return runField({key,label,control:`<input id="run-${key}" type="number" min="1" max="${partida.limites[key]}" data-run="${key}" aria-describedby="run-${key}-error" value="${p[key]??""}" placeholder="–">`});
}
function runEditor(){
 const p=run,graph=graphData(p),advertirHeroe=Boolean(p.route||routeOffers.length);
 $("#mesa").innerHTML=`<div class="page-head"><div><div class="eyebrow"><span class="rule"></span> CONSTRUCTOR</div><h1>Mi mesa</h1></div><div class="action-row"><button class="outline" data-act="newRun" title="Conserva la partida actual en Builds">Nueva partida</button><button class="outline" data-act="export">Exportar mesa</button><button class="outline" data-act="import">Importar</button><input id="file-import" type="file" accept=".json,application/json" hidden><button class="primary" data-act="saveBuild">${icon("book")} Guardar build</button></div></div>
 <div class="panel form-grid">${runField({key:"name",label:"Nombre de la partida",clase:"name-field",control:`<input id="run-name" data-run="name" aria-describedby="run-name-error" maxlength="${partida.limites.name}" value="${esc(p.name)}">`})}${runField({key:"hero",label:"Héroe",control:`<select id="run-hero" data-run="hero" aria-describedby="run-hero-error${advertirHeroe?" hero-change-help":""}">${options(heroesDisponibles,p.hero)}</select>`})}${[["day","Día"],["level","Nivel"],["capacity","Huecos"]].map(([k,l])=>runNumberField(p,k,l)).join("")}${advertirHeroe?'<p class="hero-change-help" id="hero-change-help">Si cambias de héroe, dejarás de seguir esta ruta y se descartarán las ofertas anotadas. La mesa, el baúl, las habilidades y el objetivo se conservan.</p>':""}</div>
 ${routeMesaSummary(p)}
 <div class="panel"><div class="panel-head"><div><h2>Tablero</h2><p>${used(p)} de ${p.capacity} huecos ocupados · ${p.capacity-used(p)} libres</p></div><button class="primary" data-picker="board">${icon("plus")} Objeto</button></div>${boardHtml(p,true,[],graph)}${p.hero==="Jules"?`<p class="socket-help">Pulsa bajo cada hueco para alternar su temperatura. ❄ Enfriado · ♨ Calentado · ? Sin confirmar</p>`:""}${selected?.zone==="board"?editorTools():p.board.length?'<p class="quiet board-help">Selecciona una pieza para probar otra posición o arrástrala al tablero.</p>':""}</div>
 <div class="panel reading-panel">${readingPanel(p,true,graph)}</div>
 ${[["stash","Baúl","Objeto"],["skills","Habilidades","Habilidad"]].map(([z,title,add])=>`<div class="panel" data-dropzone="${z}"><div class="panel-head"><h2>${title} <small>${p[z].length}</small></h2><button class="outline" data-picker="${z}">${icon("plus")} ${add}</button></div>${pieceStrip(p,z,true)}${selected?.zone===z?editorTools():""}</div>`).join("")}
 ${goalPanel(p)}<div class="panel">${runField({key:"notes",label:"Notas de la partida",control:`<textarea id="run-notes" data-run="notes" aria-describedby="run-notes-error" maxlength="${partida.limites.notes}" rows="3" placeholder="Qué funcionó, qué te faltó…">${esc(p.notes)}</textarea>`})}</div><div class="panel"><div class="panel-head"><div><h2>Tus datos</h2><p>Descarga la partida y todas las builds guardadas, o borra los datos locales.</p></div><div class="action-row"><button class="outline" data-act="exportAll">Exportar todo</button><button class="text-btn danger" data-act="deleteAll">Borrar datos</button></div></div></div>`;
 paintArt($("#mesa"));
 refreshMovePreview();
}
function previewObject(){
 const def=originals.find(d=>d.id===previewId);if(def)return {p:preset(def),def};
 const custom=saved.find(b=>b.key===previewId);return custom?{p:custom.run,def:null}:null;
}
let previewRun=null;
function detalleBuild({p,def=null,pendientes=[],origen="guardada",acciones=""}){
 const clase=def?"PARTIDA GANADORA":origen==="importada"?"BUILD IMPORTADA":origen==="publica"?"BUILD PUBLICADA":"BUILD GUARDADA";
 const titulo=origen==="importada"?"h2":"h1";
 return `<div class="page-head"><div><div class="eyebrow">${esc(p.hero)} · ${clase}</div><${titulo}>${esc(p.name)}</${titulo}><p>${def?`${def.wins} victorias · ${def.prestige} de prestigio · ${def.hp} de salud · `:""}Nivel ${p.level??"sin registrar"}${p.day?` · Día ${p.day}`:""}${p.version?` · Versión ${esc(p.version)}`:""}</p></div><div class="action-row"><button class="outline" data-act="copiarCodigoBuild">Copiar código</button><button class="outline" data-act="goalFromBuild">Fijar como objetivo</button><button class="primary" data-act="useBuild" aria-describedby="build-uso-ayuda">Usar en mi mesa ${icon("arrow")}</button></div></div>
 <p id="build-uso-ayuda" class="quiet">Esto reemplaza tu mesa. Si contiene cambios, queda guardada en Builds.</p>
 ${acciones}<div id="build-copia" role="status"></div><div class="panel"><div class="panel-head"><h2>Orden de la mesa</h2><span>${used(p)} / ${p.capacity} huecos identificados</span></div>${pendientes.length?`<p class="quiet">Pendientes de confirmar en los huecos ${pendientes.map(o=>o.size===1?o.start+1:`${o.start+1}–${o.start+o.size}`).join(", ")}. Estos huecos quedan libres al usar una copia editable.</p>`:""}${boardHtml(p,false,pendientes)}</div>
 <div class="panel"><h2>Habilidades</h2>${pieceStrip(p,"skills",false)}</div>${p.stash.length?`<div class="panel"><h2>Baúl</h2>${pieceStrip(p,"stash",false)}</div>`:""}<div class="panel reading-panel">${readingPanel(p,false)}</div>${p.notes?`<div class="panel"><h2>Notas de la partida</h2><p class="notes">${esc(p.notes)}</p></div>`:""}`;
}
function buildsView(){
 const v=previewObject(),el=$("#builds");previewRun=v?.p||null;
 if(rutaBuildPublica()){mostrarBuildPublica(el);return;}
 vistaPublica=null;
 if(v){el.innerHTML=volverABuilds()+detalleBuild(v);}
 else{
 const tile=(id,p,c,meta)=>`<button class="build-tile" data-preview="${esc(id)}"><div>${c?art(c):icon("board")}</div><section><small>${esc(p.hero)}</small><h3>${esc(p.name)}</h3><p>${esc(meta)}</p></section><span class="tile-arrow">${icon("arrow")}</span></button>`;
 el.innerHTML=`<div class="page-head"><h1>Builds</h1><button class="outline" data-act="goMesa">Abrir mi mesa ${icon("arrow")}</button></div>${formularioCodigoBuild()}<section class="panel build-bank" aria-labelledby="banco-build-titulo"><h2 id="banco-build-titulo">Banco de builds</h2><label for="buscar-build-publica">Buscar por build, héroe o carta</label><input id="buscar-build-publica" type="search"><p id="banco-build-estado" class="quiet" role="status"></p><div id="builds-publicadas"></div></section><h2 class="list-title">Tus partidas ganadoras</h2><div class="build-grid">${originals.map(d=>tile(d.id,d,cards.get(d.cover),`${d.wins} victorias · ${d.prestige} de prestigio`)).join("")}</div><h2 class="list-title">Builds guardadas</h2>${saved.length?`<div class="build-grid">${saved.map(b=>tile(b.key,b.run,cards.get(b.run.board[0]?.id),`${used(b.run)} huecos ocupados · Nivel ${b.run.level??"sin registrar"}`)).join("")}</div>`:'<div class="empty"><h3>Aún no has guardado una build</h3><p>Usa «Guardar build» en Mi mesa para conservar una partida.</p></div>'}`;
 restaurarBuildImportada();
 pintarBancoBuilds();
 iniciarBancoBuilds();
 }
 paintArt(el);
}

function boardAddPosition(id){return placementPosition(run,{id},picking==="board"?pickPosition:null);}
function addCard(zone){
 const c=cards.get(detail.id),r=editarPartida("añadir",{id:c.id,tier:detail.tier,ench:detail.ench,zona:zone,posicion:zone==="board"&&picking==="board"?pickPosition:null},false,true);if(!r)return;
 selected={zone,key:r.adquirida.key};cerrarDialogo();if(picking){picking=null;go("mesa");}else if(currentView()==="mesa")runEditor();else if(currentView()==="rutas")rutasView();
 notice(c.es+" "+(zone==="stash"?"en el baúl":zone==="board"?"en la mesa":"en tus habilidades")+".");
}
function movePiece(source,target,pos,locate=false){if(!source)return;const r=editarPartida("mover",{source,target,pos},false);if(r){selectMesaPiece(target,source.key,locate);}}
function nudgeTarget(p,source,dir){
 if(!source||!["board","stash"].includes(source.zone)||![-1,1].includes(dir))return null;
 const o=p[source.zone].find(x=>x.key===source.key);if(!o)return null;
 let pos;
 if(source.zone==="stash"){
  pos=p.stash.indexOf(o)+dir;if(pos<0||pos>=p.stash.length)return null;
 }else{
  const len=cards.get(o.id).size;
  const beside=p.board.find(other=>dir<0?other.start+cards.get(other.id).size===o.start:other.start===o.start+len);
  pos=beside?beside.start:o.start+dir;if(pos<0||(!beside&&pos+len>p.capacity))return null;
 }
 const resultado=partida.preparar({accion:"mover",datos:{source,target:source.zone,pos},desde:p});
 return resultado.ok?pos:null;
}
function nudge(dir){
 const pos=nudgeTarget(run,selected,dir);if(pos!==null)movePiece(selected,selected.zone,pos);
}

function stashBuild(){return resultado(sistema.guardarBuild());}
function replaceCurrent(p){const r=sistema.cargar({instantanea:p});if(!resultado(r))return;selected=null;picking=null;resetRouteUi();go("mesa");notice((r.archivada?"Mesa cargada. La anterior sigue en Builds.":"Mesa cargada.")+(r.avisos?.length?" "+r.avisos.join(" "):""));}
function setGoal(p){if(resultado(sistema.fijarObjetivo({instantanea:p}))){go("mesa");notice("Objetivo guardado en tu mesa.");}}
function goalEntry(w){
 const c=cards.get(w.o.id),status=w.exact?"complete":w.match?"upgrade":"missing";
 const variant=o=>esc(o.tier)+(o.ench?" · "+esc(enchantNames[o.ench]||o.ench):"");
 const state=w.exact?"Completa":w.match?"Mejorar":"Por conseguir";
 return `<div class="goal-entry ${status}">
 <button class="goal-card" data-goal-index="${w.index}" data-card="${c.id}" aria-label="Consultar objetivo ${esc(c.es)}, ${w.o.tier}">${thumbArt(c,w.o.tier)}
 <span><strong>${esc(c.es)}</strong><small>Objetivo · ${variant(w.o)}</small>${w.match?`<small>${w.match.label} · ${variant(w.match.o)}</small>`:""}</span></button>
 <div class="goal-entry-footer"><span class="goal-state">${icon(w.exact?"check":w.match?"spark":"plus")} ${state}</span>${w.match?`<button class="text-btn goal-locate" data-locate="${w.match.o.key}" data-location="${w.match.zone}" aria-label="Localizar ${esc(c.es)} ${w.match.label.toLowerCase()}">Localizar ${icon("arrow")}</button>`:""}</div>
 </div>`;
}
function goalPanel(p){
 if(!p.goal)return '<div class="panel"><div class="panel-head"><h2>Build objetivo</h2><button class="outline" data-act="chooseGoal">Elegir build</button></div><p class="quiet">Compara tu mesa y tu baúl con una de tus builds.</p></div>';
 const wanted=compareGoal(p);
 const complete=wanted.filter(w=>w.exact).length,upgrade=wanted.filter(w=>w.match&&!w.exact).length,missing=wanted.length-complete-upgrade;
 const groups=[["Cartas objetivo",wanted.filter(w=>cards.get(w.o.id).tipo==="Objeto")],["Habilidades objetivo",wanted.filter(w=>cards.get(w.o.id).tipo==="Habilidad")]];
 return `<div class="panel goal"><div class="panel-head"><div><div class="eyebrow">BUILD OBJETIVO</div><h2>${esc(p.goal.name)}</h2><p>${complete} de ${wanted.length} piezas con la variante buscada</p></div><button class="outline" data-act="chooseGoal">Cambiar objetivo</button></div>
 <progress class="goal-progress" value="${complete}" max="${Math.max(wanted.length,1)}" aria-label="Piezas objetivo completas"></progress>
 <div class="goal-summary"><span>${complete} ${complete===1?"completa":"completas"}</span><span>${upgrade} por mejorar</span><span>${missing} por conseguir</span></div>
 ${groups.filter(([,items])=>items.length).map(([title,items])=>`<h3 class="goal-group-title">${title} <small>${items.filter(w=>w.exact).length}/${items.length}</small></h3><div class="goal-list">${items.map(goalEntry).join("")}</div>`).join("")}</div>`;
}
