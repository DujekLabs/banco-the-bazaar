const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function app(view=null) {
  const storage=new Map(),nodes=new Map();
  const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:"",open:false,hidden:false,dataset:{},style:{},
    setAttribute(){},removeAttribute(){},replaceChildren(){this.innerHTML="";},querySelectorAll(){return[];},
    addEventListener(){},scrollIntoView(){},focus(){},classList:{add(){},remove(){},toggle(){}},close(){this.open=false;}});return nodes.get(selector);};
  const context = vm.createContext({
    localStorage: { getItem: key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value) },
    structuredClone,
    document: {
      createElement: () => ({ setAttribute() {} }),
      body: { append() {} },
      addEventListener() {},
      querySelector: node,
      getElementById: id=>node('#'+id),
      querySelectorAll:()=>[],
    },
    addEventListener() {},scrollTo(){},location:{hash:view?"#"+view:"#catalogo"},setTimeout:()=>0,clearTimeout(){},
  });
  context.window = context;
  for (const file of ["datos.js", "rutas-datos.js", "rutas.js", "modelo.js", "catalogo.js", "lectura.js", "mesa.js", "fichas.js", "rutas-vista.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app", file), "utf8"), context, { filename: file });
  }
  if(view)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","app","inicio.js"),"utf8"),context,{filename:"inicio.js"});
  return code => vm.runInContext(code, context);
}

test("la colocación distingue huecos libres y tramos contiguos", () => {
  const run = app();
  const result = run(`(() => {
    const p = emptyRun();
    const small = data.cartas.find(c => c.size === 1);
    const medium = data.cartas.find(c => c.size === 2);
    p.board = [{...piece(small),start:1},{...piece(small),start:3}];
    return [placementPosition(p, {id: small.id}),placementPosition(p, {id: medium.id})];
  })()`);
  assert.deepEqual(Array.from(result), [0, -1]);
});

test("la selección de un hueco no permite colocar el objeto en otro tramo", () => {
  const run = app();
  const result = run(`(() => {
    const p = emptyRun();
    const small = data.cartas.find(c => c.size === 1);
    const medium = data.cartas.find(c => c.size === 2);
    p.board = [{...piece(small),start:1}];
    const item = {id: medium.id};
    return [placementPosition(p,item),placementPosition(p,item,0),placementPosition(p,item,2),placementPosition(p,item,3)];
  })()`);
  assert.deepEqual(Array.from(result), [2, -1, 2, -1]);
});

test("el selector y la ficha respetan la posición indicada", () => {
  const runCode = app();
  const result = runCode(`(() => {
    const small = data.cartas.find(c => c.size === 1);
    const medium = data.cartas.find(c => c.size === 2);
    run.board = [{...piece(small),start:1}];
    picking = "board"; pickPosition = 0;
    const fixed = boardAddPosition(medium.id);
    pickPosition = null;
    const any = boardAddPosition(medium.id);
    picking = "stash"; pickPosition = 0;
    return [fixed,any,boardAddPosition(medium.id)];
  })()`);
  assert.deepEqual(Array.from(result), [-1, 2, 2]);
});

test("las copias de un objetivo no se cuentan dos veces", () => {
  const run = app();
  const result = run(`(() => {
    const p = emptyRun();
    const c = byEnglish.get("Sorbet");
    p.stash = [piece(c,"Diamante")];
    p.goal = {name:"Prueba",pieces:[{id:c.id,tier:"Oro",ench:""},{id:c.id,tier:"Oro",ench:""}]};
    return compareGoal(p).map(w=>w.exact);
  })()`);
  assert.deepEqual(Array.from(result), [true, false]);
});

test("el filtro de espacio solo afecta a los objetos del selector de mesa", () => {
  const run = app();
  const result = run(`(() => {
    const small = data.cartas.find(c => c.size === 1);
    run.board = [{...piece(small),start:1},{...piece(small),start:3}];
    filters.pool = "all"; filters.fitsOnly = true;
    picking = "board";
    const fit = matchingCards([]);
    picking = "stash";
    const all = matchingCards([]);
    return [fit.some(c=>c.size>1),fit.some(c=>c.tipo==="Habilidad"),all.some(c=>c.size>1)];
  })()`);
  assert.deepEqual(Array.from(result), [false, true, true]);
});

test("las cartas y fichas muestran la misma disponibilidad", () => {
  const run = app();
  const result = run(`(() => {
    const small = data.cartas.find(c => c.size === 1);
    const medium = data.cartas.find(c => c.size === 2);
    run.board = [{...piece(small),start:1},{...piece(small),start:3}];
    picking = "board";
    detail = {context:null};
    return [catalogCard(small),catalogCard(medium),detailActions(small),detailActions(medium)];
  })()`);
  assert.match(result[0], /fit-badge fits/);
  assert.match(result[1], /fit-badge does-not-fit/);
  assert.match(result[2], /Cabe en el hueco 1/);
  assert.doesNotMatch(result[2], /data-add="board" disabled/);
  assert.match(result[3], /data-add="board" disabled/);
  assert.match(result[3], /class="primary" data-add="stash"/);
});

test("las relaciones de vuelo respetan los vecinos y las fuentes posibles", () => {
  const run = app();
  const result = run(`(() => {
    const p=preset(originals[0]);
    const edges=boardRelations(p);
    const names=os=>os.map(o=>cards.get(o.id).en);
    const direct=edges.find(e=>e.kind==="flight"&&!e.conditional&&names(e.from).includes("Freefall Simulator"));
    const reaction=edges.find(e=>e.kind==="flight"&&e.conditional&&names(e.to).includes("Flame Jet Drone"));
    return [names(direct.to),names(reaction.from)];
  })()`);
  assert.deepEqual(Array.from(result[0]), ["Balloon Engine","Flame Jet Drone"]);
  assert.ok(result[1].includes("Freefall Simulator"));
  assert.ok(result[1].includes("Balloon Engine"));
  assert.ok(!result[1].includes("Solar Drone"));
});

test("Jules: el frío, la carga y el multilanzamiento siguen la disposición", () => {
  const run = app();
  const result = run(`(() => {
    const p=preset(originals[2]);
    const edges=boardRelations(p);
    const names=os=>os.map(o=>cards.get(o.id).en);
    const skillet=edges.find(e=>e.kind==="multi"&&names(e.to).includes("Skillet"));
    const sauce=edges.find(e=>e.kind==="multi"&&names(e.to).includes("Hot Sauce"));
    const pepper=edges.find(e=>e.kind==="charge"&&names(e.from).includes("Black Pepper"));
    const cold=temperatureMap(p);
    const chilled=p.board.filter(o=>cold.get(o.key).has("frío"));
    return [names(skillet.from),names(sauce.from),names(pepper.to),names(chilled)];
  })()`);
  assert.deepEqual(Array.from(result[0]), ["Sorbet","Hot Sauce"]);
  assert.deepEqual(Array.from(result[1]), ["Skillet","Black Pepper"]);
  assert.deepEqual(Array.from(result[2]), ["Hot Sauce"]);
  assert.deepEqual(Array.from(result[3]), ["Excellent Vintage","Refrigerator","Sorbet"]);
});

test("una temperatura desconocida no activa el refrigerador y una parrilla no exige temperatura previa", () => {
  const run = app();
  const result = run(`(() => {
    const p={...emptyRun(),hero:"Jules",capacity:8,sockets:{0:"?"}};
    const item=(name,start)=>({...piece(byEnglish.get(name)),start});
    p.board=[item("Refrigerator",0),item("Sorbet",2),item("Grill",4),item("Hot Sauce",7)];
    const temp=temperatureMap(p);
    return p.board.map(o=>[...temp.get(o.key)]);
  })()`);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [[],[],[],["calor"]]);
});

test("el orden base conserva empates y excluye los pasivos", () => {
  const run = app();
  const result = run(`(() => {
    const p=preset(originals[0]);
    const order=activationGroups(p);
    return [order.groups.map(g=>g.seconds),order.groups.map(g=>g.pieces.map(o=>cards.get(o.id).en)),order.withoutTime.map(o=>cards.get(o.id).en)];
  })()`);
  assert.deepEqual(Array.from(result[0]), [2,4,5,5.002,6]);
  assert.deepEqual(Array.from(result[1][2]), ["Balloon Engine","Flame Jet Drone"]);
  assert.deepEqual(Array.from(result[2]), ["Headset"]);
});

test("un hueco vacío impide una relación de vecindad", () => {
  const run = app();
  const result = run(`(() => {
    const p={...emptyRun(),hero:"Jules",capacity:5};
    const item=(name,start)=>({...piece(byEnglish.get(name)),start});
    p.board=[item("Skillet",0),item("Hot Sauce",3)];
    return boardRelations(p).filter(e=>e.kind==="multi").length;
  })()`);
  assert.equal(result, 0);
});

test("los grupos de uso incluyen las habilidades sin atribuirles enfriamiento", () => {
  const run=app();
  const result=run(`(() => {
    const p=preset(originals[0]);
    const edge=boardRelations(p).find(e=>e.kind==="use"&&e.to.some(o=>cards.get(o.id).en==="Hot Wheels"));
    return [edge.from.map(o=>cards.get(o.id).en),activationGroups(p).groups.flatMap(g=>g.pieces.map(o=>cards.get(o.id).en))];
  })()`);
  assert.deepEqual(Array.from(result[0]), ["Solar Drone","Balloon Engine","Flame Jet Drone"]);
  assert.ok(!result[1].includes("Hot Wheels"));
});

test("el mapa distingue los eventos de las relaciones y muestra el tiempo base", () => {
  const run=app();
  const html=run(`readingPanel(preset(originals[0]),true)`);
  assert.match(html,/Mapa de sinergias/);
  assert.match(html,/Posible desencadenante/);
  assert.match(html,/data-locate=/);
  assert.match(html,/5,002 s/);
  assert.match(html,/Empate nominal/);
});

test("todas las mesas de ruta ocupan exactamente sus huecos y usan rarezas válidas", () => {
  const run=app();
  assert.equal(run(`routeGuide.layouts.every(l=>{
    const p={...emptyRun(),capacity:l.cap};p.board=routeTargets(l).map((t,i)=>({key:'target-'+i,id:t.id,tier:t.tier,ench:'',start:t.start}));
    return used(p)===l.cap&&validateRun(p);
  })`),true);
});

test("la ruta devuelve una etapa válida en los diez tamaños y todas sus ramas", () => {
  const run=app();
  assert.equal(run(`Array.from({length:10},(_,i)=>i+1).every(cap=>Object.keys(routeGuide.branches).every(branch=>{
    const p={...emptyRun(),capacity:cap,route:{id:routeGuide.id,branch}};return routePlan(p).plan.cap===cap;
  }))`),true);
});

test("la rama automática reconoce núcleos y respeta la elección manual", () => {
  const run=app();
  const result=run(`(()=>{
    const p={...emptyRun(),capacity:10,route:{id:routeGuide.id,branch:'auto'}};
    const base=routePlan(p).branch;
    p.stash.push(piece(routeCard('dagger')));const dagger=routePlan(p).branch;
    p.stash.push(piece(routeCard('pill')),piece(routeCard('anem')));const shield=routePlan(p).branch;
    p.route.branch='delta';return [base,dagger,shield,routePlan(p).branch];
  })()`);
  assert.deepEqual(Array.from(result),["delta","daga","colchinilla","delta"]);
});

test("una alternativa elegida solo vale en la etapa compatible", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto',variant:'4-sinsim'}};
    const first=routePlan(p).plan.id;p.capacity=6;return [first,routePlan(p).plan.id];})()`);
  assert.deepEqual(Array.from(result),["4-sinsim","6-base"]);
});

test("la comparación de la ruta reconoce cartas poseídas, baúl y mejoras", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),capacity:6,route:{id:routeGuide.id,branch:'auto'}};
    p.stash.push(piece(routeCard('sim'),'Bronce'));p.board.push({...piece(routeCard('disc'),'Bronce'),start:0});
    return routeMatches(p,routePlan(p).plan).filter(t=>t.owned).map(t=>[t.key,t.owned.zone,t.needsUpgrade]);})()`);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[["sim","stash",true],["disc","board",true]]);
});

test("previsualizar con posesiones no crea cartas ni pierde instancias", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};
    p.stash.push(piece(routeCard('sim'),'Plata','Turbo'));p.board.push({...piece(routeCard('disc')),start:0},{...piece(routeCard('plane')),start:1},{...piece(routeCard('gyro')),start:2});
    const before=JSON.stringify(p),next=routeArrangement(p,routePlan(p).plan);
    const keys=x=>[...x.board,...x.stash].map(o=>o.key).sort().join(',');
    return [JSON.stringify(p)===before,keys(p)===keys(next),validateRun(next),next.board.find(o=>o.id===routeCard('sim').id).ench,next.stash.some(o=>o.id===routeCard('plane').id)];})()`);
  assert.deepEqual(Array.from(result),[true,true,true,"Turbo",true]);
});

test("una compra alternativa se coloca sin inventar el objetivo ausente", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};
    p.board.push({...piece(routeCard('disc')),start:0},{...piece(routeCard('gyro')),start:3});
    const offer={id:routeCard('orni').id,tier:'Bronce',ench:''};const result=projectRoutePurchase(p,offer);
    return [p.board.length,result.next.board.some(o=>o.id===offer.id),result.next.board.some(o=>o.id===routeCard('sim').id),validateRun(result.next),result.stashOnly.stash.length];})()`);
  assert.deepEqual(Array.from(result),[2,true,false,true,1]);
});

test("una compra de futuro va al baúl y no cambia la mesa", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),capacity:6,route:{id:routeGuide.id,branch:'auto'}};p.board.push({...piece(routeCard('disc')),start:0});const result=projectRoutePurchase(p,{id:routeCard('dagger').id,tier:'Oro',ench:''});
    return [JSON.stringify(p.board)===JSON.stringify(result.next.board),result.next.stash[0].id===routeCard('dagger').id,validateRun(result.next)];})()`);
  assert.deepEqual(Array.from(result),[true,true,true]);
});

test("una copia de mayor rareza no actualiza ni borra la anterior", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};p.board.push({...piece(routeCard('disc'),'Bronce'),start:0});
    const result=projectRoutePurchase(p,{id:routeCard('disc').id,tier:'Oro',ench:'Shiny'});return [...result.next.board,...result.next.stash].filter(o=>o.id===routeCard('disc').id).map(o=>o.tier).sort();})()`);
  assert.deepEqual(Array.from(result),["Bronce","Oro"]);
});

test("la variante Brillante conserva el objeto encantado aunque exista otro de mayor rareza", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),capacity:10,route:{id:routeGuide.id,branch:'delta',variant:'10-delta-shiny'}};p.stash.push(piece(routeCard('disc'),'Plata','Shiny'),piece(routeCard('disc'),'Diamante'));const plan=routePlan(p).plan,next=routeArrangement(p,plan);return [plan.id,next.board[0].ench,next.stash[0].tier];})()`);
  assert.deepEqual(Array.from(result),["10-delta-shiny","Shiny","Diamante"]);
});

test("las ofertas priorizan los objetivos pendientes sobre las cartas sin relación", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};const unrelated=byEnglish.get('Refrigerator');return rankedRouteOffers(p,routePlan(p).plan,[{id:unrelated.id,tier:unrelated.base},{id:routeCard('sim').id,tier:'Bronce'},{id:routeCard('orni').id,tier:'Bronce'}]).map(x=>x.label);})()`);
  assert.deepEqual(Array.from(result),["Objetivo pendiente","Alternativa","Fuera de la ruta"]);
});

test("sin arma se prioriza el Disco o una alternativa compatible antes del soporte", () => {
  const run=app();
  const result=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};const plan=routePlan(p).plan;const first=routePurchaseList(p,plan)[0].key;const winner=rankedRouteOffers(p,plan,[{id:routeCard('sim').id,tier:'Bronce'},{id:routeCard('grinder').id,tier:'Bronce'}])[0].label;p.board.push({...piece(routeCard('disc')),start:0});return [first,winner,routePurchaseList(p,plan)[0].key];})()`);
  assert.deepEqual(Array.from(result),["disc","Alternativa de daño","sim"]);
});

test("la vista separa la mesa real, el ideal y el registro de ofertas", () => {
  const run=app();
  const html=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};return routeGuideHtml(p)})()`);
  assert.match(html,/Mi mesa real/);
  assert.match(html,/Mesa recomendada/);
  assert.match(html,/Me ofrecen estos objetos/);
  assert.match(html,/Habilidades al subir nivel/);
  assert.match(html,/0 de 3 piezas conseguidas/);
  assert.doesNotMatch(html,/radar[^>]*data-route-offer-add/i);
});

test("integración: seguir, ofertar, previsualizar y confirmar persiste la compra solo al final", () => {
  const run=app("rutas");
  const result=run(`(()=>{
    const initial=$('#rutas').innerHTML.includes('Seguir esta ruta');
    routeClick({routeAction:'follow'});
    routeClick({routeOfferAdd:routeCard('disc').id});
    const key=routeOffers[0].key;
    routeClick({routePreview:key});
    const noPurchaseYet=run.board.length===0&&run.stash.length===0;
    const previewVisible=$('#rutas').innerHTML.includes('Ya lo compré · registrar y colocar');
    routeClick({routeConfirm:'arrange'});
    const persisted=JSON.parse(localStorage.getItem(storePrefix+'mesa'));
    const placed=persisted.board[0].id===routeCard('disc').id;
    updateRunField({dataset:{run:'capacity'},value:'6'});
    return [initial,noPurchaseYet,previewVisible,placed,routeOffers.length===0,routePlan(run).plan.id,$('#rutas').innerHTML.includes('Motor completo')];
  })()`);
  assert.deepEqual(Array.from(result),[true,true,true,true,true,"6-base",true]);
});

test("integración: cambiar de héroe quita la ruta sin alterar el inventario", () => {
  const run=app("rutas");
  const result=run(`(()=>{routeClick({routeAction:'follow'});run.board.push({...piece(routeCard('disc')),start:0});const keys=run.board.map(o=>o.key).join();updateRunField({dataset:{run:'hero'},value:'Jules'});return [run.route==null,run.hero,run.board.map(o=>o.key).join()===keys,$('#rutas').innerHTML.includes('Tu partida es de Jules')];})()`);
  assert.deepEqual(Array.from(result),[true,"Jules",true,true]);
});
