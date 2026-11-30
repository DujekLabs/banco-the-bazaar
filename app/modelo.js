"use strict";
const data=window.BANCO;
const cards=new Map(data.cartas.map(c=>[c.id,c]));
const byEnglish=new Map(data.cartas.map(c=>[c.en,c]));
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const norm=s=>String(s).normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("es");
const tagNames={Weapon:"Arma",Tool:"Herramienta",Food:"Comida",Tech:"Tecnología",Vehicle:"Vehículo",Relic:"Reliquia",Apparel:"Vestimenta",Loot:"Botín",Drone:"Dron",Property:"Propiedad",Friend:"Amigo",Toy:"Juguete",Aquatic:"Acuático",Dragon:"Dragón",Instrument:"Instrumento",Ray:"Rayo",Trap:"Trampa",Merchant:"Comerciante",Potion:"Poción",Reagent:"Reactivo"};
const enchantNames={Golden:"Dorado",Heavy:"Pesado",Icy:"Helado",Turbo:"Turbo",Shielded:"Escudado",Restorative:"Restaurador",Toxic:"Tóxico",Fiery:"Ardiente",Shiny:"Brillante",Deadly:"Letal",Radiant:"Radiante",Obsidian:"Obsidiana",Mossy:"Musgoso"};
const tierNames=["Bronce","Plata","Oro","Diamante","Legendaria"];
const glyphs={cards:'<rect x="6" y="5" width="12" height="15" rx="2"/><path d="m5 7-2 1 2 12m14-13 2 1-1 11m-8-11 2 3-2 3-2-3z"/>',board:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 6v12m8-12v12"/>',book:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',filter:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',star:'<path d="m12 2 2.5 6.5 7 .5-5.5 4.5 1.7 7-5.7-3.9L6.3 21 8 14 2.5 9l7-.5z"/>',case:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V4h8v4M3 13h18"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',spark:'<path d="m12 2 3.1 6.9L22 12l-6.9 3.1L12 22l-3.1-6.9L2 12l6.9-3.1z"/>',plus:'<path d="M12 4v16M4 12h16"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m4 12 5 5L20 6"/>',trophy:'<path d="M7 3h10v5c0 5-3 7-5 7s-5-2-5-7zm0 2H3v2c0 3 2 4 5 4m9-6h4v2c0 3-2 4-5 4m-4 4v5m-4 1h8"/>'};
function icon(name){return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]||""}</svg>`;}
function art(c,cls="",lazy=true){return `<img class="${cls}" data-art="${c.id}" alt="" ${lazy?'loading="lazy"':''} decoding="async">`;}
function paintArt(container){container.querySelectorAll("img[data-art]:not([src])").forEach(img=>{img.src=cards.get(img.dataset.art).img;});}
function options(list,selected){return list.map(entry=>{const [v,label]=Array.isArray(entry)?entry:[entry,entry];return `<option value="${esc(v)}" ${selected===v?"selected":""}>${esc(label)}</option>`;}).join("");}
function groups(c){if(c.heroes.includes("Common"))return "Común"; const h=c.heroes.filter(x=>["Stelle","Jules"].includes(x));return h.join(" · ");}
const uid=()=>window.crypto?.randomUUID?.()||("p"+Date.now().toString(36)+Math.random().toString(36).slice(2));
function emptyRun(){return {name:"Mi partida",hero:"Stelle",day:1,level:1,capacity:4,board:[],stash:[],skills:[],sockets:{},notes:"",version:data.version};}
function piece(c,tier=c.base,ench=""){return {key:uid(),id:c.id,tier,ench};}
const originals=[
 {id:"vuelo",name:"Vuelo y quemadura",hero:"Stelle",cover:"Flame Jet Drone",wins:10,prestige:20,level:11,day:10,hp:3948,
  board:[["Solar Drone","Oro"],["Sirens","Oro","Fiery"],["Balloon Engine","Oro"],["Freefall Simulator","Diamante"],["Flame Jet Drone","Diamante"],["Headset","Plata"],["Marshalling Lights","Oro"]],
  skills:[["Searing Flames","Plata"],["Hot Wheels","Oro"],["Living Flame","Diamante"]],notes:"Victoria perfecta. Hay cinco habilidades adicionales sin identificar."},
 {id:"dragon",name:"Corazón de Dragón",hero:"Stelle",cover:"Dragon Heart",wins:10,prestige:19,level:12,hp:4760,
  board:[["Balloon Engine","Diamante"],["Anemometer","Oro"],["Flame Jet Drone","Diamante","Toxic"],["MagShield","Oro"],["Dragon Heart","Legendaria"]],skills:[],notes:"Diez victorias. El Corazón de Dragón llegó como reliquia de monstruo. Las habilidades y el día final están sin confirmar."},
 {id:"frio",name:"Frío, quemadura y veneno",hero:"Jules",cover:"Sorbet",wins:10,prestige:20,level:11,hp:3900,
  board:[["Ice Tongs","Plata"],["Excellent Vintage","Plata"],["Refrigerator","Oro"],["Sorbet","Oro"],["Skillet","Oro","Toxic"],["Hot Sauce","Plata","Toxic"],["Black Pepper","Diamante"]],skills:[],sockets:{0:"?",4:"frío",6:"?",8:"?"},notes:"Victoria perfecta. Añada Excelente y el encantamiento tóxico de Salsa Picante quedan por confirmar. Se registraron los huecos 1, 5, 7 y 9. El frío del 5 se infiere del Refrigerador. Faltan las habilidades y el día final."}
];
function preset(def){
 const p={...emptyRun(),name:def.name,hero:def.hero,day:def.day??null,level:def.level,capacity:10,sockets:{...def.sockets},notes:def.notes};
 let start=0;
 p.board=def.board.map(([n,t,e])=>{const c=byEnglish.get(n),item={...piece(c,t,e),start};start+=c.size;return item;});
 p.skills=def.skills.map(([n,t])=>piece(byEnglish.get(n),t));
 return p;
}
const used=p=>p.board.reduce((sum,item)=>sum+cards.get(item.id).size,0);
function fits(p,item,pos,omit=null){
 const end=pos+cards.get(item.id).size;
 return Number.isInteger(pos)&&pos>=0&&end<=p.capacity&&!p.board.some(other=>other.key!==omit&&other.start<end&&other.start+cards.get(other.id).size>pos);
}
function freePos(p,item){for(let i=0;i<p.capacity;i++)if(fits(p,item,i))return i;return -1;}
function placementPosition(p,item,requested=null){
 return requested===null?freePos(p,item):fits(p,item,requested)?requested:-1;
}
function validateRun(p){
 if(!p||typeof p.name!=="string"||!p.name.trim()||p.name.length>100||!["Stelle","Jules"].includes(p.hero)||!Number.isInteger(p.capacity)||p.capacity<1||p.capacity>10)return false;
 if(!validRouteSelection(p.route,p.hero))return false;
 if(![p.day,p.level].every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=99)||typeof p.notes!=="string"||p.notes.length>12000||!p.sockets||typeof p.sockets!=="object"||Array.isArray(p.sockets))return false;
 if(Object.entries(p.sockets).some(([n,v])=>!(/^[0-9]$/.test(n)&&Number(n)<p.capacity&&["frío","calor","?"].includes(v))))return false;
 if(p.goal!=null){
  const goal=p.goal;
  if(typeof goal.name!=="string"||goal.name.length>100||!Array.isArray(goal.pieces)||goal.pieces.length>1010)return false;
  if(!goal.pieces.every(o=>{const c=cards.get(o?.id);return c&&Object.hasOwn(c.tiers,o.tier)&&(o.ench===""||Object.hasOwn(c.ench,o.ench));}))return false;
 }
 const keys=new Set();
 for(const zone of ["board","stash","skills"]){
  if(!Array.isArray(p[zone])||p[zone].length>1000)return false;
  for(const o of p[zone]){
   const c=cards.get(o?.id);
   if(!c||typeof o.key!=="string"||!o.key.match(/^[a-zA-Z0-9_-]{1,80}$/)||keys.has(o.key)||!Object.hasOwn(c.tiers,o.tier)||!(o.ench===""||Object.hasOwn(c.ench,o.ench))||(zone==="skills")!==(c.tipo==="Habilidad"))return false;
   keys.add(o.key);
  }
 }
 return p.board.every(o=>fits(p,o,o.start,o.key));
}
function loadStore(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
const storePrefix="banco-the-bazaar-v1-";
let run=loadStore(storePrefix+"mesa",null);
if(!validateRun(run))run=emptyRun();
let saved=loadStore(storePrefix+"builds",[]);
if(!Array.isArray(saved))saved=[];
saved=saved.filter(b=>typeof b?.key==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(b.key)&&validateRun(b.run));
function persist(key,value){try{localStorage.setItem(storePrefix+key,JSON.stringify(value));return true;}catch{notice("El navegador no permite guardar aquí. Usa Exportar mesa para conservarla.");return false;}}
function setRun(p){if(!validateRun(p))throw Error("Mesa no válida");run=p;persist("mesa",run);}
let toastTimer;
function notice(msg){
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
