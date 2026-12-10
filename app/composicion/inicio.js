"use strict";
const knownViews=["catalogo","mesa","builds","rutas","parches"];
function currentView(){const v=location.hash.slice(1).split("/")[0];return knownViews.includes(v)?v:"catalogo";}
function go(view){if(location.hash==="#"+view)renderView();else location.hash=view;}
function renderView(){
 const view=currentView();cerrarDialogo();
 for(const v of knownViews){
  const section=document.getElementById(v),link=document.querySelector(`nav [data-nav="${v}"]`);
  section.hidden=v!==view;
  if(v===view)link.setAttribute("aria-current","page");
  else{link.removeAttribute("aria-current");section.replaceChildren();}
 }
 if(view==="catalogo")catalog();else if(view==="mesa")runEditor();else if(view==="builds")buildsView();else if(view==="rutas")rutasView();else parchesView();
 renderEstadoGuardado();window.scrollTo(0,0);
}
function applyFilter(k,val){
 const cambios={[k]:val,page:1,skillPage:1};
 if(k==="kind"&&val==="Habilidad"){cambios.size="";$('[data-filter="size"]').value="";if(filters.sort==="size"){cambios.sort="featured";$('[data-filter="sort"]').value="featured";}}
 cambiarFiltros(cambios);updateResults();
}
function beginPicker(zone,pos=null){picking=zone;pickPosition=pos;prepararSelector(zone);go("catalogo");requestAnimationFrame(()=>$("#buscar")?.focus({preventScroll:true}));}
function exportRun(){
 const blob=new Blob([JSON.stringify({formato:"banco-mesa-1",mesa:run},null,2)],{type:"application/json"});
 const a=document.createElement("a"),url=URL.createObjectURL(blob);
 a.href=url;a.download=(norm(run.name).replace(/[^a-z0-9]+/g,"-").slice(0,70)||"mesa")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function descargarDatos(r,nombre){if(!r.ok){notice(r.mensaje);return;}const url=URL.createObjectURL(new Blob([JSON.stringify(r.documento,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportAll(){descargarDatos(sistema.exportarTodo(),"banco-the-bazaar-tus-datos.json");}
function exportOriginales(){descargarDatos(sistema.exportarOriginales(),"banco-the-bazaar-originales.json");}
let estadoGuardadoVisible=null;
function renderEstadoGuardado(){
 const el=$("#estado-guardado"),estado=sistema.estadoGuardado(),firma=JSON.stringify(estado);
 if(!el||firma===estadoGuardadoVisible)return;estadoGuardadoVisible=firma;
 el.hidden=estado.modo==="listo";if(el.hidden){el.replaceChildren();return;}
 const recuperable=estado.modo==="recuperacion";
 el.innerHTML=`<h2 id="estado-guardado-titulo">${recuperable?"Recuperación de datos":"Guardado de tus datos"}</h2><p role="alert">${esc(estado.mensaje)}</p>${estado.detalle.length?`<ul>${estado.detalle.map(aviso=>`<li>${esc(aviso)}</li>`).join("")}</ul>`:""}${recuperable?'<p>Al continuar se reemplazarán solo los datos incompatibles. Las builds válidas se conservan; si la mesa no se puede recuperar, se iniciará una nueva.</p>':""}<div class="action-row">${estado.puedeExportarOriginales?'<button class="outline" data-act="exportOriginales">Descargar originales</button>':''}${recuperable?'<button class="primary" data-act="recuperarDatos">Conservar datos compatibles y continuar</button>':''}<button class="outline" data-act="recargarDatos">Recargar datos guardados</button></div>`;
}
function reiniciarVistaGuardada(){selected=null;picking=null;previewId=null;previewRun=null;routePending=null;routeQuery="";routeRegisterQuery="";renderView();}
function recargarDatos(){const r=sistema.inicializar();refrescarDatos();reiniciarVistaGuardada();if(!r.ok)notice(r.mensaje);else notice("Datos guardados recargados.");}
function recuperarDatos(){
 if(!window.confirm("¿Continuar con los datos compatibles? Se reemplazarán los originales incompatibles. Descárgalos primero si quieres conservarlos. Las builds válidas se mantienen; si la mesa no se puede recuperar, se iniciará una nueva."))return;
 return mutacionUi(()=>{if(resultado(sistema.recuperar({confirmado:true}))){reiniciarVistaGuardada();notice("Datos compatibles recuperados. Ya puedes guardar de nuevo.");}});
}
function deleteAll(){
 if(!window.confirm("¿Borrar de este navegador la partida, el objetivo, la ruta y todas tus builds guardadas? Esta acción no se puede deshacer. Exporta tus datos antes si quieres conservarlos."))return;
 return mutacionUi(()=>{if(resultado(sistema.borrarTodo({confirmado:true}))){selected=null;picking=null;previewId=null;previewRun=null;limpiarImportacionBuild();cerrarDialogo();resetRouteUi();runEditor();notice("Datos locales borrados.");}});
}
function mensajeErrorCampo(campo,r){
 if(["huecos_invalidos","temperatura_invalida"].includes(r.codigo)&&campo==="capacity")return r.mensaje;
 if(!["partida_invalida","datos_invalidos"].includes(r.codigo))return "";
 const maximo=partida.limites[campo];
 if(campo==="capacity")return `Huecos: introduce un número entero entre 1 y ${maximo}.`;
 if(campo==="day"||campo==="level")return `${campo==="day"?"Día":"Nivel"}: introduce un número entero entre 1 y ${maximo} o déjalo vacío.`;
 if(campo==="name")return `El nombre admite hasta ${maximo} caracteres.`;
 if(campo==="notes")return `Las notas admiten hasta ${maximo} caracteres.`;
 return r.mensaje;
}
function errorCampo(el,mensaje){
 const error=$(`#run-${el.dataset.run}-error`);
 if(mensaje)el.setAttribute?.("aria-invalid","true");else el.removeAttribute?.("aria-invalid");
 if(error)error.textContent=mensaje;
}
function updateRunField(el,capturado=el.value,badInput=Boolean(el.validity?.badInput)){
 const k=el.dataset.run;let val=capturado;
 if(["day","level","capacity"].includes(k)){
  if(badInput){errorCampo(el,mensajeErrorCampo(k,{codigo:"datos_invalidos"}));return;}
  val=val===""?null:Number(val);
 }
 if(k==="name")val=val.trim()||"Mi partida";
 const r=sistema.editar({accion:"dato",datos:{campo:k,valor:val}});
 const mensaje=r.ok?"":mensajeErrorCampo(k,r);
 if(mensaje){errorCampo(el,mensaje);return;}
 errorCampo(el,"");
 if(!resultado(r)){el.value=run[k]??"";return;}
 if(k==="hero"&&!run.route)resetRouteUi();
 if(currentView()==="rutas"){rutasView();$(`#rutas [data-run="${k}"]`)?.focus({preventScroll:true});}
 else if(k==="capacity"||k==="hero"){runEditor();$(`#mesa [data-run="${k}"]`)?.focus({preventScroll:true});}
 else el.value=val??"";
}
const actions={
 clear(){prepararSelector(picking);catalog();},
 showCores(){
  if(!permiteAtajoNucleos())return;
  const cambios={hero:"Dooley",shared:false,kind:"Objeto",pool:"all",tag:"Core",tier:"",size:"",q:"",effect:"",page:1,skillPage:1};
  cambiarFiltros(cambios);
  for(const key of ["pool","tag","tier","size","effect"]) $(`[data-filter="${key}"]`).value=cambios[key];
  $('[data-filter="shared"]').checked=false;$("#buscar").value="";
  updateResults();
 },
 filterToggle(){mobileFilters=!mobileFilters;$("#filters").classList.toggle("opened",mobileFilters);$(".filter-toggle").setAttribute("aria-expanded",mobileFilters);},
 close:cerrarDialogo,
 allBuilds(){previewId=null;go("builds");},
 copiarCodigoBuild,
 copiarEnlaceBuild(){if(vistaPublica)copiarDatoBuild(enlaceBuildPublica(vistaPublica.numero),"Enlace");},
 cargarBancoBuilds,
 actualizarBancoBuilds(){cargarBancoBuilds({reiniciar:true});},
 publicarBuild,
 desconectarBuild(){bancoBuilds.desconectar();pintarBuildImportada();$("#build-importada summary")?.focus();},
 goMesa(){picking=null;go("mesa");},
 goRoutes(){picking=null;go("rutas");},
 cancelPick(){picking=null;go("mesa");},
 useBuild(){if(previewRun)replaceCurrent(previewRun);},
 chooseGoal(){previewId=null;go("builds");},
 goalFromBuild(){if(previewRun)setGoal(previewRun);},
 newRun(){replaceCurrent({...emptyRun(),hero:run.hero});},
 upgradePiece:upgradeSelected,
 previewMove(){beginMovePreview();},
 cancelMove:cancelMovePreview,
 confirmMove(){return mutacionUi(confirmMovePreview,capturarMovimiento(),capturarMovimiento);},
 editPiece(){const o=selectedPiece();if(o)openCard(o.id,{...selected});},
 applyPiece(){
  const ctx=detail?.context;if(!ctx)return;
  const desdeConexiones=Boolean(disparadorFicha?.closest?.(".synergy-graph"));
  if(!editarPartida("editar",{...ctx,tier:detail.tier,ench:detail.ench},true,true))return;
  cerrarDialogo();
  const vista=currentView();
  if(vista==="rutas")rutasView();
  const panel=document.getElementById(vista);
  if(desdeConexiones){
   const nodo=[...panel.querySelectorAll("[data-graph-node]")].find(el=>el.dataset.graphNode===ctx.key);
   if(nodo){enfocarNodoGrafo(nodo);nodo.focus();return;}
  }
  const pieza=[...panel.querySelectorAll("[data-piece][data-zone]")].find(el=>el.dataset.piece===ctx.key&&el.dataset.zone===ctx.zone);
  pieza?.focus();
 },
 removePiece(){const o=selectedPiece();if(!o||!window.confirm(`¿Quitar ${cards.get(o.id).es} de tu partida? No se moverá al baúl.`))return;const {zone,key}=selected;return mutacionUi(()=>{if(editarPartida("quitar",{zone,key},false)){selected=null;redrawInventory();}});},
 saveBuild(){if(stashBuild(run))notice(`Build guardada: ${run.name}.`);},
 export:exportRun,exportAll,exportOriginales,recargarDatos,recuperarDatos,deleteAll,
 import(){ $("#file-import").click();}
};
// Las mutaciones del mismo origen se serializan. Las peticiones que dependían de una
// ficha, selección o propuesta sustituida mientras esperaban no se ejecutan a ciegas.
const {serializarEscritura}=require("../sincronizaciones/guardado.cjs");
function capturarIntencion(){return [run,selected,detail,picking,pickPosition,previewRun,routePending,routePreviewMode,movePreview,movePreview?.pos,currentView()];}
function capturarMovimiento(){return [currentView(),currentMovePreview(),movePreview?.pos,combatSeconds];}
function mutacionUi(accion,intencion=capturarIntencion(),capturar=capturarIntencion){
 const ejecutar=()=>{
  if(!capturar().every((valor,i)=>valor===intencion[i])){notice("La partida o selección ha cambiado. Repite la acción.");return;}
  return accion();
 };
 try{
  const r=serializarEscritura({locks:globalThis.navigator?.locks,ejecutar});
  return r?.catch?r.catch(()=>notice("No se pudo obtener el bloqueo de guardado. Vuelve a intentarlo.")):r;
 }catch{notice("No se pudo completar la escritura. Vuelve a intentarlo.");}
}
const accionesGuardadas=new Set(["useBuild","goalFromBuild","newRun","upgradePiece","applyPiece","saveBuild","recargarDatos"]);
function guardaClick(d){
 return accionesGuardadas.has(d.act)||"add" in d||"socket" in d||"transfer" in d||"nudge" in d||
  "pos" in d&&!("piece" in d)&&currentView()==="mesa"&&selected&&selected.zone!=="skills"||
  "routeIncrement" in d||"routePivot" in d||"routeConfirm" in d||["follow","stop"].includes(d.routeAction);
}
function enfocarNodoGrafo(control){
 const vista=currentView();
 focusGraph(control,vista==="builds"?previewRun:run);
 if(vista!=="mesa")return;
 const proposal=propuestaMovimientoActual();
 paintBoardLines($("#mesa .board-frame"),proposal?.after||run,undefined,control.dataset.graphNode);
}
function procesarClick(el,d){
 if("nav" in d){
  const wasPicking=Boolean(picking);picking=null;pickPosition=null;
  if(d.nav==="catalogo"&&wasPicking&&currentView()==="catalogo")catalog();
  if(d.nav==="builds"){previewId=null;if(currentView()==="builds")buildsView();}
  return;
 }
 if("graphNode" in d){enfocarNodoGrafo(el);return;}
 if("act" in d){actions[d.act]?.();return;}
 if(currentView()==="rutas"&&routeClick(d))return;
 if("slide" in d){slide=(slide+Number(d.slide)+originals.length)%originals.length;$("#escaparate").innerHTML=heroHtml();paintArt($("#escaparate"));return;}
 if("preview" in d){previewId=d.preview;go("builds");return;}
 if("kind" in d){applyFilter("kind",d.kind);return;}
 if("card" in d){openCardFromDataset(d,el);return;}
 if("tier" in d){if(cambiarFicha({tier:d.tier}))drawDetail();document.querySelector(`[data-tier="${d.tier}"]`)?.focus();return;}
 if("add" in d){addCard(d.add);return;}
 if("page" in d){
  cambiarFiltros({[d.pageKey]:Number(d.page)});
  updateResults();
  (document.querySelector(`[data-result-group="${d.pageKey}"]`)||$(".catalog-kinds")).scrollIntoView({block:"start"});
  return;
 }
 if("picker" in d){beginPicker(d.picker);return;}
 if("locate" in d){selectMesaPiece(d.location,d.locate,true);return;}
 if("piece" in d){
  if(currentView()==="builds"){openCardFromDataset(d);return;}
  selectMesaPiece(d.zone,d.piece);return;
 }
 if("pos" in d&&currentView()==="mesa"){
  if(selected&&selected.zone!=="skills")movePiece(selected,"board",Number(d.pos));else beginPicker("board",Number(d.pos));return;
 }
 if("socket" in d){editarPartida("temperatura",{posicion:Number(d.socket)});return;}
 if("transfer" in d){movePiece(selected,d.transfer);return;}
 if("nudge" in d)nudge(Number(d.nudge));
}
document.addEventListener("click",e=>{
 const el=e.target.closest("button,a[data-nav],a[data-skip]");if(!el||el.disabled)return;
 const d={...el.dataset};
 if("skip" in d){e.preventDefault();$("#contenido").scrollIntoView({block:"start"});$("#contenido").focus({preventScroll:true});return;}
 if(guardaClick(d))mutacionUi(()=>procesarClick(el,d));else procesarClick(el,d);
});
document.addEventListener("input",e=>{
 if(e.target.id==="buscar")applyFilter("q",e.target.value);
 else if(e.target.id==="codigo-build")leerBuildPegada(e.target);
 else if(e.target.id==="buscar-build-publica"){listaPublica.consulta=e.target.value;pintarBancoBuilds();}
 else if(e.target.id==="build-token"){e.target.removeAttribute("aria-invalid");$("#estado-publicacion").textContent="";}
 else if(currentView()==="rutas")routeSearch(e.target);
});
document.addEventListener("submit",e=>{
 if(e.target.id!=="conectar-build-form")return;
 e.preventDefault();
 conectarPublicador(e.target);
});
document.addEventListener("change",async e=>{
 const el=e.target;
 if(el.matches("[data-combat-duration]")){updateCombatPanel(el,currentView()==="builds"?previewRun:run);return;}
 if(el.matches("#mesa [data-move-position]")&&currentMovePreview()){
  movePreview.pos=el.value===""?null:Number(el.value);
  refreshMovePreview();return;
 }
 if(currentView()==="rutas"&&["route-branch","route-variant"].includes(el.id)){
  const entrada={id:el.id,value:el.value,dataset:{...el.dataset}};mutacionUi(()=>routeChange(entrada));return;
 }
 if(currentView()==="rutas"&&routeChange(el))return;
 if(el.matches("[data-filter]"))applyFilter(el.dataset.filter,el.type==="checkbox"?el.checked:el.value);
 else if(el.id==="detalle-enc"){if(cambiarFicha({ench:el.value}))drawDetail();$("#detalle-enc")?.focus();}
 else if(el.dataset.run){const valor=el.value,badInput=Boolean(el.validity?.badInput);mutacionUi(()=>updateRunField(el,valor,badInput));}
 else if(el.id==="file-import"&&el.files[0]){
  const f=el.files[0],intencion=capturarIntencion();
  try{if(f.size>2_000_000)throw Error();const obj=JSON.parse(await f.text());if(obj.formato!=="banco-mesa-1"||!validateRun(obj.mesa))throw Error();await mutacionUi(()=>replaceCurrent(obj.mesa),intencion);}
  catch{notice("No se pudo importar. Selecciona un JSON exportado por Banco de The Bazaar.");}el.value="";
 }
});
document.addEventListener("dragstart",e=>{const b=e.target.closest('[draggable="true"][data-piece]');if(!b)return;drag={key:b.dataset.piece,zone:b.dataset.zone};e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",b.dataset.piece);});
function dropTarget(event){
 const target=event.target.closest("[data-pos]");
 const pos=target?Number(target.dataset.pos):null;
 if(pos===null||currentView()!=="mesa")return pos;
 const card=event.target.closest(".board-card"),frame=event.target.closest(".board-frame");
 if(!card||!frame)return pos;
 const reference=run.board.find(o=>o.key===card.dataset.piece);
 if(!reference)return pos;
 const size=cards.get(reference.id).size,rect=card.getBoundingClientRect();
 const offset=Math.min(size-1,Math.max(0,Math.floor((event.clientX-rect.left)/rect.width*size)));
 const precise=pos+offset;
 return tryBoardMove(run,drag,precise)?precise:pos;
}
document.addEventListener("dragover",e=>{
 if(!drag)return;
 const pos=dropTarget(e);
 if(currentView()==="mesa"){
  const proposal=pos===null?null:tryBoardMove(run,drag,pos);
  showMoveFootprint($("#mesa .board-frame"),proposal?.after.board.find(o=>o.key===drag.key));
  if(!proposal&&!e.target.closest('[data-dropzone="stash"]'))return;
 }
 if(pos!==null||e.target.closest('[data-dropzone="stash"]'))e.preventDefault();
});
document.addEventListener("drop",e=>{
 if(!drag)return;
 const pos=dropTarget(e),box=e.target.closest('[data-dropzone="stash"]');
 if(pos===null&&!box)return;
 e.preventDefault();
 const source=drag;drag=null;
 if(pos!==null)mutacionUi(()=>movePiece(source,"board",pos));
 else if(box){
  const k=e.target.closest("[data-piece]")?.dataset.piece,i=run.stash.findIndex(o=>o.key===k);
  mutacionUi(()=>movePiece(source,"stash",i<0?null:i));
 }
});
document.addEventListener("dragend",()=>{
 drag=null;
 showMoveFootprint($("#mesa .board-frame"));
 refreshMovePreview();
});
document.addEventListener("keydown",e=>{
 if(e.key==="/"&&currentView()==="catalogo"&&!$("#ficha").open&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();$("#buscar").focus();}
});
$("#ficha").addEventListener("click",e=>{if(e.target===$("#ficha")){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cerrarDialogo();}});
$("#ficha").addEventListener("close",()=>{if(!$("#ficha").open)cerrarDialogo();});
document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon));
$("#version").textContent=`Datos del juego · ${new Intl.DateTimeFormat("es-ES",{dateStyle:"long",timeZone:"UTC"}).format(new Date(data.fecha+"T00:00:00Z"))} · ${data.cartas.length} fichas · Web ${$("#version").dataset?.build||"local"}`;
window.addEventListener("hashchange",renderView);
window.addEventListener("storage",event=>{if(sistema.esClaveGuardada(event.key)){sistema.comprobarGuardado();renderEstadoGuardado();}});
renderView();if(!inicial.ok)notice(inicial.mensaje);else if(inicial.avisos.length)notice(inicial.avisos.join(" "));
