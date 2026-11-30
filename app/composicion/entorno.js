
"use strict";
const {crearBanco}=require("../conceptos/banco.cjs");
const {crearPartida}=require("../conceptos/partida.cjs");
const {crearRuta}=require("../conceptos/ruta.cjs");
const {crearLectura}=require("../conceptos/lectura.cjs");
const {crearConsulta}=require("../conceptos/consulta.cjs");
const {crearFicha}=require("../conceptos/ficha.cjs");
const {crearObjetivo}=require("../conceptos/objetivo.cjs");
const {crearArchivo}=require("../conceptos/archivo.cjs");
const ganadoras=require("../conceptos/ganadoras.cjs");
const tusDatos=require("../conceptos/tus-datos.cjs");
const {crearSistema}=require("../sincronizaciones/sistema.cjs");
const {norm,porPosicion}=require("../comunes/base.cjs");
const banco=crearBanco(require("../datos.js"));
const data=banco.consultar(),cards=new Map(data.cartas.map(c=>[c.id,c])),byEnglish=new Map(data.cartas.map(c=>[c.en,c]));
const tierNames=banco.rarezas,referencias=banco.referencias();
const partida=crearPartida({referencias,version:data.version,rarezas:tierNames}),ruta=crearRuta({referencias,rarezas:tierNames}),objetivo=crearObjetivo({referencias,rarezas:tierNames}),archivo=crearArchivo(),ficha=crearFicha();
const lectura=crearLectura({fichas:data.cartas.map(({id,size,tags,tiers,ench})=>({id,size,tags,tiers,ench}))});
// Acceder de forma perezosa: el navegador puede lanzar una excepción incluso al leer localStorage.
const storage={getItem:key=>window.localStorage.getItem(key),setItem:(key,valor)=>window.localStorage.setItem(key,valor),removeItem:key=>window.localStorage.removeItem(key)};
const sistema=crearSistema({partida,ruta,objetivo,archivo,tusDatos,storage});
const inicial=sistema.inicializar();
let run=sistema.consultar(),saved=archivo.consultar(),routeOffers=ruta.consultarOfertas(),detail=null;
function refrescarDatos(){run=sistema.consultar();saved=archivo.consultar();routeOffers=ruta.consultarOfertas();}
function resultado(r){if(!r.ok){if(r.parcial){refrescarDatos();if(typeof reiniciarVistaGuardada==="function")reiniciarVistaGuardada();}notice(r.mensaje);return false;}refrescarDatos();if(typeof renderEstadoGuardado==="function")renderEstadoGuardado();if(r.avisos?.length)notice(r.avisos.join(" "));return true;}
const routeGuide=ruta.guia(),routeKeys=new Map(Object.entries(routeGuide.items).map(([key,item])=>[item.id,key])),routeCard=key=>cards.get(routeGuide.items[key]?.id);
const routeActiveContext=p=>sistema.contexto(p);
const routePlan=p=>ruta.routePlan(routeActiveContext(p)),routeHasShiny=p=>ruta.routeHasShiny(routeActiveContext(p)),automaticRouteBranch=p=>ruta.automaticRouteBranch(routeActiveContext(p)),routeBranchName=ruta.routeBranchName;
const routeMatches=(p,l)=>ruta.routeMatches(routeActiveContext(p),l),routeTargets=ruta.routeTargets,routePurchaseList=(p,l)=>ruta.routePurchaseList(routeActiveContext(p),l),routeUpgradeList=(p,l)=>ruta.routeUpgradeList(routeActiveContext(p),l),routeFutureList=(p,l)=>ruta.routeFutureList(routeActiveContext(p),l),rankedRouteOffers=(p,l,o)=>ruta.rankedRouteOffers(routeActiveContext(p),l,o),ownsRouteCard=(p,k)=>ruta.ownsRouteCard(routeActiveContext(p),k);
function routeArrangement(p,l,s){const r=sistema.organizar(p,l,s);return r.ok?r.next:null;}
const projectRoutePurchase=(p,o)=>sistema.previsualizar({mesa:p,oferta:o});
function changeOffer(datos){return resultado(sistema.flujo("editar ofertas",paso=>paso("Ruta de build",datos.accion,()=>ruta.oferta(datos))));}
const emptyRun=()=>partida.nueva(),piece=(c,tier=c.base,ench="")=>partida.pieza({id:c.id,tier,ench}),used=partida.usados,fits=partida.cabe,freePos=partida.libre,placementPosition=partida.posicion,validateRun=p=>partida.validar({partida:p}).ok;
const orderedBoard=p=>porPosicion(p.board);
function contextoLectura(p){return {board:p.board.map(({key,id,start,tier,ench})=>({key,id,start,tier,ench})),skills:p.skills.map(({key,id,tier,ench})=>({key,id,tier,ench})),hero:p.hero,sockets:{...p.sockets}};}
const graphData=p=>lectura.grafo(contextoLectura(p));
const temperatureMap=p=>lectura.temperatureMap(contextoLectura(p)),boardRelations=p=>lectura.boardRelations(contextoLectura(p)),activationGroups=p=>lectura.activationGroups(contextoLectura(p));
const originals=ganadoras.consultar(),featuredUsage=hero=>ganadoras.uso({hero});
function compareGoal(p){return objetivo.comparar({objetivo:p.goal,posesiones:[["board","En mesa"],["stash","En el baúl"],["skills","Adquirida"]].flatMap(([zone,label])=>p[zone].map(o=>({o:{key:o.key,id:o.id,tier:o.tier,ench:o.ench},zone,label})))});}
function editarPartida(accion,datos,redibujar=true){const r=sistema.editar({accion,datos});if(!resultado(r))return null;if(redibujar&&currentView()==="mesa")runEditor();return r;}
function abrirFicha(c,contexto,variante,soloConsulta=false){const r=sistema.flujo("abrir ficha",paso=>paso("Ficha de carta","abrir",()=>ficha.abrir({carta:c,preferida:filters.tier,contexto,variante,soloConsulta})));if(r.ok)detail=r.ficha;return r.ok;}
function cambiarFicha(cambios){const r=sistema.flujo("cambiar ficha",paso=>paso("Ficha de carta","cambiar",()=>ficha.cambiar({carta:cards.get(detail.id),...cambios})));if(r.ok)detail=r.ficha;else notice(r.mensaje);return r.ok;}
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const tagNames={Weapon:"Arma",Tool:"Herramienta",Food:"Comida",Tech:"Tecnología",Vehicle:"Vehículo",Relic:"Reliquia",Apparel:"Vestimenta",Loot:"Botín",Drone:"Dron",Property:"Propiedad",Friend:"Amigo",Toy:"Juguete",Aquatic:"Acuático",Dragon:"Dragón",Instrument:"Instrumento",Ray:"Rayo",Trap:"Trampa",Merchant:"Comerciante",Potion:"Poción",Reagent:"Reactivo"};
const enchantNames={Golden:"Dorado",Heavy:"Pesado",Icy:"Helado",Turbo:"Turbo",Shielded:"Escudado",Restorative:"Restaurador",Toxic:"Tóxico",Fiery:"Ardiente",Shiny:"Brillante",Deadly:"Letal",Radiant:"Radiante",Obsidian:"Obsidiana",Mossy:"Musgoso"};
const glyphs={cards:'<rect x="6" y="5" width="12" height="15" rx="2"/><path d="m5 7-2 1 2 12m14-13 2 1-1 11m-8-11 2 3-2 3-2-3z"/>',board:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 6v12m8-12v12"/>',book:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',filter:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',star:'<path d="m12 2 2.5 6.5 7 .5-5.5 4.5 1.7 7-5.7-3.9L6.3 21 8 14 2.5 9l7-.5z"/>',case:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V4h8v4M3 13h18"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',spark:'<path d="m12 2 3.1 6.9L22 12l-6.9 3.1L12 22l-3.1-6.9L2 12l6.9-3.1z"/>',plus:'<path d="M12 4v16M4 12h16"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m4 12 5 5L20 6"/>',trophy:'<path d="M7 3h10v5c0 5-3 7-5 7s-5-2-5-7zm0 2H3v2c0 3 2 4 5 4m9-6h4v2c0 3-2 4-5 4m-4 4v5m-4 1h8"/>'};
function icon(name){return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]||""}</svg>`;}
function art(c,cls="",lazy=true){return `<img class="${cls}" data-art="${c.id}" alt="" ${lazy?'loading="lazy"':''} decoding="async">`;}
function paintArt(container){container.querySelectorAll("img[data-art]:not([src])").forEach(img=>{img.src=cards.get(img.dataset.art).img;});}
function options(list,selected){return list.map(entry=>{const [v,label]=Array.isArray(entry)?entry:[entry,entry];return `<option value="${esc(v)}" ${selected===v?"selected":""}>${esc(label)}</option>`;}).join("");}
function groups(c){if(c.heroes.includes("Common"))return "Común"; const h=c.heroes.filter(x=>["Stelle","Jules"].includes(x));return h.join(" · ");}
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
  let inline=dialog.querySelector(".dialog-status");
  if(!inline){inline=document.createElement("p");inline.className="dialog-status";inline.setAttribute("role","status");dialog.querySelector(".detail-actions").prepend(inline);}
  inline.textContent=msg;
  return;
 }
 const out=$("#aviso");out.textContent=msg;out.classList.add("show");clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>out.classList.remove("show"),4300);
}

const consulta=crearConsulta({cartas:data.cartas,etiquetas:tagNames,nombreGrupo:groups}),defaults=consulta.defaults;
let filters=consulta.consultar();
function cambiarFiltros(cambios){const r=sistema.flujo("consultar catálogo",paso=>paso("Consulta del catálogo","actualizar filtros",()=>consulta.actualizar({cambios})));filters=r.filtros;}
function matchingCards(q){return consulta.matchingCards({q,disponibles:picking==="board"&&filters.fitsOnly?new Set(data.cartas.filter(c=>boardAddPosition(c.id)>=0).map(c=>c.id)):null});}

