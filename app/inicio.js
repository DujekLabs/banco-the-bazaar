"use strict";
const knownViews=["catalogo","mesa","builds","rutas"];
function currentView(){const v=location.hash.slice(1).split("/")[0];return knownViews.includes(v)?v:"catalogo";}
function go(view){if(location.hash==="#"+view)renderView();else location.hash=view;}
function renderView(){
 const view=currentView();if($("#ficha").open)$("#ficha").close();
 for(const v of knownViews){
  const section=document.getElementById(v),link=document.querySelector(`[data-nav="${v}"]`);
  section.hidden=v!==view;
  if(v===view)link.setAttribute("aria-current","page");
  else{link.removeAttribute("aria-current");section.replaceChildren();}
 }
 if(view==="catalogo")catalog();else if(view==="mesa")runEditor();else if(view==="builds")buildsView();else rutasView();
 window.scrollTo(0,0);
}
function resetFilters(){Object.assign(filters,defaults);}
function applyFilter(k,val){
 filters[k]=val;
 filters.page=filters.skillPage=1;
 if(k==="kind"&&val==="Habilidad"){
  filters.size="";
  $('[data-filter="size"]').value="";
  if(filters.sort==="size"){
   filters.sort="featured";
   $('[data-filter="sort"]').value=filters.sort;
  }
 }
 updateResults();
}
function beginPicker(zone,pos=null){picking=zone;pickPosition=pos;resetFilters();filters.kind=zone==="skills"?"Habilidad":"Objeto";filters.hero=run.hero;go("catalogo");requestAnimationFrame(()=>$("#buscar")?.focus({preventScroll:true}));}
function exportRun(){
 const blob=new Blob([JSON.stringify({formato:"banco-mesa-1",mesa:run},null,2)],{type:"application/json"});
 const a=document.createElement("a"),url=URL.createObjectURL(blob);
 a.href=url;a.download=(norm(run.name).replace(/[^a-z0-9]+/g,"-").slice(0,70)||"mesa")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function updateRunField(el){
 const k=el.dataset.run;let val=el.value;
 if(["day","level","capacity"].includes(k)){
  val=val===""?null:Number(val);
  if(k==="capacity"&&(val===null||run.board.some(o=>o.start+cards.get(o.id).size>val)||Object.keys(run.sockets).some(i=>+i>=val))){el.value=run[k];notice("Libera los huecos y las temperaturas que quieres cerrar.");return;}
 }
 if(k==="name")val=val.trim()||"Mi partida";
 const p={...run,[k]:val};
 if(k==="hero"&&val!==routeGuide.hero){delete p.route;resetRouteUi();}
 if(!validateRun(p)){el.value=run[k]??"";notice("Revisa el valor elegido.");return;}
 setRun(p);if(currentView()==="rutas")rutasView();else if(k==="capacity"||k==="hero")runEditor();else el.value=val??"";
}
const actions={
 clear(){resetFilters();if(picking){filters.kind=picking==="skills"?"Habilidad":"Objeto";filters.hero=run.hero;}catalog();},
 filterToggle(){mobileFilters=!mobileFilters;$("#filters").classList.toggle("opened",mobileFilters);$(".filter-toggle").setAttribute("aria-expanded",mobileFilters);},
 close(){ $("#ficha").close();},
 allBuilds(){previewId=null;buildsView();},
 goMesa(){picking=null;go("mesa");},
 goRoutes(){picking=null;go("rutas");},
 cancelPick(){picking=null;go("mesa");},
 useBuild(){if(previewRun)replaceCurrent(previewRun);},
 chooseGoal(){previewId=null;go("builds");},
 goalFromBuild(){if(previewRun)setGoal(previewRun);},
 newRun(){replaceCurrent({...emptyRun(),hero:run.hero});},
 upgradePiece:upgradeSelected,
 editPiece(){const o=selectedPiece();if(o)openCard(o.id,{...selected});},
 applyPiece(){const ctx=detail.context;if(!ctx)return;editRun(p=>{const o=p[ctx.zone].find(x=>x.key===ctx.key);if(!o)return "Esta carta ya no está en la mesa.";o.tier=detail.tier;o.ench=detail.ench;});$("#ficha").close();if(currentView()==="rutas")rutasView();},
 removePiece(){if(!selected)return;const {zone,key}=selected;selected=null;editRun(p=>{p[zone]=p[zone].filter(o=>o.key!==key);});},
 saveBuild(){if(stashBuild(run))notice(`Build guardada: ${run.name}.`);},
 export:exportRun,
 import(){ $("#file-import").click();}
};
document.addEventListener("click",e=>{
 const el=e.target.closest("button,a[data-nav]");if(!el||el.disabled)return;
 const d=el.dataset;
 if("nav" in d){
  const wasPicking=Boolean(picking);picking=null;
  if(d.nav==="catalogo"&&wasPicking&&currentView()==="catalogo")catalog();
  if(d.nav==="builds"){previewId=null;if(currentView()==="builds")buildsView();}
  return;
 }
 if("act" in d){actions[d.act]?.();return;}
 if(currentView()==="rutas"&&routeClick(d))return;
 if("slide" in d){slide=(slide+Number(d.slide)+originals.length)%originals.length;$("#escaparate").innerHTML=heroHtml();paintArt($("#escaparate"));return;}
 if("preview" in d){previewId=d.preview;go("builds");return;}
 if("kind" in d){applyFilter("kind",d.kind);return;}
 if("card" in d){
  openCard(d.card);
  if("goalIndex" in d){const o=run.goal.pieces[Number(d.goalIndex)];detail.tier=o.tier;detail.ench=o.ench;drawDetail();}
  if("routeTier" in d){detail.tier=d.routeTier;detail.ench=d.routeEnch||"";detail.routeInspect=true;drawDetail();}
  return;
 }
 if("tier" in d){detail.tier=d.tier;drawDetail();document.querySelector(`[data-tier="${d.tier}"]`)?.focus();return;}
 if("add" in d){addCard(d.add);return;}
 if("page" in d){
  filters[d.pageKey]=Number(d.page);
  updateResults();
  (document.querySelector(`[data-result-group="${d.pageKey}"]`)||$(".catalog-kinds")).scrollIntoView({block:"start"});
  return;
 }
 if("picker" in d){beginPicker(d.picker);return;}
 if("locate" in d){selectMesaPiece(d.location,d.locate,true);return;}
 if("piece" in d){
  if(currentView()==="builds"){
   const o=previewRun?.[d.zone]?.find(o=>o.key===d.piece);
   if(o){openCard(o.id);detail.tier=o.tier;detail.ench=o.ench;drawDetail();}return;
  }
  selectMesaPiece(d.zone,d.piece);return;
 }
 if("pos" in d&&currentView()==="mesa"){
  if(selected&&selected.zone!=="skills")movePiece(selected,"board",Number(d.pos));else beginPicker("board",Number(d.pos));return;
 }
 if("socket" in d){const cycle=["","frío","calor","?"];editRun(p=>{const next=cycle[(cycle.indexOf(p.sockets[d.socket]||"")+1)%cycle.length];if(next)p.sockets[d.socket]=next;else delete p.sockets[d.socket];});return;}
 if("transfer" in d){movePiece(selected,d.transfer);return;}
 if("nudge" in d)nudge(Number(d.nudge));
});
document.addEventListener("input",e=>{if(e.target.id==="buscar")applyFilter("q",e.target.value);else if(currentView()==="rutas")routeSearch(e.target);});
document.addEventListener("change",async e=>{
 const el=e.target;
 if(currentView()==="rutas"&&routeChange(el))return;
 if(el.matches("[data-filter]"))applyFilter(el.dataset.filter,el.type==="checkbox"?el.checked:el.value);
 else if(el.id==="detalle-enc"){detail.ench=el.value;drawDetail();$("#detalle-enc")?.focus();}
 else if(el.dataset.run)updateRunField(el);
 else if(el.id==="file-import"&&el.files[0]){
  try{const f=el.files[0];if(f.size>2_000_000)throw Error();const obj=JSON.parse(await f.text());if(obj.formato!=="banco-mesa-1"||!validateRun(obj.mesa))throw Error();replaceCurrent(obj.mesa);}
  catch{notice("No se pudo importar. Selecciona un JSON exportado por Banco de The Bazaar.");}el.value="";
 }
});
document.addEventListener("dragstart",e=>{const b=e.target.closest('[draggable="true"][data-piece]');if(!b)return;drag={key:b.dataset.piece,zone:b.dataset.zone};e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",b.dataset.piece);});
document.addEventListener("dragover",e=>{if(drag&&e.target.closest("[data-pos],[data-dropzone]"))e.preventDefault();});
document.addEventListener("drop",e=>{
 const slot=e.target.closest("[data-pos]"),box=e.target.closest("[data-dropzone]");if(!drag||(!slot&&!box))return;e.preventDefault();
 if(slot)movePiece(drag,"board",Number(slot.dataset.pos));else if(box.dataset.dropzone==="stash"){const k=e.target.closest("[data-piece]")?.dataset.piece;const pos=run.stash.findIndex(o=>o.key===k);movePiece(drag,"stash",pos<0?null:pos);}
 drag=null;
});
document.addEventListener("dragend",()=>{drag=null;});
document.addEventListener("keydown",e=>{
 if(e.key==="/"&&currentView()==="catalogo"&&!$("#ficha").open&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();$("#buscar").focus();}
});
$("#ficha").addEventListener("click",e=>{if(e.target===$("#ficha")){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon));
$("#version").textContent="Datos del juego · "+new Intl.DateTimeFormat("es-ES",{dateStyle:"long",timeZone:"UTC"}).format(new Date(data.fecha+"T00:00:00Z"));
window.addEventListener("hashchange",renderView);renderView();
