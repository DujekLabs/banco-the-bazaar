"use strict";
const {clonar,congelar,exito,fallo,uid,porPosicion}=require("../comunes/base.cjs");

function crearPartida({referencias,version,rarezas,validarVariante}){
 const limites=Object.freeze({day:99,level:99,capacity:10,name:100,notes:12000,piezasPorZona:1000});
 const fichas=new Map(referencias.map(c=>[c.id,c]));
 const nueva=({hero="Stelle"}={})=>({name:"Mi partida",hero,day:1,level:1,capacity:4,board:[],stash:[],skills:[],sockets:{},notes:"",version});
 const soloPartida=p=>{if(!p||typeof p!=="object")return p;return Object.fromEntries(["name","hero","day","level","capacity","board","stash","skills","sockets","notes","version"].filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]]));};
 const pieza=({id,tier=fichas.get(id)?.base,ench=""})=>({key:uid(),id,tier,ench});
 const tamano=id=>fichas.get(id)?.size;
 const usados=p=>p.board.reduce((sum,item)=>sum+tamano(item.id),0);
 function cabe(p,item,pos,omit=null){
  const size=tamano(item.id),end=pos+size;
  return Number.isInteger(size)&&size>0&&Number.isInteger(pos)&&pos>=0&&end<=p.capacity&&!p.board.some(other=>other.key!==omit&&other.start<end&&other.start+tamano(other.id)>pos);
 }
 function libre(p,item){for(let i=0;i<p.capacity;i++)if(cabe(p,item,i))return i;return -1;}
 const posicion=(p,item,requested=null)=>requested===null?libre(p,item):cabe(p,item,requested)?requested:-1;
 function varianteValida(o,z){const c=fichas.get(o?.id);return Boolean(c&&validarVariante(o)&&(z==="skills")===(c.tipo==="Habilidad"));}
 function validar({partida:p}){
  if(!p||typeof p.name!=="string"||!p.name.trim()||p.name.length>limites.name||!["Stelle","Jules"].includes(p.hero)||!Number.isInteger(p.capacity)||p.capacity<1||p.capacity>limites.capacity)return fallo("partida_invalida","La partida no es compatible.");
  if(!["day","level"].every(k=>p[k]===null||Number.isInteger(p[k])&&p[k]>=1&&p[k]<=limites[k])||typeof p.notes!=="string"||p.notes.length>limites.notes||!p.sockets||typeof p.sockets!=="object"||Array.isArray(p.sockets))return fallo("datos_invalidos","Revisa los datos de la partida.");
  if(Object.entries(p.sockets).some(([n,v])=>!(/^[0-9]$/.test(n)&&Number(n)<p.capacity&&["frío","calor","?"].includes(v))))return fallo("temperatura_invalida","Libera los huecos y las temperaturas que quieres cerrar.");
  const keys=new Set();
  for(const zone of ["board","stash","skills"]){
   if(!Array.isArray(p[zone])||p[zone].length>limites.piezasPorZona)return fallo("inventario_invalido","El inventario no es compatible.");
   for(const o of p[zone]){if(!varianteValida(o,zone)||typeof o.key!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(o.key)||keys.has(o.key))return fallo("pieza_invalida","Una pieza no es compatible o está repetida.");keys.add(o.key);}
  }
  if(!p.board.every(o=>cabe(p,o,o.start,o.key)))return fallo("huecos_invalidos","Libera los huecos que quieres cerrar o revisa la posición.");
  const normalizada=soloPartida(p),versionValida=p.version==null||typeof p.version==="string";
  normalizada.version=typeof p.version==="string"?p.version:null;
  for(const zone of ["board","stash","skills"])normalizada[zone]=p[zone].map(({key,id,tier,ench,start})=>({key,id,tier,ench,...(zone==="board"?{start}:{})}));
  return exito({partida:congelar(clonar(normalizada)),avisos:versionValida?[]:["Versión de partida no reconocida; queda sin versión declarada."]});
 }
 let estado=congelar(nueva());
 const consultar=()=>clonar(estado);
 function aplicar({partida}){const r=validar({partida});if(r.ok)estado=r.partida;return r;}
 function mover(p,{source,target,pos}){
  if(!source||!["board","stash"].includes(source.zone)||!["board","stash"].includes(target))return fallo("destino_invalido","Destino no válido.");
  const from=p[source.zone],i=from.findIndex(o=>o.key===source.key);if(i<0)return fallo("pieza_ausente","La pieza ya no está disponible.");
  const o=from.splice(i,1)[0];
  if(target==="board"){
   const at=pos??libre(p,o);if(!cabe(p,o,at)){
    const other=p.board.find(n=>n.start===at);if(source.zone!=="board"||!other)return fallo("sin_hueco","El objeto no cabe en esa posición.");
    const previous=o.start,first=Math.min(at,previous),last=Math.max(at+tamano(other.id),previous+tamano(o.id));p.board=p.board.filter(x=>x.key!==other.key);
    if(previous<at){other.start=first;o.start=last-tamano(o.id);}else{o.start=first;other.start=last-tamano(other.id);}
    if(!cabe(p,o,o.start))return fallo("sin_hueco","El objeto no cabe en esa posición.");p.board.push(o);
    if(!cabe(p,other,other.start))return fallo("solapamiento","Ese intercambio solaparía dos objetos.");p.board.push(other);return exito({});
   }o.start=at;
  }else delete o.start;
  if(target==="stash"&&pos!=null)p.stash.splice(pos,0,o);else p[target].push(o);return exito({});
 }
 function reorganizar(p,{colocaciones}){
  const all=[...p.board,...p.stash],old=p.board;const used=new Set();p.board=[];
  function place(o,start){if(!o||used.has(o.key)||!cabe(p,o,start))return false;p.board.push({...o,start});used.add(o.key);return true;}
  for(const {key,start} of colocaciones)if(!place(all.find(o=>o.key===key),start))return fallo("propuesta_invalida","Una posición de la propuesta ya no cabe.");
  for(const o of porPosicion(old))if(!used.has(o.key)){const pos=cabe(p,o,o.start)?o.start:libre(p,o);if(pos>=0)place(o,pos);}
  p.board=porPosicion(p.board);p.stash=[...p.stash,...old].filter(o=>!used.has(o.key)).map(({start,...o})=>o);return exito({});
 }
 // Compare immutable snapshots by identity and physical position, not array order.
 function compararDisposicion({antes,despues}){
  const previous=new Map(antes.board.map(o=>[o.key,o]));
  const next=new Map(despues.board.map(o=>[o.key,o]));
  const previousKeys=new Set([...antes.board,...antes.stash].map(o=>o.key));
  const toBoard=porPosicion(despues.board.filter(o=>!previous.has(o.key)));
  const toStash=despues.stash.filter(o=>previous.has(o.key)&&!next.has(o.key));
  const newInStash=despues.stash.filter(o=>!previousKeys.has(o.key));
  const moved=porPosicion(despues.board).filter(o=>previous.has(o.key)&&previous.get(o.key).start!==o.start)
   .map(o=>({piece:o,from:previous.get(o.key).start,to:o.start}));
  return clonar({toBoard,toStash,newInStash,moved,occupiedBefore:usados(antes),occupiedAfter:usados(despues),
   changed:Boolean(toBoard.length||toStash.length||moved.length||newInStash.length)});
 }
 function siguienteRareza({pieza:o}){
  const c=fichas.get(o?.id);
  return c?rarezas.slice(rarezas.indexOf(o.tier)+1).find(t=>validarVariante({id:o.id,tier:t,ench:o.ench})):undefined;
 }
 function preparar({accion,datos={},desde=estado}){
  const p=clonar(soloPartida(desde));let resultado=exito({});let adquirida=null;
  if(accion==="añadir"||accion==="comprar"){
   const zona=accion==="comprar"?"stash":datos.zona;if(!["board","stash","skills"].includes(zona))return fallo("destino_invalido","Destino no válido.");
   adquirida=pieza(datos);if(!varianteValida(adquirida,zona))return fallo("variante_invalida","Oferta o variante no válida.");
   if(zona==="board"){const pos=posicion(p,adquirida,datos.posicion??null);if(pos<0)return fallo("sin_hueco","Faltan huecos contiguos. Puedes guardar el objeto en el baúl.");adquirida.start=pos;}
   p[zona].push(adquirida);
  }else if(accion==="mover")resultado=mover(p,datos);
  else if(accion==="reorganizar")resultado=reorganizar(p,datos);
  else if(accion==="editar"||accion==="quitar"||accion==="subir"){
   const {zone,key}=datos;const i=p[zone]?.findIndex(o=>o.key===key);if(i==null||i<0)return fallo("pieza_ausente","La pieza ya no está en la partida.");
   if(accion==="quitar")p[zone].splice(i,1);
   else if(accion==="editar"){p[zone][i].tier=datos.tier;p[zone][i].ench=datos.ench;}
   else {const o=p[zone][i],next=siguienteRareza({pieza:o});if(!next)return fallo("rareza_maxima","La pieza no tiene una rareza superior.");o.tier=next;}
  }else if(accion==="dato"){if(!["name","hero","day","level","capacity","notes"].includes(datos.campo))return fallo("campo_invalido","Campo no válido.");p[datos.campo]=datos.valor;}
  else if(accion==="temperatura"){const ciclo=["","frío","calor","?"],pos=String(datos.posicion),next=ciclo[(ciclo.indexOf(p.sockets[pos]||"")+1)%ciclo.length];if(next)p.sockets[pos]=next;else delete p.sockets[pos];}
  else return fallo("accion_desconocida","Acción de partida no válida.");
  if(!resultado.ok)return resultado;const validacion=validar({partida:p});return validacion.ok?exito({partida:validacion.partida,adquirida:adquirida?clonar(adquirida):null}):validacion;
 }
 return Object.freeze({limites,siguienteRareza,nueva,consultar,validar,aplicar,preparar,compararDisposicion,pieza,usados,posicion});
}
module.exports={crearPartida};

