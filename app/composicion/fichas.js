"use strict";

function rarityFor(c) {
  return ficha.rareza(c,filters.tier);
}

function nativeArt(c,tier,lazy=true) {
  return `<span class="native-art size-${c.size} ${norm(tier)}">${art(c,"",lazy)}</span>`;
}

function thumbArt(c,tier=c.base){return `<span class="card-thumb">${nativeArt(c,tier)}</span>`;}

function catalogCard(c,featuredCount=0) {
  const tier=rarityFor(c);
  const fit=picking==="board"&&c.tipo==="Objeto"?boardAddPosition(c.id)>=0:null;
  return `<button class="card size-${c.size}" data-card="${c.id}" aria-label="Ver ${esc(c.es)}, ${esc(groups(c))}, ${tier}">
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
  const hero=c.heroes.includes("Common")?"":c.heroes.find(h=>h==="Stelle"||h==="Jules");
  const tags=[cardSize(c),...c.tags.map(k=>tagNames[k]||k)];
  const lines=level.efectos.map(([type,txt],i)=>{
    const firstActive=type==="Active"&&!level.efectos.slice(0,i).some(([k])=>k==="Active");
    return `<li class="${firstActive&&clock?"timed":""}">${firstActive?clock:""}<span class="effect-symbol" aria-label="${type==="Active"?"Activo":"Pasivo"}">${type==="Active"?"➜":"◆"}</span><span>${effectText(txt)}</span></li>`;
  }).join("");
  return `<div class="game-panel ${norm(tier)}">
    <div class="game-tags">${tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div>
    <div class="game-name"><${inDialog?"h2 id=\"ficha-titulo\"":"strong"}>${esc(c.es)}</${inDialog?"h2":"strong"}>${hero?`<i class="sigil ${hero.toLowerCase()}" role="img" aria-label="${hero}"></i>`:""}</div>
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
const tipSelector="button[data-card],button[data-piece]";
function closeTip() {
  clearTimeout(tipOpenTimer);
  clearTimeout(tipCloseTimer);
  tipAnchor?.removeAttribute("aria-describedby");
  tipAnchor=null;
  previewTip.hidden=true;
}
function showTip(anchor) {
  closeTip();
  if(!anchor.isConnected||$("#ficha").open)return;
  const d=anchor.dataset;
  let variant;
  if(d.fichaTier!==undefined)variant={id:d.card,tier:d.fichaTier,ench:d.fichaEnch||""};
  if(d.routeTier!==undefined)variant={id:d.card,tier:d.routeTier,ench:d.routeEnch||""};
  if(d.goalIndex!==undefined)variant=run.goal?.pieces[Number(d.goalIndex)];
  if(d.piece)variant=(currentView()==="builds"?previewRun:run)?.[d.zone]?.find(o=>o.key===d.piece);
  const c=cards.get(variant?.id||d.card);
  if(!c)return;
  tipAnchor=anchor;
  previewTip.innerHTML=gamePanel(c,variant?.tier||rarityFor(c),variant?.ench);
  previewTip.hidden=false;
  previewTip.scrollTop=0;
  anchor.setAttribute("aria-describedby",previewTip.id);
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
  previewTip.style.left=Math.max(margin,Math.min(x,innerWidth-tip.width-margin))+"px";
  previewTip.style.top=Math.max(margin,Math.min(y,innerHeight-tip.height-margin))+"px";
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

function openCard(id,context=null,variante=null,soloConsulta=false){
 closeTip();
 const c=cards.get(id);if(!c)return;
 const obj=context?run[context.zone]?.find(v=>v.key===context.key):variante;
 if(context&&!obj)return;
 if(!abrirFicha(c,context,obj,soloConsulta))return; drawDetail();
 if(!$("#ficha").open)$("#ficha").showModal();
}
function detailActions(c){
 if(detail.routeInspect)return `<button class="outline" data-act="close">Cerrar ficha</button>`;
 if(detail.context)return `<button class="primary" data-act="applyPiece">${icon("check")} Guardar cambios</button>`;
 if(c.tipo==="Habilidad")return `<button class="primary" data-add="skills">${icon("plus")} Añadir habilidad</button>`;
 const pos=boardAddPosition(c.id),fitsBoard=pos>=0,preferStash=picking==="stash"||!fitsBoard;
 const message=fitsBoard?`Cabe en ${c.size===1?`el hueco ${pos+1}`:`los huecos ${pos+1}–${pos+c.size}`}.`:"No hay espacio contiguo para este objeto. Puedes guardarlo en el baúl.";
 return `<p class="placement-info ${fitsBoard?"fits":"does-not-fit"}">${icon(fitsBoard?"check":"board")} ${message}</p><button class="${preferStash?"outline":"primary"}" data-add="board" ${fitsBoard?"":"disabled"}>${icon("plus")} Añadir a la mesa</button><button class="${preferStash?"primary":"outline"}" data-add="stash">${icon("case")} Al baúl</button>`;
}
function drawDetail(){
 const c=cards.get(detail.id);
 $("#ficha-body").innerHTML=`<button class="dialog-x icon-btn" data-act="close" aria-label="Cerrar ficha">${icon("close")}</button><div class="detail-top"><div class="detail-img size-${c.size}">${nativeArt(c,detail.tier,false)}</div><div><div class="eyebrow">${esc(groups(c))} · ${esc(c.tipo)}</div><p class="en-name" lang="en">${esc(c.en)}</p><p class="detail-size">${c.size?`${c.size} ${c.size===1?"hueco":"huecos"} de mesa`:"Habilidad"}</p></div></div><div class="detail-body">${c.especial?'<p class="special-note">Carta especial. La vía de obtención está por confirmar.</p>':""}<div class="tier-tabs" aria-label="Rareza">${Object.keys(c.tiers).map(n=>`<button class="tier ${norm(n)}" data-tier="${n}" aria-pressed="${n===detail.tier}">${esc(n)}</button>`).join("")}</div>${gamePanel(c,detail.tier,detail.ench,true)}${c.nota?`<p>${esc(c.nota)}</p>`:""}${Object.keys(c.ench).length?`<label class="field">${sectionLabel("Encantamiento")}<select id="detalle-enc">${options([["","Sin encantamiento"],...Object.keys(c.ench).map(k=>[k,enchantNames[k]||k])],detail.ench)}</select></label>`:""}<details class="comparison"><summary>Comparar rarezas</summary>${Object.entries(c.tiers).map(([n,v])=>`<div><b class="rarity ${norm(n)}"><i></i>${n}</b><span>${v.segundos!=null?esc(String(v.segundos).replace(".",","))+" s · ":""}${v.efectos.map(e=>esc(e[1])).concat((c.ench[detail.ench]?.[n]||[]).map(esc)).join("<br>")}</span></div>`).join("")}</details></div><div class="detail-actions">${detailActions(c)}</div>`;
 paintArt($("#ficha-body"));
}
