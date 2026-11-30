"use strict";
const filters={q:"",hero:"",kind:"",size:"",tier:"",tag:"",effect:"",pool:"normal",sort:"featured",page:1};
const effects={Quemadura:/quem|ardient/,Vuelo:/volar|volador|vuel[oa]|aterriz|despeg/,Congelación:/congela/,Enfriado:/enfriad/,Calentado:/calentad/,Escudo:/escud/,Curación:/curacion|cura\b|curas|curar/,Regeneración:/regenera/,Prisa:/apresur|prisa/,Carga:/\bcarga|cargan/,Veneno:/veneno|envenen/,Crítico:/critic/,Ralentización:/ralenti/,Multilanzamiento:/multilanzamiento/,Daño:/dano/,Destrucción:/destru|destrui/};
const favourites=["Balloon Engine","Sorbet","Flame Jet Drone","Refrigerator","Searing Flames","Rice Cooker","MagShield","Skillet","Solar Drone","Freefall Simulator","Rice","Hot Wheels","Dragon Heart"];
const featured=new Map(favourites.map((n,i)=>[byEnglish.get(n)?.id,i]));
const indexCards=data.cartas.map(c=>{
 const text=norm(Object.values(c.tiers).flatMap(t=>t.efectos.map(e=>e[1])).join(" "));
 return {c,terms:norm([c.es,c.en,...c.tags,...c.tags.map(t=>tagNames[t]),...c.heroes,groups(c)].join(" ")),effects:Object.keys(effects).filter(k=>effects[k].test(text))};
});
let slide=0, mobileFilters=false,picking=null,pickPosition=null,detail=null;
function heroHtml(){
 const b=originals[slide],cover=byEnglish.get(b.cover);
 return `<div class="hero scene-${b.id}"><div class="hero-pic">${art(cover,"",false)}</div><div class="hero-shade"></div><div class="hero-content"><span class="hero-over">${icon("trophy")} BUILD GANADORA <b>·</b> ${esc(b.hero.toUpperCase())}</span><h1>${esc(b.name)}</h1><p>${b.wins} victorias <i>·</i> ${b.prestige} de prestigio <i>·</i> Nivel ${b.level}</p><button class="hero-btn" data-preview="${b.id}">Ver mesa ${icon("arrow")}</button></div><div class="hero-controls"><button data-slide="-1" aria-label="Build anterior">${icon("left")}</button><span>${slide+1} / ${originals.length}</span><button data-slide="1" aria-label="Build siguiente">${icon("right")}</button></div></div>`;
}
function cardSize(c){return c.tipo==="Habilidad"?"Habilidad":c.size===1?"Pequeño":c.size===2?"Mediano":"Grande";}
function sectionLabel(name){return `<span class="filter-label">${name}</span>`;}
function selFilter(key,label,opts){return `<label class="field">${sectionLabel(label)}<select data-filter="${key}">${options(opts,filters[key])}</select></label>`;}
function filterHtml(){
 const heroes=[["","Todos los héroes"],["Stelle","Stelle"],["Jules","Jules"],["Common","Comunes"]];
 return `<div class="filter-heading"><strong>${icon("filter")}Filtros</strong><button class="text-btn" data-act="clear">Limpiar</button></div><fieldset>${sectionLabel("Héroe")}<div class="hero-options">${heroes.map(([v,n])=>`<label><input type="radio" name="heroe" data-filter="hero" value="${v}" ${filters.hero===v?"checked":""}>${n}</label>`).join("")}</div></fieldset><div class="filter-stack">
 ${selFilter("effect","Efecto",[["","Todos los efectos"],...Object.keys(effects).sort((a,b)=>a.localeCompare(b,"es"))])}
 ${selFilter("tag","Etiqueta",[["","Todas las etiquetas"],...Object.entries(tagNames).sort((a,b)=>a[1].localeCompare(b[1],"es"))])}
 ${selFilter("tier","Rareza disponible",[["","Todas las rarezas"],...tierNames])}
 ${selFilter("size","Tamaño",[["","Todos los tamaños"],["1","Pequeño · 1 hueco"],["2","Mediano · 2 huecos"],["3","Grande · 3 huecos"]])}
 ${selFilter("pool","Disponibilidad",[["normal","Cartas normales"],["all","Normales y especiales"],["special","Solo especiales"]])}</div>`;
}
function catalog(){
 const el=$("#catalogo");
 el.innerHTML=`<div id="escaparate">${heroHtml()}</div><div class="section-title"><div><div class="eyebrow"><span class="rule"></span> BANCO DE CARTAS</div><h2>Catálogo</h2></div><div class="searchbox">${icon("search")}<input type="search" id="buscar" autocomplete="off" aria-label="Buscar por nombre en español o inglés" placeholder="Buscar en español o inglés…" value="${esc(filters.q)}"><kbd>/</kbd></div></div><div id="pick-banner"></div><div class="cat-layout"><aside id="filters" class="filters ${mobileFilters?"opened":""}" aria-label="Filtros de cartas">${filterHtml()}</aside><div class="results"><div class="toolsrow"><div class="kind-group" aria-label="Tipo de carta">${[["","Todas"],["Objeto","Objetos"],["Habilidad","Habilidades"]].map(([v,n])=>`<button data-kind="${v}" aria-pressed="${filters.kind===v}">${n}</button>`).join("")}</div><button class="filter-toggle outline" data-act="filterToggle" aria-expanded="${mobileFilters}">${icon("filter")} Filtros</button><label class="sort"><span>Orden</span><select data-filter="sort" aria-label="Orden de las cartas">${options([["featured","Destacadas"],["az","Nombre A–Z"],["za","Nombre Z–A"],["size","Tamaño"]],filters.sort)}</select></label></div><div id="hits" role="status"></div><div class="cards-grid" id="cards-grid"></div><div id="pages"></div></div></div>`;
 paintArt(el);updateResults();
}
function updateResults(){
 const q=norm(filters.q).trim().split(/\s+/).filter(Boolean);
 const items=indexCards.filter(({c,terms,effects:fx})=>
  (filters.pool==="all"||(filters.pool==="special")===c.especial)&&(!filters.hero||c.heroes.includes(filters.hero)||(filters.hero!=="Common"&&c.heroes.includes("Common")))&&(!filters.kind||c.tipo===filters.kind)&&(!filters.size||c.size===Number(filters.size))&&(!filters.tier||Object.hasOwn(c.tiers,filters.tier))&&(!filters.tag||c.tags.includes(filters.tag))&&(!filters.effect||fx.includes(filters.effect))&&q.every(s=>terms.includes(s))).map(v=>v.c);
 items.sort((a,b)=>{
  const alpha=a.es.localeCompare(b.es,"es");
  if(filters.sort==="featured")return (featured.get(a.id)??999)-(featured.get(b.id)??999)||alpha;
  if(filters.sort==="size")return a.size-b.size||alpha;
  return filters.sort==="za"?-alpha:alpha;
 });
 const pageSize=24,totalPages=Math.max(1,Math.ceil(items.length/pageSize));filters.page=Math.min(filters.page,totalPages);
 const start=(filters.page-1)*pageSize;
 $("#hits").textContent=`${items.length} ${items.length===1?"carta":"cartas"}${filters.hero&&filters.hero!=="Common"?" · Incluye comunes":""}`;
 $("#pick-banner").innerHTML=picking?`<div class="pick-banner"><strong>${picking==="skills"?"Elige una habilidad":picking==="stash"?"Elige un objeto para el baúl":"Elige un objeto para la mesa"}</strong><button class="text-btn" data-act="cancelPick">Volver a mi mesa</button></div>`:"";
 $("#cards-grid").innerHTML=items.length?items.slice(start,start+pageSize).map(c=>`<button class="card" data-card="${c.id}" aria-label="Ver ${esc(c.es)}"><span class="card-art">${art(c)}<span class="kind-symbol" title="${esc(c.tipo)}">${icon(c.tipo==="Habilidad"?"spark":"cards")}</span></span><span class="card-copy"><span class="card-meta">${esc(groups(c))}<span class="meta-dot">·</span>${cardSize(c)}</span><strong>${esc(c.es)}</strong><span class="rarity ${norm(c.base)}"><i></i>${esc(c.base)}${c.especial?" · Especial":""}</span></span></button>`).join(""):`<div class="empty"><h3>No hay cartas con estos filtros</h3><button class="outline" data-act="clear">Limpiar filtros</button></div>`;
 paintArt($("#cards-grid"));
 $("#pages").innerHTML=totalPages>1?`<div class="pager"><button class="outline" data-page="${filters.page-1}" ${filters.page===1?"disabled":""}>${icon("left")} Anterior</button><span>Página ${filters.page} de ${totalPages}</span><button class="outline" data-page="${filters.page+1}" ${filters.page===totalPages?"disabled":""}>Siguiente ${icon("right")}</button></div>`:"";
}
function openCard(id,context=null){
 const c=cards.get(id);if(!c)return;
 const obj=context?run[context.zone].find(v=>v.key===context.key):null;
 detail={id,tier:obj?.tier||(filters.tier&&c.tiers[filters.tier]?filters.tier:c.base),ench:obj?.ench||"",context}; drawDetail();
 if(!$("#ficha").open)$("#ficha").showModal();
}
function drawDetail(){
 const c=cards.get(detail.id),t=c.tiers[detail.tier],enc=c.ench[detail.ench]?.[detail.tier]||[],ctx=detail.context;
 const effectLine=([k,txt])=>`<li><span class="effect-tag">${esc(({Active:"Activo",Passive:"Pasivo",Quest:"Misión"})[k]||"Efecto")}</span>${esc(txt)}</li>`;
 $("#ficha-body").innerHTML=`<button class="dialog-x icon-btn" data-act="close" aria-label="Cerrar ficha">${icon("close")}</button><div class="detail-top"><div class="detail-img">${art(c,"",false)}</div><div><div class="eyebrow">${esc(groups(c))} · ${esc(c.tipo)}</div><h2 id="ficha-titulo">${esc(c.es)}</h2><p class="en-name" lang="en">${esc(c.en)}</p><div class="chips">${[...(c.size?[cardSize(c)+" · "+c.size+(c.size===1?" hueco":" huecos")]:[]),...c.tags.map(x=>tagNames[x]||x)].map(x=>`<span>${esc(x)}</span>`).join("")}</div></div></div><div class="detail-body">${c.especial?'<p class="special-note">Carta especial. La vía de obtención está por confirmar.</p>':""}<div class="tier-tabs" aria-label="Rareza">${Object.keys(c.tiers).map(n=>`<button class="tier ${norm(n)}" data-tier="${n}" aria-pressed="${n===detail.tier}">${esc(n)}</button>`).join("")}</div><div class="effects-head"><h3>Efectos</h3>${t.segundos!=null?`<span>${icon("clock")} ${String(t.segundos).replace(".",",")} s</span>`:""}</div><ul class="effect-list">${t.efectos.map(effectLine).join("")}</ul>${c.nota?`<p>${esc(c.nota)}</p>`:""}${Object.keys(c.ench).length?`<label class="field">${sectionLabel("Encantamiento")}<select id="detalle-enc">${options([["","Sin encantamiento"],...Object.keys(c.ench).map(k=>[k,enchantNames[k]||k])],detail.ench)}</select></label>${enc.length?`<ul class="ench-list">${enc.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>`:""}`:""}<details class="comparison"><summary>Comparar rarezas</summary>${Object.entries(c.tiers).map(([n,v])=>`<div><b class="rarity ${norm(n)}"><i></i>${n}</b><span>${v.segundos!=null?esc(String(v.segundos).replace(".",","))+" s · ":""}${v.efectos.map(e=>esc(e[1])).concat((c.ench[detail.ench]?.[n]||[]).map(esc)).join("<br>")}</span></div>`).join("")}</details></div><div class="detail-actions">${ctx?`<button class="primary" data-act="applyPiece">${icon("check")} Guardar cambios</button>`:c.tipo==="Habilidad"?`<button class="primary" data-add="skills">${icon("plus")} Añadir habilidad</button>`:`<button class="${picking==="stash"?"outline":"primary"}" data-add="board">${icon("plus")} Añadir a la mesa</button><button class="${picking==="stash"?"primary":"outline"}" data-add="stash">${icon("case")} Al baúl</button>`}</div>`;
 paintArt($("#ficha-body"));
}
