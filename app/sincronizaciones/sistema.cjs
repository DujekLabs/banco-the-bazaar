"use strict";
const {clonar,exito,fallo,uid,porPosicion}=require("../comunes/base.cjs");
const {crearGuardado}=require("./guardado.cjs");
function crearSistema({partida,ruta,objetivo,archivo,tusDatos,storage}){
 let traza=[];const guardado=crearGuardado({storage});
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
  const r=ruta.validar({eleccion:p.route,hero:v.partida.hero}),g=objetivo.validar({objetivo:p.goal});
  return exito({partida:v.partida,seleccion:r.ok?r.seleccion:null,objetivo:g.ok?g.objetivo:null,avisos:[...v.avisos,...(!r.ok?["Ruta incompatible; mesa conservada."]:[]),...(!g.ok?["Objetivo incompatible; mesa conservada."]:[])]});
 }
 function aplicar(v,paso){
  paso("Partida","aplicar",()=>partida.aplicar({partida:v.partida}));
  paso("Ruta de build","seleccionar",()=>ruta.seleccionar({eleccion:v.seleccion,hero:v.partida.hero}));
  paso("Build objetivo","aplicar",()=>objetivo.aplicar({objetivo:v.objetivo}));
 }
 function interpretar(valor){
  if(valor===null)return exito({ausente:true});
  try{return exito({valor:JSON.parse(valor),ausente:false});}catch{return fallo("json_ilegible","El contenido guardado no es un JSON legible.");}
 }
 function inicializar(){return flujo("cargar datos locales",paso=>{
  const lectura=guardado.cargar();if(!lectura.ok)return {...lectura,avisos:[]};
  const problemas=[],avisos=[];
  const datosMesa=interpretar(lectura.valores.mesa);
  const v=datosMesa.ok?separar(datosMesa.ausente?partida.nueva():datosMesa.valor):datosMesa;
  if(v.ok){aplicar(v,paso);if(v.avisos.length){problemas.push("mesa");avisos.push(...v.avisos);}}
  else{problemas.push("mesa");avisos.push("No se pudo leer la partida guardada. La mesa inicial visible no sustituye al original.");aplicar(separar(partida.nueva()),paso);}
  const datosArchivo=interpretar(lectura.valores.builds),entradas=datosArchivo.ausente?[]:datosArchivo.valor,b=[];
  if(!datosArchivo.ok||!Array.isArray(entradas)){problemas.push("builds");avisos.push("El archivo de builds no se puede leer. Su original sigue guardado.");}
  else{
   let invalidas=0;
   for(const entrada of entradas){
    const e=archivo.validarEntrada({entrada});if(!e.ok){invalidas++;continue;}
    const x=separar(e.entrada.run);if(!x.ok){invalidas++;continue;}
    if(x.avisos.length){problemas.push("builds");avisos.push(...x.avisos);}
    b.push({key:e.entrada.key,run:unir(x.partida,x.seleccion,x.objetivo)});
   }
   if(invalidas){problemas.push("builds");avisos.push(`${invalidas} builds guardadas incompatibles; se conservan en el original.`);}
  }
  paso("Archivo de builds","cargar",()=>archivo.aplicar({archivo:b}));
  paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));
  guardado.marcarRecuperacion({problemas,avisos:[...new Set(avisos)]});
  const comprobacion=guardado.verificar();return {...comprobacion,avisos:[...new Set(avisos)]};
 });}
 function confirmar(v,paso){
  if(!v.ok)return v;const g=paso("Tus datos","guardar mesa",()=>guardado.guardar({clave:"mesa",valor:unir(v.partida,v.seleccion,v.objetivo)}));if(!g.ok)return g;
  aplicar(v,paso);return exito({mesa:consultar(),avisos:v.avisos||[]});
 }
 function editar({accion,datos}){return flujo("editar partida",paso=>{
  const r=paso("Partida",accion,()=>partida.preparar({accion,datos}));if(!r.ok)return r;
  const v=separar(unir(r.partida,ruta.consultar(),objetivo.consultar())),resultado=confirmar(v,paso);
  if(resultado.ok&&v.avisos.length)paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));
  return resultado.ok?exito({...resultado,adquirida:r.adquirida}):resultado;
 });}
 function seguir({eleccion}){return flujo("seguir ruta",paso=>{
  const p=partida.consultar(),r=ruta.validar({eleccion,hero:p.hero});if(!r.ok)return r;
  return confirmar(exito({partida:p,seleccion:r.seleccion,objetivo:objetivo.consultar()}),paso);
 });}
 function fijarObjetivo({instantanea}){return flujo("fijar objetivo",paso=>{
  const pieces=[...porPosicion(instantanea.board),...instantanea.skills].map(({id,tier,ench})=>({id,tier,ench}));
  if(!pieces.length)return fallo("objetivo_vacio","Esa build aún no tiene objetos ni habilidades.");
  const g=paso("Build objetivo","validar",()=>objetivo.validar({objetivo:{name:instantanea.name,pieces}}));if(!g.ok)return g;
  return confirmar(exito({partida:partida.consultar(),seleccion:ruta.consultar(),objetivo:g.objetivo}),paso);
 });}
 function archivar(p,paso){const r=paso("Archivo de builds","preparar",()=>archivo.preparar({instantanea:p}));if(!r.ok)return r;
  const g=paso("Tus datos","guardar archivo",()=>guardado.guardar({clave:"builds",valor:r.archivo}));if(!g.ok)return g;return paso("Archivo de builds","aplicar",()=>archivo.aplicar({archivo:r.archivo}));}
 function guardarBuild(){return flujo("guardar build",paso=>archivar(consultar(),paso));}
 function cargar({instantanea}){return flujo("cargar partida",paso=>{
  const vigente=guardado.verificar();if(!vigente.ok)return vigente;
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
  const vigente=guardado.verificar();if(!vigente.ok)return vigente;
  if(!oferta){const {plan}=ruta.routePlan(contexto(p)),r=organizar(p,plan,null,paso);return r.ok?exito({...r,plan,base:JSON.stringify(p)}):r;}
  const r=paso("Partida","preparar compra",()=>partida.preparar({accion:"comprar",datos:oferta,desde:p}));if(!r.ok)return r;
  const stashOnly=unir(r.partida,p.route,p.goal),{plan}=ruta.routePlan(contexto(stashOnly)),key=Object.entries(ruta.guia().items).find(([,item])=>item.id===oferta.id)?.[0],alt=ruta.routeAlternative(contexto(p),plan,key),wanted=plan.order.includes(key);
  const candidate=wanted||alt?organizar(stashOnly,plan,alt?{target:alt.key,piece:r.adquirida.key}:null,paso):exito({next:stashOnly});
  return candidate.ok?exito({base:JSON.stringify(p),acquired:r.adquirida,next:candidate.next,stashOnly,plan,offerKey:oferta.key,oferta:clonar(oferta)}):candidate;
 });}
 function aceptar({propuesta,modo}){return flujo("confirmar propuesta",paso=>{
  const vigente=guardado.verificar();if(!vigente.ok)return vigente;
  const p=consultar();if(!p.route||!propuesta||propuesta.base!==JSON.stringify(p))return fallo("propuesta_caducada","La partida ha cambiado. Vuelve a previsualizar.");
  if(propuesta.offerKey){const actual=ruta.consultarOfertas().find(o=>o.key===propuesta.offerKey);if(!actual||JSON.stringify(actual)!==JSON.stringify(propuesta.oferta))return fallo("oferta_caducada","La oferta ha cambiado. Vuelve a previsualizar.");}
  const next=modo==="stash"?propuesta.stashOnly:modo==="arrange"?propuesta.next:null;if(!next)return fallo("propuesta_invalida","La propuesta no es válida.");
  const validada=separar(next);if(!validada.ok)return validada;
  if(!propuesta.acquired&&!partida.compararDisposicion({antes:p,despues:validada.partida}).changed)return fallo("sin_cambios","La mesa ya está organizada; no hay cambios que guardar.");
  const res=confirmar(validada,paso);if(res.ok&&propuesta.offerKey)paso("Ruta de build","quitar oferta",()=>ruta.oferta({accion:"quitar",key:propuesta.offerKey}));return res;
 });}
 function exportarTodo(){return flujo("exportar datos",paso=>{
  const vigente=guardado.verificar({permitirRecuperacion:true});if(!vigente.ok)return vigente;
  return paso("Tus datos","exportar",()=>tusDatos.exportar({mesa:consultar(),archivo:archivo.consultar(),traza,originales:guardado.originales()}));
 });}
 function exportarOriginales(){return flujo("exportar originales",paso=>paso("Tus datos","exportar originales",()=>tusDatos.exportarOriginales({originales:guardado.originales()})));}
 function recuperar({confirmado}){return flujo("recuperar datos",paso=>{
  const a=paso("Tus datos","autorizar recuperación",()=>tusDatos.autorizarRecuperacion({confirmado}));if(!a.ok)return a;
  const vigente=guardado.verificar({permitirRecuperacion:true});if(!vigente.ok)return vigente;
  const pendientes=guardado.estado().pendientes;if(!pendientes.length)return fallo("recuperacion_invalida","No hay datos pendientes de recuperación.");
  for(const clave of pendientes){const r=paso("Almacenamiento","recuperar clave",()=>guardado.guardar({clave,valor:clave==="mesa"?consultar():archivo.consultar(),recuperacion:true}));if(!r.ok)return r;}
  return exito({});
 });}
 function borrarTodo({confirmado}){return flujo("borrar datos",paso=>{
  const a=paso("Tus datos","autorizar borrado",()=>tusDatos.autorizarBorrado({confirmado}));if(!a.ok)return a;
  const m=paso("Almacenamiento","borrar mesa",()=>guardado.borrar({clave:"mesa"}));if(!m.ok)return m;
  aplicar(separar(partida.nueva()),paso);paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));
  const b=paso("Almacenamiento","borrar archivo",()=>guardado.borrar({clave:"builds"}));if(!b.ok){guardado.marcarBorradoParcial();return {...b,parcial:true,mensaje:"La mesa ya se ha borrado, pero no se pudo completar el borrado del archivo de builds. Recarga antes de continuar."};}
  paso("Archivo de builds","vaciar",()=>archivo.aplicar({archivo:[]}));traza=[];return exito({});
 });}
 return {flujo,consultar,inicializar,editar,seguir,fijarObjetivo,guardarBuild,cargar,contexto,organizar:(p,plan,substitute)=>flujo("previsualizar organización",paso=>organizar(p,plan,substitute,paso)),previsualizar,aceptar,exportarTodo,exportarOriginales,recuperar,borrarTodo,estadoGuardado:guardado.estado,comprobarGuardado:guardado.verificar,esClaveGuardada:guardado.esClave,traza:()=>clonar(traza)};

}
module.exports={crearSistema};
