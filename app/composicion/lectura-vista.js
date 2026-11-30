function readingChip(o,editable){
 const c=cards.get(o.id),zone=c.tipo==="Habilidad"?"skills":"board";
 const attrs=editable?`data-piece="${esc(o.key)}" data-zone="${zone}" data-locate="${esc(o.key)}" data-location="${zone}"`:graphFichaAttrs(o);
 return `<button class="reading-chip ${norm(o.tier)}" ${attrs} aria-label="${esc(c.es)}, ${esc(o.tier)}">${thumbArt(c,o.tier)}<span>${esc(c.es)}</span></button>`;
}
function relationHtml(relation,editable){
 const chips=os=>os.map(o=>readingChip(o,editable)).join("");
 return `<li class="relation-row relation-${relation.kind}"><div class="relation-pieces">${chips(relation.from)}</div><div class="relation-arrow"><span>${esc(relation.label)}</span>${icon("arrow")}</div><div class="relation-pieces">${chips(relation.to)}</div><p>${relation.conditional?"Posible desencadenante · ":""}${effectText(relation.text)}</p></li>`;
}
function graphFichaAttrs(o){
 return `data-card="${esc(o.id)}" data-ficha-tier="${esc(o.tier)}" data-ficha-ench="${esc(o.ench||"")}"`;
}
const graphKinds={flight:"Vuelo", "flight-target":"Destino de vuelo",cold:"Enfriado",heat:"Calentado",charge:"Carga / enfriamiento",haste:"Prisa",multi:"Multilanzamiento",use:"Al usar",burn:"Quemadura",scale:"Escalado",shield:"Escudo",poison:"Veneno"};
// Graph geometry is measured in reference slots (100 units), not fixed CSS pixels.
function graphLayout(nodes,hasEdges=true){
 const cardHeight=330,gap=18,cols=Math.ceil(nodes.length/2),middle=hasEdges?220:24;
 const rows=[nodes.slice(0,cols),nodes.slice(cols)],widthOf=o=>Math.max(150,cards.get(o.id).size*100+20);
 const rowWidth=row=>row.reduce((sum,o)=>sum+widthOf(o)+gap,0)-gap;
 const width=Math.max(440,...rows.map(rowWidth))+28,height=nodes.length===1?cardHeight+(hasEdges?120:0)+28:2*cardHeight+middle+28;
 const positions=new Map();
 for(const [row,pieces] of rows.entries()){
  let x=(width-rowWidth(pieces))/2;
  for(const o of pieces){const w=widthOf(o);positions.set(o.key,{x,y:14+row*(cardHeight+middle),row,w,h:cardHeight});x+=w+gap;}
 }
 return {width,height,positions};
}
const graphLength=n=>`calc(var(--game-slot) * ${n/100})`;
function graphEdgePath(a,b,index,count){
 const offset=(index-(count-1)/2)*Math.min(7,70/Math.max(1,count-1)),ax=a.x+a.w/2+offset,bx=b.x+b.w/2-offset,
  ay=a.row===0?a.y+a.h:a.y,by=b.row===0?b.y+b.h:b.y,sign=a.row===0?1:-1;
 if(a===b)return `M ${ax-17} ${ay} C ${ax-47} ${ay+sign*(66+index*10)}, ${ax+47} ${ay+sign*(66+index*10)}, ${ax+17} ${ay}`;
 if(a.row===b.row){
  const depth=Math.min(112,36+Math.abs(ax-bx)*.13)+offset;
  return `M ${ax} ${ay} C ${ax} ${ay+sign*depth}, ${bx} ${by+sign*depth}, ${bx} ${by}`;
 }
 const bend=36+offset+(a.x<=b.x?12:-12),mid=(ay+by)/2;
 return `M ${ax} ${ay} C ${ax+bend} ${mid}, ${bx+bend} ${mid}, ${bx} ${by}`;
}
function graphLines(g,layout){
 const groups=new Map();
 for(const edge of g.edges){const k=[edge.from,edge.to].sort().join("|");if(!groups.has(k))groups.set(k,[]);groups.get(k).push(edge);}
 const paths=[...groups.values()].flatMap(group=>group.map((e,i)=>{const a=layout.positions.get(e.from),b=layout.positions.get(e.to);
  return `<path class="graph-edge relation-${esc(e.kind)} ${e.conditional?"conditional":""}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" data-edge-label="${esc(e.label)}" data-edge-conditional="${e.conditional}" d="${graphEdgePath(a,b,i,group.length)}" marker-end="url(#graph-arrow)"><title>${esc(e.label)} · ${esc(e.text)}${e.conditional?" (posible)":""}</title></path>`;
 })).join("");
 return `<svg class="graph-lines" aria-hidden="true" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}"><defs><marker id="graph-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#f0d8ad"/></marker></defs>${paths}</svg>`;
}
function graphNode(o,position,connected){
 const c=cards.get(o.id),label=c.tipo==="Habilidad"?"Habilidad":`Hueco ${o.start+1}${c.size>1?"–"+(o.start+c.size):""}`;
 return `<div class="graph-node" data-graph-node="${esc(o.key)}" data-graph-name="${esc(c.es)}" style="left:${graphLength(position.x)};top:${graphLength(position.y)};width:${graphLength(position.w)};height:${graphLength(position.h)}">
 <button class="graph-card ${norm(o.tier)}" ${graphFichaAttrs(o)} aria-label="Consultar ${esc(c.es)}, ${esc(o.tier)}, ${esc(label)}"><span class="graph-art-stage">${nativeArt(c,o.tier)}</span><strong>${esc(c.es)}</strong><small>${esc(label)} · ${esc(o.tier)}</small></button>
 <button class="graph-node-focus outline" data-graph-focus="${esc(o.key)}" aria-pressed="false" aria-label="Resaltar conexiones de ${esc(c.es)}">${connected?"Conexiones":"Sin conexiones"}</button></div>`;
}
function synergyGraph(g){
 if(!g.nodes.length)return '<p class="quiet">Añade objetos o habilidades para ver sus conexiones.</p>';
 const layout=graphLayout(g.nodes,g.edges.length>0),connected=new Set(g.edges.flatMap(e=>[e.from,e.to])),kinds=[...new Set(g.edges.map(e=>e.kind))];
 return `<div class="synergy-graph" aria-label="Grafo de sinergias de la mesa"><div class="graph-toolbar"><span class="graph-count">${g.nodes.length} fichas · ${g.edges.length} conexiones</span><button class="outline" data-graph-focus="" aria-pressed="true">Ver todas</button></div>
 <p class="reading-help">Pulsa «Conexiones» en una ficha para destacar sus entradas y salidas; pulsa su imagen para consultar sus efectos.</p>
 <div class="graph-legend">${kinds.map(k=>`<span class="relation-${esc(k)}"><i></i>${esc(graphKinds[k]||k)}</span>`).join("")}<span><i class="conditional"></i>Posible o condicionada</span></div>
 <div class="graph-scroll" tabindex="0" role="region" aria-label="Grafo desplazable"><div class="graph-canvas" style="width:${graphLength(layout.width)};height:${graphLength(layout.height)}">${graphLines(g,layout)}${g.nodes.map(o=>graphNode(o,layout.positions.get(o.key),connected.has(o.key))).join("")}</div></div>
 <p class="graph-status" role="status">Todas las conexiones visibles. ${g.nodes.length-connected.size} fichas sin conexión reconocida.</p><div class="graph-focus-details" hidden></div></div>`;
}
function focusGraph(control){
 const root=control.closest(".synergy-graph");if(!root)return;
 const key=control.getAttribute("aria-pressed")==="true"?"":control.dataset.graphFocus;
 const related=new Set(key?[key]:[]),matching=[];
 const nodes=[...root.querySelectorAll(".graph-node")],names=new Map(nodes.map(n=>[n.dataset.graphNode,n.dataset.graphName]));
 for(const edge of root.querySelectorAll(".graph-edge")){
  const visible=!key||edge.dataset.from===key||edge.dataset.to===key;
  edge.classList.toggle("graph-muted",!visible);edge.classList.toggle("graph-highlight",Boolean(key&&visible));
  if(key&&visible){related.add(edge.dataset.from);related.add(edge.dataset.to);matching.push(edge.dataset);}
 }
 for(const node of nodes){node.classList.toggle("graph-muted",Boolean(key&&!related.has(node.dataset.graphNode)));node.classList.toggle("graph-selected",node.dataset.graphNode===key);}
 for(const button of root.querySelectorAll("[data-graph-focus]"))button.setAttribute("aria-pressed",String(button.dataset.graphFocus===key));
 const count=matching.length,status=root.querySelector(".graph-status");if(status)status.textContent=key?`${count} conexiones de la ficha seleccionada. ${count?"Flechas entrantes y salientes resaltadas.":"No se reconoce ninguna interacción de esta pieza."}`:"Todas las conexiones visibles.";
 const details=root.querySelector(".graph-focus-details");
 if(details){
  details.hidden=!key;
  details.innerHTML=key?`<h4>${esc(names.get(key))} · conexiones destacadas</h4>${matching.length?`<ul>${matching.map(e=>`<li><strong>${esc(names.get(e.from))} → ${esc(names.get(e.to))}</strong><span>${esc(e.edgeLabel)}${e.edgeConditional==="true"?" · Posible":""}</span></li>`).join("")}</ul>`:'<p class="quiet">No se ha reconocido ninguna relación para esta ficha.</p>'}`:"";
 }
}
function readingPanel(p,editable){
 const graph=graphData(p),relations=graph.relations,order=activationGroups(p),chips=os=>os.map(o=>readingChip(o,editable)).join("");
 return `<h2 id="synergy-title" tabindex="-1">Mapa de sinergias</h2><p class="reading-help">Grafo de sinergias · ${relations.length} ${relations.length===1?"relación reconocida":"relaciones reconocidas"}. Las flechas muestran qué piezas influyen en otras. Incluye toda la mesa y las habilidades; no el baúl. No simula el combate ni cubre efectos no interpretados.</p>
 ${synergyGraph(graph)}
 <details class="relation-details"><summary>Detalle de relaciones (${relations.length})</summary>${relations.length?`<ul class="relations-list">${relations.map(r=>relationHtml(r,editable)).join("")}</ul>`:'<p class="quiet">No se han identificado relaciones con las reglas actuales. Consulta las fichas.</p>'}</details>
 <div class="activation-reading"><h3>Orden base de activación</h3><p class="reading-help">Tiempos sin modificadores. No es el orden real del combate: la prisa, la carga, las activaciones por evento y el rival pueden cambiarlo.</p>
 ${order.groups.length?`<ol class="activation-grid">${order.groups.map(({seconds,pieces})=>`<li><strong>${seconds.toLocaleString("es-ES",{maximumFractionDigits:3})} s</strong>${pieces.length>1?'<small>Empate nominal</small>':""}<div class="relation-pieces">${chips(pieces)}</div></li>`).join("")}</ol>`:'<p class="quiet">No hay objetos con un tiempo base conocido.</p>'}
 ${order.withoutTime.length?`<h4>Sin tiempo base</h4><div class="relation-pieces">${chips(order.withoutTime)}</div>`:""}</div>`;
}
