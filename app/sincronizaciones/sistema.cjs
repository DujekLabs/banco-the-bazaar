"use strict";
const {clonar,exito,fallo,uid,porPosicion}=require("../comunes/base.cjs");
const prefijo="banco-the-bazaar-v1-";
function crearSistema({partida,ruta,objetivo,archivo,tusDatos,storage}){
 let traza=[];
 function flujo(sincronizacion,fn){
  const id=uid();let pasoN=0;
  const paso=(concepto,accion,act)=>{
   let r;try{r=act();}catch{return registrar(fallo("error_interno","No se pudo completar la acción."));}
   return registrar(r);
   function registrar(res){traza.push({flujo:id,paso:++pasoN,sincronizacion,concepto,accion,ok:res?.ok!==false,codigo:res?.codigo||null});if(traza.length>300)traza.shift();return res;}
  };
  return fn(paso);
 }
 const unir=(p,r,g)=>({...p,...(r?{route:r}:{}),...(g?{goal:g}:{})});
 const consultar=()=>unir(partida.consultar(),ruta.consultar(),objetivo.consultar());
 function separar(p){
  const v=partida.validar({partida:p});if(!v.ok)return v;
  const r=ruta.validRouteSelection(p.route,p.hero)?p.route||null:null,g=objetivo.validar({objetivo:p.goal});
  return exito({partida:v.partida,seleccion:r,objetivo:g.ok?g.objetivo:null,avisos:[...(!r&&p.route?["Ruta incompatible descartada; mesa conservada."]:[]),...(!g.ok?["Objetivo incompatible descartado; mesa conservada."]:[])]});
 }
 function aplicar(v,paso){
  paso("Partida","aplicar",()=>partida.aplicar({partida:v.partida}));
  paso("Ruta de build","seleccionar",()=>ruta.seleccionar({eleccion:v.seleccion,hero:v.partida.hero}));
  paso("Build objetivo","aplicar",()=>objetivo.aplicar({objetivo:v.objetivo}));
 }
 function guardar(clave,valor){
  try{storage.setItem(prefijo+clave,JSON.stringify(valor));return exito({});}catch{return fallo("guardado_fallido","No se pudo guardar. No se ha cambiado tu partida; exporta tus datos si lo necesitas.");}
 }
 function leer(clave,def){try{return JSON.parse(storage.getItem(prefijo+clave))??def;}catch{return def;}}
 function inicializar(){return flujo("cargar datos locales",paso=>{
  const v=separar(leer("mesa",null));if(v.ok)aplicar(v,paso);
  const antiguos=leer("builds",[]),b=[];
  if(Array.isArray(antiguos))for(const e of antiguos){const x=separar(e?.run);if(x.ok&&typeof e.key==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(e.key))b.push({key:e.key,run:unir(x.partida,x.seleccion,x.objetivo)});}
  paso("Archivo de builds","cargar",()=>archivo.aplicar({archivo:b}));
  return exito({avisos:v.avisos||[]});
 });}
 function confirmar(v,paso){
  if(!v.ok)return v;const g=paso("Tus datos","guardar mesa",()=>guardar("mesa",unir(v.partida,v.seleccion,v.objetivo)));if(!g.ok)return g;
  aplicar(v,paso);return exito({mesa:consultar(),avisos:v.avisos||[]});
 }
 function editar({accion,datos}){return flujo("editar partida",paso=>{
  const r=paso("Partida",accion,()=>partida.preparar({accion,datos}));if(!r.ok)return r;
  const v=separar(unir(r.partida,ruta.consultar(),objetivo.consultar())),resultado=confirmar(v,paso);
  if(resultado.ok&&v.avisos.length)paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));
  return resultado.ok?exito({...resultado,adquirida:r.adquirida}):resultado;
 });}
 function seguir({eleccion}){return flujo("seguir ruta",paso=>{
  const p=partida.consultar();if(!ruta.validRouteSelection(eleccion,p.hero))return fallo("ruta_incompatible","Ruta incompatible con el héroe.");
  return confirmar(exito({partida:p,seleccion:eleccion,objetivo:objetivo.consultar()}),paso);
 });}
 function fijarObjetivo({instantanea}){return flujo("fijar objetivo",paso=>{
  const pieces=[...porPosicion(instantanea.board),...instantanea.skills].map(({id,tier,ench})=>({id,tier,ench}));
  if(!pieces.length)return fallo("objetivo_vacio","Esa build aún no tiene objetos ni habilidades.");
  const g=paso("Build objetivo","validar",()=>objetivo.validar({objetivo:{name:instantanea.name,pieces}}));if(!g.ok)return g;
  return confirmar(exito({partida:partida.consultar(),seleccion:ruta.consultar(),objetivo:g.objetivo}),paso);
 });}
 function archivar(p,paso){const r=paso("Archivo de builds","preparar",()=>archivo.preparar({instantanea:p}));if(!r.ok)return r;
  const g=paso("Tus datos","guardar archivo",()=>guardar("builds",r.archivo));if(!g.ok)return g;return paso("Archivo de builds","aplicar",()=>archivo.aplicar({archivo:r.archivo}));}
 function guardarBuild(){return flujo("guardar build",paso=>archivar(consultar(),paso));}
 function cargar({instantanea}){return flujo("cargar partida",paso=>{
  const v=paso("Partida","validar importación",()=>separar(instantanea));if(!v.ok)return v;
  const actual=consultar();if(JSON.stringify(actual)===JSON.stringify(unir(v.partida,v.seleccion,v.objetivo)))return exito({misma:true,avisos:[]});
  const meaningful=JSON.stringify(actual)!==JSON.stringify(partida.nueva());
  if(meaningful&&!archivo.consultar().some(e=>JSON.stringify(e.run)===JSON.stringify(actual))){const a=archivar(actual,paso);if(!a.ok)return a;}
  const res=confirmar(v,paso);if(res.ok)paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));return res.ok?exito({...res,archivada:meaningful}):res;
 });}
 const posesiones=p=>["board","stash"].flatMap(zone=>p[zone].map(({key,id,tier,ench})=>({o:{key,id,tier,ench},zone})));
 const contexto=p=>({capacidad:p.capacity,eleccion:p.route||null,posesiones:posesiones(p)});
 function organizar(p,plan,substitute,paso){const colocaciones=paso("Ruta de build","proponer posiciones",()=>ruta.intenciones(contexto(p),plan,substitute));
  const r=paso("Partida","validar reordenación",()=>partida.preparar({accion:"reorganizar",datos:{colocaciones},desde:p}));return r.ok?exito({next:unir(r.partida,p.route,p.goal)}):r;}
 function previsualizar({mesa:p,oferta}){return flujo("previsualizar compra",paso=>{
  if(!oferta){const {plan}=ruta.routePlan(contexto(p)),r=organizar(p,plan,null,paso);return r.ok?exito({...r,plan,base:JSON.stringify(p)}):r;}
  const r=paso("Partida","preparar compra",()=>partida.preparar({accion:"comprar",datos:oferta,desde:p}));if(!r.ok)return r;
  const stashOnly=unir(r.partida,p.route,p.goal),{plan}=ruta.routePlan(contexto(stashOnly)),key=Object.entries(ruta.guia().items).find(([,item])=>item.id===oferta.id)?.[0],alt=ruta.routeAlternative(contexto(p),plan,key),wanted=plan.order.includes(key);
  const candidate=wanted||alt?organizar(stashOnly,plan,alt?{target:alt.key,piece:r.adquirida.key}:null,paso):exito({next:stashOnly});
  return candidate.ok?exito({base:JSON.stringify(p),acquired:r.adquirida,next:candidate.next,stashOnly,plan,offerKey:oferta.key,oferta:clonar(oferta)}):candidate;
 });}
 function aceptar({propuesta,modo}){return flujo("confirmar propuesta",paso=>{
  const p=consultar();if(!p.route||!propuesta||propuesta.base!==JSON.stringify(p))return fallo("propuesta_caducada","La partida ha cambiado. Vuelve a previsualizar.");
  if(propuesta.offerKey){const actual=ruta.consultarOfertas().find(o=>o.key===propuesta.offerKey);if(!actual||JSON.stringify(actual)!==JSON.stringify(propuesta.oferta))return fallo("oferta_caducada","La oferta ha cambiado. Vuelve a previsualizar.");}
  const next=modo==="stash"?propuesta.stashOnly:modo==="arrange"?propuesta.next:null;if(!next)return fallo("propuesta_invalida","La propuesta no es válida.");
  const validada=separar(next);if(!validada.ok)return validada;
  if(!propuesta.acquired&&!partida.compararDisposicion({antes:p,despues:validada.partida}).changed)return fallo("sin_cambios","La mesa ya está organizada; no hay cambios que guardar.");
  const res=confirmar(validada,paso);if(res.ok&&propuesta.offerKey)paso("Ruta de build","quitar oferta",()=>ruta.oferta({accion:"quitar",key:propuesta.offerKey}));return res;
 });}
 function exportarTodo(){return flujo("exportar datos",paso=>paso("Tus datos","exportar",()=>tusDatos.exportar({mesa:consultar(),archivo:archivo.consultar(),traza})));}
 function borrarTodo({confirmado}){return flujo("borrar datos",paso=>{
  const a=paso("Tus datos","autorizar borrado",()=>tusDatos.autorizarBorrado({confirmado}));if(!a.ok)return a;
  const keys=["mesa","builds"].map(k=>prefijo+k),anterior=[];try{for(const k of keys)anterior.push(storage.getItem(k));for(const k of keys)storage.removeItem(k);}catch{try{keys.forEach((k,i)=>{if(anterior[i]!=null)storage.setItem(k,anterior[i]);else if(anterior.length===keys.length)storage.removeItem(k);});}catch{}return fallo("borrado_fallido","No se pudieron borrar todos los datos. Revisa el almacenamiento del navegador.");}
  aplicar(exito({partida:partida.nueva(),seleccion:null,objetivo:null}),paso);paso("Archivo de builds","vaciar",()=>archivo.aplicar({archivo:[]}));paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));traza=[];return exito({});
 });}
 return {flujo,consultar,inicializar,editar,seguir,fijarObjetivo,guardarBuild,cargar,contexto,organizar:(p,plan,substitute)=>flujo("previsualizar organización",paso=>organizar(p,plan,substitute,paso)),previsualizar,aceptar,exportarTodo,borrarTodo,traza:()=>clonar(traza)};
}
module.exports={crearSistema};
