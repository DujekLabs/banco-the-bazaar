"use strict";
const defaults={q:"",hero:"",shared:true,kind:"Objeto",size:"",tier:"",tag:"",effect:"",pool:"normal",sort:"featured",fitsOnly:false,page:1,skillPage:1};
const filters={...defaults};
const effects={Quemadura:/quem|ardient/,Vuelo:/volar|volador|vuel[oa]|aterriz|despeg/,Congelación:/congela/,Enfriado:/enfriad/,Calentado:/calentad/,Escudo:/escud/,Curación:/curacion|cura\b|curas|curar/,Regeneración:/regenera/,Prisa:/apresur|prisa/,Carga:/\bcarga|cargan/,Veneno:/veneno|envenen/,Crítico:/critic/,Ralentización:/ralenti/,Multilanzamiento:/multilanzamiento/,Daño:/dano/,Destrucción:/destru|destrui/};
function featuredUsage(hero){
 const usage=new Map();
 for(const build of originals){
  if(hero&&hero!=="Common"&&build.hero!==hero)continue;
  const names=new Set([...build.board,...build.skills].map(([name])=>name));
  for(const name of names){
   const card=byEnglish.get(name);
   if(card)usage.set(card.id,(usage.get(card.id)||0)+1);
  }
 }
 return usage;
}
const indexCards=data.cartas.map(c=>{
 const text=norm(Object.values(c.tiers).flatMap(t=>t.efectos.map(e=>e[1])).join(" "));
 return {c,terms:norm([c.es,c.en,c.tipo,text,...c.tags,...c.tags.map(t=>tagNames[t]),...c.heroes,groups(c)].join(" ")),effects:Object.keys(effects).filter(k=>effects[k].test(text))};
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
 return `<div class="filter-heading"><strong>${icon("filter")}Filtros</strong><button class="text-btn" data-act="clear">Limpiar</button></div><fieldset><legend class="filter-label">Héroe</legend><div class="hero-options">${heroes.map(([v,n])=>`<label><input type="radio" name="heroe" data-filter="hero" value="${v}" ${filters.hero===v?"checked":""}>${n}</label>`).join("")}</div><label class="shared-option" ${["Stelle","Jules"].includes(filters.hero)?"":"hidden"}><input type="checkbox" data-filter="shared" ${filters.shared?"checked":""}>Incluir comunes</label></fieldset><div class="filter-stack">
 ${selFilter("effect","Efecto",[["","Todos los efectos"],...Object.keys(effects).sort((a,b)=>a.localeCompare(b,"es"))])}
 ${selFilter("tag","Etiqueta",[["","Todas las etiquetas"],...Object.entries(tagNames).sort((a,b)=>a[1].localeCompare(b[1],"es"))])}
 ${selFilter("tier","Rareza disponible",[["","Todas las rarezas"],...tierNames])}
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
 <div class="searchbox">${icon("search")}<input type="search" id="buscar" autocomplete="off" aria-label="Buscar por nombre, etiqueta o efecto" placeholder="Nombre o efecto…" value="${esc(filters.q)}"><kbd>/</kbd></div>
 </div><div id="pick-banner">${pickerBanner()}</div>
 <div class="catalog-kinds" role="group" aria-label="Qué quieres consultar">${kindOptions.map(([value,name,glyph])=>`<button data-kind="${value}" aria-pressed="${filters.kind===value}">${icon(glyph)}<span>${name}<span class="kind-count"></span></span></button>`).join("")}</div>
 <div class="cat-layout">
 <button class="filter-toggle outline" data-act="filterToggle" aria-controls="filters" aria-expanded="${mobileFilters}">${icon("filter")} Filtros</button>
 <aside id="filters" class="filters ${mobileFilters?"opened":""}" aria-label="Filtros de cartas">${filterHtml()}</aside>
 <div class="results">
 <div class="toolsrow"><div id="hits" role="status"></div><label class="sort"><span>Orden</span><select data-filter="sort" aria-label="Orden del catálogo">${options([["featured","Destacadas"],["az","Nombre A–Z"],["za","Nombre Z–A"],["size","Tamaño de carta"]],filters.sort)}</select></label></div>
 <p id="sort-help" class="sort-help"></p>
 <div class="cards-grid" id="cards-grid"></div><div id="pages"></div>
 </div></div><div id="escaparate" class="catalog-showcase">${heroHtml()}</div>`;
 paintArt(el);updateResults();
}
function renderCatalogPage(items,usage,pageKey,pageSize){
 const totalPages=Math.max(1,Math.ceil(items.length/pageSize));
 filters[pageKey]=Math.min(filters[pageKey],totalPages);
 const page=filters[pageKey],start=(page-1)*pageSize;
 const content=items.length?items.slice(start,start+pageSize).map(c=>catalogCard(c,usage.get(c.id)||0)).join(""):`<div class="empty"><h3>No hay resultados para estos filtros</h3><button class="outline" data-act="clear">Limpiar filtros</button></div>`;
 const pager=totalPages>1?`<div class="pager"><button class="outline" data-page="${page-1}" data-page-key="${pageKey}" ${page===1?"disabled":""}>${icon("left")} Anterior</button><span>Página ${page} de ${totalPages}</span><button class="outline" data-page="${page+1}" data-page-key="${pageKey}" ${page===totalPages?"disabled":""}>Siguiente ${icon("right")}</button></div>`:"";
 return {content,pager};
}
function matchingCards(q){
 return indexCards.filter(({c,terms,effects:fx})=>
  (filters.pool==="all"||(filters.pool==="special")===c.especial)&&
  (!filters.hero||c.heroes.includes(filters.hero)||(filters.shared&&filters.hero!=="Common"&&c.heroes.includes("Common")))&&
  (!filters.size||c.tipo==="Habilidad"||c.size===Number(filters.size))&&
  (picking!=="board"||!filters.fitsOnly||c.tipo==="Habilidad"||boardAddPosition(c.id)>=0)&&
  (!filters.tier||Object.hasOwn(c.tiers,filters.tier))&&(!filters.tag||c.tags.includes(filters.tag))&&
  (!filters.effect||fx.includes(filters.effect))&&q.every(s=>terms.includes(s))).map(v=>v.c);
}
function updateResults(){
 closeTip();
 const q=norm(filters.q).trim().split(/\s+/).filter(Boolean);
 const items=matchingCards(q);
 const usage=filters.sort==="featured"?featuredUsage(filters.hero):new Map();
 items.sort((a,b)=>{
  const alpha=a.es.localeCompare(b.es,"es");
  if(filters.sort==="featured"){
   const nameMatch=c=>q.length&&q.every(word=>norm(c.es+" "+c.en).includes(word));
   return Number(nameMatch(b))-Number(nameMatch(a))||(usage.get(b.id)||0)-(usage.get(a.id)||0)||alpha;
  }
  if(filters.sort==="size")return a.size-b.size||alpha;
  return filters.sort==="za"?-alpha:alpha;
 });
 const objects=items.filter(c=>c.tipo==="Objeto"),skills=items.filter(c=>c.tipo==="Habilidad");
 const counts={"Objeto":objects.length,"Habilidad":skills.length,"":items.length};
 document.querySelectorAll(".catalog-kinds [data-kind]").forEach(b=>{
  b.setAttribute("aria-pressed",b.dataset.kind===filters.kind);
  const count=counts[b.dataset.kind];
  b.querySelector(".kind-count").textContent=count+(count===1?" resultado":" resultados");
 });
 const results=filters.kind==="Objeto"?objects:filters.kind==="Habilidad"?skills:items;
 const heroSelected=["Stelle","Jules"].includes(filters.hero);
 const sharedCount=results.filter(c=>c.heroes.includes("Common")).length;
 $(".shared-option").hidden=!heroSelected;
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
function openCard(id,context=null){
 closeTip();
 const c=cards.get(id);if(!c)return;
 const obj=context?run[context.zone].find(v=>v.key===context.key):null;
 detail={id,tier:obj?.tier||(filters.tier&&c.tiers[filters.tier]?filters.tier:c.base),ench:obj?.ench||"",context}; drawDetail();
 if(!$("#ficha").open)$("#ficha").showModal();
}
function detailActions(c){
 if(detail.routeInspect)return `<button class="outline" data-act="close">Volver a la ruta</button>`;
 if(detail.context)return `<button class="primary" data-act="applyPiece">${icon("check")} Guardar cambios</button>`;
 if(c.tipo==="Habilidad")return `<button class="primary" data-add="skills">${icon("plus")} Añadir habilidad</button>`;
 const pos=boardAddPosition(c.id),fitsBoard=pos>=0,preferStash=picking==="stash"||!fitsBoard;
 const message=fitsBoard?`Cabe en ${c.size===1?`el hueco ${pos+1}`:`los huecos ${pos+1}–${pos+c.size}`}.`:"No hay espacio contiguo para este objeto. Puedes guardarlo en el baúl.";
 return `<p class="placement-info ${fitsBoard?"fits":"does-not-fit"}">${icon(fitsBoard?"check":"board")} ${message}</p><button class="${preferStash?"outline":"primary"}" data-add="board" ${fitsBoard?"":"disabled"}>${icon("plus")} Añadir a la mesa</button><button class="${preferStash?"primary":"outline"}" data-add="stash">${icon("case")} Al baúl</button>`;
}
function drawDetail(){
 const c=cards.get(detail.id);
 $("#ficha-body").innerHTML=`<button class="dialog-x icon-btn" data-act="close" aria-label="Cerrar ficha">${icon("close")}</button><div class="detail-top"><div class="detail-img">${nativeArt(c,detail.tier,false)}</div><div><div class="eyebrow">${esc(groups(c))} · ${esc(c.tipo)}</div><p class="en-name" lang="en">${esc(c.en)}</p><p class="detail-size">${c.size?`${c.size} ${c.size===1?"hueco":"huecos"} de mesa`:"Habilidad"}</p></div></div><div class="detail-body">${c.especial?'<p class="special-note">Carta especial. La vía de obtención está por confirmar.</p>':""}<div class="tier-tabs" aria-label="Rareza">${Object.keys(c.tiers).map(n=>`<button class="tier ${norm(n)}" data-tier="${n}" aria-pressed="${n===detail.tier}">${esc(n)}</button>`).join("")}</div>${gamePanel(c,detail.tier,detail.ench,true)}${c.nota?`<p>${esc(c.nota)}</p>`:""}${Object.keys(c.ench).length?`<label class="field">${sectionLabel("Encantamiento")}<select id="detalle-enc">${options([["","Sin encantamiento"],...Object.keys(c.ench).map(k=>[k,enchantNames[k]||k])],detail.ench)}</select></label>`:""}<details class="comparison"><summary>Comparar rarezas</summary>${Object.entries(c.tiers).map(([n,v])=>`<div><b class="rarity ${norm(n)}"><i></i>${n}</b><span>${v.segundos!=null?esc(String(v.segundos).replace(".",","))+" s · ":""}${v.efectos.map(e=>esc(e[1])).concat((c.ench[detail.ench]?.[n]||[]).map(esc)).join("<br>")}</span></div>`).join("")}</details></div><div class="detail-actions">${detailActions(c)}</div>`;
 paintArt($("#ficha-body"));
}
