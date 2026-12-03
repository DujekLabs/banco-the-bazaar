"use strict";
let selected=null, previewId=null, drag=null;
const temperatures={"frío":"Enfriado",calor:"Calentado","?":"Sin confirmar"};
function selectedPiece(p=run){return selected?p[selected.zone]?.find(o=>o.key===selected.key):null;}
function boardHtml(p,editable,pendientes=[]){
 const states=temperatureMap(p);
 const slots=Array.from({length:p.capacity},(_,i)=>{
  const ocupado=p.board.some(o=>i>=o.start&&i<o.start+cards.get(o.id).size);
  return editable&&!ocupado?`<button class="slot" style="grid-column:${i+1}" data-pos="${i}" aria-label="Hueco ${i+1}">＋</button>`:`<span class="slot" style="grid-column:${i+1}" aria-hidden="true"></span>`;
 }).join("");
 const objs=p.board.map(o=>{
  const c=cards.get(o.id),chosen=editable&&selected?.key===o.key;
  const temp=[...states.get(o.key)].map(t=>temperatures[t]).join(" y ");
  return `<button draggable="${editable}" class="board-card ${norm(o.tier)} ${chosen?"selected":""}" style="grid-column:${o.start+1}/span ${c.size}" data-piece="${o.key}" data-zone="board" data-pos="${o.start}" ${editable?`aria-pressed="${chosen}"`:""} aria-label="${esc(c.es)}, ${o.tier}, hueco ${o.start+1}${temp?", "+temp:""}">${nativeArt(c,o.tier)}<span class="board-word">${esc(c.es)}</span>${temp?`<span class="temp-pin" title="${temp}">${temp.includes("Enfriado")?"❄":""}${temp.includes("Calentado")?"♨":""}</span>`:""}</button>`;
 }).join("");
 const labels=Array.from({length:p.capacity},(_,i)=>`<span class="num">${i+1}</span>`).join("");
 const sockets=p.hero==="Jules"?`<div class="socket-row" style="--cap:${p.capacity}">${Array.from({length:p.capacity},(_,i)=>`<button class="socket s-${norm(p.sockets[i]||"vacio")}" data-socket="${i}" ${editable?"":"disabled"} aria-label="Temperatura del hueco ${i+1}: ${temperatures[p.sockets[i]]||"sin efecto"}" title="${i+1} · ${temperatures[p.sockets[i]]||"Sin efecto"}">${({"frío":"❄",calor:"♨","?":"?"})[p.sockets[i]]||"·"}</button>`).join("")}</div>`:"";
 const inciertas=pendientes.map(({start,size,id})=>`<span class="board-card build-pendiente" style="grid-column:${start+1}/span ${size}">${id?esc(cards.get(id).es):"Sin identificar"}</span>`).join("");
 return `<div class="board-scroll"><div class="board-frame" style="--cap:${p.capacity}"><div class="board-track">${slots}${objs}${inciertas}</div><div class="slot-labels">${labels}</div>${sockets}</div></div>`;
}
function pieceStrip(p,zone,editable,{arrastrar=editable}={}){
 if(!p[zone].length)return `<p class="quiet">${zone==="skills"?"Sin habilidades registradas.":"El baúl está vacío."}</p>`;
 return `<div class="strip">${p[zone].map(o=>{const c=cards.get(o.id);return `<button class="strip-card size-${c.size} ${selected?.key===o.key&&editable?"selected":""}" draggable="${editable&&arrastrar}" data-piece="${o.key}" data-zone="${zone}" ${editable?`aria-pressed="${selected?.key===o.key}"`:""}><span class="inventory-art">${nativeArt(c,o.tier)}</span><span><b>${esc(c.es)}</b><small>${esc(o.tier)}${o.ench?" · "+esc(enchantNames[o.ench]):""}</small></span></button>`;}).join("")}</div>`;
}
function editorTools(){
 const o=selectedPiece();if(!o)return "";
 const c=cards.get(o.id),z=selected.zone;
 const next=nextRarity(o);
 const izquierda=nudgeTarget(run,selected,-1),derecha=nudgeTarget(run,selected,1);
 return `<div class="selection"><div class="sel-info">${thumbArt(c,o.tier)}<span><strong>${esc(c.es)}</strong><small>${z==="board"?"Mesa · hueco "+(o.start+1):z==="stash"?"Baúl":"Habilidad"} · ${esc(o.tier)}${o.ench?" · "+esc(enchantNames[o.ench]):""}</small></span></div><div class="action-row">${next?`<button class="primary" data-act="upgradePiece">${icon("spark")} Subir a ${next}</button>`:""}<button class="outline" data-act="editPiece">Ver ficha y editar</button>${z!=="skills"?`<button class="icon-btn" data-nudge="-1" aria-label="Mover a la izquierda" ${izquierda===null?"disabled":""}>${icon("left")}</button><button class="icon-btn" data-nudge="1" aria-label="Mover a la derecha" ${derecha===null?"disabled":""}>${icon("right")}</button><button class="outline" data-transfer="${z==="board"?"stash":"board"}">${z==="board"?"Al baúl":"A la mesa"}</button>`:""}<button class="text-btn danger" data-act="removePiece">Quitar</button></div></div>`;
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
 const p=run,advertirHeroe=Boolean(p.route||routeOffers.length);
 $("#mesa").innerHTML=`<div class="page-head"><div><div class="eyebrow"><span class="rule"></span> CONSTRUCTOR</div><h1>Mi mesa</h1></div><div class="action-row"><button class="outline" data-act="newRun" title="Conserva la partida actual en Builds">Nueva partida</button><button class="outline" data-act="export">Exportar mesa</button><button class="outline" data-act="import">Importar</button><input id="file-import" type="file" accept=".json,application/json" hidden><button class="primary" data-act="saveBuild">${icon("book")} Guardar build</button></div></div>
 <div class="panel form-grid">${runField({key:"name",label:"Nombre de la partida",clase:"name-field",control:`<input id="run-name" data-run="name" aria-describedby="run-name-error" maxlength="${partida.limites.name}" value="${esc(p.name)}">`})}${runField({key:"hero",label:"Héroe",control:`<select id="run-hero" data-run="hero" aria-describedby="run-hero-error${advertirHeroe?" hero-change-help":""}">${options(heroesDisponibles,p.hero)}</select>`})}${[["day","Día"],["level","Nivel"],["capacity","Huecos"]].map(([k,l])=>runNumberField(p,k,l)).join("")}${advertirHeroe?'<p class="hero-change-help" id="hero-change-help">Si cambias de héroe, dejarás de seguir esta ruta y se descartarán las ofertas anotadas. La mesa, el baúl, las habilidades y el objetivo se conservan.</p>':""}</div>
 ${routeMesaSummary(p)}
 <div class="panel"><div class="panel-head"><div><h2>Tablero</h2><p>${used(p)} de ${p.capacity} huecos ocupados · ${p.capacity-used(p)} libres</p></div><button class="primary" data-picker="board">${icon("plus")} Objeto</button></div>${boardHtml(p,true)}${p.hero==="Jules"?`<p class="socket-help">Pulsa bajo cada hueco para alternar su temperatura. ❄ Enfriado · ♨ Calentado · ? Sin confirmar</p>`:""}${selected?.zone==="board"?editorTools():p.board.length?'<p class="quiet board-help">Selecciona una pieza para mejorarla, moverla o consultar sus efectos.</p>':""}</div>
 ${[["stash","Baúl","Objeto"],["skills","Habilidades","Habilidad"]].map(([z,title,add])=>`<div class="panel" data-dropzone="${z}"><div class="panel-head"><h2>${title} <small>${p[z].length}</small></h2><button class="outline" data-picker="${z}">${icon("plus")} ${add}</button></div>${pieceStrip(p,z,true)}${selected?.zone===z?editorTools():""}</div>`).join("")}
 ${goalPanel(p)}<div class="panel reading-panel">${readingPanel(p,true)}</div><div class="panel">${runField({key:"notes",label:"Notas de la partida",control:`<textarea id="run-notes" data-run="notes" aria-describedby="run-notes-error" maxlength="${partida.limites.notes}" rows="3" placeholder="Qué funcionó, qué te faltó…">${esc(p.notes)}</textarea>`})}</div><div class="panel"><div class="panel-head"><div><h2>Tus datos</h2><p>Descarga la partida y todas las builds guardadas, o borra los datos locales.</p></div><div class="action-row"><button class="outline" data-act="exportAll">Exportar todo</button><button class="text-btn danger" data-act="deleteAll">Borrar datos</button></div></div></div>`;
 paintArt($("#mesa"));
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
function movePiece(source,target,pos){if(!source)return;const r=editarPartida("mover",{source,target,pos},false);if(r){selectMesaPiece(target,source.key);}}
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
