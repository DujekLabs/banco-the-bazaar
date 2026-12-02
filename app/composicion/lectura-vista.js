function readingChip(o,editable,lugar){
 const c=cards.get(o.id),zone=readingZone(c);
 const attrs=editable?`data-piece="${esc(o.key)}" data-zone="${zone}" data-locate="${esc(o.key)}" data-location="${zone}"`:graphFichaAttrs(o);
 const nombre=lugar?`Ver ficha de ${c.es}, ${o.tier}, ${lugar}`:`${c.es}, ${o.tier}`;
 return `<button class="reading-chip ${norm(o.tier)}" ${attrs} aria-label="${esc(nombre)}">${thumbArt(c,o.tier)}<span>${esc(c.es)}</span></button>`;
}
function relationHtml(relation,editable){
 const chips=os=>os.map(o=>readingChip(o,editable)).join("");
 return `<li class="relation-row relation-${relation.kind}"><div class="relation-pieces">${chips(relation.from)}</div><div class="relation-arrow"><span>${esc(relation.label)}</span>${icon("arrow")}</div><div class="relation-pieces">${chips(relation.to)}</div><p>${relation.conditional?"Posible desencadenante · ":""}${effectText(relation.text)}</p></li>`;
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
function synergyGraph(graph){
 if(!graph.nodes.length)return '<p class="quiet">Añade objetos o habilidades para ver sus conexiones.</p>';
 const connected=new Set(graph.edges.flatMap(edge=>[edge.from,edge.to]));
 const first=graph.nodes.find(piece=>connected.has(piece.key))||graph.nodes[0];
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
function readingPanel(p,editable){
 const graph=graphData(p),relations=graph.relations,order=activationGroups(p),chips=os=>os.map(o=>readingChip(o,editable)).join("");
 return `<h2 id="synergy-title" tabindex="-1">Mapa de sinergias</h2><p class="reading-help">Elige un objeto o una habilidad para ver sus conexiones reconocidas.</p>
 ${synergyGraph(graph)}
 <details class="relation-details"><summary>Detalle de relaciones (${relations.length})</summary>${relations.length?`<ul class="relations-list">${relations.map(r=>relationHtml(r,editable)).join("")}</ul>`:'<p class="quiet">No se han identificado relaciones con las reglas actuales. Consulta las fichas.</p>'}</details>
 <div class="activation-reading"><h3>Orden base de activación</h3><p class="reading-help">Tiempos sin modificadores. No es el orden real del combate: la prisa, la carga, las activaciones por evento y el rival pueden cambiarlo.</p>
 ${order.groups.length?`<ol class="activation-grid">${order.groups.map(({seconds,pieces})=>`<li><strong>${seconds.toLocaleString("es-ES",{maximumFractionDigits:3})} s</strong>${pieces.length>1?'<small>Empate nominal</small>':""}<div class="relation-pieces">${chips(pieces)}</div></li>`).join("")}</ol>`:'<p class="quiet">No hay objetos con un tiempo base conocido.</p>'}
 ${order.withoutTime.length?`<h4>Sin tiempo base</h4><div class="relation-pieces">${chips(order.withoutTime)}</div>`:""}</div>`;
}
