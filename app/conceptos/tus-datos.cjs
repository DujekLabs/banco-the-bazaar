"use strict";
const {clonar,exito,fallo}=require("../comunes/base.cjs");
function exportar({mesa,archivo,traza}){return exito({documento:{formato:"banco-datos-2",mesa:clonar(mesa),builds:clonar(archivo),traza:clonar(traza)}});}
function autorizarBorrado({confirmado}){return confirmado===true?exito({confirmado:true}):fallo("cancelado","No se ha borrado nada.");}
module.exports={exportar,autorizarBorrado};
