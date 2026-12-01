"use strict";
const {clonar,exito,fallo}=require("../comunes/base.cjs");
function exportar({mesa,archivo,traza,originales=null}){return exito({documento:{formato:"banco-datos-2",mesa:clonar(mesa),builds:clonar(archivo),traza:clonar(traza),...(originales?{recuperacion:clonar(originales)}:{})}});}
function exportarOriginales({originales}){return originales?exito({documento:{formato:"banco-recuperacion-1",originales:clonar(originales)}}):fallo("originales_no_disponibles","No hay originales de recuperación disponibles.");}
function autorizarRecuperacion({confirmado}){return confirmado===true?exito({confirmado:true}):fallo("cancelado","No se ha cambiado nada.");}
function autorizarBorrado({confirmado}){return confirmado===true?exito({confirmado:true}):fallo("cancelado","No se ha borrado nada.");}
module.exports={exportar,exportarOriginales,autorizarRecuperacion,autorizarBorrado};
