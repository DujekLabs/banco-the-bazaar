"use strict";
const {readFileSync}=require("node:fs");
const {crearBanco}=require("../app/conceptos/banco.cjs");
const {crearPartida}=require("../app/conceptos/partida.cjs");
const {crearIntercambioBuild}=require("../app/conceptos/intercambio-build.cjs");
const {crearCompartirBuild}=require("../app/sincronizaciones/compartir-build.cjs");

function principal(ruta){
 if(!ruta)throw Error("Uso: node tools/codigo_build.cjs build.json");
 const banco=crearBanco(require("../app/datos.js"));
 const {version,heroes,cartas}=banco.consultar();
 const partida=crearPartida({referencias:banco.referencias(),version,rarezas:banco.rarezas,validarVariante:banco.validarVariante,heroes});
 const porId=new Map(cartas.map(carta=>[carta.id,carta]));
 const intercambio=crearIntercambioBuild({referencia:id=>porId.get(id)});
 const compartir=crearCompartirBuild({intercambio,validar:partida.validar});
 const entrada=JSON.parse(readFileSync(ruta,"utf8").replace(/^\uFEFF/,""));
 const r=compartir.codificar(entrada);
 if(!r.ok)throw Error(r.mensaje);
 process.stdout.write(r.codigo+"\n");
}

try{principal(process.argv[2]);}
catch(error){process.stderr.write(error.message+"\n");process.exitCode=1;}
