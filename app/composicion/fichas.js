"use strict";

function rarityFor(c) {
  return sistema.resolverVariante({origen:{id:c.id}}).variante.tier;
}

function nativeArt(c,tier,lazy=true) {
  return `<span class="native-art size-${c.size} ${norm(tier)}">${art(c,"",lazy)}<span class="art-placeholder" ${c.artePendiente?"":"hidden"}>${c.artePendiente?(c.size===0?"?":"Arte pendiente"):""}</span></span>`;
}

function thumbArt(c,tier=c.base){return `<span class="card-thumb">${nativeArt(c,tier)}</span>`;}

function catalogCard(c,featuredCount=0) {
  const tier=rarityFor(c);
  const fit=picking==="board"&&c.tipo==="Objeto"?boardAddPosition(c.id)>=0:null;
  return `<button class="card size-${c.size}" data-card="${esc(c.id)}" aria-label="Ver ${esc(c.es)}, ${esc(groups(c))}, ${c.artePendiente?"arte pendiente, ":""}${tier}">
    <span class="art-stage">${nativeArt(c,tier)}</span>
    <span class="card-copy"><strong>${esc(c.es)}</strong><span class="card-badges">
    <span class="origin ${c.heroes.includes("Common")?"shared":""}">${esc(groups(c))}</span>
    <span>${cardSize(c)}</span><span class="rarity ${norm(tier)}"><i></i>${tier}</span>
    ${c.especial?'<span>Especial</span>':""}
    ${fit!==null?`<span class="fit-badge ${fit?"fits":"does-not-fit"}">${icon(fit?"check":"board")} ${fit?"Cabe":"No cabe"}</span>`:""}
    ${featuredCount?`<span class="featured-count">${icon("trophy")} ${featuredCount} ${featuredCount===1?"build ganadora":"builds ganadoras"}</span>`:""}</span></span></button>`;
}

const termsInGame=[
  ["haste",/apresur\w*|prisa/i],["heat",/calentad\w*|quema(?:dura)?\w*|ardiente\w*/i],
  ["ice",/enfriad\w*|congela\w*/i],["toxic",/envenena\w*|veneno\w*|regenera\w*/i],
  ["shield",/escud\w*/i],["damage",/daño\w*|crítico\w*/i],["heal",/cura(?:ción|s|r)?\b/i],
  ["fly",/volando|volar|vuelo|despeg\w*|aterriz\w*/i]
];
const paintedTerms=new RegExp(termsInGame.map(([,pattern])=>`\\b(?:${pattern.source})`).join("|"),"giu");
function effectText(text) {
  return esc(text).replace(paintedTerms,word=>{
    const color=termsInGame.find(([,pattern])=>pattern.test(word))[0];
    return `<b class="word-${color}">${word}</b>`;
  });
}

function gamePanel(c,tier,enchantment="",inDialog=false) {
  const level=c.tiers[tier],ench=c.ench[enchantment]?.[tier]||[];
  const seconds=level.segundos;
  const clock=seconds==null?"":`<span class="game-clock" aria-label="Enfriamiento ${seconds} segundos"><b>${seconds.toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:2})}</b><small>SEG</small></span>`;
  const heroe=c.heroes.length===1?c.heroes[0]:"";
  const hero=heroesDisponibles.includes(heroe)?heroe:"";
  const inicial=hero&&!["Stelle","Jules"].includes(hero)?hero[0]:"";
  const tags=[cardSize(c),...c.tags.map(k=>tagNames[k]||k)];
  const lines=level.efectos.map(([type,txt],i)=>{
    const firstActive=type==="Active"&&!level.efectos.slice(0,i).some(([k])=>k==="Active");
    return `<li class="${firstActive&&clock?"timed":""}">${firstActive?clock:""}<span class="effect-symbol" aria-label="${type==="Active"?"Activo":"Pasivo"}">${type==="Active"?"➜":"◆"}</span><span>${effectText(txt)}</span></li>`;
  }).join("");
  return `<div class="game-panel ${norm(tier)}">
    <div class="game-tags">${tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div>
    <div class="game-name"><${inDialog?"h2 id=\"ficha-titulo\"":"strong"}>${esc(c.es)}</${inDialog?"h2":"strong"}>${hero?`<i class="sigil ${esc(norm(hero))}${inicial?" sigil-inicial":""}" role="img" aria-label="${esc(hero)}">${esc(inicial)}</i>`:""}</div>
    ${lines?`<ul class="effect-list game-lines">${lines}</ul>`:""}
    ${ench.length?`<div class="game-enchant"><b>${esc(enchantNames[enchantment]||enchantment)}</b><ul class="ench-list">${ench.map(t=>`<li>${effectText(t)}</li>`).join("")}</ul></div>`:""}
    </div>`;
}

const previewTip=document.createElement("div");
previewTip.id="vista-carta";
previewTip.setAttribute("role","tooltip");
previewTip.hidden=true;
document.body.append(previewTip);
let tipAnchor=null,tipOpenTimer,tipCloseTimer;
const tipSelector="button[data-card],button[data-piece],button[data-route-edit]";
function describeTip(anchor,show) {
  const ids=new Set((anchor.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean));
  if(show)ids.add(previewTip.id);
  else ids.delete(previewTip.id);
  if(ids.size)anchor.setAttribute("aria-describedby",[...ids].join(" "));
  else anchor.removeAttribute("aria-describedby");
}
function closeTip() {
  clearTimeout(tipOpenTimer);
  clearTimeout(tipCloseTimer);
  if(tipAnchor)describeTip(tipAnchor,false);
  tipAnchor=null;
  previewTip.hidden=true;
}
function showTip(anchor) {
  closeTip();
  if(!anchor.isConnected||$("#ficha").open)return;
  const consulta=solicitudFicha(anchor.dataset),resuelta=sistema.resolverVariante(consulta);
  if(!resuelta.ok)return;
  const variant=resuelta.variante,c=cards.get(variant.id);
  tipAnchor=anchor;
  previewTip.innerHTML=gamePanel(c,variant.tier,variant.ench);
  previewTip.hidden=false;
  previewTip.scrollTop=0;
  const box=anchor.getBoundingClientRect(),tip=previewTip.getBoundingClientRect();
  const margin=8,gap=3;
  let x=box.left+(box.width-tip.width)/2, y=box.top-tip.height-gap;
  if(y<margin){
    if(box.bottom+tip.height+gap<=innerHeight-margin)y=box.bottom+gap;
    else {
      const left=box.left-tip.width-gap,right=box.right+gap;
      x=right+tip.width<=innerWidth-margin?right:left>=margin?left:x;
      y=box.top;
    }
  }
  x=Math.max(margin,Math.min(x,innerWidth-tip.width-margin));
  y=Math.max(margin,Math.min(y,innerHeight-tip.height-margin));
  if(x<box.right&&x+tip.width>box.left&&y<box.bottom&&y+tip.height>box.top){closeTip();return;}
  previewTip.style.left=x+"px";
  previewTip.style.top=y+"px";
  describeTip(anchor,true);
}
function deferClose(){clearTimeout(tipOpenTimer);clearTimeout(tipCloseTimer);tipCloseTimer=setTimeout(closeTip,160);}
document.addEventListener("pointerover",e=>{
  if(e.pointerType==="touch")return;
  if(previewTip.contains(e.target)){clearTimeout(tipCloseTimer);return;}
  const anchor=e.target.closest(tipSelector);
  if(!anchor||anchor.contains(e.relatedTarget))return;
  clearTimeout(tipCloseTimer);clearTimeout(tipOpenTimer);
  if(tipAnchor!==anchor)tipOpenTimer=setTimeout(()=>showTip(anchor),160);
});
document.addEventListener("pointerout",e=>{
  if(e.pointerType==="touch")return;
  const node=e.target.closest(tipSelector+",#vista-carta");
  if(node&&!node.contains(e.relatedTarget))deferClose();
});
document.addEventListener("focusin",e=>{
  const anchor=e.target.closest(tipSelector);
  if(anchor?.matches(":focus-visible"))showTip(anchor);
});
document.addEventListener("focusout",e=>{if(tipAnchor?.contains(e.target))closeTip();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!previewTip.hidden){e.preventDefault();closeTip();}});
document.addEventListener("pointerdown",e=>{if(!previewTip.contains(e.target))closeTip();},true);
document.addEventListener("dragstart",closeTip);
window.addEventListener("resize",closeTip);
window.addEventListener("hashchange",closeTip);
window.addEventListener("scroll",e=>{if(!previewTip.contains(e.target instanceof Node?e.target:null))closeTip();},true);

// Los atributos de un disparador se traducen una vez a una petición de consulta.
// La resolución del banco y la instancia concreta se comparten entre tooltip y diálogo.
function solicitudFicha(d){
 const origen={id:d.card};let mesa=run;
 if(d.routeEdit!==undefined)origen.contexto={zone:d.routeZone,key:d.routeEdit};
 else if(d.piece!==undefined){
  const pieza={zone:d.zone,key:d.piece};
  if(currentView()==="builds"){mesa=previewRun;origen.pieza=pieza;}
  else origen.contexto=pieza;
 }
 else if(d.goalIndex!==undefined)origen.indiceObjetivo=Number(d.goalIndex);
 else if(d.routeTier!==undefined){
  origen.variante={tier:d.routeTier,ench:d.routeEnch??""};origen.soloConsulta=true;
 }
 return {origen,mesa};
}
let disparadorFicha=null;
function abrirFichaVisible({origen,mesa},disparador=document.activeElement){
 closeTip();if(!abrirFicha(origen,mesa))return;drawDetail();
 const dialog=$("#ficha");
 if(!dialog.open){disparadorFicha=disparador;dialog.showModal();}
}
function openCard(id,contexto=null,variante=null,soloConsulta=false){abrirFichaVisible({origen:{id,contexto,variante,soloConsulta},mesa:run});}
function openCardFromDataset(d,disparador){abrirFichaVisible(solicitudFicha(d),disparador);}
function cerrarDialogo(){
 if(detail){sistema.cerrarFicha();detail=null;}
 disparadorFicha=null;
 const dialog=$("#ficha");if(dialog.open)dialog.close();
}
function detailActions(c){
 if(detail.routeInspect)return `<button class="outline" data-act="close">Cerrar ficha</button>`;
 if(detail.context)return `<button class="primary" data-act="applyPiece">${icon("check")} Guardar cambios</button>`;
 if(c.tipo==="Habilidad")return `<button class="primary" data-add="skills">${icon("plus")} Añadir habilidad</button>`;
 const pos=boardAddPosition(c.id),fitsBoard=pos>=0,preferStash=picking==="stash"||!fitsBoard;
 const message=fitsBoard?`Cabe en ${c.size===1?`el hueco ${pos+1}`:`los huecos ${pos+1}–${pos+c.size}`}.`:"No hay espacio contiguo para este objeto. Puedes guardarlo en el baúl.";
 return `<p class="placement-info ${fitsBoard?"fits":"does-not-fit"}">${icon(fitsBoard?"check":"board")} ${message}</p><button class="${preferStash?"outline":"primary"}" data-add="board" ${fitsBoard?"":"disabled"}>${icon("plus")} Añadir a la mesa</button><button class="${preferStash?"primary":"outline"}" data-add="stash">${icon("case")} Al baúl</button>`;
}
const ubicacionesFicha={board:"Ya está en tu mesa.",stash:"Ya está en tu baúl.",skills:"Ya está entre tus habilidades."};
function drawDetail(){
 const c=cards.get(detail.id),ubicacion=ubicacionesFicha[detail.context?.zone];
 const dialog=$("#ficha");
 if(ubicacion)dialog.setAttribute("aria-describedby","ficha-ubicacion");
 else dialog.removeAttribute("aria-describedby");
 const marca=ubicacion?`<p id="ficha-ubicacion" class="detail-size">${ubicacion}</p>`:"";
 $("#ficha-body").innerHTML=`<button class="dialog-x icon-btn" data-act="close" aria-label="Cerrar ficha">${icon("close")}</button><div class="detail-top"><div class="detail-img size-${c.size}">${nativeArt(c,detail.tier,false)}</div><div><div class="eyebrow">${esc(groups(c))} · ${esc(c.tipo)}</div><p class="en-name" lang="en">${esc(c.en)}</p><p class="detail-size">${c.size?`${c.size} ${c.size===1?"hueco":"huecos"} de mesa`:"Habilidad"}</p>${marca}</div></div><div class="detail-body">${c.especial?'<p class="special-note">Carta especial. No se presupone que aparezca en una tienda normal.</p>':""}${c.artePendiente?'<p class="special-note">Datos mecánicos del cliente verificados; ilustración autorizada pendiente.</p>':""}<p class="detail-size">Rareza de aparición: ${esc(c.base)} · Consultar variante</p><div class="tier-tabs" aria-label="Rareza">${Object.keys(c.tiers).map(n=>`<button class="tier ${norm(n)}" data-tier="${n}" aria-pressed="${n===detail.tier}">${esc(n)}${c.tiers[n].historica?" (histórica)":""}</button>`).join("")}</div>${gamePanel(c,detail.tier,detail.ench,true)}${c.nota?`<p>${esc(c.nota)}</p>`:""}${Object.keys(c.ench).length?`<label class="field">${sectionLabel("Encantamiento")}<select id="detalle-enc">${options([["","Sin encantamiento"],...Object.keys(c.ench).map(k=>[k,enchantNames[k]||k])],detail.ench)}</select></label>`:""}<details class="comparison"><summary>Comparar rarezas</summary>${Object.entries(c.tiers).map(([n,v])=>`<div><b class="rarity ${norm(n)}"><i></i>${n}</b><span>${v.segundos!=null?esc(String(v.segundos).replace(".",","))+" s · ":""}${v.efectos.map(e=>esc(e[1])).concat((c.ench[detail.ench]?.[n]||[]).map(esc)).join("<br>")}</span></div>`).join("")}</details></div><div class="detail-actions"><p class="dialog-status" role="status"></p>${detailActions(c)}</div>`;
 if(!c.artePendiente){
  const estadoArte=$("#ficha-body .art-placeholder");
  estadoArte.setAttribute("role","status");
  estadoArte.hidden=false;
 }
 paintArt($("#ficha-body"));
}
