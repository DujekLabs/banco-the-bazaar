"use strict";
const {norm,clonar,exito}=require("../comunes/base.cjs");
const defaults={q:"",hero:"",shared:true,kind:"Objeto",size:"",tier:"",tag:"",effect:"",pool:"normal",sort:"featured",fitsOnly:false,page:1,skillPage:1};
const effects={Quemadura:/quem|ardient/,Vuelo:/volar|volador|vuel[oa]|aterriz|despeg/,Congelación:/congela/,Enfriado:/enfriad/,Calentado:/calentad/,Escudo:/escud/,Curación:/curacion|cura\b|curas|curar/,Regeneración:/regenera/,Prisa:/apresur|prisa/,Carga:/\bcarga|cargan/,Veneno:/veneno|envenen/,Crítico:/critic/,Ralentización:/ralenti/,Multilanzamiento:/multilanzamiento/,Daño:/dano/,Destrucción:/destru|destrui/};
function crearConsulta({cartas,etiquetas,nombreGrupo}){
 let filters={...defaults};
const indexCards=cartas.map(c=>{
 const text=norm(Object.values(c.tiers).flatMap(t=>t.efectos.map(e=>e[1])).join(" "));
 return {c,terms:norm([c.es,c.en,c.tipo,text,...c.tags,...c.tags.map(t=>etiquetas[t]),...c.heroes,nombreGrupo(c)].join(" ")),effects:Object.keys(effects).filter(k=>effects[k].test(text))};
});
function matchingCards({q,disponibles}){
 return indexCards.filter(({c,terms,effects:fx})=>
  (filters.pool==="all"||(filters.pool==="special")===c.especial)&&
  (!filters.hero||c.heroes.includes(filters.hero)||(filters.shared&&filters.hero!=="Common"&&c.heroes.includes("Common")))&&
  (!filters.size||c.tipo==="Habilidad"||c.size===Number(filters.size))&&
  (!disponibles||!filters.fitsOnly||c.tipo==="Habilidad"||disponibles.has(c.id))&&
  (!filters.tier||Object.hasOwn(c.tiers,filters.tier))&&(!filters.tag||c.tags.includes(filters.tag))&&
  (!filters.effect||fx.includes(filters.effect))&&q.every(s=>terms.includes(s))).map(v=>v.c);
}
// Consulta independiente: no cambia el filtro ni la página del catálogo principal.
function buscarNombre({texto,tipo,maximo=12}){
 const q=norm(texto).trim();if(!q)return [];
 const nameStart=c=>norm(c.es).startsWith(q)||norm(c.en).startsWith(q);
 return cartas.filter(c=>(!tipo||c.tipo===tipo)&&norm(c.es+" "+c.en).includes(q))
  .sort((a,b)=>Number(nameStart(b))-Number(nameStart(a))||a.es.localeCompare(b.es,"es")).slice(0,maximo);
}
function ordenar({items,q,usage}){
 items=[...items];
 items.sort((a,b)=>{
  const alpha=a.es.localeCompare(b.es,"es");
  if(filters.sort==="featured"){
   const nameMatch=c=>q.length&&q.every(word=>norm(c.es+" "+c.en).includes(word));
   return Number(nameMatch(b))-Number(nameMatch(a))||(usage.get(b.id)||0)-(usage.get(a.id)||0)||alpha;
  }
  if(filters.sort==="size")return a.size-b.size||alpha;
  return filters.sort==="za"?-alpha:alpha;
 });
 return items;
}
function actualizar({cambios,reiniciar=false}){
 if(reiniciar)filters={...defaults};
 const observaciones=[];
 for(const [campo,valor] of Object.entries(cambios)){
  if(!Object.hasOwn(defaults,campo)){observaciones.push("campo_desconocido");continue;}
  // Paso de observación PRO-057: registrar campos, nunca los valores del usuario.
  if(typeof valor!==typeof defaults[campo]||["page","skillPage"].includes(campo)&&(!Number.isInteger(valor)||valor<1))observaciones.push(campo);
  filters[campo]=valor;
 }
 return exito({filtros:clonar(filters),observaciones});
}
return {consultar:()=>clonar(filters),actualizar,matchingCards,buscarNombre,ordenar,efectos: Object.keys(effects)};
}
module.exports={crearConsulta};
