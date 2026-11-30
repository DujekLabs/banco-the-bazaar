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
  for (const file of ["datos.js", "modelo.js", "catalogo.js", "mesa.js", "fichas.js"]) {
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
