"use strict";
const {clonar,exito,fallo,uid,porPosicion}=require("../comunes/base.cjs");
const {crearGuardado}=require("./guardado.cjs");
const {crearCompartirBuild}=require("./compartir-build.cjs");
// No hay suscripciones, ni registro de reglas, ni un motor: una reacción a un
// resultado concreto, una consulta sin mutar y sus consecuencias explícitas.
function reaccion({cuando,donde,entonces}){
 const resultado=cuando();if(resultado?.ok===false)return resultado;
 const contexto=donde(resultado);if(contexto?.ok===false)return contexto;
 return entonces(resultado,contexto);
}
function crearSistema({partida,ruta,objetivo,archivo,tusDatos,banco,consulta,ficha,storage,intercambio,bancoBuilds}){
 let traza=[];const guardado=crearGuardado({storage});
 function flujo(sincronizacion,fn){
  const id=uid();let pasoN=0;
  const paso=(concepto,accion,act)=>{
   let r;try{r=act();}catch{return registrar(fallo("error_interno","No se pudo completar la acción."));}
   return r?.then?r.then(registrar,()=>registrar(fallo("error_interno","No se pudo completar la acción."))):registrar(r);
   function registrar(res){traza.push({flujo:id,paso:++pasoN,sincronizacion,concepto,accion,ok:res?.ok!==false,codigo:res?.codigo||null,...(res?.observaciones?.length?{observaciones:res.observaciones}:{})});if(traza.length>300)traza.shift();return res;}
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
 // Cuando se validó una instantánea y se ha guardado (o cargado) correctamente,
 // donde están las tres proyecciones validadas, entonces se aplican por separado.
 function aplicar(v,paso){
  const p=paso("Partida","aplicar",()=>partida.aplicar({partida:v.partida}));if(!p.ok)return p;
  const r=paso("Ruta de build","seleccionar",()=>ruta.seleccionar({eleccion:v.seleccion,hero:v.partida.hero}));if(!r.ok)return r;
  return paso("Build objetivo","aplicar",()=>objetivo.aplicar({objetivo:v.objetivo}));
 }
 function interpretar(valor){
  if(valor===null)return exito({ausente:true});
  try{return exito({valor:JSON.parse(valor),ausente:false});}catch{return fallo("json_ilegible","El contenido guardado no es un JSON legible.");}
 }
 function inicializar(){return flujo("cargar datos locales",paso=>{
  const cuando=paso("Almacenamiento","leer originales",()=>guardado.cargar());
  cerrarFichaEnFlujo(paso);
  if(!cuando.ok)return {...cuando,avisos:[]};
  const lectura=cuando;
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
 function confirmar(validada,paso){return reaccion({
  cuando:()=>validada,
  donde:v=>({valor:unir(v.partida,v.seleccion,v.objetivo)}),
  entonces:(v,{valor})=>reaccion({
   cuando:()=>paso("Almacenamiento","guardar mesa",()=>guardado.guardar({clave:"mesa",valor})),
   donde:()=>v,
   entonces:(_,proyecciones)=>{const a=aplicar(proyecciones,paso);return a.ok?exito({mesa:consultar(),avisos:v.avisos||[]}):a;}
  })
 });}
 function limpiarOfertasTras(resultado,necesario,paso){return reaccion({
  cuando:()=>resultado,
  donde:()=>({necesario}),
  entonces:(_,d)=>d.necesario?paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"})):exito({})
 });}
 function cerrarFichaEnFlujo(paso){
  if(ficha.consultar())return paso("Ficha de carta","cerrar",()=>ficha.cerrar());
  return exito({ficha:null});
 }
 function editar({accion,datos,cerrarFicha=false}){return flujo("editar partida",paso=>reaccion({
  cuando:()=>paso("Partida",accion,()=>partida.preparar({accion,datos})),
  donde:r=>({validada:separar(unir(r.partida,ruta.consultar(),objetivo.consultar())),cambioHeroe:partida.consultar().hero!==r.partida.hero}),
  entonces:(r,{validada,cambioHeroe})=>{
   const confirmada=confirmar(validada,paso);
   limpiarOfertasTras(confirmada,cambioHeroe,paso);
   if(confirmada.ok&&cerrarFicha)cerrarFichaEnFlujo(paso);
   return confirmada.ok?exito({...confirmada,adquirida:r.adquirida}):confirmada;
  }
 }));}
 function seguir({eleccion}){return flujo("seguir ruta",paso=>reaccion({
  cuando:()=>exito({eleccion}),
  donde:peticion=>{
   const p=partida.consultar(),anterior=ruta.consultar();
   const r=ruta.validar({eleccion:peticion.eleccion,hero:p.hero});if(!r.ok)return r;
   return {validada:exito({partida:p,seleccion:r.seleccion,objetivo:objetivo.consultar()}),cambioGuia:anterior?.id!==r.seleccion?.id};
  },
  entonces:(_,{validada,cambioGuia})=>{
   const confirmada=confirmar(validada,paso);
   // Cambiar rama o variante dentro de una guía no reinicia la tienda.
   limpiarOfertasTras(confirmada,cambioGuia,paso);return confirmada;
  }
 }));}
 function fijarObjetivo({instantanea}){return flujo("fijar objetivo",paso=>reaccion({
  cuando:()=>exito({instantanea}),
  donde:({instantanea})=>{
   const pieces=[...porPosicion(instantanea.board),...instantanea.skills].map(({id,tier,ench})=>({id,tier,ench}));
   if(!pieces.length)return fallo("objetivo_vacio","Esa build aún no tiene objetos ni habilidades.");
   const g=objetivo.validar({objetivo:{name:instantanea.name,pieces}});if(!g.ok)return g;
   return exito({partida:partida.consultar(),seleccion:ruta.consultar(),objetivo:g.objetivo});
  },
  entonces:(_,validada)=>confirmar(validada,paso)
 }));}
 function archivar(p,paso){return reaccion({
  cuando:()=>paso("Archivo de builds","preparar",()=>archivo.preparar({instantanea:p})),
  donde:r=>({valor:r.archivo}),
  entonces:(_,{valor})=>reaccion({
   cuando:()=>paso("Almacenamiento","guardar archivo",()=>guardado.guardar({clave:"builds",valor})),
   donde:()=>({archivo:valor}),
   entonces:(_,d)=>paso("Archivo de builds","aplicar",()=>archivo.aplicar(d))
  })
 });}
 function guardarBuild(){return flujo("guardar build",paso=>archivar(consultar(),paso));}
 function cargar({instantanea}){return flujo("cargar partida",paso=>reaccion({
  cuando:()=>guardado.verificar(),
  donde:()=>{
   const v=separar(instantanea);if(!v.ok)return v;
   const actual=consultar(),misma=JSON.stringify(actual)===JSON.stringify(unir(v.partida,v.seleccion,v.objetivo));
   const meaningful=JSON.stringify(actual)!==JSON.stringify(partida.nueva());
   return {v,actual,misma,meaningful,archivarAnterior:meaningful&&!archivo.consultar().some(e=>JSON.stringify(e.run)===JSON.stringify(actual))};
  },
  entonces:(_,{v,actual,misma,meaningful,archivarAnterior})=>{
   if(misma){const res=exito({misma:true,avisos:[]});limpiarOfertasTras(res,true,paso);cerrarFichaEnFlujo(paso);return res;}
   if(archivarAnterior){const a=archivar(actual,paso);if(!a.ok)return a;}
   const res=confirmar(v,paso);limpiarOfertasTras(res,true,paso);if(res.ok)cerrarFichaEnFlujo(paso);return res.ok?exito({...res,archivada:meaningful}):res;
  }
 }));}
 const posesiones=p=>["board","stash"].flatMap(zone=>p[zone].map(({key,id,tier,ench})=>({o:{key,id,tier,ench},zone})));
 const contexto=p=>({capacidad:p.capacity,eleccion:p.route||null,posesiones:posesiones(p)});
 // Cuando se consulta una carta, donde la referencia identifica la variante concreta,
 // entonces ambas presentaciones leen la resolución del mismo Banco. Ninguna consulta escribe.
 function resolverVariante({origen,mesa}){
  const {id,contexto,pieza,indiceObjetivo,soloConsulta=false}=origen;
  let variante=origen.variante;
  const referencia=contexto||pieza;
  if(referencia){
   if(!["board","stash","skills"].includes(referencia.zone))return fallo("pieza_ausente","La pieza ya no está disponible.");
   variante=(mesa??consultar())[referencia.zone]?.find(o=>o.key===referencia.key);
   if(!variante)return fallo("pieza_ausente","La pieza ya no está disponible.");
  }else if(indiceObjetivo!==undefined){
   variante=(mesa??consultar()).goal?.pieces?.[indiceObjetivo];if(!variante)return fallo("objetivo_incompatible","La pieza objetivo ya no está disponible.");
  }
  const donde=banco.resolverVariante({id:variante?.id??id,variante});
  return donde.ok?exito({variante:donde.variante,contexto:contexto??null,soloConsulta}):donde;
 }
 function abrirFicha({origen,mesa}){return flujo("abrir ficha",paso=>reaccion({
  cuando:()=>exito({origen,mesa}),
  donde:resolverVariante,
  entonces:(_,variante)=>paso("Ficha de carta","abrir",()=>ficha.abrir(variante))
 }));}
 function cambiarFicha(cambios){return flujo("cambiar ficha",paso=>paso("Ficha de carta","cambiar",()=>ficha.cambiar(cambios)));}
 function cerrarFicha(){return flujo("cerrar ficha",cerrarFichaEnFlujo);}
 function actualizarConsulta({cambios={},reiniciar=false}){return flujo("consultar catálogo",paso=>paso("Consulta del catálogo","actualizar filtros",()=>consulta.actualizar({cambios,reiniciar})));}
 function prepararSelector({zona}){return flujo("abrir selector",paso=>reaccion({
  cuando:()=>exito({zona}),
  donde:({zona})=>zona?{kind:zona==="skills"?"Habilidad":"Objeto",hero:partida.consultar().hero}:{},
  entonces:(_,cambios)=>paso("Consulta del catálogo","actualizar filtros",()=>consulta.actualizar({reiniciar:true,cambios}))
 }));}
 function consultarCatalogo({q,mesa=consultar(),soloCabe=false,posicion=null}){
  const donde=soloCabe?new Set(banco.consultar().cartas.filter(c=>partida.posicion(mesa,{id:c.id},posicion)>=0).map(c=>c.id)):null;
  return {cartas:consulta.matchingCards({q,disponibles:donde})};
 }
 function compararObjetivo({mesa}){
  const donde=[["board","En mesa"],["stash","En el baúl"],["skills","Adquirida"]].flatMap(([zone,label])=>mesa[zone].map(({key,id,tier,ench})=>({o:{key,id,tier,ench},zone,label})));
  return {coincidencias:objetivo.comparar({objetivo:mesa.goal,posesiones:donde})};
 }
 function editarOferta(datos){return flujo("editar ofertas",paso=>paso("Ruta de build",datos.accion,()=>ruta.oferta(datos)));}
 function organizar(p,plan,substitute,paso){return reaccion({
  cuando:()=>exito({mesa:p,plan,substitute}),
  donde:({mesa,plan,substitute})=>({colocaciones:ruta.intenciones(contexto(mesa),plan,substitute)}),
  entonces:(_,{colocaciones})=>{
   const r=paso("Partida","reorganizar",()=>partida.preparar({accion:"reorganizar",datos:{colocaciones},desde:p}));return r.ok?exito({next:unir(r.partida,p.route,p.goal)}):r;
  }
 });}
 function previsualizar({mesa:p,oferta}){return flujo("previsualizar compra",paso=>reaccion({
  cuando:()=>guardado.verificar(),
  donde:()=>ruta.estadoGuia.compatible?exito({}):fallo("ruta_incompatible","La guía necesita revisión para este banco."),
  entonces:()=>oferta?previsualizarCompra(p,oferta,paso):reaccion({
   cuando:()=>exito({mesa:p}),
   donde:({mesa})=>ruta.routePlan(contexto(mesa)),
   entonces:(_,{plan})=>{const r=organizar(p,plan,null,paso);return r.ok?exito({...r,plan,base:JSON.stringify(p)}):r;}
  })
 }));}
 function previsualizarCompra(p,oferta,paso){return reaccion({
  cuando:()=>paso("Partida","comprar",()=>partida.preparar({accion:"comprar",datos:oferta,desde:p})),
  donde:r=>{
   const stashOnly=unir(r.partida,p.route,p.goal),{plan}=ruta.routePlan(contexto(stashOnly)),key=Object.entries(ruta.guia().items).find(([,item])=>item.id===oferta.id)?.[0];
   return {stashOnly,plan,alt:ruta.routeAlternative(contexto(p),plan,key),wanted:plan.order.includes(key)};
  },
  entonces:(r,{stashOnly,plan,alt,wanted})=>{
   const candidate=wanted||alt?organizar(stashOnly,plan,alt?{target:alt.key,piece:r.adquirida.key}:null,paso):exito({next:stashOnly});
   return candidate.ok?exito({base:JSON.stringify(p),acquired:r.adquirida,next:candidate.next,stashOnly,plan,offerKey:oferta.key,oferta:clonar(oferta)}):candidate;
  }
 });}
 function aceptar({propuesta,modo}){return flujo("confirmar propuesta",paso=>reaccion({
  cuando:()=>guardado.verificar(),
  donde:()=>{
   const p=consultar();if(!p.route||!propuesta||propuesta.base!==JSON.stringify(p))return fallo("propuesta_caducada","La partida ha cambiado. Vuelve a previsualizar.");
   if(propuesta.offerKey){const actual=ruta.consultarOfertas().find(o=>o.key===propuesta.offerKey);if(!actual||JSON.stringify(actual)!==JSON.stringify(propuesta.oferta))return fallo("oferta_caducada","La oferta ha cambiado. Vuelve a previsualizar.");}
   const next=modo==="stash"?propuesta.stashOnly:modo==="arrange"?propuesta.next:null;if(!next)return fallo("propuesta_invalida","La propuesta no es válida.");
   const validada=separar(next);if(!validada.ok)return validada;
   if(!propuesta.acquired&&!partida.compararDisposicion({antes:p,despues:validada.partida}).changed)return fallo("sin_cambios","La mesa ya está organizada; no hay cambios que guardar.");
   return validada;
  },
  entonces:(_,validada)=>{const res=confirmar(validada,paso);if(res.ok&&propuesta.offerKey)paso("Ruta de build","quitar oferta",()=>ruta.oferta({accion:"quitar",key:propuesta.offerKey}));return res;}
 }));}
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
  aplicar(separar(partida.nueva()),paso);paso("Ruta de build","limpiar ofertas",()=>ruta.oferta({accion:"limpiar"}));cerrarFichaEnFlujo(paso);
  const b=paso("Almacenamiento","borrar archivo",()=>guardado.borrar({clave:"builds"}));if(!b.ok){guardado.marcarBorradoParcial();return {...b,parcial:true,mensaje:"La mesa ya se ha borrado, pero no se pudo completar el borrado del archivo de builds. Recarga antes de continuar."};}
  paso("Archivo de builds","vaciar",()=>archivo.aplicar({archivo:[]}));paso("Consulta del catálogo","reiniciar filtros",()=>consulta.actualizar({reiniciar:true,cambios:{}}));traza=[];return exito({});
 });}
 const compartirBuild=intercambio?crearCompartirBuild({intercambio,validar:partida.validar,banco:bancoBuilds,flujo}):null;
 return {consultar,inicializar,editar,seguir,fijarObjetivo,guardarBuild,cargar,contexto,resolverVariante,abrirFicha,cambiarFicha,cerrarFicha,actualizarConsulta,prepararSelector,consultarCatalogo,compararObjetivo,editarOferta,previsualizar,aceptar,exportarTodo,exportarOriginales,recuperar,borrarTodo,estadoGuardado:guardado.estado,comprobarGuardado:guardado.verificar,esClaveGuardada:guardado.esClave,compartirBuild,traza:()=>clonar(traza)};

}
module.exports={crearSistema};
