
"use strict";
const {crearBanco}=require("../conceptos/banco.cjs");
const {crearPartida}=require("../conceptos/partida.cjs");
const {crearRuta}=require("../conceptos/ruta.cjs");
const {crearLectura}=require("../conceptos/lectura.cjs");
const {crearConsulta}=require("../conceptos/consulta.cjs");
const {crearFicha}=require("../conceptos/ficha.cjs");
const {crearObjetivo}=require("../conceptos/objetivo.cjs");
const {crearArchivo}=require("../conceptos/archivo.cjs");
const {crearIntercambioBuild}=require("../conceptos/intercambio-build.cjs");
const {crearBancoBuilds}=require("../conceptos/banco-builds.cjs");
const ganadoras=require("../conceptos/ganadoras.cjs");
const tusDatos=require("../conceptos/tus-datos.cjs");
const {crearSistema}=require("../sincronizaciones/sistema.cjs");
const {norm,porPosicion}=require("../comunes/base.cjs");
const tagNames={Weapon:"Arma",Tool:"Herramienta",Food:"Comida",Tech:"Tecnología",Vehicle:"Vehículo",Relic:"Reliquia",Apparel:"Vestimenta",Loot:"Botín",Drone:"Dron",Property:"Propiedad",Friend:"Amigo",Toy:"Juguete",Aquatic:"Acuático",Dragon:"Dragón",Instrument:"Instrumento",Ray:"Rayo",Trap:"Trampa",Merchant:"Comerciante",Potion:"Poción",Reagent:"Reactivo",Core:"Núcleo",Dinosaur:"Dinosaurio"};
const banco=crearBanco(require("../datos.js"));
const data=banco.consultar(),cards=new Map(data.cartas.map(c=>[c.id,c])),byEnglish=new Map(data.cartas.map(c=>[c.en,c]));
const tierNames=banco.rarezas,referencias=banco.referencias(),heroesDisponibles=data.heroes;
const validarVariante=banco.validarVariante;
const partida=crearPartida({referencias,version:data.version,rarezas:tierNames,validarVariante,heroes:heroesDisponibles}),ruta=crearRuta({referencias,version:data.version,rarezas:tierNames,validarVariante}),objetivo=crearObjetivo({rarezas:tierNames,validarVariante}),archivo=crearArchivo(),ficha=crearFicha({validarVariante});
const intercambio=crearIntercambioBuild({referencia:id=>cards.get(id)});
const bancoBuilds=crearBancoBuilds({pedir:(...args)=>fetch(...args)});
const consulta=crearConsulta({cartas:data.cartas,etiquetas:tagNames,nombreGrupo:groups});
const lectura=crearLectura({fichas:data.cartas.map(({id,size,tags,tiers,ench,criticoEncantos})=>({id,size,tags,tiers,ench,criticoEncantos}))});
// Acceder de forma perezosa: el navegador puede lanzar una excepción incluso al leer localStorage.
const storage={getItem:key=>window.localStorage.getItem(key),setItem:(key,valor)=>window.localStorage.setItem(key,valor),removeItem:key=>window.localStorage.removeItem(key)};
const sistema=crearSistema({partida,ruta,objetivo,archivo,tusDatos,banco,consulta,ficha,storage,intercambio,bancoBuilds});
const intercambioBuild=sistema.compartirBuild;
const inicial=sistema.inicializar();
let run=sistema.consultar(),saved=archivo.consultar(),routeOffers=ruta.consultarOfertas(),detail=ficha.consultar(),filters=consulta.consultar();
function refrescarDatos(){run=sistema.consultar();saved=archivo.consultar();routeOffers=ruta.consultarOfertas();detail=ficha.consultar();filters=consulta.consultar();}
function resultado(r){if(!r.ok){if(r.parcial){refrescarDatos();if(typeof reiniciarVistaGuardada==="function")reiniciarVistaGuardada();}notice(r.mensaje);return false;}refrescarDatos();if(typeof renderEstadoGuardado==="function")renderEstadoGuardado();if(r.avisos?.length)notice(r.avisos.join(" "));return true;}
const routeGuide=ruta.guia(),routeCard=key=>cards.get(routeGuide.items[key]?.id);
const routeActiveContext=p=>sistema.contexto(p);
const routePlan=p=>ruta.routePlan(routeActiveContext(p)),routeHasShiny=p=>ruta.routeHasShiny(routeActiveContext(p)),automaticRouteBranch=p=>ruta.automaticRouteBranch(routeActiveContext(p)),routeBranchName=ruta.routeBranchName;
const routeMatches=(p,l)=>ruta.routeMatches(routeActiveContext(p),l),routeTargets=ruta.routeTargets,routePurchaseList=(p,l)=>ruta.routePurchaseList(routeActiveContext(p),l),routeUpgradeList=(p,l)=>ruta.routeUpgradeList(routeActiveContext(p),l),routeFutureList=(p,l)=>ruta.routeFutureList(routeActiveContext(p),l),rankedRouteOffers=(p,l,o)=>ruta.rankedRouteOffers(routeActiveContext(p),l,o),ownsRouteCard=(p,k)=>ruta.ownsRouteCard(routeActiveContext(p),k);
const projectRoutePurchase=(p,o)=>sistema.previsualizar({mesa:p,oferta:o});
function changeOffer(datos){return resultado(sistema.editarOferta(datos));}
const emptyRun=()=>partida.nueva(),piece=(c,tier=c.base,ench="")=>partida.pieza({id:c.id,tier,ench}),used=partida.usados,placementPosition=partida.posicion,validateRun=p=>partida.validar({partida:p}).ok;
const orderedBoard=p=>porPosicion(p.board);
function contextoLectura(p){return {board:p.board.map(({key,id,start,tier,ench})=>({key,id,start,tier,ench})),skills:p.skills.map(({key,id,tier,ench})=>({key,id,tier,ench})),hero:p.hero,sockets:{...p.sockets}};}
const graphData=p=>lectura.grafo(contextoLectura(p));
const boardEffects=p=>lectura.boardChips(contextoLectura(p));
const baseBoardMulticast=lectura.baseMultilanzamiento;
const estimateCombat=(p,seconds)=>lectura.estimate(contextoLectura(p),seconds);
const combatDurations=lectura.duraciones,defaultCombatDuration=lectura.duracionInicial;
const temperatureMap=p=>lectura.temperatureMap(contextoLectura(p)),boardRelations=p=>lectura.boardRelations(contextoLectura(p)),activationGroups=p=>lectura.activationGroups(contextoLectura(p));
const originals=ganadoras.consultar(),featuredUsage=hero=>ganadoras.uso({hero});
function compareGoal(p){return sistema.compararObjetivo({mesa:p}).coincidencias;}
function editarPartida(accion,datos,redibujar=true,cerrarFicha=false){const r=sistema.editar({accion,datos,cerrarFicha});if(!resultado(r))return null;if(redibujar&&currentView()==="mesa")runEditor();return r;}
function abrirFicha(origen,mesa=run){const r=sistema.abrirFicha({origen,mesa});if(r.ok)detail=r.ficha;else notice(r.mensaje);return r.ok;}
function cambiarFicha(cambios){const r=sistema.cambiarFicha(cambios);if(r.ok)detail=r.ficha;else notice(r.mensaje);return r.ok;}
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const enchantNames={Golden:"Dorado",Heavy:"Pesado",Icy:"Helado",Turbo:"Turbo",Shielded:"Escudado",Restorative:"Restaurador",Toxic:"Tóxico",Fiery:"Ardiente",Shiny:"Brillante",Deadly:"Letal",Radiant:"Radiante",Obsidian:"Obsidiana",Mossy:"Musgoso"};
const glyphs={cards:'<rect x="6" y="5" width="12" height="15" rx="2"/><path d="m5 7-2 1 2 12m14-13 2 1-1 11m-8-11 2 3-2 3-2-3z"/>',board:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 6v12m8-12v12"/>',book:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',filter:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',star:'<path d="m12 2 2.5 6.5 7 .5-5.5 4.5 1.7 7-5.7-3.9L6.3 21 8 14 2.5 9l7-.5z"/>',case:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V4h8v4M3 13h18"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',spark:'<path d="m12 2 3.1 6.9L22 12l-6.9 3.1L12 22l-3.1-6.9L2 12l6.9-3.1z"/>',plus:'<path d="M12 4v16M4 12h16"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m4 12 5 5L20 6"/>',trophy:'<path d="M7 3h10v5c0 5-3 7-5 7s-5-2-5-7zm0 2H3v2c0 3 2 4 5 4m9-6h4v2c0 3-2 4-5 4m-4 4v5m-4 1h8"/>'};
Object.assign(glyphs,{
 crit:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
 damage:'<path d="m3 21 5-5m0-4 4 4m-2-2L18 4l3-1-1 3-10 8M6 17l1 1"/>',
 heal:'<path d="M12 21 3.8 12.8c-5.3-5.3 2-11.4 8.2-5.5 6.2-5.9 13.5.2 8.2 5.5z"/>',
 shield:'<path d="M12 22c5-2.5 8-6 8-11V5l-8-3-8 3v6c0 5 3 8.5 8 11Z"/>',
 burn:'<path d="M12 22c-4.1 0-7-2.8-7-6.1 0-3.1 2.7-5 4-6.9.4 2 .8 2.7 2 3.2.7-3 3.2-5.2 2.8-10.2C18 6 20 11 20 15.9c0 3.3-3.1 6.1-8 6.1Z"/>',
 poison:'<path d="M12 3c-3.6 5-6.5 7.3-6.5 12a6.5 6.5 0 0 0 13 0c0-4.7-2.9-7-6.5-12Z"/><path d="m10 13 4 4m0-4-4 4"/>',
 regen:'<path d="M20 6c-8 0-13 3-13 10m0 0c7.5 1 11-2.2 13-10M4 20l5-6"/>',
 haste:'<path d="m4 6 6 6-6 6m8-12 6 6-6 6"/>',
 charge:'<path d="m13 2-8 12h6l-1 8 9-12h-6z"/>',
 repeat:'<path d="M4 8h13l-3-3m3 3-3 3m6 5H7l3-3m-3 3 3 3"/>',
 ammo:'<path d="M8 21h8M9 17V8l3-5 3 5v9Z"/>',
 healthLoss:'<path d="M12 21 3.8 12.8c-5.3-5.3 2-11.4 8.2-5.5 6.2-5.9 13.5.2 8.2 5.5zM9 13h6"/>'
});
function icon(name){return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]||""}</svg>`;}
function art(c,cls="",lazy=true){return `<img class="${cls}" data-art="${esc(c.id)}" alt="" ${lazy?'loading="lazy"':''} decoding="async">`;}
function showArtError(img){
 img.hidden=true;
 const placeholder=img.nextElementSibling;
 if(!placeholder?.classList.contains("art-placeholder"))return;
 if(!cards.get(img.dataset.art).artePendiente){
  placeholder.textContent="Sin imagen";
  img.closest("button")?.setAttribute("aria-description","No se pudo cargar la imagen");
 }
 placeholder.hidden=false;
}
function paintArt(container){
 for(const img of container.querySelectorAll("img[data-art]:not([src])")){
  img.addEventListener("error",()=>showArtError(img),{once:true});
  img.src=cards.get(img.dataset.art).img;
 }
}
function options(list,selected){return list.map(entry=>{const [v,label]=Array.isArray(entry)?entry:[entry,entry];return `<option value="${esc(v)}" ${selected===v?"selected":""}>${esc(label)}</option>`;}).join("");}
function groups(c){if(c.heroes.includes("Common"))return "Común"; const h=c.heroes.filter(x=>heroesDisponibles.includes(x));return h.join(" · ");}
function preset(def){
 const p={...emptyRun(),name:def.name,hero:def.hero,day:def.day??null,level:def.level,capacity:10,sockets:{...def.sockets},notes:def.notes};
 let start=0;
 p.board=def.board.map(([n,t,e])=>{const c=cards.get(n),item={...piece(c,t,e),start};start+=c.size;return item;});
 p.skills=def.skills.map(([n,t])=>piece(cards.get(n),t));
 return p;
}
const routeChanges=(antes,despues)=>partida.compararDisposicion({antes,despues});
let toastTimer;
function notice(msg){
 if(typeof renderEstadoGuardado==="function")renderEstadoGuardado();
 const dialog=$("#ficha");
 if(dialog.open){
  dialog.querySelector(".dialog-status").textContent=msg;
  return;
 }
 const out=$("#aviso");out.textContent=msg;out.classList.add("show");clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>out.classList.remove("show"),4300);
}

function cambiarFiltros(cambios){const r=sistema.actualizarConsulta({cambios});if(r.ok)filters=r.filtros;}
function prepararSelector(zona){const r=sistema.prepararSelector({zona});if(r.ok)filters=r.filtros;}
function matchingCards(q){return sistema.consultarCatalogo({q,mesa:run,soloCabe:picking==="board"&&filters.fitsOnly,posicion:pickPosition}).cartas;}

