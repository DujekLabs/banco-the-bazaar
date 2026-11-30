"use strict";
const clonar=valor=>structuredClone(valor);
function congelar(valor){if(valor&&typeof valor==="object"&&!Object.isFrozen(valor)){Object.values(valor).forEach(congelar);Object.freeze(valor);}return valor;}
const exito=datos=>({ok:true,...datos});
const fallo=(codigo,mensaje)=>({ok:false,codigo,mensaje});
const uid=()=>globalThis.crypto?.randomUUID?.()||("p"+Date.now().toString(36)+Math.random().toString(36).slice(2));
const norm=s=>String(s).normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("es");
const porPosicion=items=>[...items].sort((a,b)=>a.start-b.start);
module.exports={clonar,congelar,exito,fallo,uid,norm,porPosicion};
