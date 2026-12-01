"use strict";

let routeQuery="",routeRegisterQuery="",routePending=null,routePreviewMode="arrange";
const routeOfferFull=()=>routeOffers.length>=ruta.limiteOfertas;
const routeActive=p=>p.hero===routeGuide.hero&&p.route?.id===routeGuide.id;
function resetRouteUi(){routeQuery="";routeRegisterQuery="";routePending=null;}
function routeCardAttrs(id,tier,ench=""){return `data-card="${esc(id)}" data-route-tier="${esc(tier)}" data-route-ench="${esc(ench)}"`;}
function routeChip(key){const c=routeCard(key);return `<button class="route-chip" ${routeCardAttrs(c.id,c.base)}>${thumbArt(c,c.base)}<span>${esc(c.es)} <small>${c.size} h.</small></span></button>`;}
function routeOfferButton(id,cls="text-btn"){
 const c=cards.get(id);
 return `<button class="${cls}" data-route-offer-add="${esc(id)}" aria-label="Me ofrecen ${esc(c.es)}" ${routeOfferFull()?"disabled title=\"Has alcanzado el límite de ofertas. Quita una oferta para añadir otra.\"":""}>Me lo ofrecen</button>`;
}
function routeRegisterButton(id,cls="text-btn"){
 const c=cards.get(id);
 return `<button class="${cls}" data-route-register="${esc(id)}" aria-label="Ya tengo ${esc(c.es)}, registrar copia">Ya lo tengo</button>`;
}
function routeOpenRegister(id){
 const c=cards.get(id);if(!routeActive(run)||!c)return;
 picking=null;pickPosition=null;
 openCard(id,null,{tier:c.base,ench:""});
}
function routeAlternativeOptions(target,active){
 return target.alternatives.map(key=>{
  const c=routeCard(key);
  return `<span class="route-alt-option">${routeChip(key)}${active?routeOfferButton(c.id)+routeRegisterButton(c.id):""}</span>`;
 }).join("");
}
function routeOwnedAlternative({alternative}){
 if(!alternative)return "";
 const {o,zone}=alternative,c=cards.get(o.id);
 return `<div class="route-owned-alternative"><strong>Alternativa en tu ${zone==="stash"?"baúl":"mesa"}</strong><button class="route-need-card" data-route-edit="${esc(o.key)}" data-route-zone="${zone}">${thumbArt(c,o.tier)}<span><b>${esc(c.es)}</b><small>${esc(o.tier)} · Sustituto temporal</small></span></button></div>`;
}
function routeBoard(p,targets=null,real=false){
 const slots=Array.from({length:p.capacity},(_,i)=>`<span class="route-slot" style="grid-column:${i+1}" aria-hidden="true"></span>`).join("");
 const labels=Array.from({length:p.capacity},(_,i)=>`<span class="num">${i+1}</span>`).join("");
 const objects=targets||orderedBoard(p).map(o=>({...o,size:cards.get(o.id).size}));
 const tiles=objects.map(o=>{
  const c=cards.get(o.id),variant=targets?o.owned?.o:o;
  const status=targets?(!o.owned?(o.alternative?"Alternativa disponible":"Por conseguir"):o.needsUpgrade?`Mejorar · ${variant.tier}`:o.owned.zone==="board"?"En mesa":"En baúl"):o.tier;
  const state=targets?(!o.owned?(o.alternative?"covered":"missing"):o.needsUpgrade?"upgrade":o.owned.zone==="board"?"owned":"stash"):"owned";
  const chosen=real&&selected?.zone==="board"&&selected.key===o.key;
  const attrs=real?`data-piece="${esc(o.key)}" data-zone="board" aria-pressed="${chosen}"`:routeCardAttrs(o.id,variant?.tier||o.tier,variant?.ench||"");
  return `<button class="route-tile ${state} ${norm(variant?.tier||o.tier)} ${chosen?"selected":""}" style="grid-column:${o.start+1}/span ${o.size}" ${attrs} aria-label="${real?"Seleccionar":"Consultar ficha:"} ${esc(c.es)}, hueco ${o.start+1}${o.size>1?` a ${o.start+o.size}`:""}, ${esc(status)}">${nativeArt(c,variant?.tier||o.tier)}<span class="route-tile-label"><b>${esc(c.es)}</b><small>${esc(status)}${targets?` · Obj. ${esc(o.tier)}`:""}</small></span></button>`;
 }).join("");
 return `<div class="route-board-scroll"><div class="route-board-grid" style="--cap:${p.capacity}">${slots}${tiles}<div class="route-slot-labels">${labels}</div></div></div>`;
}
function routeMesaSummary(p){
 if(p.hero!==routeGuide.hero||!ruta.estadoGuia.compatible)return "";
 if(!routeActive(p))return `<div class="route-mesa-banner"><div><strong>¿Quieres una guía durante la partida?</strong><p>Ruta de Stelle: Despegue y aterrizaje.</p></div><button class="outline" data-act="goRoutes">Ver ruta ${icon("arrow")}</button></div>`;
 const {plan,branch}=routePlan(p),missing=routePurchaseList(p,plan),acquired=plan.order.length-missing.length;
 return `<div class="route-mesa-banner"><div><small>RUTA ACTIVA · ${esc(routeBranchName(branch))}</small><strong>${esc(plan.title)}</strong><p>${acquired}/${plan.order.length} piezas conseguidas${missing.length?` · Buscar: ${esc(routeCard(missing[0].key).es)}`:" · Revisa las mejoras"}</p></div><button class="primary" data-act="goRoutes">Continuar ruta ${icon("arrow")}</button></div>`;
}
function routeNeedList(p,plan){
 const pending=routePurchaseList(p,plan);
 if(!pending.length)return `<p class="quiet">Tienes todas las piezas de esta etapa. Revisa sus rarezas y posición.</p>`;
 return `<ol class="route-needs">${pending.map((t,i)=>{
  const item=routeGuide.items[t.key],c=routeCard(t.key);
  const alts=routeAlternativeOptions(t,routeActive(p));
  return `<li><div class="route-priority">${i+1}</div><div class="route-need-body"><button class="route-need-card" ${routeCardAttrs(c.id,t.tier)}>${thumbArt(c,t.tier)}<span><strong>${esc(c.es)}</strong><small>${esc(item.role)} · ${c.size} ${c.size===1?"hueco":"huecos"} · objetivo ${esc(t.tier)}</small></span></button><p>${esc(item.why)}</p>${routeOwnedAlternative(t)}${alts?`<div class="route-alts"><span>Alternativas compatibles con este tramo</span><div>${alts}</div></div>`:""}</div>${routeActive(p)?`<div class="route-need-actions">${routeOfferButton(c.id,"outline")}${routeRegisterButton(c.id,"outline")}</div>`:""}</li>`;
 }).join("")}</ol>`;
}
function routeUpgradesHtml(p,plan){
 const upgrades=routeUpgradeList(p,plan);
 return upgrades.length?`<ol class="route-compact-list">${upgrades.map(t=>{const c=routeCard(t.key),item=routeGuide.items[t.key],o=t.owned.o;return `<li><button class="route-need-card" data-route-edit="${esc(o.key)}" data-route-zone="${t.owned.zone}">${thumbArt(c,o.tier)}<span><strong>${esc(c.es)}</strong><small>${esc(o.tier)} → ${esc(t.tier)} · ${t.owned.zone==="board"?"Mesa":"Baúl"}</small></span></button><p>${esc(item.why)}</p></li>`;}).join("")}</ol>`:`<p class="quiet">Las mejoras aparecerán al registrar las piezas que ya tienes.</p>`;
}
function routeReservesHtml(p,plan){
 const future=routeFutureList(p,plan);
 return future.length?`<ul class="route-compact-list">${future.map(item=>`<li><div class="route-reserve-action">${routeChip(item.key)}${routeActive(p)?routeOfferButton(item.id)+routeRegisterButton(item.id):""}</div><p>${esc(item.why)}</p></li>`).join("")}</ul>`:`<p class="quiet">No hay reservas de etapas posteriores identificadas.</p>`;
}
function routeSkillsHtml(p,branch){
 const skills=[...routeGuide.skills].sort((a,b)=>Number(b.branches?.includes(branch)||false)-Number(a.branches?.includes(branch)||false));
 const active=routeActive(p);
 return `<div class="route-skill-grid">${skills.map(item=>{
  const c=cards.get(item.id),owned=p.skills.find(o=>o.id===item.id);
  const attrs=active&&owned?`data-route-edit="${esc(owned.key)}" data-route-zone="skills"`:routeCardAttrs(c.id,owned?.tier||c.base,owned?.ench||"");
  return `<div class="route-skill"><button class="route-need-card" ${attrs}>${thumbArt(c,owned?.tier||c.base)}<span><strong>${esc(c.es)}</strong><small>${owned?`Adquirida · ${esc(owned.tier)}`:esc(c.base)}</small></span></button><p>${esc(item.why)}</p>${active&&!owned?`<button class="outline route-skill-register" data-route-skill="${c.id}" aria-label="Registrar habilidad ${esc(c.es)}">Registrar habilidad</button>`:""}</div>`;
 }).join("")}</div>`;
}
function routeRoadmap(p,branch){
 const stages=[4,6,8,9,10].map(cap=>routePlan({...p,capacity:cap,route:{id:routeGuide.id,branch:branch==="core"?"auto":branch}}).plan);
 return `<details class="route-roadmap"><summary>Evolución de la ruta · 4 → 10 huecos</summary>${stages.map(l=>`<div class="route-roadmap-step"><strong>${l.cap} huecos · ${esc(l.title)}</strong><div class="route-chips">${l.order.map(routeChip).join("")}</div></div>`).join("")}</details>`;
}
function routeOfferResults(p){
 const plan=routePlan(p).plan,q=norm(routeQuery).trim();
 let results;
 if(q)results=consulta.buscarNombre({texto:routeQuery,tipo:"Objeto",maximo:12}).map(c=>({c,label:groups(c)}));
 else{
  const pending=routePurchaseList(p,plan),future=routeFutureList(p,plan);
  const candidates=[
   ...pending.map(t=>({id:t.id,label:t.alternative?"Objetivo con alternativa":"Objetivo pendiente"})),
   ...pending.flatMap(t=>t.alternatives.map(key=>({id:routeCard(key).id,label:`Alternativa a ${routeCard(t.key).es}`}))),
   ...future.map(t=>({id:t.id,label:"Reserva futura"}))
  ];
  const distinct=new Map();for(const candidate of candidates)if(!distinct.has(candidate.id))distinct.set(candidate.id,candidate);
  results=[...distinct.values()].slice(0,8).map(({id,label})=>({c:cards.get(id),label}));
 }
 const html=results.map(({c,label})=>`<button class="route-shop-result" data-route-offer-add="${c.id}" ${routeOfferFull()?"disabled":""} aria-label="Me ofrecen ${esc(c.es)} · ${esc(label)}">${thumbArt(c,c.base)}<span><strong>${esc(c.es)}</strong><small>${c.size} h. · ${esc(label)}</small></span>${icon("plus")}</button>`).join("");
 const status=results.length?`${results.length} ${results.length===1?"resultado mostrado":"resultados mostrados"}`:"No hay cartas que coincidan.";
 return {html,status};
}
function routeOfferList(p,plan){
 const ranked=rankedRouteOffers(p,plan,routeOffers);
 if(!ranked.length)return `<p class="quiet">Añade las cartas de la oferta de tienda. Se compararán sin tocar la mesa.</p>`;
 return `<div class="route-offers">${ranked.map(({offer,score,label,reason},i)=>{const c=cards.get(offer.id);return `<article class="route-offer ${i===0&&score>1?"recommended":""}"><div class="route-offer-head">${thumbArt(c,offer.tier)}<div><small>${i===0&&score>1?"PRIMERA OPCIÓN · ":""}${esc(label)}</small><strong>${esc(c.es)}</strong></div><button class="icon-btn" data-route-offer-remove="${esc(offer.key)}" aria-label="Quitar oferta ${esc(c.es)}">${icon("close")}</button></div><p>${esc(reason)}</p><div class="route-offer-controls"><label class="field">${sectionLabel("Rareza real")}<select data-route-offer-tier="${esc(offer.key)}">${options(tierNames.filter(t=>Object.hasOwn(c.tiers,t)),offer.tier)}</select></label><label class="field">${sectionLabel("Encantamiento real")}<select data-route-offer-ench="${esc(offer.key)}">${options([["","Ninguno"],...Object.keys(c.ench).map(k=>[k,enchantNames[k]||k])],offer.ench)}</select></label></div><button class="outline" data-route-preview="${esc(offer.key)}">Previsualizar cambio ${icon("arrow")}</button></article>`;}).join("")}</div>`;
}
function routePreviewProgress(p,plan){
 const matches=routeMatches({...p,stash:[]},plan);
 return {exact:matches.filter(t=>t.owned).length,alternatives:matches.filter(t=>t.alternative).length,total:matches.length};
}
function routePreviewMetrics(before,after,plan,changes){
 const a=routePreviewProgress(before,plan),b=routePreviewProgress(after,plan);
 const metric=(label,from,to,suffix="")=>`<div><span>${label}</span><strong aria-label="De ${from} a ${to}${suffix}">${from} ${icon("arrow")} ${to}${suffix}</strong></div>`;
 return `<div class="route-preview-metrics">${metric("Huecos ocupados",changes.occupiedBefore,changes.occupiedAfter," / "+after.capacity)}${metric("Objetivos en mesa",a.exact,b.exact," / "+b.total)}${metric("Alternativas en mesa",a.alternatives,b.alternatives)}</div><p class="reading-help">Comparación respecto a la etapa «${esc(plan.title)}». No estima el daño ni el resultado del combate.</p>`;
}
function routePreviewChanges(changes){
 const variant=o=>esc(o.tier)+(o.ench?" · "+esc(enchantNames[o.ench]||o.ench):"");
 const name=o=>`<span>${thumbArt(cards.get(o.id),o.tier)}<span><b>${esc(cards.get(o.id).es)}</b><small>${variant(o)}</small></span></span>`;
 const cell=(o,label)=>`<li>${name(o)}<strong>${label}</strong></li>`;
 const group=(label,items,empty)=>`<section class="route-diff-group"><h4>${label}</h4>${items.length?`<ul>${items.join("")}</ul>`:`<p class="quiet">${empty}</p>`}</section>`;
 const entries=changes.toBoard.map(o=>cell(o,`Hueco ${o.start+1}`));
 const exits=changes.toStash.map(o=>cell(o,"Al baúl"));
 const moves=changes.moved.map(({piece,from,to})=>cell(piece,`Hueco ${from+1} → ${to+1}`));
 const newStash=changes.newInStash.map(o=>cell(o,"Al baúl"));
 return `<div class="route-diff-groups">${group("Entran en mesa",entries,"Sin entradas")}${group("Pasan al baúl",exits,"Sin salidas")}${group("Cambian de posición",moves,"Sin cambios de posición")}${newStash.length?group("Compra al baúl",newStash,""):""}</div>`;
}
function routePreviewHtml(p){
 if(!routePending)return "";
 const {next,stashOnly,acquired,plan}=routePending;
 const organizeChanges=routeChanges(p,next),showChoices=Boolean(acquired&&(organizeChanges.toBoard.length||organizeChanges.toStash.length||organizeChanges.moved.length));
 const mode=acquired&&(!showChoices||routePreviewMode==="stash")?"stash":"arrange",after=mode==="stash"?stashOnly:next;
 const changes=routeChanges(p,after),placed=acquired&&after.board.some(o=>o.key===acquired.key);
 const noChange=!acquired&&!changes.changed;
 const title=acquired?`Si compras ${esc(cards.get(acquired.id).es)} · ${esc(acquired.tier)}`:"Organizar lo que ya tienes";
 const currentPlan=routePlan(p).plan;
 const modeButton=(value,label)=>`<button class="outline" data-route-preview-mode="${value}" aria-pressed="${mode===value}">${label}</button>`;
 const label=acquired?(mode==="stash"||!showChoices?"Ya lo compré · solo al baúl":placed?"Ya lo compré · registrar y colocar":"Ya lo compré · al baúl y reorganizar"):"Confirmar reorganización";
 return `<div class="route-preview" id="route-preview" aria-labelledby="route-preview-title"><div class="panel-head"><div><div class="eyebrow">SOLO PROPUESTA</div><h3 id="route-preview-title" tabindex="-1">${title}</h3><p>No se ha cambiado tu partida.</p></div><button class="icon-btn" data-route-action="cancelPreview" aria-label="Cerrar propuesta">${icon("close")}</button></div>
 ${currentPlan.id!==plan.id?`<p class="route-preview-pivot"><strong>Nueva etapa si confirmas:</strong> ${esc(currentPlan.title)} → ${esc(plan.title)}</p>`:""}
 ${showChoices?`<div class="route-preview-modes" role="group" aria-label="Destino de la compra">${modeButton("arrange","Colocar y reorganizar")}${modeButton("stash","Solo al baúl")}</div>`:""}
 ${noChange?'<p class="route-preview-no-change"><strong>La mesa ya está organizada.</strong> No hay cambios que confirmar.</p>':""}
 <div class="route-compare ${p.capacity>6?"route-compare-wide":""}"><section><h4>Mesa actual</h4>${routeBoard(p)}</section><section><h4>Mesa si confirmas</h4>${routeBoard(after)}</section></div>
 ${routePreviewMetrics(p,after,plan,changes)}${routePreviewChanges(changes)}
 <p class="quiet">Se conservan todas las piezas y encantamientos. No se vende nada.</p><div class="action-row">${noChange?"":`<button class="primary" data-route-confirm="${mode}">${label}</button>`}<button class="outline" data-route-action="cancelPreview">Cancelar</button></div></div>`;
}
function routeRegisterResults(){
 if(!routeRegisterQuery.trim())return '<p class="quiet">Busca cualquier objeto, incluso si no pertenece a la ruta.</p>';
 const results=consulta.buscarNombre({texto:routeRegisterQuery,tipo:"Objeto",maximo:12});
 return results.length?results.map(c=>`<button class="route-shop-result" data-route-register="${c.id}" aria-label="Registrar ${esc(c.es)}">${thumbArt(c,c.base)}<span><strong>${esc(c.es)}</strong><small>${c.size} h. · ${esc(groups(c))}</small></span>${icon("plus")}</button>`).join(""):'<p class="quiet">No hay objetos que coincidan.</p>';
}
function routeInventoryHtml(p){
 const editing=selected?.zone==="stash"&&selectedPiece(p);
 return `<div class="route-inventory"><div class="panel-head"><div><h3>Baúl real <small>${p.stash.length}</small></h3><p>Todos los objetos que tienes guardados.</p></div></div>${pieceStrip(p,"stash",true,{arrastrar:false})}
 ${editing?editorTools():""}
 <div class="route-register-panel"><h3>Registrar objeto</h3><p class="quiet">Solo objetos que ya tienes en el juego.</p><label class="search-field"><span class="filter-label">Buscar objeto para registrar</span><span class="searchbox">${icon("search")}<input id="route-register-search" data-route-inventory-search type="search" value="${esc(routeRegisterQuery)}" placeholder="Nombre en castellano o inglés…" autocomplete="off"></span></label><div id="route-register-results" class="route-shop-results" aria-live="polite">${routeRegisterResults()}</div></div></div>`;
}
function routeCounter(p,key,label){
 const max=partida.limites[key],canAdvance=Number.isInteger(p[key])&&p[key]<max;
 return `<div class="route-counter">${runNumberField(p,key,label)}<button class="outline route-counter-plus" data-route-increment="${key}" aria-label="Aumentar ${label.toLowerCase()} en uno" ${canAdvance?"":"disabled"}>+1</button></div>`;
}
function routeAdvance(key){
 if(!routeActive(run)||!Object.hasOwn(partida.limites,key)||!Number.isInteger(run[key])||run[key]>=partida.limites[key])return;
 if(editarPartida("dato",{campo:key,valor:run[key]+1},false)){routeRefresh();$(`[data-route-increment="${key}"]`)?.focus({preventScroll:true});}
}
function routeGuideHtml(p){
 const {plan,branch,choices}=routePlan(p),matches=routeMatches(p,plan),active=routeActive(p),acquired=matches.filter(t=>t.owned).length,covered=matches.filter(t=>t.alternative).length,auto=automaticRouteBranch(p);
 const tienda=active?routeOfferResults(p):null;
 const quickNav=active?`<div class="route-jumps" role="group" aria-label="Accesos de la ruta"><button class="outline" data-route-scroll="real">Mi inventario</button><button class="outline" data-route-scroll="shop">Ofertas (${routeOffers.length})</button><button class="outline" data-route-scroll="buy">Qué buscar</button><button class="outline" data-route-scroll="graph">Sinergias</button></div>`:"";
 const routeChoice=options(Object.entries(routeGuide.branches).map(([k,label])=>[k,k==="auto"?`${label} · ${routeBranchName(auto)}`:label]),p.route?.branch||"auto");
 return `<div class="panel route-state"><div class="panel-head"><div><div class="eyebrow">${active?"RUTA ACTIVA":"VISTA DE LA GUÍA"} · STELLE</div><h2>${esc(plan.title)}</h2><p>${p.capacity} huecos · ${acquired} de ${matches.length} piezas conseguidas</p></div>${active?`<button class="text-btn danger" data-route-action="stop">Dejar de seguir</button>`:`<button class="primary" data-route-action="follow" ${run.hero!==routeGuide.hero?"disabled":""}>Seguir esta ruta ${icon("arrow")}</button>`}</div>
 ${active?`<div class="route-controls">${routeCounter(p,"day","Día")}${routeCounter(p,"level","Nivel")}${routeCounter(p,"capacity","Huecos reales")}<label class="field route-select">${sectionLabel("Rama")}<select id="route-branch">${routeChoice}</select></label><label class="field route-select">${sectionLabel("Mesa de esta etapa")}<select id="route-variant">${choices.map(l=>`<option value="${l.id}" ${l.id===plan.id?"selected":""} ${l.condition&&!routeHasShiny(p)?"disabled":""}>${esc(l.title)}${l.condition&&!routeHasShiny(p)?" · requiere Brillante":""}</option>`).join("")}</select></label></div>`:""}
 ${active&&p.route.branch!=="auto"&&auto!=="core"&&auto!==branch&&((auto==="daga"&&ownsRouteCard(p,"dagger"))||(auto==="colchinilla"&&ownsRouteCard(p,"pill")&&ownsRouteCard(p,"anem"))||(auto==="delta"&&ownsRouteCard(p,"delta")))?`<div class="route-pivot">Tienes el núcleo de ${esc(routeBranchName(auto))}. <button class="outline" data-route-pivot="${auto}">Cambiar a esta rama</button></div>`:""}
 <progress class="goal-progress" value="${acquired}" max="${matches.length}" aria-label="Progreso de las piezas de la etapa"></progress><p class="reading-help">${matches.filter(t=>t.owned?.zone==="board").length} en mesa · ${matches.filter(t=>t.owned?.zone==="stash").length} en baúl · ${matches.filter(t=>!t.owned).length} por conseguir${covered?` · ${covered} con alternativa temporal disponible`:""}. El objetivo es una referencia, no tu inventario.</p>${quickNav}</div>
 <div class="panel route-tables"><div class="panel-head route-recommended-head"><div><h2>Mesa recomendada</h2><p>${routeBranchName(branch)===plan.title?"":esc(routeBranchName(branch))}</p></div>${active?`<button class="outline" data-route-action="organize" ${!p.board.length&&!p.stash.length?"disabled":""}>Organizar lo que tengo</button>`:""}</div>${routePurchaseList(p,plan).length?`<p class="route-next-buy"><strong>Primera prioridad:</strong> ${esc(routeCard(routePurchaseList(p,plan)[0].key).es)} <button class="text-btn" data-route-scroll="buy">Ver alternativas</button></p>`:""}${routeBoard(p,matches)}<div class="route-legend"><span class="owned">En mesa</span><span class="stash">En baúl</span><span class="upgrade">Por mejorar</span><span class="missing">Por conseguir</span>${covered?'<span class="covered">Alternativa disponible</span>':""}</div>

 <div class="panel-head route-real-head"><h2 id="route-real-title" tabindex="-1">${run.hero===routeGuide.hero?"Mi mesa real":"Mesa de ejemplo"}</h2><button class="outline" data-act="goMesa">Editar mi mesa</button></div>${p.board.length?routeBoard(p,null,active):`<p class="quiet">No hay objetos en la mesa · ${p.capacity} huecos libres.</p>`}${active?(selected?.zone==="board"&&selectedPiece(p)?editorTools():'<p class="quiet">Selecciona un objeto de tu mesa o baúl para moverlo o mejorarlo.</p>')+routeInventoryHtml(p):""}${routeRoadmap(p,branch)}</div>
 ${active?`<div class="panel route-shop"><div class="panel-head"><div><h2 id="route-shop-title" tabindex="-1">Me ofrecen estos objetos</h2><p>Selecciona hasta ${ruta.limiteOfertas} ofertas y su rareza. No conocemos los precios ni el oro de tu partida.</p></div>${routeOffers.length?`<button class="text-btn" data-route-action="clearOffers">Limpiar ofertas</button>`:""}</div><label class="search-field"><span class="filter-label">Buscar carta de la tienda</span><span class="searchbox">${icon("search")}<input id="route-search" type="search" placeholder="Buscar carta de la tienda…" value="${esc(routeQuery)}" autocomplete="off"></span></label><div class="route-store-count" role="status">${routeOffers.length} de ${ruta.limiteOfertas} ofertas anotadas</div><p id="route-shop-status" class="route-store-count" role="status">${esc(tienda.status)}</p><div id="route-shop-results" class="route-shop-results">${tienda.html}</div>${routeOfferList(p,plan)}${routePreviewHtml(p)}</div>`:""}
 <div class="panel" id="route-buy-list"><div class="panel-head"><div><h2 id="route-buy-title" tabindex="-1">Qué buscar en la tienda</h2><p>Prioridad editorial de compra y sustitutos para esta etapa.</p></div></div>${routeNeedList(p,plan)}</div>
 <div class="route-bottom-grid"><div class="panel"><h2>Prioridad de mejoras</h2>${routeUpgradesHtml(p,plan)}</div><div class="panel"><h2>Próximas compras</h2>${routeReservesHtml(p,plan)}</div></div>
 <div class="panel"><div class="panel-head"><div><h2>Habilidades al subir nivel</h2><p>Opciones de vuelo, prisa, escudo y crítico según la rama.</p></div></div>${routeSkillsHtml(p,branch)}</div>
 ${active?`<div class="panel reading-panel">${readingPanel(p,false)}</div>`:""}
 <details class="panel route-notes"><summary>Notas y variantes por verificar</summary><p>La guía aconseja considerar Pulidora Orbital pronto y no subir alguna pieza más allá de plata si se planea utilizarla. Nuestro banco no confirma el motivo ni una ventaja de mejora de Caja de Herramientas a plata.</p><p>El texto de Pegamento de Aviones muestra dos cifras sin unidad; no las convertimos en daño o escudo hasta verificarlo.</p><p>La variante Radar de Cúpula + Colchinilla + Anemómetro está pendiente: no hemos confirmado Multilanzamiento sobre otros objetos. No se recomendará de forma automática.</p><div class="route-chips">${routeGuide.layouts.find(l=>l.experimental).order.map(routeChip).join("")}</div><p>Esto es una guía de compras, no una simulación ni garantía de victoria.</p></details>`;
}
function rutasView(){
 const el=$("#rutas"),compatible=run.hero===routeGuide.hero,p=compatible?run:{...emptyRun(),capacity:run.capacity};
 if(!ruta.estadoGuia.compatible){el.innerHTML='<div class="page-head"><h1>Despegue y aterrizaje</h1></div><div class="panel"><h2>Guía pendiente de revisar</h2><p>El banco de cartas actual no es compatible con los objetos, habilidades o tamaños de esta guía. Puedes seguir utilizando tu mesa y el catálogo.</p></div>';return;}
 if(routePending&&routePending.base!==JSON.stringify(run))routePending=null;
 el.innerHTML=`<div class="page-head"><div><div class="eyebrow"><span class="rule"></span> GUÍA DE PARTIDA</div><h1>Despegue y aterrizaje</h1><p>Stelle · Sigue una ruta de compra desde el primer objeto hasta la mesa final.</p></div></div>${ruta.estadoGuia.versionDistinta?'<div class="pick-banner">Guía de otra versión del banco. Los identificadores y tamaños son compatibles, pero los consejos podrían requerir revisión.</div>':""}${!compatible?`<div class="pick-banner">Esta es una guía de Stelle. Tu partida es de ${esc(run.hero)}; puedes consultarla, pero no seguirla desde ese héroe.</div>`:""}${routeGuideHtml(p)}`;
 paintArt(el);
}
function routeRefresh(focusSearch=false){rutasView();if(focusSearch)$("#route-search")?.focus();}
function routeSetBranch(branch){if(!routeActive(run)||!Object.hasOwn(routeGuide.branches,branch))return;if(!resultado(sistema.seguir({eleccion:{...run.route,branch,variant:null}})))return;routePending=null;routeRefresh();}
function routeRegisterPending(mode){
 if(!routeActive(run)||!routePending)return;
 if(routePending.base!==JSON.stringify(run)){routePending=null;routeRefresh();notice("La partida ha cambiado. Vuelve a previsualizar.");return;}
 const acquired=routePending.acquired;
 if(!resultado(sistema.aceptar({propuesta:routePending,modo:mode})))return;
 selected=null;routePending=null;routeRefresh();
 $("#route-real-title")?.focus();
 notice(acquired?`${cards.get(acquired.id).es} registrado en tu partida.`:"Mesa reorganizada; se han conservado todas las piezas.");
}
function routeClick(d){
 if("routeRegister" in d){if(cards.get(d.routeRegister)?.tipo==="Objeto")routeOpenRegister(d.routeRegister);return true;}
 if("routeIncrement" in d){routeAdvance(d.routeIncrement);return true;}
 if(["buy","real","shop","graph"].includes(d.routeScroll)){const target=$({buy:"#route-buy-title",real:"#route-real-title",shop:"#route-shop-title",graph:"#synergy-title"}[d.routeScroll]);target?.scrollIntoView({block:"start"});target?.focus({preventScroll:true});return true;}
 if("routeAction" in d){
  const action=d.routeAction;
  if(action==="follow"&&run.hero===routeGuide.hero){if(!resultado(sistema.seguir({eleccion:{id:routeGuide.id,branch:"auto",variant:null}})))return true;resetRouteUi();routeRefresh();}
  else if(action==="stop"&&routeActive(run)){if(!resultado(sistema.seguir({eleccion:null})))return true;resetRouteUi();routeRefresh();}
  else if(action==="clearOffers"){changeOffer({accion:"limpiar"});routeQuery="";routePending=null;routeRefresh(true);}
  else if(action==="cancelPreview"){const origin=routePending?.offerKey?`[data-route-preview="${routePending.offerKey}"]`:'[data-route-action="organize"]';routePending=null;routeRefresh();$(origin)?.focus({preventScroll:true});}
  else if(action==="organize"&&routeActive(run)){const r=sistema.previsualizar({mesa:run});if(!r.ok){notice(r.mensaje);return true;}routePending=r;routePreviewMode="arrange";routeRefresh();$("#route-preview")?.scrollIntoView({block:"center"});$("#route-preview-title")?.focus({preventScroll:true});}
  return true;
 }
 if("routePivot" in d){routeSetBranch(d.routePivot);return true;}
 if("routeSkill" in d){if(routeActive(run)&&routeGuide.skills.some(s=>s.id===d.routeSkill)&&!run.skills.some(o=>o.id===d.routeSkill))routeOpenRegister(d.routeSkill);return true;}
 if("routeEdit" in d){openCardFromDataset(d);return true;}
 if("routeOfferAdd" in d){
  const c=cards.get(d.routeOfferAdd);if(routeActive(run)&&c?.tipo==="Objeto"&&!routeOfferFull()){if(!changeOffer({accion:"añadir",id:c.id}))return true;routeQuery="";routePending=null;routeRefresh(true);$(".route-shop")?.scrollIntoView({block:"start"});}return true;
 }
 if("routeOfferRemove" in d){if(!changeOffer({accion:"quitar",key:d.routeOfferRemove}))return true;routePending=null;routeRefresh(true);return true;}
 if("routePreview" in d){const o=routeOffers.find(o=>o.key===d.routePreview);if(routeActive(run)&&o){const r=projectRoutePurchase(run,o);if(!r.ok){notice(r.mensaje);return true;}routePending=r;routePreviewMode="arrange";routeRefresh();$("#route-preview")?.scrollIntoView({block:"center"});$("#route-preview-title")?.focus({preventScroll:true});}return true;}
 if("routePreviewMode" in d){if(routePending?.acquired&&["arrange","stash"].includes(d.routePreviewMode)){routePreviewMode=d.routePreviewMode;routeRefresh();$(`[data-route-preview-mode="${routePreviewMode}"]`)?.focus({preventScroll:true});}return true;}
 if("routeConfirm" in d){routeRegisterPending(d.routeConfirm);return true;}
 return false;
}
function routeChange(el){
 if(el.id==="route-branch"){routeSetBranch(el.value);return true;}
 if(el.id==="route-variant"){
  const l=routePlan(run).choices.find(l=>l.id===el.value);if(routeActive(run)&&l&&(!l.condition||routeHasShiny(run))){if(!resultado(sistema.seguir({eleccion:{...run.route,variant:l.id}})))return true;routePending=null;routeRefresh();}return true;
 }
 const key=el.dataset.routeOfferTier||el.dataset.routeOfferEnch;
 if(key){const o=routeOffers.find(v=>v.key===key),c=cards.get(o?.id);if(o&&c){if(!changeOffer({accion:"editar",key,...(el.dataset.routeOfferTier?{tier:el.value}:{ench:el.value})}))return true;routePending=null;routeRefresh();document.querySelector(`[data-route-offer-${el.dataset.routeOfferTier?"tier":"ench"}="${key}"]`)?.focus();}return true;}
 return false;
}
function routeSearch(el){
 if(el.id==="route-register-search"){routeRegisterQuery=el.value;const results=$("#route-register-results");results.innerHTML=routeRegisterResults();paintArt(results);return true;}
 if(el.id!=="route-search")return false;
 routeQuery=el.value;const results=$("#route-shop-results"),tienda=routeOfferResults(run);results.innerHTML=tienda.html;$("#route-shop-status").textContent=tienda.status;paintArt(results);return true;
}
