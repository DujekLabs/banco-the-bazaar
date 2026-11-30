const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function app() {
  const context = vm.createContext({
    localStorage: { getItem: () => null },
    structuredClone,
    document: {
      createElement: () => ({ setAttribute() {} }),
      body: { append() {} },
      addEventListener() {},
    },
    addEventListener() {},
  });
  context.window = context;
  for (const file of ["datos.js", "modelo.js", "catalogo.js", "lectura.js", "mesa.js", "fichas.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app", file), "utf8"), context, { filename: file });
  }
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
