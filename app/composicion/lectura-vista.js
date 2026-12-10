function readingChip(o,editable,lugar){
 const c=cards.get(o.id),zone=readingZone(c);
 const attrs=editable?`data-piece="${esc(o.key)}" data-zone="${zone}" data-locate="${esc(o.key)}" data-location="${zone}"`:graphFichaAttrs(o);
 const nombre=lugar?`Ver ficha de ${c.es}, ${o.tier}, ${lugar}`:`${c.es}, ${o.tier}`;
 return `<button class="reading-chip ${norm(o.tier)}" ${attrs} aria-label="${esc(nombre)}">${thumbArt(c,o.tier)}<span>${esc(c.es)}</span></button>`;
}
function relationHtml(relation,editable){
 const chips=os=>os.map(o=>`<div class="relation-located">${readingChip(o,editable)}<small>${esc(graphPieceLabel(o))}</small></div>`).join("");
 return `<li class="relation-row relation-${relation.kind}"><div class="relation-pieces">${chips(relation.from)}</div><div class="relation-arrow"><span>${esc(relation.label)}</span>${icon("arrow")}</div><div class="relation-pieces">${chips(relation.to)}</div><p>${relation.conditional?"Condicional · ":""}${effectText(relation.text)}</p></li>`;
}
function readingZone(c){return c.tipo==="Habilidad"?"skills":"board";}
function graphFichaAttrs(o){
 return `data-card="${esc(o.id)}" data-piece="${esc(o.key)}" data-zone="${readingZone(cards.get(o.id))}"`;
}
function graphPieceLabel(piece){
 const card=cards.get(piece.id);
 if(card.tipo==="Habilidad")return "Habilidad";
 return card.size===1?`Hueco ${piece.start+1}`:`Huecos ${piece.start+1}–${piece.start+card.size}`;
}
function graphNode(piece,activeKey){
 const card=cards.get(piece.id);
 return `<button class="graph-piece outline" data-graph-node="${esc(piece.key)}" aria-pressed="${piece.key===activeKey}">
 <span aria-hidden="true">${thumbArt(card,piece.tier)}</span><span><strong>${esc(card.es)}</strong><small>${esc(graphPieceLabel(piece))} · ${esc(piece.tier)}</small></span></button>`;
}
function graphTarget(piece){
 const lugar=graphPieceLabel(piece);
 return `<div class="graph-target">${readingChip(piece,false,lugar)}<small>${esc(lugar)}</small></div>`;
}
function graphLinks(title,edges,other,nodes){
 if(!edges.length)return "";
 const groups=new Map();
 for(const edge of edges){
  const key=other?edge[other]:null;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(edge);
 }
 return `<section class="graph-direction"><h4>${title}</h4>
 ${[...groups].map(([key,links])=>`<div class="graph-link">${key===null?"":graphTarget(nodes.get(key))}
 <ul>${links.map(link=>`<li><strong>${esc(link.label)}</strong>${link.conditional?'<span class="graph-condition">Condicional</span>':""}<p>${effectText(link.text)}</p></li>`).join("")}</ul></div>`).join("")}</section>`;
}
function graphConnections(piece,graph){
 const key=piece.key,card=cards.get(piece.id);
 const nodes=new Map(graph.nodes.map(node=>[node.key,node]));
 const incoming=[],outgoing=[],own=[];
 for(const edge of graph.edges){
  if(edge.from===key&&edge.to===key)own.push(edge);
  else if(edge.to===key)incoming.push(edge);
  else if(edge.from===key)outgoing.push(edge);
 }
 const groups=graphLinks("Recibe de",incoming,"from",nodes)+graphLinks("Afecta a",outgoing,"to",nodes)+graphLinks("Efectos propios",own,null,nodes);
 return `<section class="graph-connections" data-graph-connections="${esc(key)}">
 <div class="graph-connection-head"><h3>${esc(card.es)}</h3><button class="outline" ${graphFichaAttrs(piece)} aria-label="Ver ficha de ${esc(card.es)}">Ver ficha</button></div>
 ${groups?`<div class="graph-directions">${groups}</div>`:'<p class="quiet">Sin conexiones reconocidas.</p>'}</section>`;
}
function activeGraphPiece(graph,preferred){
 const connected=new Set(graph.edges.flatMap(edge=>edge.from===edge.to?[]:[edge.from,edge.to]));
 return graph.nodes.find(piece=>piece.key===preferred)||graph.nodes.find(piece=>connected.has(piece.key))||graph.nodes[0];
}
function synergyGraph(graph,preferred){
 const first=activeGraphPiece(graph,preferred);
 if(!first)return '<p class="quiet">Añade objetos o habilidades para ver sus conexiones.</p>';
 return `<section class="synergy-graph" aria-label="Conexiones por pieza">
 <div class="graph-pieces" role="group" aria-label="Piezas de la mesa y habilidades">${graph.nodes.map(piece=>graphNode(piece,first.key)).join("")}</div>
 <div class="graph-results" aria-live="polite">${graphConnections(first,graph)}</div>
 </section>`;
}
function focusGraph(control,mesa){
 if(control.getAttribute("aria-pressed")==="true")return;
 const root=control.closest(".synergy-graph");
 const key=control.dataset.graphNode;
 const graph=graphData(mesa);
 const piece=graph.nodes.find(node=>node.key===key);
 if(!piece)return;
 for(const button of root.querySelectorAll("[data-graph-node]")){
  button.setAttribute("aria-pressed",String(button.dataset.graphNode===key));
 }
 const results=root.querySelector(".graph-results");
 results.innerHTML=graphConnections(piece,graph);
 paintArt(results);

}
let combatSeconds=defaultCombatDuration;
const combatMetrics=[["dano","Daño directo"],["veneno","Veneno aplicado"],["quemadura","Quemadura aplicada"]];
const combatNumber=n=>n.toLocaleString("es-ES",{maximumFractionDigits:2});
function combatOutput(p){
 const {pieces,totals}=estimateCombat(p,combatSeconds);
 const metrics=combatMetrics.map(([key,label])=>`<div><dt>${label}</dt><dd>${combatNumber(totals[key])}</dd></div>`).join("");
 const rows=pieces.map(({piece,cycles,multi,values})=>{
  const amounts=combatMetrics.filter(([key])=>values[key]).map(([key,label])=>`${combatNumber(values[key])} ${label.toLowerCase()}`);
  return `<li><strong>${esc(cards.get(piece.id).es)}</strong><span>${esc(graphPieceLabel(piece))} · ${cycles} ${cycles===1?"ciclo":"ciclos"}${multi>1?` × ${multi} lanzamientos`:""}</span><span>${amounts.join(" · ")||"Sin aportación de daño calculada"}</span></li>`;
 }).join("");
 return `<dl class="combat-metrics">${metrics}</dl>${rows?`<details class="combat-breakdown"><summary>Aportación por objeto</summary><ul>${rows}</ul></details>`:'<p class="quiet">Añade objetos activos para estimar su aportación.</p>'}`;
}
function combatPanel(p){
 const durations=combatDurations.map(n=>`<option value="${n}" ${n===combatSeconds?"selected":""}>${n} s</option>`).join("");
 return `<section class="combat-reading">
 <div class="combat-heading"><h3>Daño estimado</h3><label>Duración <select data-combat-duration>${durations}</select></label></div>
 <div data-combat-output aria-live="polite">${combatOutput(p)}</div>
 <p class="reading-help">Estimación con tiempos base y sinergias calculables. Veneno y Quemadura muestran cargas aplicadas. El rival, los críticos y los efectos o encantamientos pendientes de modelar pueden cambiar el resultado.</p>
 </section>`;
}
function updateCombatPanel(control,p){
 const seconds=Number(control.value);
 if(!combatDurations.includes(seconds)||!p)return;
 combatSeconds=seconds;
 control.closest(".combat-reading").querySelector("[data-combat-output]").innerHTML=combatOutput(p);
 if(currentView()==="mesa")refreshMovePreview();
}
function readingPanel(p,editable,graph=graphData(p)){
 const relations=graph.relations,order=activationGroups(p),chips=os=>os.map(o=>readingChip(o,editable)).join("");
 return `<h2 id="synergy-title" tabindex="-1">Mapa de sinergias</h2>
 ${combatPanel(p)}<p class="reading-help">Selecciona una pieza para ver qué recibe y a quién afecta.</p>
 ${synergyGraph(graph,editable?selected?.key:null)}
 <details class="relation-details" ${editable&&relations.length?"open":""}><summary>Detalle de relaciones (${relations.length})</summary>${relations.length?`<ul class="relations-list">${relations.map(r=>relationHtml(r,editable)).join("")}</ul>`:'<p class="quiet">No se han identificado relaciones con las reglas actuales. Consulta las fichas.</p>'}</details>
 <div class="activation-reading"><h3>Orden base de activación</h3><p class="reading-help">Tiempos sin modificadores. No es el orden real del combate: la prisa, la carga, las activaciones por evento y el rival pueden cambiarlo.</p>
 ${order.groups.length?`<ol class="activation-grid">${order.groups.map(({seconds,pieces})=>`<li><strong>${seconds.toLocaleString("es-ES",{maximumFractionDigits:3})} s</strong>${pieces.length>1?'<small>Empate nominal</small>':""}<div class="relation-pieces">${chips(pieces)}</div></li>`).join("")}</ol>`:'<p class="quiet">No hay objetos con un tiempo base conocido.</p>'}
 ${order.withoutTime.length?`<h4>Sin tiempo base</h4><div class="relation-pieces">${chips(order.withoutTime)}</div>`:""}</div>`;
}
