"use strict";

let routeOffers=[],routeQuery="",routePending=null;
const routeActive=p=>p.hero===routeGuide.hero&&p.route?.id===routeGuide.id;
function resetRouteUi(){routeOffers=[];routeQuery="";routePending=null;}
function routeCardAttrs(id,tier,ench=""){return `data-card="${esc(id)}" data-route-tier="${esc(tier)}" data-route-ench="${esc(ench)}"`;}
function routeChip(key){const c=routeCard(key);return `<button class="route-chip" ${routeCardAttrs(c.id,c.base)}>${art(c)}<span>${esc(c.es)} <small>${c.size} h.</small></span></button>`;}
function routeBoard(p,targets=null,real=false){
 const slots=Array.from({length:p.capacity},(_,i)=>`<span class="route-slot" style="grid-column:${i+1}">${i+1}</span>`).join("");
 const objects=targets||orderedBoard(p).map(o=>({...o,size:cards.get(o.id).size}));
 const tiles=objects.map(o=>{
  const c=cards.get(o.id),variant=targets?o.owned?.o:o;
  const status=targets?(!o.owned?"Buscar":o.needsUpgrade?`Mejorar · ${variant.tier}`:o.owned.zone==="board"?"En mesa":"En baúl"):o.tier;
  const state=targets?(!o.owned?"missing":o.needsUpgrade?"upgrade":o.owned.zone==="board"?"owned":"stash"):"owned";
  const attrs=real?`data-route-edit="${esc(o.key)}" data-route-zone="board"`:routeCardAttrs(o.id,variant?.tier||o.tier,variant?.ench||"");
  return `<button class="route-tile ${state} ${norm(variant?.tier||o.tier)}" style="grid-column:${o.start+1}/span ${o.size}" ${attrs} aria-label="${esc(c.es)}, hueco ${o.start+1}${o.size>1?` a ${o.start+o.size}`:""}, ${esc(status)}">${nativeArt(c,variant?.tier||o.tier)}<span class="route-tile-label"><b>${esc(c.es)}</b><small>${esc(status)}${targets?` · Obj. ${esc(o.tier)}`:""}</small></span></button>`;
 }).join("");
 return `<div class="route-board-scroll"><div class="route-board-grid" style="--cap:${p.capacity}">${slots}${tiles}</div></div>`;
}
function routeMesaSummary(p){
 if(p.hero!==routeGuide.hero)return "";
 if(!routeActive(p))return `<div class="route-mesa-banner"><div><strong>¿Quieres una guía durante la partida?</strong><p>Ruta de Stelle: Despegue y aterrizaje.</p></div><button class="outline" data-act="goRoutes">Ver ruta ${icon("arrow")}</button></div>`;
 const {plan,branch}=routePlan(p),missing=routePurchaseList(p,plan),acquired=plan.order.length-missing.length;
 return `<div class="route-mesa-banner"><div><small>RUTA ACTIVA · ${esc(routeBranchName(branch))}</small><strong>${esc(plan.title)}</strong><p>${acquired}/${plan.order.length} piezas conseguidas${missing.length?` · Buscar: ${esc(routeCard(missing[0].key).es)}`:" · Revisa las mejoras"}</p></div><button class="primary" data-act="goRoutes">Continuar ruta ${icon("arrow")}</button></div>`;
}
function routeNeedList(p,plan){
 const pending=routePurchaseList(p,plan);
 if(!pending.length)return `<p class="quiet">Tienes todas las piezas de esta etapa. Revisa sus rarezas y posición.</p>`;
 return `<ol class="route-needs">${pending.map((t,i)=>{
  const item=routeGuide.items[t.key],c=routeCard(t.key);
  const alts=(item.alts||[]).map(key=>routeChip(key)).join("");
  return `<li><div class="route-priority">${i+1}</div><div class="route-need-body"><button class="route-need-card" ${routeCardAttrs(c.id,t.tier)}>${art(c)}<span><strong>${esc(c.es)}</strong><small>${esc(item.role)} · ${c.size} ${c.size===1?"hueco":"huecos"} · objetivo ${esc(t.tier)}</small></span></button><p>${esc(item.why)}</p>${alts?`<div class="route-alts"><span>Alternativas temporales (si caben)</span><div>${alts}</div></div>`:""}</div>${routeActive(p)?`<button class="outline route-add-offer" data-route-offer-add="${c.id}">Me lo ofrecen</button>`:""}</li>`;
 }).join("")}</ol>`;
}
function routeUpgradesHtml(p,plan){
 const upgrades=routeUpgradeList(p,plan);
 return upgrades.length?`<ol class="route-compact-list">${upgrades.map(t=>{const c=routeCard(t.key),item=routeGuide.items[t.key],o=t.owned.o;return `<li><button class="route-need-card" data-route-edit="${esc(o.key)}" data-route-zone="${t.owned.zone}">${art(c)}<span><strong>${esc(c.es)}</strong><small>${esc(o.tier)} → ${esc(t.tier)} · ${t.owned.zone==="board"?"Mesa":"Baúl"}</small></span></button><p>${esc(item.why)}</p></li>`;}).join("")}</ol>`:`<p class="quiet">Las mejoras aparecerán al registrar las piezas que ya tienes.</p>`;
}
function routeReservesHtml(p,plan){
 const future=routeFutureList(p,plan),reserves=p.stash.filter(o=>routeKeys.has(o.id));
 return `${reserves.length?`<h4>En tu baúl</h4><div class="route-chips">${reserves.map(o=>{const c=cards.get(o.id);return `<button class="route-chip" ${routeCardAttrs(o.id,o.tier,o.ench)}>${art(c)}<span>${esc(c.es)}<small>${esc(o.tier)} · ${esc(routeGuide.items[routeKeys.get(o.id)].role)}</small></span></button>`;}).join("")}</div>`:""}
 ${future.length?`<h4>Si aparecen, considera reservar</h4><ul class="route-compact-list">${future.map(item=>`<li>${routeChip(item.key)}<p>${esc(item.why)}</p></li>`).join("")}</ul>`:`<p class="quiet">No hay reservas de etapas posteriores identificadas.</p>`}`;
}
function routeSkillsHtml(p,branch){
 const skills=[...routeGuide.skills].sort((a,b)=>Number(b.branches?.includes(branch)||false)-Number(a.branches?.includes(branch)||false));
 return `<div class="route-skill-grid">${skills.map(item=>{const c=cards.get(item.id),owned=p.skills.find(o=>o.id===item.id);return `<div class="route-skill"><button class="route-need-card" ${routeCardAttrs(c.id,owned?.tier||c.base,owned?.ench||"")}>${art(c)}<span><strong>${esc(c.es)}</strong><small>${owned?`Adquirida · ${esc(owned.tier)}`:esc(c.base)}</small></span></button><p>${esc(item.why)}</p></div>`;}).join("")}</div>`;
}
function routeRoadmap(p,branch){
 const stages=[4,6,8,9,10].map(cap=>routePlan({...p,capacity:cap,route:{id:routeGuide.id,branch:branch==="core"?"auto":branch}}).plan);
 return `<details class="route-roadmap"><summary>Evolución de la ruta · 4 → 10 huecos</summary>${stages.map(l=>`<div class="route-roadmap-step"><strong>${l.cap} huecos · ${esc(l.title)}</strong><div class="route-chips">${l.order.map(routeChip).join("")}</div></div>`).join("")}</details>`;
}
function routeOfferResults(p){
 const plan=routePlan(p).plan,q=norm(routeQuery).trim();
 const results=q?data.cartas.filter(c=>c.tipo==="Objeto"&&norm(c.es+" "+c.en).includes(q)).sort((a,b)=>Number(norm(b.es).startsWith(q))-Number(norm(a.es).startsWith(q))||a.es.localeCompare(b.es,"es")).slice(0,12):
  [...new Set([...routePurchaseList(p,plan).map(t=>t.id),...routeFutureList(p,plan).map(t=>t.id)])].map(id=>cards.get(id)).slice(0,8);
 return results.length?results.map(c=>`<button class="route-shop-result" data-route-offer-add="${c.id}" ${routeOffers.length>=8?"disabled":""}>${art(c)}<span><strong>${esc(c.es)}</strong><small>${c.size} h. · ${esc(groups(c))}</small></span>${icon("plus")}</button>`).join(""):`<p class="quiet">No hay cartas que coincidan.</p>`;
}
function routeOfferList(p,plan){
 const ranked=rankedRouteOffers(p,plan,routeOffers);
 if(!ranked.length)return `<p class="quiet">Añade las cartas de la oferta de tienda. Se compararán sin tocar la mesa.</p>`;
 return `<div class="route-offers">${ranked.map(({offer,score,label,reason},i)=>{const c=cards.get(offer.id);return `<article class="route-offer ${i===0&&score>1?"recommended":""}"><div class="route-offer-head">${art(c)}<div><small>${i===0&&score>1?"PRIMERA OPCIÓN · ":""}${esc(label)}</small><strong>${esc(c.es)}</strong></div><button class="icon-btn" data-route-offer-remove="${esc(offer.key)}" aria-label="Quitar oferta ${esc(c.es)}">${icon("close")}</button></div><p>${esc(reason)}</p><div class="route-offer-controls"><label class="field">${sectionLabel("Rareza real")}<select data-route-offer-tier="${esc(offer.key)}">${options(tierNames.filter(t=>Object.hasOwn(c.tiers,t)),offer.tier)}</select></label><label class="field">${sectionLabel("Encantamiento real")}<select data-route-offer-ench="${esc(offer.key)}">${options([["","Ninguno"],...Object.keys(c.ench).map(k=>[k,enchantNames[k]||k])],offer.ench)}</select></label></div><button class="outline" data-route-preview="${esc(offer.key)}">Previsualizar cambio ${icon("arrow")}</button></article>`;}).join("")}</div>`;
}
function routePreviewHtml(p){
 if(!routePending)return "";
 const {next,acquired,plan}=routePending,changes=routeChanges(p,next),placed=acquired&&next.board.some(o=>o.key===acquired.key);
 const names=items=>items.map(o=>cards.get(o.id).es).join(", ");
 return `<div class="route-preview" id="route-preview"><div class="panel-head"><div><div class="eyebrow">SOLO PROPUESTA</div><h3>${acquired?`Si compras ${esc(cards.get(acquired.id).es)}`:"Organizar lo que ya tienes"}</h3><p>Objetivo de etapa: ${esc(plan.title)}. No se ha cambiado tu partida.</p></div><button class="icon-btn" data-route-action="cancelPreview" aria-label="Cerrar propuesta">${icon("close")}</button></div>${routeBoard(next)}<div class="route-preview-changes"><p><strong>Entran en mesa:</strong> ${esc(names(changes.toBoard)||"Ninguna pieza nueva")}</p><p><strong>Pasan al baúl:</strong> ${esc(names(changes.toStash)||"Ninguna")}</p>${acquired&&!placed?`<p><strong>Compra al baúl:</strong> ${esc(cards.get(acquired.id).es)}</p>`:""}</div><p class="quiet">Se conservan todas las piezas y encantamientos. No se vende nada.</p><div class="action-row"><button class="primary" data-route-confirm="arrange">${acquired?(placed?"Ya lo compré · registrar y colocar":"Ya lo compré · registrar en baúl"):"Confirmar reorganización"}</button>${placed?`<button class="outline" data-route-confirm="stash">Ya lo compré · solo al baúl</button>`:""}</div></div>`;
}
function routeGuideHtml(p){
 const {plan,branch,choices}=routePlan(p),matches=routeMatches(p,plan),active=routeActive(p),acquired=matches.filter(t=>t.owned).length,auto=automaticRouteBranch(p);
 const routeChoice=options(Object.entries(routeGuide.branches).map(([k,label])=>[k,k==="auto"?`${label} · ${routeBranchName(auto)}`:label]),p.route?.branch||"auto");
 return `<div class="panel route-state"><div class="panel-head"><div><div class="eyebrow">${active?"RUTA ACTIVA":"VISTA DE LA GUÍA"} · STELLE</div><h2>${esc(plan.title)}</h2><p>${p.capacity} huecos · ${acquired} de ${matches.length} piezas conseguidas</p></div>${active?`<button class="text-btn danger" data-route-action="stop">Dejar de seguir</button>`:`<button class="primary" data-route-action="follow" ${run.hero!==routeGuide.hero?"disabled":""}>Seguir esta ruta ${icon("arrow")}</button>`}</div>
 ${active?`<div class="route-controls"><label class="field">${sectionLabel("Día")}<input type="number" min="1" max="99" data-run="day" value="${p.day??""}"></label><label class="field">${sectionLabel("Nivel")}<input type="number" min="1" max="99" data-run="level" value="${p.level??""}"></label><label class="field">${sectionLabel("Huecos reales")}<input type="number" min="1" max="10" data-run="capacity" value="${p.capacity}"></label><label class="field route-select">${sectionLabel("Rama")}<select id="route-branch">${routeChoice}</select></label><label class="field route-select">${sectionLabel("Mesa de esta etapa")}<select id="route-variant">${choices.map(l=>`<option value="${l.id}" ${l.id===plan.id?"selected":""} ${l.condition&&!routeHasShiny(p)?"disabled":""}>${esc(l.title)}${l.condition&&!routeHasShiny(p)?" · requiere Brillante":""}</option>`).join("")}</select></label></div>`:""}
 ${active&&p.route.branch!=="auto"&&auto!=="core"&&auto!==branch&&((auto==="daga"&&ownsRouteCard(p,"dagger"))||(auto==="colchinilla"&&ownsRouteCard(p,"pill")&&ownsRouteCard(p,"anem"))||(auto==="delta"&&ownsRouteCard(p,"delta")))?`<div class="route-pivot">Tienes el núcleo de ${esc(routeBranchName(auto))}. <button class="outline" data-route-pivot="${auto}">Cambiar a esta rama</button></div>`:""}
 <progress class="goal-progress" value="${acquired}" max="${matches.length}" aria-label="Progreso de las piezas de la etapa"></progress><p class="reading-help">${matches.filter(t=>t.owned?.zone==="board").length} en mesa · ${matches.filter(t=>t.owned?.zone==="stash").length} en baúl · ${matches.filter(t=>!t.owned).length} por conseguir. El objetivo es una referencia, no tu inventario.</p></div>
 <div class="panel route-tables"><div class="panel-head"><h2>${run.hero===routeGuide.hero?"Mi mesa real":"Mesa de ejemplo"}</h2><button class="outline" data-act="goMesa">Editar mi mesa</button></div>${routeBoard(p,null,run.hero===routeGuide.hero)}<div class="panel-head route-recommended-head"><div><h2>Mesa recomendada</h2><p>${esc(routeBranchName(branch))} · ${esc(plan.title)}</p></div>${active?`<button class="outline" data-route-action="organize" ${!p.board.length&&!p.stash.length?"disabled":""}>Organizar lo que tengo</button>`:""}</div>${routeBoard(p,matches)}<div class="route-legend"><span class="owned">En mesa</span><span class="stash">En baúl</span><span class="upgrade">Por mejorar</span><span class="missing">Por conseguir</span></div>${routeRoadmap(p,branch)}</div>
 ${active?`<div class="panel route-shop"><div class="panel-head"><div><h2>Me ofrecen estos objetos</h2><p>Selecciona hasta ocho ofertas y su rareza. No conocemos los precios ni el oro de tu partida.</p></div>${routeOffers.length?`<button class="text-btn" data-route-action="clearOffers">Limpiar ofertas</button>`:""}</div><label class="searchbox">${icon("search")}<input id="route-search" type="search" placeholder="Buscar carta de la tienda…" value="${esc(routeQuery)}" autocomplete="off" aria-label="Buscar carta de la tienda"></label><div id="route-shop-results" class="route-shop-results">${routeOfferResults(p)}</div>${routeOfferList(p,plan)}${routePreviewHtml(p)}</div>`:""}
 <div class="panel"><div class="panel-head"><div><h2>Qué buscar en la tienda</h2><p>Prioridad editorial de compra y sustitutos para esta etapa.</p></div></div>${routeNeedList(p,plan)}</div>
 <div class="route-bottom-grid"><div class="panel"><h2>Prioridad de mejoras</h2>${routeUpgradesHtml(p,plan)}</div><div class="panel"><h2>Baúl y próximas compras</h2>${routeReservesHtml(p,plan)}</div></div>
 <div class="panel"><div class="panel-head"><div><h2>Habilidades al subir nivel</h2><p>Opciones de vuelo, prisa, escudo y crítico según la rama.</p></div></div>${routeSkillsHtml(p,branch)}</div>
 <details class="panel route-notes"><summary>Notas y variantes por verificar</summary><p>La guía aconseja considerar Pulidora Orbital pronto y no subir alguna pieza más allá de plata si se planea utilizarla. Nuestro banco no confirma el motivo ni una ventaja de mejora de Caja de Herramientas a plata.</p><p>El texto de Pegamento de Aviones muestra dos cifras sin unidad; no las convertimos en daño o escudo hasta verificarlo.</p><p>La variante Radar de Cúpula + Colchinilla + Anemómetro está pendiente: no hemos confirmado Multilanzamiento sobre otros objetos. No se recomendará de forma automática.</p><div class="route-chips">${routeGuide.layouts.find(l=>l.experimental).order.map(routeChip).join("")}</div><p>Esto es una guía de compras, no una simulación ni garantía de victoria.</p></details>`;
}
function rutasView(){
 const el=$("#rutas"),compatible=run.hero===routeGuide.hero,p=compatible?run:{...emptyRun(),capacity:run.capacity};
 if(routePending&&routePending.base!==JSON.stringify(run))routePending=null;
 el.innerHTML=`<div class="page-head"><div><div class="eyebrow"><span class="rule"></span> GUÍA DE PARTIDA</div><h1>Despegue y aterrizaje</h1><p>Stelle · Sigue una ruta de compra desde el primer objeto hasta la mesa final.</p></div><button class="outline" data-act="goMesa">Mi mesa ${icon("arrow")}</button></div>${!compatible?`<div class="pick-banner">Esta es una guía de Stelle. Tu partida es de ${esc(run.hero)}; puedes consultarla, pero no seguirla desde ese héroe.</div>`:""}${routeGuideHtml(p)}`;
 paintArt(el);
}
function routeRefresh(focusSearch=false){rutasView();if(focusSearch)$("#route-search")?.focus();}
function routeSetBranch(branch){if(!routeActive(run)||!Object.hasOwn(routeGuide.branches,branch))return;setRun({...run,route:{...run.route,branch,variant:null}});routePending=null;routeRefresh();}
function routeRegisterPending(mode){
 if(!routeActive(run)||!routePending)return;
 if(routePending.base!==JSON.stringify(run)){routePending=null;routeRefresh();notice("La partida ha cambiado. Vuelve a previsualizar.");return;}
 const next=mode==="stash"?routePending.stashOnly:routePending.next;
 if(!validateRun(next))return;
 const acquired=routePending.acquired,offerKey=routePending.offerKey;
 setRun(next);selected=null;routeOffers=routeOffers.filter(o=>o.key!==offerKey);routePending=null;routeRefresh();
 notice(acquired?`${cards.get(acquired.id).es} registrado en tu partida.`:"Mesa reorganizada; se han conservado todas las piezas.");
}
function routeClick(d){
 if("routeAction" in d){
  const action=d.routeAction;
  if(action==="follow"&&run.hero===routeGuide.hero){setRun({...run,route:{id:routeGuide.id,branch:"auto",variant:null}});resetRouteUi();routeRefresh();}
  else if(action==="stop"&&routeActive(run)){const {route,...next}=run;setRun(next);resetRouteUi();routeRefresh();}
  else if(action==="clearOffers"){resetRouteUi();routeRefresh(true);}
  else if(action==="cancelPreview"){routePending=null;routeRefresh();}
  else if(action==="organize"&&routeActive(run)){const {plan}=routePlan(run);routePending={base:JSON.stringify(run),plan,next:routeArrangement(run,plan)};routeRefresh();$("#route-preview")?.scrollIntoView({block:"center"});}
  return true;
 }
 if("routePivot" in d){routeSetBranch(d.routePivot);return true;}
 if("routeEdit" in d){const o=run[d.routeZone]?.find(v=>v.key===d.routeEdit);if(o)openCard(o.id,{zone:d.routeZone,key:o.key});return true;}
 if("routeOfferAdd" in d){
  const c=cards.get(d.routeOfferAdd);if(routeActive(run)&&c?.tipo==="Objeto"&&routeOffers.length<8){routeOffers.push({key:uid(),id:c.id,tier:c.base,ench:""});routeQuery="";routePending=null;routeRefresh(true);$(".route-shop")?.scrollIntoView({block:"start"});}return true;
 }
 if("routeOfferRemove" in d){routeOffers=routeOffers.filter(o=>o.key!==d.routeOfferRemove);routePending=null;routeRefresh();return true;}
 if("routePreview" in d){const o=routeOffers.find(o=>o.key===d.routePreview);if(routeActive(run)&&o){routePending={base:JSON.stringify(run),offerKey:o.key,...projectRoutePurchase(run,o)};routeRefresh();$("#route-preview")?.scrollIntoView({block:"center"});}return true;}
 if("routeConfirm" in d){routeRegisterPending(d.routeConfirm);return true;}
 return false;
}
function routeChange(el){
 if(el.id==="route-branch"){routeSetBranch(el.value);return true;}
 if(el.id==="route-variant"){
  const l=routePlan(run).choices.find(l=>l.id===el.value);if(routeActive(run)&&l&&(!l.condition||routeHasShiny(run))){setRun({...run,route:{...run.route,variant:l.id}});routePending=null;routeRefresh();}return true;
 }
 const key=el.dataset.routeOfferTier||el.dataset.routeOfferEnch;
 if(key){const o=routeOffers.find(v=>v.key===key),c=cards.get(o?.id);if(o&&c){if(el.dataset.routeOfferTier&&Object.hasOwn(c.tiers,el.value))o.tier=el.value;else if(el.dataset.routeOfferEnch&&(el.value===""||Object.hasOwn(c.ench,el.value)))o.ench=el.value;routePending=null;routeRefresh();}return true;}
 return false;
}
function routeSearch(el){if(el.id!=="route-search")return false;routeQuery=el.value;const results=$("#route-shop-results");results.innerHTML=routeOfferResults(run);paintArt(results);return true;}
