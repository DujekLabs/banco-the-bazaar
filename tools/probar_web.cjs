const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {createRequire}=require("node:module");
const {createHash}=require("node:crypto");

test("el código reconstruye los huecos pendientes y rechaza variantes y solapamientos inválidos",()=>{
  const evaluar=app();
  const r=evaluar(`(() => {
    const carta=byEnglish.get("Freefall Simulator");
    const mesa={...emptyRun(),name:"Ráfagas de Stelle",notes:"¡Prueba!",capacity:10,
       board:[{...piece(carta),start:1}]};
    const entrada={mesa,pendientes:[{start:0,size:1}]};
    const salida=intercambioBuild.codificar(entrada);
    return {
      valida:intercambioBuild.leer(salida.codigo),canonica:intercambioBuild.codificar({...entrada,mesa:{...mesa,board:[{...mesa.board[0],key:"otra"}]}}).codigo===salida.codigo,
      solapada:intercambioBuild.codificar({...entrada,pendientes:[{start:2,size:1}]}).ok,
      rota:intercambioBuild.leer("TB1.e30!").ok,
      ajena:intercambioBuild.codificar({...entrada,mesa:{...mesa,board:[{...mesa.board[0],tier:"Inventada"}]}}).ok
    };
  })()`);
  assert.equal(r.valida.ok,true);
  assert.equal(r.valida.mesa.board[0].start,1);
  assert.equal(r.valida.mesa.notes,"¡Prueba!");
  assert.equal(r.valida.pendientes[0].start,0);
  assert.equal(r.canonica,true);
  assert.equal(r.solapada,false);
  assert.equal(r.rota,false);
  assert.equal(r.ajena,false);
});

test("el banco publica solo desde la cuenta de Jorge y lee solo sus fichas válidas",async()=>{
  const {crearBancoBuilds}=require("../app/conceptos/banco-builds.cjs");
  const cuenta=243517237;
  const codigo="TB1.prueba";
  const token="github_pat_"+"prueba".repeat(4);
  const evento={number:73,state:"open",title:"[Build] Composición publicada",user:{id:cuenta},body:codigo};
  const peticiones=[];
  let autentica=0;
  let perderRespuesta=true;
  const banco=crearBancoBuilds({
    pedir:async (url,opciones)=>{
      peticiones.push({url,opciones});
      if(opciones.method==="POST"&&perderRespuesta){
        perderRespuesta=false;
        throw Error("Respuesta interrumpida tras guardar");
      }
      const datos=url.endsWith("/user")?{id:autentica}:
        opciones.method==="POST"?evento:
        url.includes("?")?[evento,{...evento,number:74,user:{id:1}},{...evento,number:75,body:"otro"}]:evento;
      return new Response(JSON.stringify(datos),{headers:{link:'<https://api.github.com/x?page=2>; rel="next"'}});
    }
  });
  assert.equal((await banco.publicar(codigo)).ok,false);
  assert.equal((await banco.conectar(token)).ok,false);
  autentica=cuenta;
  assert.equal((await banco.conectar(token)).ok,true);
  assert.equal((await banco.publicar(codigo)).codigo,"sin_confirmacion");
  assert.equal((await banco.publicar(codigo)).build.numero,73);
  assert.equal((await banco.publicar(codigo)).ok,true);
  assert.equal(peticiones.filter(p=>p.opciones.method==="POST").length,1);
  assert.deepEqual((await banco.consultar()).builds.map(b=>b.numero),[73]);
  assert.equal((await banco.abrir(73)).build.numero,73);
  assert.equal(peticiones.at(-1).opciones.headers.Authorization,undefined);
  assert.equal(peticiones.every(p=>p.opciones.redirect==="error"),true);
  banco.desconectar();
  assert.equal((await banco.publicar(codigo)).ok,false);
});

function app(view=null,initial={},formato='fuentes',opciones={}) {
  const storage=initial instanceof Map?initial:new Map(Object.entries(initial)),nodes=new Map(),eventos=new Map(),eventosDocumento=new Map();
  const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:"",open:false,hidden:false,dataset:{},style:{},
    setAttribute(){},removeAttribute(){},replaceChildren(){this.innerHTML="";},querySelectorAll(){return[];},
    addEventListener(tipo,fn){this.eventos??=new Map();this.eventos.set(tipo,fn);},querySelector(s){return node(selector+' '+s);},closest(){return this;},scrollIntoView(){},focus(){},classList:{add(){},remove(){},toggle(){}},close(){this.open=false;this.eventos?.get('close')?.();},showModal(){this.open=true;}});return nodes.get(selector);};
  const context = vm.createContext({
    localStorage: { getItem: key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key) },
    structuredClone,require:createRequire(path.join(__dirname,"..","app","composicion","entorno.js")),
    document: {
      createElement: () => ({style:{},setAttribute(){},getBoundingClientRect(){return {width:120,height:80};}}),
      body: { append() {} },
      addEventListener(tipo,fn){const lista=eventosDocumento.get(tipo)||[];lista.push(fn);eventosDocumento.set(tipo,lista);},
      querySelector: node,
      getElementById: id=>node('#'+id),
      querySelectorAll:()=>[],
    },
    addEventListener(tipo,fn){eventos.set(tipo,fn);},emitirEvento:(tipo,evento)=>eventos.get(tipo)?.(evento),emitirDocumento:(tipo,evento)=>(eventosDocumento.get(tipo)||[]).map(fn=>fn(evento)),requestAnimationFrame:fn=>fn(),innerWidth:1000,innerHeight:800,scrollTo(){},location:{hash:view?"#"+view:"#catalogo"},setTimeout:()=>0,clearTimeout(){},
  });
  context.window = context;
  if(opciones.locks)context.navigator={locks:opciones.locks};
  if(opciones.bloquearAcceso){const original=context.localStorage;Object.defineProperty(context,"localStorage",{configurable:true,get(){throw Error("almacenamiento bloqueado");}});context.permitirAcceso=()=>Object.defineProperty(context,"localStorage",{configurable:true,writable:true,value:original});}
  if(formato!=="fuentes"){
    const js=formato==="web"?fs.readFileSync(path.join(__dirname,"..","app","aplicacion.js"),"utf8"):fs.readFileSync(path.join(__dirname,"..","Banco-The-Bazaar.html"),"utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
    vm.runInContext(js,context,{filename:formato});
    return code=>vm.runInContext(code,context);
  }
  for (const file of ["entorno.js","catalogo.js","lectura-vista.js","mesa.js","builds-compartidas.js","fichas.js","rutas-vista.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..","app","composicion",file),"utf8"),context,{filename:file});
  }
  if(view)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","app","composicion","inicio.js"),"utf8"),context,{filename:"inicio.js"});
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
    cambiarFiltros({pool:"all",fitsOnly:true});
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
  assert.deepEqual(Array.from(result[0]), [2,4,4.002,5,6]);
  assert.deepEqual(Array.from(result[1][3]), ["Balloon Engine","Flame Jet Drone"]);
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
  assert.match(html,/Condicional/);
  assert.match(html,/data-locate=/);
  assert.match(html,/4,002 s/);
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
    const before=JSON.stringify(p),next=sistema.previsualizar({mesa:p}).next;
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
  const result=run(`(()=>{const p={...emptyRun(),capacity:10,route:{id:routeGuide.id,branch:'delta',variant:'10-delta-shiny'}};p.stash.push(piece(routeCard('disc'),'Plata','Shiny'),piece(routeCard('disc'),'Diamante'));const plan=routePlan(p).plan,next=sistema.previsualizar({mesa:p}).next;return [plan.id,next.board[0].ench,next.stash[0].tier];})()`);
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
    const persisted=JSON.parse(localStorage.getItem('banco-the-bazaar-v1-mesa'));
    const placed=persisted.board[0].id===routeCard('disc').id;
    updateRunField({dataset:{run:'capacity'},value:'6'});
    return [initial,noPurchaseYet,previewVisible,placed,routeOffers.length===0,routePlan(run).plan.id,$('#rutas').innerHTML.includes('Motor completo')];
  })()`);
  assert.deepEqual(Array.from(result),[true,true,true,true,true,"6-base",true]);
});

test("integración: cambiar de héroe quita la ruta sin alterar el inventario", () => {
  const run=app("rutas");
  const result=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('disc').id,zona:'board',posicion:0},false);const keys=run.board.map(o=>o.key).join();updateRunField({dataset:{run:'hero'},value:'Jules'});return [run.route==null,run.hero,run.board.map(o=>o.key).join()===keys,$('#rutas').innerHTML.includes('Tu partida es de Jules')];})()`);
  assert.deepEqual(Array.from(result),[true,"Jules",true,true]);
});


test("carga legado: ruta y objetivo incompatibles no borran una mesa ni sus copias",()=>{
 const create=app(),p=create(`(()=>{const p=emptyRun();p.board.push({...piece(routeCard('disc')),start:0});p.stash.push(piece(routeCard('sim')));p.route={id:'ruta-inexistente',branch:'auto'};p.goal={name:'antiguo',pieces:[{id:'ausente',tier:'Oro',ench:''}]};return p;})()`);
 const run=app(null,{'banco-the-bazaar-v1-mesa':JSON.stringify(p),'banco-the-bazaar-v1-builds':JSON.stringify([{key:'copia-1',run:p}])});
 assert.deepEqual(Array.from(run(`[run.board.length,run.stash.length,run.route==null,run.goal==null,saved.length,saved[0].run.board.length,inicial.avisos.length]`)),[1,1,true,true,1,1,2]);
});
test("fallo de escritura no registra la compra ni elimina la oferta",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});const before=JSON.stringify(run),guardado=localStorage.getItem('banco-the-bazaar-v1-mesa');localStorage.setItem=()=>{throw Error('quota')};routeRegisterPending('arrange');return [JSON.stringify(run)===before,localStorage.getItem('banco-the-bazaar-v1-mesa')===guardado,routeOffers.length,!!routePending,$('#aviso').textContent.includes('No se pudo guardar')];})()`);
 assert.deepEqual(Array.from(r),[true,true,1,true,true]);
});
test("confirmar una propuesta obsoleta no modifica la mesa",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});const propuesta=routePending;editarPartida('dato',{campo:'day',valor:2},false);const before=JSON.stringify(run);const result=sistema.aceptar({propuesta,modo:'arrange'});return [result.ok,result.codigo,JSON.stringify(run)===before,run.board.length,routeOffers.length];})()`);
 assert.deepEqual(Array.from(r),[false,'propuesta_caducada',true,0,1]);
});
test("los dueños de partida, ruta y objetivo conservan estados independientes",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const x=sistema.fijarObjetivo({instantanea:preset(originals[0])});refrescarDatos();const modelo=partida.consultar(),seleccion=ruta.consultar(),goal=objetivo.consultar();return [x.ok,!('route' in modelo),!('goal' in modelo),seleccion.id===routeGuide.id,goal.pieces.length>0];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true,true]);
});
test("una confirmación propaga un flujo único entre almacenamiento y conceptos",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});routeRegisterPending('arrange');const pasos=sistema.traza().filter(t=>t.sincronizacion==='confirmar propuesta');return [new Set(pasos.map(t=>t.flujo)).size,pasos.every((t,i)=>t.paso===i+1&&t.ok),pasos.some(t=>t.concepto==='Partida'),pasos.some(t=>t.concepto==='Ruta de build'),pasos.some(t=>t.concepto==='Almacenamiento')];})()`);
 assert.deepEqual(Array.from(r),[1,true,true,true,true]);
});
test("exportación conjunta incluye archivo; borrar exige confirmación y vacía almacenes",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('disc').id,zona:'board'},false);sistema.guardarBuild();const x=sistema.exportarTodo(),n=sistema.borrarTodo({confirmado:false}),conservado=partida.consultar().board.length;const b=sistema.borrarTodo({confirmado:true});refrescarDatos();return [x.documento.formato,x.documento.mesa.board.length,x.documento.builds.length,n.ok,conservado,b.ok,run.board.length,saved.length,run.route==null,localStorage.getItem('banco-the-bazaar-v1-mesa')===null,localStorage.getItem('banco-the-bazaar-v1-builds')===null];})()`);
 assert.deepEqual(Array.from(r),['banco-datos-2',1,1,false,1,true,0,0,true,true,true]);
});
test("la guía adelanta la mesa recomendada y la compra y conserva el acceso a mesa real",()=>{
 const run=app("rutas"),html=run(`$('#rutas').innerHTML`);
 assert.ok(html.indexOf('Mesa recomendada')<html.indexOf('Mi mesa real'));
 assert.ok(html.indexOf('Primera prioridad')<html.indexOf('Mi mesa real'));
 assert.match(html,/Por conseguir/);
 assert.match(html,/Editar mi mesa/);
 assert.match(html,/No hay objetos en la mesa/);
});

const vistasWeb=[["catalogo","Catálogo"],["mesa","Mi mesa"],["builds","Builds"],["rutas","Mesa recomendada"],["parches","Parches oficiales"]];
test("el bundle que abre index.html inicia las cinco vistas sin variables de dominio globales",()=>{
 for(const [view,label] of vistasWeb){
  const ejecutar=app(view,{},"web");
  const r=ejecutar(`[document.getElementById('${view}').innerHTML,typeof window.BANCO,typeof window.run, typeof window.routeGuide]`);
  assert.ok(r[0].includes(label),view);
  assert.deepEqual(Array.from(r.slice(1)),["undefined","undefined","undefined"]);
 }
});
const raiz=path.join(__dirname,"..");
const leerBytes=nombre=>fs.readFileSync(path.join(raiz,nombre));
const leerTexto=nombre=>leerBytes(nombre).toString("utf8");
const huella=bytes=>createHash("sha256").update(bytes).digest("hex");
const hojas=["app/estilos.css","app/juego.css","app/rutas.css"];

test("las cuatro referencias del índice identifican exactamente el bundle y los estilos generados",()=>{
 const index=leerTexto("index.html");
 const recursos=[...index.matchAll(/(?:href|src)="(app\/[^"?]+)\?v=([a-f0-9]{8})"/g)];
 assert.deepEqual(recursos.map(r=>r[1]),[...hojas,"app/aplicacion.js"]);
 const version=huella(Buffer.concat([leerBytes("app/aplicacion.js"),...hojas.map(leerBytes)])).slice(0,8);
 assert.deepEqual([...new Set(recursos.map(r=>r[2]))],[version]);
});
const colecciones=()=>JSON.parse(leerTexto("banco/colecciones.json")).colecciones;
const fichasFuente=()=>colecciones().flatMap(c=>JSON.parse(leerTexto("banco/"+c.archivo)).cartas);
test("las imágenes del banco corresponden a su huella declarada",()=>{
 for(const {imagen,fuente_arte} of fichasFuente()){
  assert.equal(huella(leerBytes("banco/"+imagen)),fuente_arte.sha256_webp,imagen);
 }
});
test("todo el lote publicado tiene arte propio identificado por carta",()=>{
 const pendientes=fichasFuente().filter(c=>c.arte_pendiente||!c.fuente_arte.textura||c.imagen!==`imagenes/${c.id}.webp`);
 assert.deepEqual(pendientes.map(c=>c.nombre),[]);
});
test("el banco incorpora todos los IDs jugables de Dooley del lote, sin fichas internas",()=>{
 const fichas=fichasFuente(),robot=fichas.filter(c=>c.heroes.includes("Dooley")&&!c.heroes.includes("Common"));
 assert.deepEqual(colecciones().flatMap(c=>c.heroes),["Stelle","Jules","Dooley","Mak"]);
 assert.equal(new Set(fichas.map(c=>c.id)).size,fichas.length);
 assert.equal(fichas.length,1200);
 assert.equal(robot.filter(c=>c.tipo==="Objeto").length,203);
 assert.equal(robot.filter(c=>c.tipo==="Habilidad").length,143);
 assert.ok(robot.every(c=>["Always","GuidOnly"].includes(c.aparicion)&&Object.hasOwn(c.rareza,c.rareza_inicial)));
 const nucleos=robot.filter(c=>c.tipo==="Objeto"&&c.etiquetas.includes("Core")&&c.aparicion==="GuidOnly");
 assert.equal(nucleos.length,9);
 assert.equal(nucleos.filter(c=>c.rareza_inicial==="Plata"&&c.huecos===2).length,8);
 assert.equal(nucleos.find(c=>c.nombre==="Núcleo del Olvido").rareza_inicial,"Legendaria");
});
test("Mak incorpora el lote jugable y una build admite sus objetos y habilidades",()=>{
 const fichas=fichasFuente().filter(c=>c.heroes.includes("Mak"));
 assert.equal(fichas.filter(c=>c.tipo==="Objeto").length,199);
 assert.equal(fichas.filter(c=>c.tipo==="Habilidad").length,143);
 assert.ok(fichas.every(c=>!c.arte_pendiente&&c.imagen===`imagenes/${c.id}.webp`&&c.fuente_arte.textura));
 assert.ok(fichas.every(c=>["Always","GuidOnly"].includes(c.aparicion)&&Object.hasOwn(c.rareza,c.rareza_inicial)));
 const efectoMixto=fichas.find(c=>c.nombre_en==="Potent Potables");
 const cantidades=Object.values(efectoMixto.rareza).map(v=>v.efectos[0].texto);
 assert.equal(cantidades.length,3);
 for(const [i,texto] of cantidades.entries()){
  assert.match(texto,new RegExp(`\\+${i+1} de veneno y \\+${i+1} de quemadura`));
  assert.doesNotMatch(texto,/valor variable o por confirmar/);
 }
 const ejecutar=app();
 const r=ejecutar(`(() => {
  const cicuta=byEnglish.get("Hemlock"), catalizador=byEnglish.get("Catalyst");
  const habilidad=data.cartas.find(c=>c.heroes.includes("Mak")&&c.tipo==="Habilidad");
  const p={...emptyRun(),hero:"Mak",board:[{...piece(cicuta),start:2}],stash:[piece(catalizador)],skills:[piece(habilidad)]};
  const codigo=intercambioBuild.codificar({mesa:p});
  const resultado=intercambioBuild.leer(codigo.codigo);
  return [resultado.ok,resultado.mesa.hero,resultado.mesa.board[0].start,resultado.mesa.stash[0].id===catalizador.id,resultado.mesa.skills[0].id===habilidad.id];
 })()`);
 assert.deepEqual(Array.from(r),[true,"Mak",2,true,true]);
});
test("el lote del 2 de diciembre aplica el parche y conserva las variantes de los guardados",()=>{
 const fichas=fichasFuente(),buscar=nombre=>fichas.find(c=>c.nombre_en===nombre);
 const microondas=buscar("Microwave"),remoto=buscar("Remote Control"),linternas=buscar("Marshalling Lights");
 assert.equal(microondas.rareza_inicial,"Plata");
 assert.equal(microondas.rareza.Plata.enfriamiento_s,3);
 assert.equal(remoto.rareza_inicial,"Oro");
 assert.equal(remoto.rareza.Oro.enfriamiento_s,8);
 assert.equal(linternas.rareza.Plata.atributos_base.FlyingTargets,3);
 assert.match(linternas.rareza.Plata.efectos[0].texto,/^3 /);
 assert.ok(buscar("Rocket Launcher").etiquetas.includes("Tech"));
 assert.equal(buscar("Pip's Reroll Token").fuente_arte.textura,"CF_S_NEU_RerollToken_D");
 for(const nombre of ["Blazehowl Warden","Barbspike Warden"]){
  assert.ok(buscar(nombre).rareza.Legendaria.efectos.some(e=>/ganan 3 /i.test(e.texto)),nombre);
 }
 assert.match(buscar("Dragon Heart").encantamientos.Icy.por_rareza.Legendaria[0].texto,/0,5/);
 for(const [carta,tier] of [[microondas,"Bronce"],[linternas,"Bronce"],[remoto,"Plata"]]){
  assert.equal(carta.rareza[tier].historica,"2026-11-30");
  const ejecutar=app("mesa");
  const variante=JSON.stringify({id:carta.id,tier,ench:""});
  assert.equal(ejecutar(`validateRun({...emptyRun(),board:[{...${variante},key:"historica",start:0}]})`),true);
 }
});
test("rareza de aparición no incluye cartas que solo alcanzan ese nivel al mejorar",()=>{
 const ejecutar=app("catalogo");
 const salida=ejecutar(`(()=>{
   cambiarFiltros({hero:'Dooley',shared:false,pool:'all'});
   return tierNames.map(tier=>{
     cambiarFiltros({tier});const results=matchingCards([]);
     return [tier,results.every(c=>c.base===tier),results.map(c=>c.en)];
   });
 })()`);
 for(const [tier,exactas] of salida)assert.ok(exactas,tier);
 const grupos=Object.fromEntries(salida.map(([tier,_,items])=>[tier,items]));
 assert.ok(grupos.Bronce.includes("Harmadillo"));assert.ok(!grupos.Plata.includes("Harmadillo"));
 assert.ok(grupos.Plata.includes("Duct Tape"));assert.ok(!grupos.Oro.includes("Duct Tape"));
 assert.ok(grupos.Oro.includes("Railgun"));
});
test("un filtro de aparición no cambia una variante y Dooley se registra y recupera en Partida",()=>{
 const ejecutar=app("mesa");
 const salida=ejecutar(`(()=>{
   const c=byEnglish.get('Harmadillo'); cambiarFiltros({tier:'Oro'});
   const base=sistema.resolverVariante({origen:{id:c.id}}).variante.tier;
   const h=editarPartida('dato',{campo:'hero',valor:'Dooley'},false);
   const a=editarPartida('añadir',{id:c.id,zona:'board'},false);
   const r=editarPartida('subir',{zone:'board',key:a.adquirida.key},false);
   return [base,Boolean(h),Boolean(r),run.hero,run.board[0].tier,validateRun(run),cards.get(c.id).base];
 })()`);
 assert.deepEqual(Array.from(salida),["Bronce",true,true,"Dooley","Plata",true,"Bronce"]);
});
test("las cifras de Dooley heredan atributos, expresan su unidad y redondean los modificadores indicados",()=>{
 const ejecutar=app();const salida=ejecutar(`(()=>{
   const detector=byEnglish.get('Weakpoint Detector'),blindado=byEnglish.get('Armored Core'),rex=byEnglish.get('Rex Spex'),tape=byEnglish.get('Duct Tape'),tesla=byEnglish.get('Tesla Coil'),linea=byEnglish.get('Assembly Line');
   return [detector.tiers.Bronce.efectos[0][1],Object.values(detector.ench.Toxic).flat(),blindado.tiers.Plata.efectos[1][1],rex.tiers.Oro.efectos.at(-1)[1],tape.tiers.Diamante.segundos,tesla.tiers.Bronce.efectos.at(-1)[1],linea.ench.Icy.Plata[0]];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(salida)),["Tus ítems ganan 8 de daño",["Tus ítems ganan 2 de veneno","Tus ítems ganan 3 de veneno","Tus ítems ganan 5 de veneno","Tus ítems ganan 6 de veneno"],"Esto y los ítems de Escudo a la derecha ganan 15 de escudo","Cuando usas otro Amigo, Dinosaurio o Reliquia, esto gana 100 de daño.",6,"Cuando usas un Tech adyacente → carga esto 2 segundos","Al inicio de cada día → un ítem gana permanentemente 0,1 s de duración de Congelación"]);
});
test("el HTML autónomo arranca sus cinco vistas con imágenes incrustadas",()=>{
 assert.ok(fs.existsSync(path.join(raiz,"Banco-The-Bazaar.html")),"Genera antes el HTML autónomo: python tools/preparar_web.py --portatil Banco-The-Bazaar.html");
 for(const [view,label] of vistasWeb){
  const ejecutar=app(view,{},"portatil");
  assert.ok(ejecutar(`document.getElementById('${view}').innerHTML`).includes(label),view);
 }
});
function separarDatosEnsamblados(script){
 const prefijo="module.exports = ",inicio=script.indexOf(prefijo),fin=script.indexOf(";\n",inicio);
 assert.ok(inicio>=0&&fin>inicio,"Falta el lote de datos ensamblado");
 return {datos:JSON.parse(script.slice(inicio+prefijo.length,fin)),logica:script.slice(0,inicio)+script.slice(fin)};
}
test("el HTML autónomo contiene los datos, lógica y estilos de esta candidata, no otra versión",()=>{
 const html=leerTexto("Banco-The-Bazaar.html"),web=leerTexto("index.html");
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)],estilos=[...html.matchAll(/<style>([\s\S]*?)<\/style>/g)];
 assert.equal(scripts.length,1);assert.equal(estilos.length,hojas.length);
 const contenido=texto=>texto.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>|<link rel="stylesheet"[^>]*>/g,"").replace(/\s+</g,"<").trim();
 assert.equal(huella(contenido(html)),huella(contenido(web)),"HTML base distinto");
 const portatil=separarDatosEnsamblados(scripts[0][1]),normal=separarDatosEnsamblados(leerTexto("app/aplicacion.js"));
 assert.equal(huella(portatil.logica),huella(normal.logica.replaceAll("</script","<\\/script")),"Lógica JS distinta");
 assert.deepEqual([portatil.datos.version,portatil.datos.fecha,portatil.datos.cartas.length],[normal.datos.version,normal.datos.fecha,normal.datos.cartas.length]);
 for(const [i,{img,...ficha}] of portatil.datos.cartas.entries()){
  const {img:referencia,...original}=normal.datos.cartas[i];assert.deepEqual(ficha,original);
  const marca="data:image/webp;base64,";assert.ok(img.startsWith(marca),ficha.id);
  const bytes=Buffer.from(img.slice(marca.length),"base64");assert.equal(bytes.subarray(0,4).toString(),"RIFF",referencia);assert.equal(bytes.subarray(8,12).toString(),"WEBP",referencia);
 }
 for(const [i,hoja] of hojas.entries()){
  const esperado=leerTexto(hoja).replace(/url\((interfaz\/[a-z0-9-]+\.webp)\)/g,(_,recurso)=>`url(data:image/webp;base64,${leerBytes("app/"+recurso).toString("base64")})`);
  assert.equal(huella(estilos[i][1]),huella(esperado),hoja);
  assert.doesNotMatch(estilos[i][1],/url\((?!data:)/);
 }
});
test("ordenar por tamaño conserva el orden alfabético de cartas del mismo tamaño",()=>{
 const ejecutar=app();const r=ejecutar(`(()=>{
  consulta.actualizar({cambios:{sort:'size'}});
  const items=['Hang Glider','Headset','Freefall Simulator','Clockwork Disc'].map(n=>byEnglish.get(n));
  return consulta.ordenar({items,q:[],usage:new Map()}).map(c=>c.en);
 })()`);
 assert.deepEqual(Array.from(r),["Headset","Clockwork Disc","Freefall Simulator","Hang Glider"]);
});
test("la lectura de uso adyacente no incluye armas alejadas ni cartas pasivas",()=>{
 const ejecutar=app();const r=ejecutar(`(()=>{
  const carta=(id,tags,efectos)=>({id,size:1,tags,tiers:{Bronce:{efectos,segundos:1}},ench:{}});
  const arma=id=>carta(id,['Weapon'],[['Active','Hace 1 de daño']]);
  const lector=crearLectura({fichas:[arma('izquierda'),arma('lejos'),carta('centro',[],[['Passive','Cuando usas un arma adyacente, gana 1 de daño']]),carta('pasiva',['Weapon'],[['Passive','Gana 1 de daño']])]});
  const instancia=(key,start)=>({key,id:key,tier:'Bronce',ench:'',start});
  const board=[instancia('izquierda',0),instancia('centro',1),instancia('pasiva',2),instancia('lejos',4)];
  return lector.boardRelations({board,skills:[],hero:'Stelle',sockets:{}}).filter(r=>r.kind==='use').flatMap(r=>r.from.map(o=>o.key));
 })()`);
 assert.deepEqual(Array.from(r),["izquierda"]);
});
test("la temperatura recorre sus cuatro estados y no admite huecos fuera de la mesa",()=>{
 const ejecutar=app();const r=ejecutar(`(()=>{
  sistema.editar({accion:'dato',datos:{campo:'hero',valor:'Jules'}});const estados=[];
  for(let i=0;i<4;i++){const res=sistema.editar({accion:'temperatura',datos:{posicion:0}});estados.push(res.ok?res.mesa.sockets[0]??'':res.codigo);}
  const invalida=sistema.editar({accion:'temperatura',datos:{posicion:4}});
  return [estados,invalida.codigo,Object.keys(sistema.consultar().sockets)];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),[["frío","calor","?",""],"temperatura_invalida",[]]);
});
test("una acción de partida desconocida se rechaza sin modificar el estado",()=>{
 const ejecutar=app();const r=ejecutar(`(()=>{const antes=JSON.stringify(sistema.consultar()),res=sistema.editar({accion:'sin_accion',datos:{}});return [res.ok,res.codigo,JSON.stringify(sistema.consultar())===antes];})()`);
 assert.deepEqual(Array.from(r),[false,"accion_desconocida",true]);
});

test("cambiar la rareza de una oferta invalida la propuesta anterior",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});const propuesta=routePending;changeOffer({accion:'editar',key:routeOffers[0].key,tier:'Plata'});const r=sistema.aceptar({propuesta,modo:'arrange'});return [r.ok,r.codigo,run.board.length,routeOffers[0].tier];})()`);
 assert.deepEqual(Array.from(r),[false,'oferta_caducada',0,'Plata']);
});
test("un fallo de guardado al sustituir la partida no pierde la mesa activa",()=>{
 const run=app("rutas");
 const r=run(`(()=>{editarPartida('añadir',{id:routeCard('disc').id,zona:'board'},false);const before=JSON.stringify(partida.consultar()),real=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k.endsWith('mesa'))throw Error('quota');real(k,v)};const x=sistema.cargar({instantanea:emptyRun()});return [x.ok,x.codigo,JSON.stringify(partida.consultar())===before,archivo.consultar().length];})()`);
 assert.deepEqual(Array.from(r),[false,'guardado_fallido',true,1]);
});

test("una alternativa poseída cubre temporalmente un objetivo y se coloca solo al previsualizar",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};const alt=piece(routeCard('orni'));p.stash.push(alt);p.board.push({...piece(routeCard('disc')),start:0},{...piece(routeCard('gyro')),start:3});
 const plan=routePlan(p).plan,match=routeMatches(p,plan).find(t=>t.key==='sim'),next=sistema.previsualizar({mesa:p}).next;
 return [!!match.owned,match.alternative?.o.key===alt.key,match.alternative?.zone,routePurchaseList(p,plan).some(t=>t.key==='sim'),next.board.some(o=>o.key===alt.key&&o.start===match.start),p.stash.some(o=>o.key===alt.key),validateRun(next)];})()`);
 assert.deepEqual(Array.from(r),[false,true,'stash',true,true,true,true]);
});
test("se reservan todas las coincidencias exactas antes de asignar alternativas",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),capacity:8,route:{id:routeGuide.id,branch:'auto'}};const butterfly=piece(routeCard('butterfly'));p.stash.push(butterfly);const m=routeMatches(p,routePlan(p).plan);return [m.find(t=>t.key==='butterfly').owned.o.key===butterfly.key,m.filter(t=>t.alternative?.o.key===butterfly.key).length];})()`);
 assert.deepEqual(Array.from(r),[true,0]);
});
test("una sola instancia compatible no cubre dos objetivos ausentes",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),capacity:6,route:{id:routeGuide.id,branch:'auto'}};p.stash.push(piece(routeCard('orni')));const m=routeMatches(p,routePlan(p).plan);return [m.filter(t=>t.alternative?.o.id===routeCard('orni').id).length,m.find(t=>t.key==='sim').alternative?.o.id===routeCard('orni').id];})()`);
 assert.deepEqual(Array.from(r),[1,true]);
});
test("el objetivo todavía pendiente con alternativa disponible deja prioridad a un hueco sin cubrir",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};p.board.push({...piece(routeCard('disc')),start:0});p.stash.push(piece(routeCard('orni')));return routePurchaseList(p,routePlan(p).plan).map(t=>t.key);})()`);
 assert.deepEqual(Array.from(r),['gyro','sim']);
});
test("la pantalla muestra alternativas poseídas y permite anotar una oferta compatible",()=>{
 const run=app();
 const html=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};p.stash.push(piece(routeCard('orni')));return routeGuideHtml(p);})()`);
 assert.match(html,/Alternativa en tu baúl/);
 assert.match(html,/data-route-offer-add="b5f82e87-ffb1-4cc6-a3b3-7193b5f8862a"/);
 assert.match(html,/0 de 3 piezas conseguidas/);
});

test("los sustitutos ofrecidos caben en el tramo y nunca pisan objetivos exactos",()=>{
 const run=app();
 assert.equal(run(`routeGuide.layouts.filter(l=>!l.experimental).every(plan=>{
  const p={...emptyRun(),capacity:plan.cap};
  for(const key of Object.keys(routeGuide.items)) p.stash.push(piece(routeCard(key)));
  const matches=routeMatches(p,plan);
  return matches.every(t=>t.alternatives.every(key=>routeCard(key).size<=t.size)&&!!t.owned&&!t.alternative);
 })`),true);
});
test("en la tienda una alternativa repetida no tiene prioridad sobre un objetivo pendiente",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};p.board.push({...piece(routeCard('disc')),start:0});p.stash.push(piece(routeCard('orni'),'Bronce'));const plan=routePlan(p).plan;
 return rankedRouteOffers(p,plan,[{id:routeCard('orni').id,tier:'Bronce'},{id:routeCard('gyro').id,tier:routeCard('gyro').base}]).map(x=>x.label);})()`);
 assert.deepEqual(Array.from(r),["Objetivo pendiente","Ya tienes un sustituto"]);
});
test("una alternativa nueva de menor rareza no desplaza la mejor copia",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),route:{id:routeGuide.id,branch:'auto'}};const best=piece(routeCard('orni'),'Plata');p.stash.push(best);const preview=projectRoutePurchase(p,{id:routeCard('orni').id,tier:'Bronce',ench:''});return [preview.ok,preview.next.board.some(o=>o.key===best.key),preview.next.stash.some(o=>o.key===preview.acquired.key),validateRun(preview.next)];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true]);
});
test("la tienda distingue los objetivos y sus alternativas y no modifica la partida",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const html=routeOfferResults(run).html,before=JSON.stringify(run);routeClick({routeOfferAdd:routeCard('orni').id});return [html.includes('Alternativa a'),html.includes(routeCard('orni').id),routeOffers.length,JSON.stringify(run)===before];})()`);
 assert.deepEqual(Array.from(r),[true,true,1,true]);
});
test("la capacidad máxima de ofertas tiene un único dueño y no permite desbordamiento",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});for(let i=0;i<ruta.limiteOfertas+1;i++)routeClick({routeOfferAdd:routeCard('disc').id});const rejected=ruta.oferta({accion:'añadir',id:routeCard('disc').id});return [routeOffers.length===ruta.limiteOfertas,!rejected.ok,routeOfferResults(run).html.includes('disabled')];})()`);
 assert.deepEqual(Array.from(r),[true,true,true]);
});


test("registrar una habilidad recomendada usa ficha y Partida sin anticipar inventario",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const id=routeGuide.skills[0].id;const html=routeSkillsHtml(run,routePlan(run).branch);routeClick({routeSkill:id});const before=run.skills.length;const confirmation=detailActions(cards.get(id));addCard('skills');return [html.includes('data-route-skill'),before,confirmation.includes('data-add="skills"'),run.skills.length,run.skills[0].id===id,routeSkillsHtml(run,routePlan(run).branch).includes('Adquirida')];})()`);
 assert.deepEqual(Array.from(r),[true,0,true,1,true,true]);
});
test("una guía no seguida no permite registrar habilidades desde su recomendación",()=>{
 const run=app("rutas");
 const r=run(`(()=>{const html=routeSkillsHtml(run,routePlan(run).branch);routeClick({routeSkill:routeGuide.skills[0].id});return [html.includes('data-route-skill'),run.skills.length,!!detail];})()`);
 assert.deepEqual(Array.from(r),[false,0,false]);
});

test("Partida distingue entradas, salidas y movimientos por clave, con ocupación",()=>{
 const run=app();
 const r=run(`(()=>{const p=emptyRun(),disc={...piece(routeCard('disc')),start:0},gyro={...piece(routeCard('gyro')),start:1},sim=piece(routeCard('sim'));p.board=[disc,gyro];p.stash=[sim];
 const q={...p,board:[{...disc,start:2},{...sim,start:0}],stash:[{key:gyro.key,id:gyro.id,tier:gyro.tier,ench:gyro.ench}]};
 const d=routeChanges(p,q);return [d.toBoard.map(o=>o.key)[0]===sim.key,d.toStash.map(o=>o.key)[0]===gyro.key,d.moved[0].piece.key===disc.key,d.moved[0].from,d.moved[0].to,d.occupiedBefore,d.occupiedAfter,d.changed];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,0,2,2,3,true]);
});
test("cambiar solo el orden del array no constituye una reorganización",()=>{
 const run=app();
 const r=run(`(()=>{const p=emptyRun();p.board=[{...piece(routeCard('disc')),start:0},{...piece(routeCard('gyro')),start:2}];const d=routeChanges(p,{...p,board:[...p.board].reverse()});return [d.changed,d.moved.length,d.toBoard.length,d.toStash.length];})()`);
 assert.deepEqual(Array.from(r),[false,0,0,0]);
});
test("previsualizar solo al baúl no mueve la mesa y confirma únicamente la compra",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('gyro').id,zona:'board',posicion:0},false);const board=JSON.stringify(run.board);
 routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});routeClick({routePreviewMode:'stash'});
 const html=routePreviewHtml(run),same=JSON.stringify(run.board)===board;
 routeClick({routeConfirm:'stash'});return [html.includes('Mesa actual'),html.includes('Mesa si confirmas'),html.includes('Sin cambios de posición'),html.includes('Ya lo compré · solo al baúl'),same,JSON.stringify(run.board)===board,run.stash.some(o=>o.id===routeCard('disc').id)];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true,true,true,true]);
});
test("la previsualización de colocar describe las posiciones que van a cambiar y no escribe",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('gyro').id,zona:'board',posicion:0},false);const before=JSON.stringify(run);
 routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});const html=routePreviewHtml(run);return [html.includes('Cambian de posición'),html.includes('Hueco 1 → 4'),html.includes('Objetivos en mesa'),html.includes('Ya lo compré · registrar y colocar'),before===JSON.stringify(run)];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true,true]);
});
test("una reorganización sin diferencias no escribe ni ofrece confirmar",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('disc').id,zona:'board',posicion:0},false);routeClick({routeAction:'organize'});const html=routePreviewHtml(run);const r=sistema.aceptar({propuesta:routePending,modo:'arrange'});return [html.includes('La mesa ya está organizada'),!html.includes('data-route-confirm'),!r.ok,r.codigo];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,'sin_cambios']);
});

test("el progreso de mesa cuenta una pieza colocada aunque haya una copia mejor en el baúl",()=>{
 const run=app();
 const r=run(`(()=>{const p=emptyRun();p.board.push({...piece(routeCard('disc'),'Bronce'),start:0});p.stash.push(piece(routeCard('disc'),'Oro'));const m=routePreviewProgress(p,routePlan(p).plan);return [m.exact,m.alternatives,m.total];})()`);
 assert.deepEqual(Array.from(r),[1,0,3]);
});
test("la previsualización avisa cuando la compra abre una etapa automática distinta",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('dato',{campo:'capacity',valor:8},false);editarPartida('añadir',{id:routeCard('pill').id,zona:'stash'},false);routeClick({routeOfferAdd:routeCard('anem').id});routeClick({routePreview:routeOffers[0].key});const html=routePreviewHtml(run);return [routePlan(run).plan.id,routePending.plan.id,html.includes('Nueva etapa si confirmas'),html.includes('Motor de escudo'),run.stash.length];})()`);
 assert.deepEqual(Array.from(r),['8-base','8-pill',true,true,1]);
});
test("una compra de futuro muestra solo la opción de baúl sin cambiar la mesa",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('dato',{campo:'capacity',valor:6},false);routeClick({routeOfferAdd:routeCard('dagger').id});routeClick({routePreview:routeOffers[0].key});const html=routePreviewHtml(run);return [html.includes('Compra al baúl'),html.includes('data-route-confirm="stash"'),!html.includes('data-route-preview-mode'),!html.includes('data-route-confirm="arrange"')];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true]);
});
test("si la compra queda en el baúl pero hay movimientos, se distingue de guardar sin reorganizar",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('orni').id,tier:'Plata',zona:'stash'},false);routeClick({routeOfferAdd:routeCard('orni').id});routeClick({routePreview:routeOffers[0].key});const a=routePreviewHtml(run);routeClick({routePreviewMode:'stash'});const b=routePreviewHtml(run);return [a.includes('Ya lo compré · al baúl y reorganizar'),a.includes('data-route-preview-mode="stash"'),b.includes('Ya lo compré · solo al baúl'),b.includes('Sin entradas'),run.stash.length];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true,1]);
});

test("cancelar la comparación conserva la oferta, la mesa y el guardado",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const before=JSON.stringify(run),stored=localStorage.getItem('banco-the-bazaar-v1-mesa');routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key});routeClick({routePreviewMode:'stash'});routeClick({routeAction:'cancelPreview'});return [routePending===null,routeOffers.length,JSON.stringify(run)===before,localStorage.getItem('banco-the-bazaar-v1-mesa')===stored];})()`);
 assert.deepEqual(Array.from(r),[true,1,true,true]);
});
test("una propuesta de reordenación inválida devuelve un error antes de comparar",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const base=JSON.stringify(run);const result=sistema.aceptar({propuesta:{base,next:{name:"incompleta"}},modo:'arrange'});return [result.ok,result.codigo,JSON.stringify(run)===base];})()`);
 assert.deepEqual(Array.from(r),[false,'partida_invalida',true]);
});

test("registrar desde la ruta abre una ficha real sin cambiar inventario ni ofertas",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});cambiarFiltros({tier:'Oro'});const id=routeCard('disc').id,before=JSON.stringify(run);routeClick({routeRegister:id});const provisional=[detail?.tier,JSON.stringify(run)===before,routeOffers.length];cambiarFicha({tier:'Plata'});addCard('board');return [...provisional,run.board.length,run.board[0].tier,routeOffers.length,location.hash];})()`);
 assert.deepEqual(Array.from(r),['Bronce',true,0,1,'Plata',0,'#rutas']);
});
test("la ruta muestra el baúl completo y permite mover una pieza sin navegación",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const c=byEnglish.get('Refrigerator');const added=editarPartida('añadir',{id:c.id,zona:'stash'},false);const key=added.adquirida.key;const html=routeGuideHtml(run);selectMesaPiece('stash',key);movePiece(selected,'board');return [html.includes(c.es),html.includes('Baúl real'),run.board.some(o=>o.key===key),run.stash.length,location.hash,$('#rutas').innerHTML.includes(c.es)];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,0,'#rutas',true]);
});
test("la consulta rápida acepta ambos idiomas y no cambia los filtros principales",()=>{
 const run=app();
 const r=run(`(()=>{cambiarFiltros({hero:'Jules',tier:'Oro',q:'arroz'});const before=JSON.stringify(filters);const a=consulta.buscarNombre({texto:'Simulador de caida',tipo:'Objeto',maximo:12}),b=consulta.buscarNombre({texto:'Freefall Simulator',tipo:'Objeto',maximo:12});return [a[0].id===routeCard('sim').id,b[0].id===routeCard('sim').id,JSON.stringify(consulta.consultar())===before];})()`);
 assert.deepEqual(Array.from(r),[true,true,true]);
});
test("la ruta permite avanzar los contadores por separado y respeta el máximo",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const b=run.capacity;routeClick({routeIncrement:'day'});routeClick({routeIncrement:'level'});routeClick({routeIncrement:'capacity'});const progress=[run.day,run.level,run.capacity===b+1,routePlan(run).plan.cap];editarPartida('dato',{campo:'capacity',valor:10},false);routeClick({routeIncrement:'capacity'});return [...progress,run.capacity,run.board.length];})()`);
 assert.deepEqual(Array.from(r),[2,2,true,5,10,0]);
});
test("una guía no seguida no permite registrar objetos ni avanzar contadores",()=>{
 const run=app("rutas");
 const r=run(`(()=>{const html=routeGuideHtml(run);routeClick({routeRegister:routeCard('disc').id});routeClick({routeIncrement:'day'});return [html.includes('data-route-inventory-search'),!!detail,run.day,run.board.length];})()`);
 assert.deepEqual(Array.from(r),[false,false,1,0]);
});

test("subir rareza y mover en ruta conserva identidad y encantamiento",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const x=editarPartida('añadir',{id:routeCard('disc').id,tier:'Bronce',ench:'Shiny',zona:'board',posicion:0},false);selectMesaPiece('board',x.adquirida.key);upgradeSelected();const html=$('#rutas').innerHTML;movePiece(selected,'stash');const o=run.stash[0];return [html.includes('Subir a Oro'),o.key===x.adquirida.key,o.tier,o.ench,run.board.length,location.hash];})()`);
 assert.deepEqual(Array.from(r),[true,true,'Plata','Shiny',0,'#rutas']);
});
test("el buscador de inventario y el de ofertas mantienen propósitos separados",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});routeSearch({id:'route-register-search',value:'Freefall Simulator'});routeSearch({id:'route-search',value:'Clockwork Disc'});return [routeRegisterResults().includes('data-route-register'),routeRegisterResults().includes(routeCard('sim').id),!routeRegisterResults().includes('data-route-offer-add'),routeOfferResults(run).html.includes(routeCard('disc').id),routeOffers.length,run.board.length];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true,0,0]);
});
test("no se inventa un día o nivel desconocido al pulsar avanzar",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('dato',{campo:'day',valor:null},false);routeClick({routeIncrement:'day'});return [run.day,routeCounter(run,'day','Día').includes('disabled'),run.level];})()`);
 assert.deepEqual(Array.from(r),[null,true,1]);
});
test("cancelar la eliminación de una instancia en ruta conserva inventario",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const x=editarPartida('añadir',{id:routeCard('disc').id,zona:'stash'},false);selectMesaPiece('stash',x.adquirida.key);window.confirm=()=>false;actions.removePiece();return [run.stash.length,run.stash[0].key===x.adquirida.key,$('#rutas').innerHTML.includes('Baúl real')];})()`);
 assert.deepEqual(Array.from(r),[1,true,true]);
});
test("el salto de hueco conserva posición e invalida una propuesta de compra antigua",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});const x=editarPartida('añadir',{id:routeCard('disc').id,zona:'board',posicion:2},false);routeClick({routeOfferAdd:routeCard('sim').id});routeClick({routePreview:routeOffers[0].key});const proposal=routePending;routeClick({routeIncrement:'capacity'});const error=sistema.aceptar({propuesta:proposal,modo:'arrange'});return [run.capacity,run.board[0].start,run.board[0].key===x.adquirida.key,routePending===null,error.codigo,routeOffers.length];})()`);
 assert.deepEqual(Array.from(r),[5,2,true,true,'propuesta_caducada',1]);
});

test("el grafo incluye cada instancia de mesa y habilidad y excluye el baúl",()=>{
 const run=app();
 const r=run(`(()=>{const p=preset(originals[0]);p.stash.push(piece(routeCard('disc')));const g=graphData(p);return [g.nodes.length,p.board.length+p.skills.length,new Set(g.nodes.map(n=>n.key)).size,g.nodes.some(n=>n.key===p.stash[0].key),g.edges.every(e=>g.nodes.some(n=>n.key===e.from)&&g.nodes.some(n=>n.key===e.to)),g.edges.length===g.relations.reduce((n,r)=>n+r.from.length*r.to.length,0)];})()`);
 assert.deepEqual(Array.from(r),[10,10,10,false,true,true]);
});
test("el mapa contiene cada instancia y conserva el detalle textual de todas las relaciones",()=>{
 const run=app();
 const html=run(`readingPanel(preset(originals[1]),false)`);
 assert.match(html,/Conexiones por pieza/);
 assert.match(html,/class="synergy-graph/);
 assert.match(html,/data-graph-connections/);
 assert.match(html,/Recibe de/);
 assert.match(html,/Afecta a/);
 assert.match(html,/Efectos propios/);
 assert.match(html,/Condicional/);
 assert.doesNotMatch(html,/class="graph-edge/);
 assert.match(html,/Corazón de Dragón/);
 assert.match(html,/data-card="[^"]+" data-piece="[^"]+" data-zone="board"/);
 assert.match(html,/Detalle de relaciones/);
});
test("despegues y aterrizajes propios disparan los efectos de escalado de la ruta",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),capacity:4};p.board=[{...piece(routeCard('disc')),start:0},{...piece(routeCard('gyro')),start:1},{...piece(routeCard('plane')),start:2},{...piece(routeCard('glue')),start:3}];const r=boardRelations(p),contains=(a,b)=>r.some(e=>e.from.some(o=>o.id===routeCard(a).id)&&e.to.some(o=>o.id===routeCard(b).id));return [contains('disc','gyro'),contains('disc','glue'),contains('plane','glue')];})()`);
 assert.deepEqual(Array.from(r),[true,true,true]);
});
test("Corazón de Dragón tiene conexiones de quemadura con el motor y el dron",()=>{
 const run=app();
 const r=run(`(()=>{const p=preset(originals[1]),relations=boardRelations(p),name=o=>cards.get(o.id).en;return [relations.some(e=>e.kind==='burn'&&e.from.some(o=>name(o)==='Dragon Heart')&&e.to.some(o=>name(o)==='Flame Jet Drone')),relations.some(e=>e.kind==='charge'&&e.to.some(o=>name(o)==='Dragon Heart')&&e.from.some(o=>name(o)==='Balloon Engine')),relations.some(e=>e.kind==='haste'&&e.from.some(o=>name(o)==='Anemometer')&&e.to.some(o=>name(o)==='Flame Jet Drone'))];})()`);
 assert.deepEqual(Array.from(r),[true,true,true]);
});

test("el grafo considera quemadura de encantamiento y la relación propia de veneno",()=>{
 const run=app();
 const r=run(`(()=>{const p=preset(originals[1]),g=graphData(p),drone=p.board.find(o=>cards.get(o.id).en==='Flame Jet Drone');return [g.edges.some(e=>e.from===drone.key&&e.to===drone.key&&e.kind==='poison'&&e.conditional),g.edges.filter(e=>e.kind==='burn').length>0,activationGroups(p).groups.some(x=>x.pieces.some(o=>o.key===drone.key))];})()`);
 assert.deepEqual(Array.from(r),[true,true,true]);
});
test("una habilidad sola aparece en el grafo aunque no haya objetos o aristas",()=>{
 const run=app();
 const r=run(`(()=>{const p=emptyRun(),c=cards.get(routeGuide.skills[0].id);p.skills.push(piece(c));const g=graphData(p),h=readingPanel(p,false);return [g.nodes.length,g.edges.length,h.includes(c.es),h.includes('Sin conexiones')];})()`);
 assert.deepEqual(Array.from(r),[1,0,true,true]);
});
test("la estimación de Mak aplica adyacencia, multilanzamiento y usos de Poción con munición",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const item=(name,tier,start)=>({...piece(byEnglish.get(name),tier),tier,start});
  const board=[item("Philosopher's Stone","Plata",0),item("Sword Cane","Plata",1),
   item("Emerald","Bronce",3),item("Shrinking Potion","Plata",4),item("Aludel","Plata",5),item("Show Globe","Bronce",8)];
  const skills=["Gunner","Final Flame"].map((name,i)=>({...piece(byEnglish.get(name)),tier:i?"Bronce":"Plata"}));
  const table={...emptyRun(),hero:"Mak",capacity:10,board,skills};
  const source={zone:"board",key:board[3].key};
  const preview=tryBoardMove(table,source,3);
  const links=graphData(table).edges;
  const uses=(key)=>estimateCombat(table,15).pieces.find(o=>o.piece.key===key).cycles;
  return {first:estimateCombat(table,15).totals,long:estimateCombat(table,30).totals,
   preview:estimateCombat(preview.after,15).totals,still:table.board[3].start,
   potion:uses(source.key),growth:links.some(e=>e.from===source.key&&e.to===board[5].key&&e.kind==="growth")};
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(resultado)),{
  first:{dano:120,veneno:66,quemadura:14},long:{dano:280,veneno:158,quemadura:38},
  preview:{dano:120,veneno:28,quemadura:14},still:4,potion:2,growth:true,
 });
});
test("Dooley conecta los vecinos del Metrónomo y usa la Reliquia que añade el Núcleo",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const item=(name,tier,start,key)=>({...piece(byEnglish.get(name)),tier,start,key});
  const board=[item("Metronome","Oro",1,"ritmo"),item("Primal Core","Diamante",2,"nucleo"),
   item("Covetous Raven","Diamante",4,"cuervo"),item("Dinosawer","Oro",0,"sierra")];
  const table={...emptyRun(),hero:"Dooley",capacity:10,board};
  const pairs=p=>graphData(p).edges.map(e=>[e.from,e.to,e.kind].join(" "));
  const installed=pairs(table);
  const relocated=pairs({...table,board:board.map(o=>o.key==="ritmo"?{...o,start:7}:o)});
  return ["sierra nucleo haste","nucleo cuervo type","cuervo nucleo charge"].map(edge=>[installed.includes(edge),relocated.includes(edge)]);
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(resultado)),[[true,false],[true,true],[true,true]]);
});
test("los indicadores de Dooley reflejan encantamientos, tipos adyacentes y prisa",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const item=(name,tier,start,key,ench="")=>({...piece(byEnglish.get(name),tier,ench),start,key});
  const board=[item("Dinosawer","Oro",0,"arma"),item("Metronome","Oro",1,"ritmo"),
   item("Primal Core","Diamante",2,"nucleo","Shielded"),item("Covetous Raven","Diamante",4,"cuervo","Restorative"),
   item("Cog","Plata",6,"engranaje"),item("Dino Disguise","Diamante",7,"disfraz"),item("GPU","Diamante",9,"gpu")];
  const fuerza={...piece(byEnglish.get("Strength"),"Bronce"),key:"fuerza"};
  const mesa={...emptyRun(),hero:"Dooley",capacity:10,board,skills:[fuerza]};
  const chips=boardEffects(mesa),relocated=boardEffects({...mesa,board:board.filter(p=>p.key!=="nucleo")});
  const valor=(key,stat,lectura=chips)=>lectura.get(key).find(c=>c.stat===stat)?.value??null;
  return [valor("nucleo","escudo"),valor("cuervo","curacion"),valor("disfraz","multilanzamiento"),valor("gpu","prisa"),
   valor("gpu","prisa",relocated),valor("ritmo","prisa",relocated)];
 })()`);
 assert.deepEqual(Array.from(resultado),[105,405,7,4,null,null]);
});
test("Ojo Agudo y una mejora adyacente comparten las reglas de las líneas y el indicador de crítico",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const item=(name,key,start)=>({...piece(byEnglish.get(name),"Bronce"),key,start});
  const board=[item("Balloon Engine","motor",0),item("Flame Jet Drone","dron",2),item("Agility Boots","botas",3)];
  const ojo={...piece(byEnglish.get("Keen Eye"),"Bronce"),key:"ojo"};
  const mesa={...emptyRun(),hero:"Stelle",capacity:7,board,skills:[ojo]};
  const movida={...mesa,board:board.map(o=>o.key==="botas"?{...o,start:6}:o)};
  const valor=(p,key)=>boardEffects(p).get(key).find(c=>c.stat==="critico")?.value??null;
  const graph=graphData(mesa),otroGrafo=graphData(movida);
  const links=(g,key)=>g.edges.filter(e=>e.from===key).map(e=>e.to);
  return [valor(mesa,"motor"),boardEffects(mesa).get("motor").find(c=>c.stat==="quemadura"),
   valor(mesa,"dron"),valor(movida,"dron"),links(graph,"ojo"),links(graph,"botas"),links(otroGrafo,"botas"),
   valor({...mesa,skills:[{...ojo,tier:"Oro"}]},"dron"),
   boardLines(mesa,graph,"botas").svg.includes('marker-end'),
   boardLines(movida,otroGrafo,"botas").svg.match(/<path class="([^"]*)"/g),
   graph.edges.find(e=>e.from==="ojo").text.includes("Tus ítems"),
   graph.edges.find(e=>e.from==="botas").text.includes("adyacentes")];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(resultado)),[
  null,{stat:"quemadura",value:3,conditional:true},7,4,["dron"],["dron"],[],15,true,['<path class="board-line-conditional"'],true,true,
 ]);
});
test("los extremos filtran antes de elegir y las armas contadas explican el crítico superior a 100",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const item=(name,tier,key,start)=>({...piece(byEnglish.get(name),tier),key,start});
  const board=[item("Balloon Engine","Bronce","motor",0),item("Letter Opener","Oro","carta",2),
   item("Flame Jet Drone","Bronce","dron",3)];
  const skills=[item("Left Eye","Bronce","izquierda"),item("Arms Race","Bronce","carrera")];
  const mesa={...emptyRun(),hero:"Stelle",capacity:7,board,skills};
  const letra=(p)=>boardEffects(p).get("carta").find(c=>c.stat==="critico")?.value;
  const movida={...mesa,board:board.map(o=>o.key==="carta"?{...o,start:5}:o)};
  const edges=graphData(mesa).edges;
  return [letra(mesa),letra(movida),edges.filter(e=>e.from==="izquierda").map(e=>e.to),
   edges.filter(e=>e.to==="carrera").map(e=>[e.from,e.label])];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(resultado)),[160,152,["carta"],[["carta","Cuenta para el crítico"]]]);
});
test("un ítem Tech activa el indicador de carga de la Placa Base",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const placa={...piece(byEnglish.get("Motherboard"),"Plata"),start:0,key:"placa"};
  const chips=name=>{
   const otro={...piece(byEnglish.get(name)),start:2,key:"otro"};
   const p={...emptyRun(),hero:"Dooley",capacity:10,board:[placa,otro]};
   return boardEffects(p).get("placa").filter(chip=>chip.stat==="carga");
  };
  return [chips("Battery"),chips("Emerald")];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(resultado)),[[{stat:"carga",value:1,conditional:true}],[]]);
});
test("el multilanzamiento directo de Reluciente llega al desglose de estimación",()=>{
 const ejecutar=app("mesa");
 const resultado=ejecutar(`(()=>{
  const base={...piece(byEnglish.get("Hemlock")),start:0,tier:"Bronce"};
  const estimate=ench=>estimateCombat({...emptyRun(),hero:"Mak",board:[{...base,ench}]},15);
  return [estimate("").totals.veneno,estimate("Shiny").totals.veneno,estimate("Shiny").pieces[0].multi];
 })()`);
 assert.deepEqual(Array.from(resultado),[6,12,2]);
});
test("la lectura se recalcula al mover una instancia y muestra el mismo identificador",()=>{
 const run=app();
 const r=run(`(()=>{const p={...emptyRun(),capacity:5};const sim={...piece(routeCard('sim')),start:0},disc={...piece(routeCard('disc')),start:2};p.board=[sim,disc];const a=graphData(p);const q={...p,board:[sim,{...disc,start:4}]};const b=graphData(q);return [a.edges.some(e=>e.from===sim.key&&e.to===disc.key&&e.kind==='flight'),b.edges.some(e=>e.from===sim.key&&e.to===disc.key&&e.kind==='flight'),a.nodes.map(n=>n.key).join()===b.nodes.map(n=>n.key).join()];})()`);
 assert.deepEqual(Array.from(r),[true,false,true]);
});
test("la ruta activa y la ficha de build incluyen el grafo con las cartas reales",()=>{
 const run=app("rutas");
 const r=run(`(()=>{routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('disc').id,zona:'board'},false);rutasView();const route=$('#rutas').innerHTML;previewId=originals[1].id;buildsView();const build=$('#builds').innerHTML;return [route.includes('synergy-graph'),route.includes('data-graph-node'),route.includes('data-route-scroll="graph"'),build.includes('synergy-graph'),build.includes('Corazón de Dragón')];})()`);
 assert.deepEqual(Array.from(r),[true,true,true,true,true]);
});
test("los marcos mantienen su relación de aspecto y los objetos llenan la abertura",()=>{
 const css=fs.readFileSync(path.join(__dirname,"..","app","juego.css"),"utf8"),routes=fs.readFileSync(path.join(__dirname,"..","app","rutas.css"),"utf8");
 assert.match(css,/\.size-1\s*\{--ratio:\.5/);assert.match(css,/\.size-2\s*\{--ratio:1;/);assert.match(css,/\.size-3\s*\{--ratio:1\.5/);
 assert.match(css,/\.board-card \.native-art\{width:100%;height:auto\}/);
 assert.match(css,/\.native-art > img\s*\{[^}]*object-fit:fill/);
 assert.match(css,/\.native-art\.size-0 > img\s*\{[^}]*object-fit:contain/);
 assert.doesNotMatch(routes,/\.card-thumb img\s*\{/);
 assert.match(css,/\.board-word\{position:static/);
 assert.match(routes,/\.route-tile \.native-art\{width:100%;height:auto\}/);
 assert.match(routes,/\.route-tile-label\{position:static/);
});

test("una build guardada abre el grafo de su propia instantánea, no el inventario actual",()=>{
 const run=app("mesa");
 const r=run(`(()=>{const o=editarPartida('añadir',{id:routeCard('disc').id,zona:'board'},false);sistema.guardarBuild();refrescarDatos();editarPartida('quitar',{zone:'board',key:o.adquirida.key},false);previewId=saved[0].key;buildsView();return [run.board.length,previewRun.board.length,$('#builds').innerHTML.includes('data-graph-node="'+o.adquirida.key+'"'),$('#builds').innerHTML.includes('data-card="'+o.adquirida.id+'" data-piece="'+o.adquirida.key+'"')];})()`);
 assert.deepEqual(Array.from(r),[0,1,true,true]);
});
test("consultar una recomendación de ruta conserva la variante y no ofrece añadir a la partida",()=>{
 const run=app("rutas");
 const r=run(`(()=>{const c=routeCard('disc'),before=JSON.stringify(run);openCard(c.id,null,{tier:'Oro',ench:'Shiny'},true);return [detail.tier,detail.ench,detail.routeInspect,detailActions(c).includes('Cerrar ficha'),!detailActions(c).includes('data-add'),JSON.stringify(run)===before];})()`);
 assert.deepEqual(Array.from(r),['Oro','Shiny',true,true,true,true]);
});
test("la ficha de Conexiones de la mesa guarda cambios en la misma instancia",()=>{
 const ejecutar=app("mesa");
 const r=ejecutar(`(()=>{
  const c=routeCard('disc'),{adquirida}=editarPartida('añadir',{id:c.id,tier:'Oro',ench:'Shiny',zona:'board'},false);
  procesarClick(null,{card:c.id,piece:adquirida.key,zone:'board'});
  const html=$('#ficha-body').innerHTML;
  const apertura=[detail.tier,detail.ench,html.includes('Ya está en tu mesa.'),html.includes('Guardar cambios'),html.includes('data-add')];
  cambiarFicha({ench:''});procesarClick(null,{act:'applyPiece'});
  return [...apertura,run.board.length,run.board[0].key===adquirida.key,run.board[0].ench];
 })()`);
 assert.deepEqual(Array.from(r),["Oro","Shiny",true,true,false,1,true,""]);
});
test("la ficha de Conexiones de una build añade su variante a la mesa actual",()=>{
 const ejecutar=app("builds");
 const r=ejecutar(`(()=>{
  previewId=originals[1].id;buildsView();
  const o=previewRun.board.find(p=>cards.get(p.id).en==='Flame Jet Drone');
  procesarClick(null,{card:o.id,piece:o.key,zone:'board'});
  const html=$('#ficha-body').innerHTML;
  const apertura=[detail.tier===o.tier,detail.ench===o.ench,html.includes('Añadir a la mesa'),run.board.length];
  procesarClick(null,{add:'board'});
  const añadida=run.board[0];
  return [...apertura,run.board.length,añadida.id===o.id,añadida.tier===o.tier,añadida.ench===o.ench];
 })()`);
 assert.deepEqual(Array.from(r),[true,true,true,0,1,true,true,true]);
});
test("el selector de conexiones muestra solo el panel de la pieza elegida",()=>{
 const run=app();
 const r=run(`(()=>{const p=preset(originals[1]),keys=p.board.map(o=>o.key);
 const buttons=keys.map(key=>({dataset:{graphNode:key},getAttribute(name){return this[name];},setAttribute(name,value){this[name]=value;}}));
 const results={querySelectorAll(){return [];}};
 const root={querySelectorAll(){return buttons;},querySelector(){return results;}};
 buttons[1].closest=()=>root;
 focusGraph(buttons[1],p);
 return [buttons.map(b=>b['aria-pressed']),results.innerHTML.includes('data-graph-connections="'+keys[1]+'"'),
  (results.innerHTML.match(/data-graph-connections=/g)||[]).length];})()`);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),[["false","true","false","false","false"],true,1]);
});

test("el catálogo usa el número real de huecos para dimensionar cada ficha",()=>{
 const ejecutar=app();
 const r=ejecutar(`[1,2,3].map(n=>{const c=data.cartas.find(c=>c.size===n);return [catalogCard(c).includes('class="card size-'+n+'"'),nativeArt(c,c.base).includes('native-art size-'+n)]})`);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),[[true,true],[true,true],[true,true]]);
});
test("las piezas de conexiones identifican los huecos ocupados y conservan la miniatura",()=>{
 const ejecutar=app();
 const html=ejecutar(`(()=>{const p={...emptyRun(),capacity:6};p.board=[1,2,3].map((n,i)=>({...piece(data.cartas.find(c=>c.size===n)),start:[0,1,3][i]}));return synergyGraph(graphData(p));})()`);
 for(const label of ["Hueco 1","Huecos 2–3","Huecos 4–6","native-art size-3"])assert.ok(html.includes(label));
 assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
 assert.equal((html.match(/data-graph-connections=/g)||[]).length,1);
});
test("mesa, catálogo, baúl, ficha y grafo usan la unidad del juego; miniaturas preservan el tamaño",()=>{
 const css=fs.readFileSync(path.join(__dirname,"..","app","juego.css"),"utf8"),routes=fs.readFileSync(path.join(__dirname,"..","app","rutas.css"),"utf8");
 assert.match(css,/--game-slot:clamp\(74px,8vw,164px\)/);
 assert.match(css,/--game-card-height:calc\(2 \* var\(--game-slot\)\)/);
 assert.match(css,/width:calc\(var\(--game-slot\) \* var\(--card-span\)\)/);
 assert.match(css,/repeat\(var\(--cap\),var\(--game-slot\)\)/);
 assert.match(routes,/repeat\(var\(--cap\),var\(--game-slot\)\)/);
 assert.match(css,/\.card-thumb \.native-art\{width:calc\(var\(--game-thumb-slot\) \* var\(--card-span\)\)/);
 const ejecutar=app();
 const r=ejecutar(`(()=>{const c=routeCard('delta'),p=emptyRun();p.stash.push(piece(c));return [pieceStrip(p,'stash',false).includes('strip-card size-3'),thumbArt(c,c.base).includes('native-art size-3')];})()`);
 assert.deepEqual(Array.from(r),[true,true]);
});

// E-02: la persistencia se verifica con Map compartidos y originales sintéticos.
const claveMesa="banco-the-bazaar-v1-mesa",claveBuilds="banco-the-bazaar-v1-builds";
const agregarDisco="editarPartida('añadir',{id:routeCard('disc').id,zona:'board'},false)";
function mesaSintetica(){const r=app();return structuredClone(r(`(()=>{const p=emptyRun();p.board.push({...piece(routeCard('disc')),start:0});return p;})()`));}

test("E-02: una pestaña obsoleta no sobrescribe la mesa de otra y puede recargar",()=>{
 const almacen=new Map(),a=app("mesa",almacen),b=app("mesa",almacen);
 assert.equal(a(agregarDisco).ok,true);
 const original=almacen.get(claveMesa);
 const r=b(`sistema.editar({accion:'dato',datos:{campo:'name',valor:'Otra pestaña'}})`);
 assert.equal(r.codigo,"conflicto_guardado");assert.equal(almacen.get(claveMesa),original);
 b(`recargarDatos()`);assert.equal(b(`run.board.length`),1);assert.equal(b(`sistema.estadoGuardado().modo`),"listo");
 assert.equal(b(`sistema.editar({accion:'dato',datos:{campo:'name',valor:'Renombrada'}}).ok`),true);
 assert.equal(JSON.parse(almacen.get(claveMesa)).board.length,1);
});

test("E-02: el archivo concurrente no pierde builds",()=>{
 const almacen=new Map(),a=app("mesa",almacen),b=app("mesa",almacen);
 assert.equal(a(`sistema.guardarBuild().ok`),true);const original=almacen.get(claveBuilds);
 assert.equal(b(`sistema.guardarBuild().codigo`),"conflicto_guardado");assert.equal(almacen.get(claveBuilds),original);
 b(`recargarDatos()`);assert.equal(b(`sistema.guardarBuild().ok`),true);
 const builds=JSON.parse(almacen.get(claveBuilds));assert.equal(builds.length,2);assert.equal(builds[1].key,JSON.parse(original)[0].key);
});

test("E-02: un evento storage anticipa el aviso persistente sin escribir",()=>{
 const almacen=new Map(),a=app("mesa",almacen),b=app("mesa",almacen);
 a(agregarDisco);const original=almacen.get(claveMesa);
 b(`emitirEvento('storage',{key:'${claveMesa}'})`);
 assert.equal(b(`sistema.estadoGuardado().modo`),"conflicto");assert.equal(b(`$('#estado-guardado').hidden`),false);
 assert.match(b(`$('#estado-guardado').innerHTML`),/Otra pestaña/);assert.equal(almacen.get(claveMesa),original);
});

test("E-02: la confirmación de una propuesta no sobrescribe datos de otra pestaña",()=>{
 const almacen=new Map(),a=app("rutas",almacen);
 a(`routeClick({routeAction:'follow'})`);
 const b=app("rutas",almacen);
 b(`routeClick({routeOfferAdd:routeCard('disc').id});routeClick({routePreview:routeOffers[0].key})`);
 assert.ok(b(`routePending.ok`));assert.equal(a(`sistema.guardarBuild().ok`),true);
 const guardado=almacen.get(claveMesa);
 assert.equal(b(`sistema.aceptar({propuesta:routePending,modo:'arrange'}).codigo`),"conflicto_guardado");
 assert.equal(almacen.get(claveMesa),guardado);assert.equal(b(`run.board.length`),0);assert.equal(b(`ruta.consultarOfertas().length`),1);
});

test("E-02: el borrado en otra pestaña no resucita la mesa ni el archivo",()=>{
 const almacen=new Map(),a=app("mesa",almacen);a(agregarDisco);a(`sistema.guardarBuild()`);
 const b=app("mesa",almacen);assert.equal(a(`sistema.borrarTodo({confirmado:true}).ok`),true);
 assert.equal(b(`sistema.editar({accion:'dato',datos:{campo:'day',valor:2}}).codigo`),"conflicto_guardado");
 assert.equal(b(`sistema.guardarBuild().codigo`),"conflicto_guardado");assert.equal(almacen.has(claveMesa),false);assert.equal(almacen.has(claveBuilds),false);
 b(`recargarDatos()`);assert.equal(b(`run.board.length+saved.length`),0);
});

test("E-02: una pestaña desactualizada no puede borrar datos recién guardados",()=>{
 const almacen=new Map(),a=app("mesa",almacen),b=app("mesa",almacen);
 a(agregarDisco);a(`sistema.guardarBuild()`);const copia=new Map(almacen);
 assert.equal(b(`sistema.borrarTodo({confirmado:true}).codigo`),"conflicto_guardado");assert.deepEqual(almacen,copia);
});

test("E-02: el JSON ilegible se exporta sin alterar y solo se reemplaza con confirmación",()=>{
 const ilegible='{una partida rota',archivo=JSON.stringify([{key:'valida',run:mesaSintetica()}]);
 const almacen=new Map([[claveMesa,ilegible],[claveBuilds,archivo]]),r=app("mesa",almacen);
 assert.equal(r(`inicial.codigo`),"recuperacion_pendiente");assert.equal(r(`run.board.length`),0);assert.equal(r(`saved.length`),1);
 assert.match(r(`$('#estado-guardado').innerHTML`),/Descargar originales/);
 assert.equal(r(`sistema.editar({accion:'dato',datos:{campo:'name',valor:'No sobrescribir'}}).codigo`),"recuperacion_pendiente");assert.equal(r(`sistema.guardarBuild().codigo`),"recuperacion_pendiente");
 assert.equal(r(`sistema.exportarOriginales().documento.originales.mesa`),ilegible);assert.equal(r(`sistema.exportarTodo().documento.recuperacion.builds`),archivo);
 assert.equal(r(`sistema.recuperar({confirmado:false}).codigo`),"cancelado");assert.equal(almacen.get(claveMesa),ilegible);
 assert.equal(r(`sistema.recuperar({confirmado:true}).ok`),true);assert.equal(almacen.get(claveBuilds),archivo);assert.equal(JSON.parse(almacen.get(claveMesa)).board.length,0);
 assert.equal(r(`sistema.estadoGuardado().modo`),"listo");assert.equal(r(agregarDisco).ok,true);
});

test("E-02: el archivo mixto conserva originales y todas las copias compatibles al recuperar",()=>{
 const buena=mesaSintetica(),incompatible={...buena,board:[{...buena.board[0],id:'id-historico-ausente'}]};
 const entradas=[{key:'vieja',run:incompatible},{key:'buena',run:buena},{key:'clave no válida',run:buena},{key:'buena_2',run:{...buena,name:'Otra válida'}}];
 const almacen=new Map([[claveMesa,JSON.stringify(incompatible)],[claveBuilds,JSON.stringify(entradas)]]),originales=new Map(almacen),r=app("mesa",almacen);
 assert.equal(r(`inicial.codigo`),"recuperacion_pendiente");assert.deepEqual(Array.from(r(`saved.map(b=>b.key)`)),['buena','buena_2']);
 assert.equal(r(`sistema.guardarBuild().codigo`),"recuperacion_pendiente");assert.deepEqual(almacen,originales);
 assert.equal(r(`sistema.exportarOriginales().documento.originales.builds`),originales.get(claveBuilds));assert.equal(r(`sistema.recuperar({confirmado:true}).ok`),true);
 const recuperadas=JSON.parse(almacen.get(claveBuilds));assert.deepEqual(recuperadas.map(b=>b.key),['buena','buena_2']);assert.deepEqual(recuperadas[0].run.board,buena.board);assert.equal(recuperadas[1].run.name,"Otra válida");
 assert.equal(JSON.parse(almacen.get(claveMesa)).board.length,0);
});

test("E-02: JSON null no se confunde con una clave ausente",()=>{
 const almacen=new Map([[claveMesa,'null'],[claveBuilds,'null']]),r=app("mesa",almacen);
 assert.equal(r(`inicial.codigo`),"recuperacion_pendiente");assert.deepEqual(Array.from(r(`sistema.estadoGuardado().pendientes`)),['mesa','builds']);
 assert.equal(r(`sistema.exportarOriginales().documento.originales.mesa`),'null');assert.equal(almacen.get(claveMesa),'null');
 const vacia=app("mesa",new Map());assert.equal(vacia(`inicial.ok`),true);assert.equal(vacia(`$('#estado-guardado').hidden`),true);
});

test("E-02: una recuperación obsoleta no sustituye un original que otra pestaña reparó",()=>{
 const almacen=new Map([[claveMesa,'ilegible']]),a=app("mesa",almacen),b=app("mesa",almacen);
 assert.equal(a(`sistema.recuperar({confirmado:true}).ok`),true);assert.equal(a(agregarDisco).ok,true);const original=almacen.get(claveMesa);
 assert.equal(b(`sistema.recuperar({confirmado:true}).codigo`),"conflicto_guardado");assert.equal(almacen.get(claveMesa),original);
 assert.equal(b(`sistema.exportarOriginales().documento.originales.mesa`),'ilegible');
});

test("E-02: el acceso a localStorage bloqueado no deja la aplicación en blanco",()=>{
 const mesa=mesaSintetica(),almacen=new Map([[claveMesa,JSON.stringify(mesa)]]),r=app('mesa',almacen,'fuentes',{bloquearAcceso:true});
 assert.equal(r(`inicial.codigo`),"almacenamiento_no_disponible");assert.match(r(`$('#mesa').innerHTML`),/Mi mesa/);assert.match(r(`$('#estado-guardado').innerHTML`),/No se puede acceder/);
 assert.equal(r(`sistema.guardarBuild().codigo`),"almacenamiento_no_disponible");assert.equal(almacen.get(claveMesa),JSON.stringify(mesa));
 r(`permitirAcceso();recargarDatos()`);assert.equal(r(`run.board.length`),1);assert.equal(r(`$('#estado-guardado').hidden`),true);
});

test("E-02: perder el permiso de lectura antes de escribir conserva el estado y el original",()=>{
 const almacen=new Map(),r=app("mesa",almacen);r(agregarDisco);const original=almacen.get(claveMesa);
 const res=r(`(()=>{localStorage.getItem=()=>{throw Error('bloqueado')};return sistema.editar({accion:'dato',datos:{campo:'name',valor:'No guardado'}})})()`);
 assert.equal(res.codigo,"almacenamiento_no_disponible");assert.equal(r(`partida.consultar().name`),"Mi partida");assert.equal(almacen.get(claveMesa),original);
});

test("E-02: un fallo al borrar la segunda clave no resucita datos de la primera",()=>{
 const almacen=new Map(),r=app("mesa",almacen);r(agregarDisco);r(`sistema.guardarBuild()`);const archivo=almacen.get(claveBuilds);
 const res=r(`(()=>{const borrar=localStorage.removeItem;localStorage.removeItem=k=>{if(k.endsWith('builds'))throw Error('fallo');borrar(k)};return sistema.borrarTodo({confirmado:true})})()`);
 assert.equal(res.ok,false);assert.equal(res.parcial,true);assert.equal(almacen.has(claveMesa),false);assert.equal(almacen.get(claveBuilds),archivo);
 assert.equal(r(`partida.consultar().board.length`),0);assert.equal(r(`archivo.consultar().length`),1);assert.equal(r(`sistema.estadoGuardado().modo`),"borrado_parcial");
 assert.equal(r(`sistema.guardarBuild().codigo`),"borrado_parcial");r(`recargarDatos()`);assert.equal(r(`run.board.length`),0);assert.equal(r(`saved.length`),1);
});

test("E-02: la normalización de campos importados conserva las piezas, las claves válidas y el orden",()=>{
 const buena=mesaSintetica();const r=app();const enriquecida={...buena,version:{tipo:'desconocido'},campoAjeno:true,board:[{...buena.board[0],otraPropiedad:123}],stash:[{...buena.board[0],key:'baul_1',start:42,extra:true}],route:{id:'stelle-start-stop',branch:'auto',variant:null,extra:true},goal:{name:'Objetivo válido',extra:true,pieces:[{id:buena.board[0].id,tier:buena.board[0].tier,ench:'',extra:123}]}};
 const res=r(`sistema.cargar({instantanea:${JSON.stringify(enriquecida)}})`);assert.equal(res.ok,true);assert.equal(res.avisos.length,1);
 const guardada=r(`sistema.consultar()`);assert.equal(guardada.version,null);assert.equal(guardada.campoAjeno,undefined);assert.equal(guardada.board[0].otraPropiedad,undefined);assert.equal(guardada.board[0].key,buena.board[0].key);assert.equal(guardada.board[0].start,buena.board[0].start);assert.equal(guardada.stash[0].start,undefined);assert.equal(guardada.route.extra,undefined);assert.equal(guardada.goal.extra,undefined);assert.equal(guardada.goal.pieces[0].extra,undefined);
});

test("E-02: la edición rechazada muestra aviso persistente aun sin evento storage",()=>{
 const almacen=new Map(),a=app("mesa",almacen),b=app("mesa",almacen);a(agregarDisco);
 assert.equal(b(`$('#estado-guardado').hidden`),true);
 assert.equal(b(`editarPartida('dato',{campo:'name',valor:'Obsoleta'},false)`),null);
 assert.equal(b(`$('#estado-guardado').hidden`),false);
 assert.match(b(`$('#estado-guardado').innerHTML`),/Otra pestaña/);
});

test("E-02: el fallo de escritura se mantiene visible después del aviso temporal",()=>{
 const r=app("mesa");r(`localStorage.setItem=()=>{throw Error('quota')}`);
 assert.equal(r(agregarDisco),null);assert.equal(r(`$('#estado-guardado').hidden`),false);
 assert.match(r(`$('#estado-guardado').innerHTML`),/No se pudo guardar/);
 assert.equal(r(`run.board.length`),0);
});

test("E-02: la previsualización rechazada por pérdida de acceso muestra aviso persistente",()=>{
 const r=app("rutas");r(`routeClick({routeAction:'follow'});routeClick({routeOfferAdd:routeCard('disc').id})`);
 assert.equal(r(`$('#estado-guardado').hidden`),true);
 r(`localStorage.getItem=()=>{throw Error('bloqueado')};routeClick({routePreview:routeOffers[0].key})`);
 assert.equal(r(`routePending`),null);assert.equal(r(`$('#estado-guardado').hidden`),false);
 assert.match(r(`$('#estado-guardado').innerHTML`),/No se puede acceder/);
});

test("E-02: Exportar todo no afirma que incluye datos vigentes cuando otra pestaña cambió el almacenamiento",()=>{
 const almacen=new Map(),a=app("mesa",almacen),b=app("mesa",almacen);a(agregarDisco);
 assert.equal(b(`sistema.exportarTodo().codigo`),"conflicto_guardado");
 b(`recargarDatos()`);assert.equal(b(`sistema.exportarTodo().documento.mesa.board.length`),1);
});

test("E-02: Exportar todo explica la falta de acceso en vez de entregar una copia vacía",()=>{
 const r=app("mesa",new Map([[claveMesa,JSON.stringify(mesaSintetica())]]),"fuentes",{bloquearAcceso:true});
 assert.equal(r(`sistema.exportarTodo().codigo`),"almacenamiento_no_disponible");
});

test("E-02: recuperación parcial conserva los originales descargables y no modifica la segunda clave fallida",()=>{
 const malaMesa='JSON ilegible',malArchivo='otro JSON ilegible',almacen=new Map([[claveMesa,malaMesa],[claveBuilds,malArchivo]]),r=app("mesa",almacen);
 r(`const guardarOriginal=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k.endsWith('builds'))throw Error('cuota');guardarOriginal(k,v)}`);
 const res=r(`sistema.recuperar({confirmado:true})`);assert.equal(res.codigo,"guardado_fallido");assert.equal(almacen.get(claveBuilds),malArchivo);assert.equal(JSON.parse(almacen.get(claveMesa)).board.length,0);
 const originales=r(`sistema.exportarOriginales().documento.originales`);assert.equal(originales.mesa,malaMesa);assert.equal(originales.builds,malArchivo);
 assert.deepEqual(Array.from(r(`sistema.estadoGuardado().pendientes`)),['builds']);assert.match(r(`sistema.estadoGuardado().mensaje`),/una parte/);
 assert.equal(r(`sistema.guardarBuild().codigo`),"recuperacion_pendiente");
 r(`localStorage.setItem=guardarOriginal`);assert.equal(r(`sistema.recuperar({confirmado:true}).ok`),true);assert.deepEqual(JSON.parse(almacen.get(claveBuilds)),[]);
});


// E-03: una transición real, un único flujo, sin una segunda limpieza desde la vista.
test("E-03: seguir, cambiar rama, cambiar héroe y cargar tienen un único flujo",()=>{
 const ejecutar=app("rutas");
 const r=ejecutar(`(()=>{
  const medir=fn=>{const n=sistema.traza().length;fn();const t=sistema.traza().slice(n);return [new Set(t.map(x=>x.flujo)).size,t.filter(x=>x.accion==='limpiar ofertas').length]};
  const seguir=medir(()=>routeClick({routeAction:'follow'}));
  routeClick({routeOfferAdd:routeCard('disc').id});
  const rama=medir(()=>routeSetBranch('delta')),ofertas=routeOffers.length;
  const heroe=medir(()=>updateRunField({dataset:{run:'hero'},value:'Jules'}));
  const carga=medir(()=>replaceCurrent({...emptyRun(),hero:'Jules',name:'Otra'}));
  return [seguir,rama,ofertas,heroe,routeOffers.length,carga];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),[[1,1],[1,0],1,[1,1],0,[1,1]]);
});
test("E-03: seguir y dejar de seguir limpian las ofertas exactamente una vez",()=>{
 const r=app("rutas");r(`routeClick({routeAction:'follow'});routeClick({routeOfferAdd:routeCard('disc').id})`);
 const res=r(`(()=>{const n=sistema.traza().length;routeClick({routeAction:'stop'});const traza=sistema.traza().slice(n);return [run.route==null,routeOffers.length,new Set(traza.map(x=>x.flujo)).size,traza.filter(x=>x.accion==='limpiar ofertas').length]})()`);
 assert.deepEqual(Array.from(res),[true,0,1,1]);
});
test("E-03: preparar y limpiar el selector solo escribe una vez sus filtros",()=>{
 const r=app("mesa");const res=r(`(()=>{let n=sistema.traza().length;beginPicker('skills');const a=sistema.traza().slice(n);cambiarFiltros({q:'prueba'});n=sistema.traza().length;actions.clear();const b=sistema.traza().slice(n);return [a.length,b.length,filters.kind,filters.hero,filters.q,filters.page];})()`);
 assert.deepEqual(Array.from(res),[1,1,'Habilidad','Stelle','',1]);
});
test("E-03: tooltip y diálogo resuelven lo mismo en catálogo, objetivo, ruta y build",()=>{
 const r=app("rutas");const resultados=r(`(()=>{
 const c=routeCard('disc'),id=c.id;
 cambiarFiltros({tier:'Oro'});
 const medir=d=>{
  const peticion=solicitudFicha(d),res=sistema.resolverVariante(peticion),{tier,ench}=res.variante;
  let n=sistema.traza().length;
  const attrs=new Map([["aria-describedby","board-reference"]]);
  showTip({isConnected:true,dataset:d,getAttribute(key){return attrs.get(key)??null;},setAttribute(key,value){attrs.set(key,value);},removeAttribute(key){attrs.delete(key);},getBoundingClientRect(){return {left:20,top:200,bottom:250,right:70,width:50,height:50}}});
  const abierta=attrs.get("aria-describedby")==="board-reference "+previewTip.id;
  closeTip();
  const tip=abierta&&attrs.get("aria-describedby")==="board-reference"&&previewTip.innerHTML===gamePanel(c,tier,ench)&&sistema.traza().length===n&&ficha.consultar()===null;
  openCardFromDataset(d);const traza=sistema.traza().slice(n),mismo=detail.tier===tier&&detail.ench===ench&&detail.id===id&&$('#ficha-body').innerHTML.includes(gamePanel(c,tier,ench,true));
  cerrarDialogo();return [tip,mismo,traza.length,new Set(traza.map(x=>x.flujo)).size];
 };
 const catalogo=medir({card:id});
 const ruta=medir({card:id,routeTier:'Plata',routeEnch:'Shiny'});
 const obj=editarPartida('añadir',{id,tier:'Diamante',ench:'Shiny',zona:'board'},false).adquirida;
 const instancia=medir({routeEdit:obj.key,routeZone:'board'});
 const instantanea={...emptyRun(),board:[{...piece(c,'Plata','Shiny'),start:0}]};
 sistema.fijarObjetivo({instantanea});refrescarDatos();const objetivo=medir({card:id,goalIndex:'0'});
 location.hash='#builds';previewRun=instantanea;const build=medir({piece:instantanea.board[0].key,zone:'board'});
 return [catalogo,ruta,instancia,objetivo,build];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(resultados)),Array(5).fill([true,true,1,1]));
});
test("E-03: cerrar ficha por botón, cierre nativo, navegar o aplicar limpia el estado",()=>{
 const r=app("mesa");const resultado=r(`(()=>{
 const id=routeCard('disc').id;
 openCard(id);actions.close();const boton=!detail&&!ficha.consultar();
 openCard(id);$('#ficha').close();const nativo=!detail&&!ficha.consultar();
 openCard(id);renderView();const navegar=!detail&&!ficha.consultar();
 openCard(id);let n=sistema.traza().length;addCard('board');const t=sistema.traza().slice(n);
 const alta=!detail&&!ficha.consultar()&&new Set(t.map(x=>x.flujo)).size===1&&t.filter(x=>x.concepto==='Ficha de carta'&&x.accion==='cerrar').length===1;
 selectMesaPiece('board',run.board[0].key);openCard(id,selected);cambiarFicha({tier:'Plata'});n=sistema.traza().length;actions.applyPiece();const a=sistema.traza().slice(n);
 const editar=!detail&&!ficha.consultar()&&run.board[0].tier==='Plata'&&new Set(a.map(x=>x.flujo)).size===1&&a.filter(x=>x.accion==='cerrar').length===1;
 return [boton,nativo,navegar,alta,editar];
 })()`);
 assert.deepEqual(Array.from(resultado),[true,true,true,true,true]);
});
test("E-03: todos los dueños aplican la misma validez de variante sin enlaces a otros dueños",()=>{
 const r=app("rutas");const res=r(`(()=>{
 const id=routeCard('disc').id,buena={id,tier:'Plata',ench:'Shiny'},mala={...buena,tier:'Inexistente'},otro={...buena,ench:'Inexistente'};
 const checks=[buena,mala,otro].map(v=>{
  const p={...emptyRun(),board:[{key:'test',start:0,...v}]};
  const obj=objetivo.validar({objetivo:{name:'Prueba',pieces:[v]}}).ok,fit=partida.validar({partida:p}).ok,detalle=ficha.abrir({variante:v}).ok;
  ruta.oferta({accion:'limpiar'});const o=ruta.oferta({accion:'añadir',id}).ofertas[0];const oferta=ruta.oferta({accion:'editar',key:o.key,tier:v.tier,ench:v.ench}).ok;
  return [banco.validarVariante(v),obj,fit,detalle,oferta];
 });
 return checks;
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(res)),[[true,true,true,true,true],[false,false,false,false,false],[false,false,false,false,false]]);
});
test("E-03: guía de otro lote compatible se conserva; un ID o tamaño ausente deshabilita la guía",()=>{
 const r=app();const res=r(`(()=>{
 const distinta=crearRuta({referencias,rarezas:tierNames,validarVariante,version:'otro-lote'});
 const falta=crearRuta({referencias:referencias.filter(c=>c.id!==routeCard('disc').id),rarezas:tierNames,validarVariante,version:'otro-lote'});
 const tamano=crearRuta({referencias:referencias.map(c=>c.id===routeCard('disc').id?{...c,size:3}:c),rarezas:tierNames,validarVariante,version:'otro-lote'});
 const elegir={eleccion:{id:routeGuide.id,branch:'auto'},hero:'Stelle'};
 return [distinta.estadoGuia.compatible,distinta.estadoGuia.versionDistinta,distinta.validar(elegir).ok,falta.estadoGuia.compatible,falta.validar(elegir).ok,tamano.estadoGuia.compatible];
 })()`);
 assert.deepEqual(Array.from(res),[true,true,true,false,false,false]);
});
test("E-03: los límites de nombre, notas y contadores se leen del único dueño",()=>{
 const r=app("mesa");const res=r(`(()=>{
 const l=partida.limites,base=emptyRun(),valid=p=>partida.validar({partida:p}).ok;
 const combos=[valid({...base,name:'a'.repeat(l.name),notes:'a'.repeat(l.notes),day:l.day,level:l.level,capacity:l.capacity}),valid({...base,name:'a'.repeat(l.name+1)}),valid({...base,notes:'a'.repeat(l.notes+1)}),valid({...base,day:l.day+1}),valid({...base,capacity:0})];
 return [...combos,$('#mesa').innerHTML.includes('maxlength="'+l.name+'"'),$('#mesa').innerHTML.includes('maxlength="'+l.notes+'"')];
 })()`);
 assert.deepEqual(Array.from(res),[true,false,false,false,false,true,true]);
});
test("E-03: observar un filtro fuera de contrato no añade bloqueo ni registra el valor",()=>{
 const r=app("mesa");const res=r(`(()=>{const x=sistema.actualizarConsulta({cambios:{page:-3,q:99,ajeno:'dato privado'}}),t=sistema.traza().at(-1);return [x.ok,x.filtros.page,x.filtros.q,t.observaciones,JSON.stringify(t).includes('dato privado')];})()`);
 assert.deepEqual(JSON.parse(JSON.stringify(res)),[true,-3,99,['page','q','campo_desconocido'],false]);
});
// El adaptador de prueba ejecuta las peticiones en exclusiva, por nombre, como el navegador.
function locksDePrueba(){
 let cola=Promise.resolve(),activas=0,maximas=0;const llamadas=[];
 return {llamadas,maximas:()=>maximas,terminar:()=>cola,request(nombre,opciones,fn){
  llamadas.push([nombre,opciones.mode]);const promesa=cola.then(async()=>{activas++;maximas=Math.max(maximas,activas);try{return await fn();}finally{activas--;}});cola=promesa.catch(()=>{});return promesa;
 }};
}
test("E-03: cambios reales de dos páginas usan el mismo bloqueo de origen y conservan la primera edición",async()=>{
 const almacen=new Map(),locks=locksDePrueba(),a=app("mesa",almacen,'fuentes',{locks}),b=app("mesa",almacen,'fuentes',{locks});
 const cambiar=dia=>`emitirDocumento('change',{target:{dataset:{run:'day'},value:'${dia}',matches:()=>false,setAttribute(){},removeAttribute(){}}})`;
 a(cambiar(2));b(cambiar(3));await locks.terminar();
 assert.equal(locks.maximas(),1);assert.equal(locks.llamadas.length,2);assert.equal(locks.llamadas[0][0],locks.llamadas[1][0]);assert.deepEqual(locks.llamadas.map(x=>x[1]),['exclusive','exclusive']);
 assert.equal(JSON.parse(almacen.get(claveMesa)).day,2);assert.equal(b(`sistema.estadoGuardado().modo`),'conflicto');
});
test("E-03: una ficha modificada mientras espera el bloqueo invalida la intención de añadir",async()=>{
 const almacen=new Map(),locks=locksDePrueba(),r=app("mesa",almacen,'fuentes',{locks});
 r(`openCard(routeCard('disc').id);emitirDocumento('click',{target:{closest:()=>({dataset:{add:'board'}})}});cambiarFicha({tier:'Plata'});`);
 await locks.terminar();assert.equal(locks.llamadas.length,1);assert.equal(r(`run.board.length`),0);assert.equal(almacen.has(claveMesa),false);
 assert.match(r(`$('#ficha').querySelector('.dialog-status').textContent`),/Repite la acción/);
});
test("E-03: el bundle consulta y cierra ficha desde los manejadores reales de interfaz",()=>{
 const r=app("catalogo",{},'web'),c=require('../app/datos.js').cartas.find(c=>c.tipo==='Objeto'&&c.tiers.Plata);
 r(`emitirDocumento('click',{target:{closest:()=>({dataset:{card:'${c.id}',routeTier:'Plata'}})}})`);
 assert.equal(r(`document.querySelector('#ficha').open`),true);assert.match(r(`document.querySelector('#ficha-body').innerHTML`),/game-panel plata/);
 r(`emitirDocumento('click',{target:{closest:()=>({dataset:{act:'close'}})}})`);assert.equal(r(`document.querySelector('#ficha').open`),false);
});

test("E-03: subir rareza conserva encantamiento y salta una variante no disponible",()=>{
 const r=app();const res=r(`(()=>{
 const carta={id:'carta',es:'Carta',size:1,tipo:'Objeto',tags:[],base:'Bronce',tiers:{Bronce:{},Plata:{},Oro:{}},ench:{Shiny:{Bronce:[],Oro:[]}}};
 const b=crearBanco({cartas:[carta],version:'lote'}),p=crearPartida({referencias:b.referencias(),version:'lote',rarezas:b.rarezas,validarVariante:b.validarVariante,heroes:["Stelle"]});
 const pieza={id:'carta',tier:'Bronce',ench:'Shiny'};
 return [b.validarVariante(null),b.validarVariante({...pieza,tier:'Plata'}),p.siguienteRareza({pieza}),p.siguienteRareza({pieza:{...pieza,ench:''}})];
 })()`);
 assert.deepEqual(Array.from(res),[false,false,'Oro','Plata']);
});


// E-04: contratos de controles y accesibilidad; no sustituyen al navegador real.
test("E-04 ACC-002: los bordes de controles superan 3:1 sobre fondos de reposo y estados",()=>{
 const estilos=fs.readFileSync(path.join(__dirname,"../app/estilos.css"),"utf8");
 const juego=fs.readFileSync(path.join(__dirname,"../app/juego.css"),"utf8");
 const rutas=fs.readFileSync(path.join(__dirname,"../app/rutas.css"),"utf8");
 const borde=estilos.match(/--control-edge:(#[a-f0-9]{6})/i)[1];
 const luminancia=h=>[0,2,4].map(i=>parseInt(h.slice(i+1,i+3),16)/255).reduce((s,c,i)=>s+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
 const contraste=(a,b)=>{const [claro,oscuro]=[luminancia(a),luminancia(b)].sort((x,y)=>y-x);return (claro+.05)/(oscuro+.05);};
 for(const fondo of ["#1c181f","#231e27","#141118","#1b171e","#302832","#221c25","#332835","#28565b","#67402b","#513824","#3b2e38","#42343e","#211c24","#2f2731","#684830"]){
  assert.ok(contraste(borde,fondo)>=3,`contraste ${borde} / ${fondo}`);
 }
 assert.match(estilos,/\.field input,\.field select,\.field textarea,\.sort select\{border:1px solid var\(--control-edge\)/);
 assert.match(estilos,/\.searchbox\{[^}]*border:1px solid var\(--control-edge\)/);
 assert.match(estilos,/\.outline,\.icon-btn\{[^}]*border:1px solid var\(--control-edge\)/);
 assert.match(estilos,/\.slot\{[^}]*border:1px dashed var\(--control-edge\)/);
 assert.match(juego,/\.hero-options label\s*\{[^}]*border:1px solid var\(--control-edge\)/);
 assert.match(rutas,/\.route-shop-result\{[^}]*border:1px solid var\(--control-edge\)/);
 assert.ok(contraste("#ffb1a3","#231e27")>=4.5,"texto de error junto al campo");
 assert.ok(contraste("#f1dec3","#231e27")>=4.5,"texto del aviso persistente");
});
test("E-04 ACC-003: filtro radio nativo conserva estado visible además del color",()=>{
 const ejecutar=app("catalogo"),css=fs.readFileSync(path.join(__dirname,"../app/juego.css"),"utf8");
 const html=ejecutar(`cambiarFiltros({hero:'Stelle'});filterHtml()`);
 assert.match(html,/type="radio" name="heroe" data-filter="hero" value="Stelle" checked/);
 assert.match(css,/\.hero-options input\s*\{[^}]*position:static;[^}]*opacity:1/);
});
test("E-04 ACC-008: solo los huecos libres son botones; las cartas conservan destino de arrastre",()=>{
 const ejecutar=app("mesa");const r=ejecutar(`(()=>{
  const p={...emptyRun(),board:[{...piece(data.cartas.find(c=>c.size===2)),start:0}]};
  return {editable:boardHtml(p,true),lectura:boardHtml(p,false)};
 })()`);
 assert.equal([...r.editable.matchAll(/<button class="slot"/g)].length,2);
 assert.doesNotMatch(r.editable,/<button class="slot"[^>]+aria-label="Hueco [12]"/);
 assert.match(r.editable,/<span class="slot"[^>]+aria-hidden="true"/);
 assert.match(r.editable,/<button draggable="true" class="board-card[^>]+data-pos="0"/);
 assert.doesNotMatch(r.lectura,/<button class="slot"/);
});
test("E-04 ACC-009: arrastrar a una carta ocupada mantiene el intercambio",()=>{
 const ejecutar=app("mesa");const r=ejecutar(`(()=>{
  const id=routeCard('disc').id,primera=editarPartida('añadir',{id,zona:'board',posicion:0},false).adquirida.key;
  const segunda=editarPartida('añadir',{id,zona:'board',posicion:1},false).adquirida.key;
  emitirDocumento('dragstart',{target:{closest:()=>({dataset:{piece:primera,zone:'board'}})},dataTransfer:{setData(){}}});
  emitirDocumento('drop',{target:{closest:s=>s==='[data-pos]'?{dataset:{pos:'1'}}:null},preventDefault(){}});
  return [run.board.find(o=>o.key===primera).start,run.board.find(o=>o.key===segunda).start,run.board.length,drag];
 })()`);
 assert.deepEqual(Array.from(r),[1,0,2,null]);
});
test("E-04 ACC-011: buscar una oferta actualiza el estado de resultados y el estado vacío sin redibujar el campo",()=>{
 const ejecutar=app("rutas");const r=ejecutar(`(()=>{
  routeClick({routeAction:'follow'});const panel=$('#rutas').innerHTML;
  const campo=$('#route-search');campo.focus=()=>{throw Error('el buscador ya tiene foco')};
  routeSearch({id:'route-search',value:'Clockwork Disc'});const resultado=routeOfferResults(run),estado=$('#route-shop-status').textContent;
  routeSearch({id:'route-search',value:'zzzzz sin ninguna carta'});
  return {panel,html:resultado.html,estado,vacio:$('#route-shop-status').textContent,sinCartas:$('#route-shop-results').innerHTML};
 })()`);
 assert.match(r.panel,/id="route-shop-status"[^>]*role="status"/);
 assert.match(r.html,/data-route-offer-add=/);
 assert.match(r.estado,/\d+ resultado/);
 assert.equal(r.vacio,"No hay cartas que coincidan.");assert.equal(r.sinCartas,"");
});
test("E-04 ACC-012: los tres buscadores y ordenación conservan etiquetas visibles",()=>{
 const ejecutar=app("rutas");const [catalogoHtml,rutaHtml]=ejecutar(`(()=>{
  catalog();routeClick({routeAction:'follow'});return [$('#catalogo').innerHTML,$('#rutas').innerHTML];
 })()`);
 assert.match(catalogoHtml,/<label class="search-field"><span class="filter-label">Buscar por nombre, etiqueta o efecto<\/span>[^]*?<input[^>]*id="buscar"/);
 assert.match(catalogoHtml,/<label class="sort"><span>Orden del catálogo<\/span><select data-filter="sort"/);
 assert.match(rutaHtml,/<label class="search-field"><span class="filter-label">Buscar carta de la tienda<\/span>[^]*?<input[^>]*id="route-search"/);
 assert.match(rutaHtml,/<label class="search-field"><span class="filter-label">Buscar objeto para registrar<\/span>[^]*?<input[^>]*id="route-register-search"/);
 const estilos=fs.readFileSync(path.join(__dirname,"../app/estilos.css"),"utf8");assert.doesNotMatch(estilos,/\.sort span\{display:none/);
});
test("E-04 ACC-013: día inválido muestra su error asociado, conserva el intento y permite corregirlo",()=>{
 const ejecutar=app("mesa");const r=ejecutar(`(()=>{
  const html=$('#mesa').innerHTML,el={dataset:{run:'day'},value:'100',attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};
  updateRunField(el);const fallido={value:el.value,invalid:el.attrs['aria-invalid'],mensaje:$('#run-day-error').textContent,day:run.day,guardado:localStorage.getItem('banco-the-bazaar-v1-mesa')};
  el.value='6';updateRunField(el);return {html,fallido,corregido:{invalid:el.attrs['aria-invalid'],mensaje:$('#run-day-error').textContent,day:run.day}};
 })()`);
 assert.match(r.html,/<label class="filter-label" for="run-day">Día<\/label>/);
 assert.match(r.html,/id="run-day"[^>]*aria-describedby="run-day-error"/);
 assert.match(r.html,/id="run-day-error"[^>]*role="alert"/);
 assert.equal(r.fallido.value,"100");assert.equal(r.fallido.invalid,"true");assert.match(r.fallido.mensaje,/Día.*entre 1 y 99/);
 assert.equal(r.fallido.day,1);assert.equal(r.fallido.guardado,null);
 assert.equal(r.corregido.invalid,undefined);assert.equal(r.corregido.mensaje,"");assert.equal(r.corregido.day,6);
});
test("E-04 ACC-013: una capacidad inválida en Rutas conserva tablero y explica qué liberar",()=>{
 const ejecutar=app("rutas");const r=ejecutar(`(()=>{
  routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('disc').id,zona:'board',posicion:3},false);
  const el={dataset:{run:'capacity'},value:'3',attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};
  updateRunField(el);return {html:$('#rutas').innerHTML,value:el.value,invalid:el.attrs['aria-invalid'],mensaje:$('#run-capacity-error').textContent,capacity:run.capacity,start:run.board[0].start};
 })()`);
 assert.match(r.html,/id="run-capacity"[^>]*aria-describedby="run-capacity-error"/);assert.equal(r.value,"3");
 assert.equal(r.invalid,"true");assert.match(r.mensaje,/Libera los huecos/);assert.equal(r.capacity,4);assert.equal(r.start,3);
});
test("E-04 ACC-013: fallo de almacenamiento no marca inválido un dato correcto y sí muestra recuperación",()=>{
 const ejecutar=app("mesa");const r=ejecutar(`(()=>{
  const el={dataset:{run:'day'},value:'2',attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};
  localStorage.setItem=()=>{throw Error('cuota')};updateRunField(el);
  return {value:el.value,invalid:el.attrs['aria-invalid'],mensaje:$('#run-day-error').textContent,visible:!$('#estado-guardado').hidden,ayuda:$('#estado-guardado').innerHTML,day:run.day};
 })()`);
 assert.equal(r.value,1);assert.equal(r.invalid,undefined);assert.equal(r.mensaje,"");assert.equal(r.day,1);
 assert.equal(r.visible,true);assert.match(r.ayuda,/role="alert"/);assert.match(r.ayuda,/Recargar datos guardados/);
});
test("E-04 UI-007: logo y Catálogo salen del selector incluso cuando ya se está en #catalogo",()=>{
 const ejecutar=app("catalogo"),html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
 assert.match(html,/class="brand" data-nav="catalogo" aria-label="Banco de The Bazaar, inicio"/);
 assert.match(html,/<nav[^>]*><a href="#catalogo" data-nav="catalogo"/);
 const r=ejecutar(`(()=>{
  const salida=()=>{picking='board';pickPosition=2;catalog();const antes=$('#catalogo').innerHTML.includes('Elige un objeto para la mesa');
  emitirDocumento('click',{target:{closest:()=>({dataset:{nav:'catalogo'}})}});return [antes,picking,pickPosition,$('#catalogo').innerHTML.includes('Elige un objeto para la mesa')];};
  return [salida(),salida(),location.hash];
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),[[true,null,null,false],[true,null,null,false],"#catalogo"]);
});
test("E-04 UI-007: flechas en mesa describen destinos reales y no escriben al calcularlos",()=>{
 const ejecutar=app("mesa");const r=ejecutar(`(()=>{
  const id=routeCard('disc').id,o=editarPartida('añadir',{id,zona:'board',posicion:0},false).adquirida;
  selected={zone:'board',key:o.key};const antes=localStorage.getItem('banco-the-bazaar-v1-mesa'),n=sistema.traza().length,html=editorTools();
  const sinEfecto=antes===localStorage.getItem('banco-the-bazaar-v1-mesa')&&n===sistema.traza().length;
  nudge(-1);const enOrigen=run.board[0].start;nudge(1);return {html,sinEfecto,enOrigen,despues:run.board[0].start,clave:run.board[0].key===o.key};
 })()`);
 assert.match(r.html,/data-nudge="-1"[^>]*disabled/);assert.doesNotMatch(r.html,/data-nudge="1"[^>]*disabled/);
 assert.equal(r.sinEfecto,true);assert.equal(r.enOrigen,0);assert.equal(r.despues,1);assert.equal(r.clave,true);
});
test("E-04 UI-007: flechas en el baúl de Rutas respetan sus extremos y su orden",()=>{
 const ejecutar=app("rutas");const r=ejecutar(`(()=>{
  routeClick({routeAction:'follow'});const id=routeCard('disc').id,a=editarPartida('añadir',{id,zona:'stash'},false).adquirida.key;
  const b=editarPartida('añadir',{id,zona:'stash'},false).adquirida.key;selected={zone:'stash',key:a};const antes=editorTools();
  nudge(1);return {antes,despues:editorTools(),orden:run.stash.map(o=>o.key).join()===b+','+a};
 })()`);
 assert.match(r.antes,/data-nudge="-1"[^>]*disabled/);assert.doesNotMatch(r.antes,/data-nudge="1"[^>]*disabled/);
 assert.doesNotMatch(r.despues,/data-nudge="-1"[^>]*disabled/);assert.match(r.despues,/data-nudge="1"[^>]*disabled/);assert.equal(r.orden,true);
});
test("E-04 UI-020: cambiar héroe anuncia antes sus consecuencias y conserva inventario y objetivo",()=>{
 const ejecutar=app("rutas");const r=ejecutar(`(()=>{
  routeClick({routeAction:'follow'});editarPartida('añadir',{id:routeCard('disc').id,zona:'board',posicion:0},false);
  resultado(sistema.fijarObjetivo({instantanea:run}));routeClick({routeOfferAdd:routeCard('orni').id});
  location.hash='#mesa';renderView();const html=$('#mesa').innerHTML,previo=JSON.stringify([run.board,run.stash,run.skills,run.goal]);
  updateRunField({dataset:{run:'hero'},value:'Jules'});return {html,final:$('#mesa').innerHTML,igual:JSON.stringify([run.board,run.stash,run.skills,run.goal])===previo,ruta:run.route??null,ofertas:routeOffers.length};
 })()`);
 assert.match(r.html,/aria-describedby="run-hero-error hero-change-help"/);assert.match(r.html,/Si cambias de héroe[^<]*se descartarán las ofertas/);
 assert.doesNotMatch(r.final,/id="hero-change-help"/);assert.equal(r.igual,true);assert.equal(r.ruta,null);assert.equal(r.ofertas,0);
});

test("E-04 ACC-013: la edición en espera conserva la validez del valor capturado antes del Web Lock",()=>{
 let ejecutarPendiente;const locks={request(_nombre,_opciones,ejecutar){ejecutarPendiente=ejecutar;return Promise.resolve()}};
 const ejecutar=app("mesa",{},"fuentes",{locks});
 ejecutar(`globalThis.entrada={dataset:{run:'day'},value:'',validity:{badInput:true},attrs:{},matches:()=>false,setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};emitirDocumento('change',{target:entrada});entrada.validity.badInput=false`);
 assert.equal(typeof ejecutarPendiente,"function");ejecutarPendiente();
 assert.equal(ejecutar(`run.day`),1);assert.equal(ejecutar(`entrada.attrs['aria-invalid']`),"true");assert.match(ejecutar(`$('#run-day-error').textContent`),/Día.*entre 1 y 99/);
});
test("un movimiento pendiente acepta cambios en notas y se invalida si cambia el tablero",()=>{
 const pendientes=[];
 const locks={request(_nombre,_opciones,ejecutar){pendientes.push(ejecutar);return Promise.resolve()}};
 const ejecutar=app("mesa",{},"fuentes",{locks});
 ejecutar(`(()=>{
  const id=byEnglish.get("Shrinking Potion").id;
  const {adquirida}=editarPartida("añadir",{id,zona:"board",posicion:0},false);
  selected={zone:"board",key:adquirida.key};
  movePreview={context:moveContext(run),source:selected,pos:1};
  const notes={dataset:{run:"notes"},value:"nueva nota",matches:()=>false};
  emitirDocumento("change",{target:notes});
  emitirDocumento("click",{target:{closest:()=>({dataset:{act:"confirmMove"}})}});
 })()`);
 assert.equal(pendientes.length,2);
 pendientes.shift()();pendientes.shift()();
 assert.deepEqual(Array.from(ejecutar(`[run.notes,run.board[0].start]`)),["nueva nota",1]);
 ejecutar(`(()=>{
  movePreview={context:moveContext(run),source:selected,pos:3};
  emitirDocumento("click",{target:{closest:()=>({dataset:{act:"confirmMove"}})}});
  editarPartida("mover",{source:selected,target:"board",pos:2},false);
 })()`);
 pendientes.shift()();
 assert.equal(ejecutar(`run.board[0].start`),2);
});
test("E-04 ACC-008: saltar al contenido conserva la vista y lleva el foco a su región principal",()=>{
 const ejecutar=app("rutas"),html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");assert.match(html,/<a class="skip" data-skip href="#contenido">/);
 const r=ejecutar(`(()=>{
  const acciones=[];$('#contenido').scrollIntoView=()=>acciones.push('scroll');$('#contenido').focus=()=>acciones.push('focus');
  emitirDocumento('click',{target:{closest:()=>({dataset:{skip:''}})},preventDefault(){acciones.push('sin hashchange')}});
  return {acciones,hash:location.hash,vista:currentView()};
 })()`);
 assert.deepEqual(Array.from(r.acciones),['sin hashchange','scroll','focus']);assert.equal(r.hash,"#rutas");assert.equal(r.vista,"rutas");
});
