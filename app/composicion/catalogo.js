let slide=0, mobileFilters=false,picking=null,pickPosition=null;
function heroHtml(){
 const b=originals[slide],cover=cards.get(b.cover);
 return `<div class="hero scene-${b.id}"><div class="hero-pic">${art(cover,"",false)}</div><div class="hero-shade"></div><div class="hero-content"><span class="hero-over">${icon("trophy")} BUILD GANADORA <b>·</b> ${esc(b.hero.toUpperCase())}</span><h1>${esc(b.name)}</h1><p>${b.wins} victorias <i>·</i> ${b.prestige} de prestigio <i>·</i> Nivel ${b.level}</p><button class="hero-btn" data-preview="${b.id}">Ver mesa ${icon("arrow")}</button></div><div class="hero-controls"><button data-slide="-1" aria-label="Build anterior">${icon("left")}</button><span>${slide+1} / ${originals.length}</span><button data-slide="1" aria-label="Build siguiente">${icon("right")}</button></div></div>`;
}
function cardSize(c){return c.tipo==="Habilidad"?"Habilidad":c.size===1?"Pequeño":c.size===2?"Mediano":"Grande";}
function sectionLabel(name){return `<span class="filter-label">${name}</span>`;}
function permiteAtajoNucleos(){return filters.hero==="Dooley"&&picking!=="skills";}
function selFilter(key,label,opts,ayuda=""){
 const control=`<label class="field">${sectionLabel(label)}<select data-filter="${key}" ${ayuda?`aria-describedby="filter-help-${key}"`:""}>${options(opts,filters[key])}</select></label>`;
 return ayuda?`<div>${control}<p id="filter-help-${key}" class="filter-hint">${esc(ayuda)}</p></div>`:control;
}
function filterHtml(){
 const heroes=[["","Todos los héroes"],...heroesDisponibles.map(h=>[h,h]),["Common","Comunes"]];
 return `<div class="filter-heading"><strong>${icon("filter")}Filtros</strong><button class="text-btn" data-act="clear">Limpiar</button></div><fieldset><legend class="filter-label">Héroe</legend><div class="hero-options">${heroes.map(([v,n])=>`<label><input type="radio" name="heroe" data-filter="hero" value="${esc(v)}" ${filters.hero===v?"checked":""}>${esc(n)}</label>`).join("")}</div><label class="shared-option" ${heroesDisponibles.includes(filters.hero)?"":"hidden"}><input type="checkbox" data-filter="shared" ${filters.shared?"checked":""}>Incluir comunes</label></fieldset><div class="filter-stack"><button class="outline cores-shortcut" data-act="showCores" ${permiteAtajoNucleos()?"":"hidden"}>Ver núcleos de Dooley</button>
 ${selFilter("effect","Efecto",[["","Todos los efectos"],...consulta.efectos.slice().sort((a,b)=>a.localeCompare(b,"es"))])}
 ${selFilter("tag","Etiqueta",[["","Todas las etiquetas"],...Object.entries(tagNames).sort((a,b)=>a[1].localeCompare(b[1],"es"))])}
 ${selFilter("tier","Rareza de aparición",[["","Todas las rarezas"],...tierNames],"Solo la rareza con la que aparece. Las mejoras están en la ficha.")}
 ${selFilter("size","Tamaño de carta",[["","Todos los tamaños"],["1","Pequeño · 1 hueco"],["2","Mediano · 2 huecos"],["3","Grande · 3 huecos"]])}
 ${selFilter("pool","Disponibilidad",[["normal","Cartas normales"],["all","Normales y especiales"],["special","Solo especiales"]])}</div>`;
}
const kindOptions=[
 ["Objeto","Cartas","cards"],
 ["Habilidad","Habilidades","spark"],
 ["","Cartas y habilidades","grid"]
];
function pickerBanner(){
 if(!picking)return "";
 const board=picking==="board";
 const title=picking==="skills"?"Elige una habilidad":picking==="stash"?"Elige un objeto para el baúl":"Elige un objeto para la mesa";
 const context=pickPosition===null?`${run.capacity-used(run)} ${run.capacity-used(run)===1?"hueco libre":"huecos libres"}`:`Colocación desde el hueco ${pickPosition+1}`;
 return `<div class="pick-banner"><div><strong>${title}</strong>${board?`<p class="pick-context">${context} · comprueba el espacio contiguo.</p>`:""}</div>${board?`<label class="fit-option"><input type="checkbox" data-filter="fitsOnly" ${filters.fitsOnly?"checked":""}> Solo objetos que caben</label>`:""}<button class="text-btn" data-act="cancelPick">Volver a mi mesa</button></div>`;
}
function catalog(){
 const el=$("#catalogo");
 el.innerHTML=`<div class="section-title">
 <div><h2>Catálogo</h2></div>
 <label class="search-field"><span class="filter-label">Buscar por nombre, etiqueta o efecto</span><span class="searchbox">${icon("search")}<input type="search" id="buscar" autocomplete="off" placeholder="Nombre o efecto…" value="${esc(filters.q)}"><kbd aria-hidden="true">/</kbd></span></label>
 </div><div id="pick-banner">${pickerBanner()}</div>
 <div class="catalog-kinds" role="group" aria-label="Qué quieres consultar">${kindOptions.map(([value,name,glyph])=>`<button data-kind="${value}" aria-pressed="${filters.kind===value}">${icon(glyph)}<span>${name}<span class="kind-count"></span></span></button>`).join("")}</div>
 <div class="cat-layout">
 <button class="filter-toggle outline" data-act="filterToggle" aria-controls="filters" aria-expanded="${mobileFilters}">${icon("filter")} Filtros</button>
 <aside id="filters" class="filters ${mobileFilters?"opened":""}" aria-label="Filtros de cartas">${filterHtml()}</aside>
 <div class="results">
 <div class="toolsrow"><div id="hits" role="status"></div><label class="sort"><span>Orden del catálogo</span><select data-filter="sort">${options([["featured","Destacadas"],["az","Nombre A–Z"],["za","Nombre Z–A"],["size","Tamaño de carta"]],filters.sort)}</select></label></div>
 <p id="sort-help" class="sort-help"></p>
 <div class="cards-grid" id="cards-grid"></div><div id="pages"></div>
 </div></div><div id="escaparate" class="catalog-showcase">${heroHtml()}</div>`;
 paintArt(el);updateResults();
}
function renderCatalogPage(items,usage,pageKey,pageSize){
 const totalPages=Math.max(1,Math.ceil(items.length/pageSize));
 if(filters[pageKey]>totalPages)cambiarFiltros({[pageKey]:totalPages});
 const page=filters[pageKey],start=(page-1)*pageSize;
 const content=items.length?items.slice(start,start+pageSize).map(c=>catalogCard(c,usage.get(c.id)||0)).join(""):`<div class="empty"><h3>No hay resultados para estos filtros</h3><button class="outline" data-act="clear">Limpiar filtros</button></div>`;
 const pager=totalPages>1?`<div class="pager"><button class="outline" data-page="${page-1}" data-page-key="${pageKey}" ${page===1?"disabled":""}>${icon("left")} Anterior</button><span>Página ${page} de ${totalPages}</span><button class="outline" data-page="${page+1}" data-page-key="${pageKey}" ${page===totalPages?"disabled":""}>Siguiente ${icon("right")}</button></div>`:"";
 return {content,pager};
}
function updateResults(){
 closeTip();
 const q=norm(filters.q).trim().split(/\s+/).filter(Boolean);
 let items=matchingCards(q);
 const usage=filters.sort==="featured"?featuredUsage(filters.hero):new Map();
 items=consulta.ordenar({items,q,usage});
 const objects=items.filter(c=>c.tipo==="Objeto"),skills=items.filter(c=>c.tipo==="Habilidad");
 const counts={"Objeto":objects.length,"Habilidad":skills.length,"":items.length};
 document.querySelectorAll(".catalog-kinds [data-kind]").forEach(b=>{
  b.setAttribute("aria-pressed",b.dataset.kind===filters.kind);
  const count=counts[b.dataset.kind];
  b.querySelector(".kind-count").textContent=count+(count===1?" resultado":" resultados");
 });
 const results=filters.kind==="Objeto"?objects:filters.kind==="Habilidad"?skills:items;
 const heroSelected=heroesDisponibles.includes(filters.hero);
 const sharedCount=results.filter(c=>c.heroes.includes("Common")).length;
 $(".shared-option").hidden=!heroSelected;
 $(".cores-shortcut").hidden=!permiteAtajoNucleos();
 const sizeField=$('[data-filter="size"]');
 sizeField.disabled=filters.kind==="Habilidad";
 sizeField.closest("label").hidden=sizeField.disabled;
 $('[data-filter="sort"] option[value="size"]').disabled=filters.kind==="Habilidad";
 const label=filters.kind==="Objeto"?(results.length===1?"carta":"cartas"):filters.kind==="Habilidad"?(results.length===1?"habilidad":"habilidades"):"cartas y habilidades";
 $("#hits").textContent=`${results.length} ${label}${heroSelected?` · ${results.length-sharedCount} de ${filters.hero} · ${sharedCount} comunes`:""}`;
 const help=$("#sort-help");
 help.hidden=filters.sort!=="featured";
 const heroLabel=heroSelected?` de ${filters.hero}`:"";
 help.textContent=(q.length?"Primero las coincidencias de nombre. ":"")+(results.some(c=>usage.has(c.id))
  ?`Mayor presencia en tus builds ganadoras${heroLabel}. El resto, por nombre.`
  :`Sin piezas de las builds ganadoras${heroLabel} en estos resultados. Orden por nombre.`);
 const grid=$("#cards-grid");
 const mixed=filters.kind==="";
 grid.classList.toggle("mixed-catalog",mixed);
 if(mixed){
  grid.innerHTML=[[objects,"Cartas","page"],[skills,"Habilidades","skillPage"]].map(([group,title,pageKey])=>{
   const view=renderCatalogPage(group,usage,pageKey,12);
   return `<section class="catalog-group" data-result-group="${pageKey}"><h3 class="catalog-group-title">${title} <small>${group.length}</small></h3><div class="cards-grid">${view.content}</div>${view.pager}</section>`;
  }).join("");
  $("#pages").innerHTML="";
 }else{
  const view=renderCatalogPage(results,usage,"page",24);
  grid.innerHTML=view.content;
  $("#pages").innerHTML=view.pager;
 }
 paintArt(grid);
}
