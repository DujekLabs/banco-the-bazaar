"use strict";
const {exito,fallo}=require("../comunes/base.cjs");

const servidor="https://api.github.com";
const repositorio="/repos/DujekLabs/banco-the-bazaar";
const publicador={login:"Dujekunbrazo",id:243517237};
const prefijoTitulo="[Build] ";
const enlaceToken="https://github.com/settings/personal-access-tokens/new?name=Publicar+builds&target_name=DujekLabs&issues=write&expires_in=7";
const porPagina=30;

function crearBancoBuilds({pedir}){
 let credencial=null;
 let publicando=false;
 let conexion=0;
 const confirmadas=new Map();
 const inciertas=new Set();
 const numeroValido=n=>Number.isSafeInteger(n)&&n>0;
 async function solicitud(ruta,{token,body}={}){
  try{
   const respuesta=await pedir(servidor+ruta,{
    method:body?"POST":"GET",redirect:"error",credentials:"omit",referrerPolicy:"no-referrer",
    headers:{
     Accept:"application/vnd.github+json",
     ...(token?{Authorization:`Bearer ${token}`}:{}),
     ...(body?{"Content-Type":"application/json"}:{})
    },
    ...(body?{body:JSON.stringify(body)}:{cache:"no-cache"}),
    signal:AbortSignal.timeout(12000)
   });
   if(!respuesta.ok){
    const agotado=respuesta.status===429||respuesta.headers.get("x-ratelimit-remaining")==="0";
    return fallo(respuesta.status,agotado?"GitHub ha limitado las consultas. Vuelve a intentarlo más tarde.":"GitHub no ha podido completar la solicitud.");
   }
   const mas=Boolean(respuesta.headers.get("link")?.includes('rel="next"'));
   return exito({datos:await respuesta.json(),mas});
  }catch{
   return fallo("red","GitHub no está disponible en este momento.");
  }
 }
 const conectado=()=>credencial!==null;
 function desconectar(){conexion++;credencial=null;}
 async function conectar(entrada){
  desconectar();
  const actual=conexion;
  const token=entrada.trim();
  if(!/^github_pat_[A-Za-z0-9_]{20,250}$/.test(token)){
   return fallo("token_invalido","Usa un token de GitHub de acceso específico para este repositorio.");
  }
  const r=await solicitud("/user",{token});
  if(actual!==conexion)return fallo("sesion_cambiada","La sesión de publicación ha cambiado.");
  if(!r.ok&&r.codigo==="red")return r;
  if(!r.ok||r.datos?.id!==publicador.id){
   return fallo("cuenta_invalida","Conecta el token de la cuenta Dujekunbrazo.");
  }
  credencial=token;
  return exito({});
 }
 function interpretar(entrada){
  if(!entrada||entrada.pull_request||entrada.user?.id!==publicador.id||entrada.state!=="open"||
   !numeroValido(entrada.number)||typeof entrada.title!=="string"||!entrada.title.startsWith(prefijoTitulo))return null;
  if(typeof entrada.body!=="string"||!entrada.body.startsWith("TB1."))return null;
  return {numero:entrada.number,codigo:entrada.body};
 }
 async function consultar(pagina=1){
  if(!numeroValido(pagina))return fallo("pagina_invalida","La página no es válida.");
  const r=await solicitud(`${repositorio}/issues?state=open&creator=${publicador.login}&per_page=${porPagina}&page=${pagina}`);
  if(!r.ok)return r;
  if(!Array.isArray(r.datos))return fallo("banco_invalido","El banco no se pudo leer.");
  return exito({builds:r.datos.map(interpretar).filter(Boolean),mas:r.mas});
 }
 async function abrir(numero){
  if(!numeroValido(numero))return fallo("enlace_invalido","El enlace de build no es válido.");
  const r=await solicitud(`${repositorio}/issues/${numero}`);
  if(!r.ok&&r.codigo!==404)return r;
  const build=r.ok&&interpretar(r.datos);
  return build?exito({build}):fallo("build_ausente","Esta build ya no está disponible en el banco.");
 }
 async function publicar(codigo){
  const token=credencial;
  if(!token)return fallo("sin_sesion","Conecta tu cuenta de GitHub para publicar.");
  if(publicando)return fallo("en_curso","Ya se está publicando una build.");
  publicando=true;
  try{
   const numero=confirmadas.get(codigo);
   if(numero){
    const anterior=await abrir(numero);
    if(anterior.ok&&anterior.build.codigo===codigo)return anterior;
    if(!anterior.ok&&anterior.codigo!=="build_ausente")return anterior;
    confirmadas.delete(codigo);
   }
   if(inciertas.has(codigo)){
    const recientes=await consultar();
    if(!recientes.ok)return recientes;
    const encontrada=recientes.builds.find(entrada=>entrada.codigo===codigo);
    if(!encontrada)return fallo("sin_confirmacion","GitHub todavía no confirma el envío anterior. Comprueba el banco antes de volver a intentarlo en una sesión nueva.");
    inciertas.delete(codigo);
    confirmadas.set(codigo,encontrada.numero);
    return exito({build:encontrada});
   }
   if(token!==credencial)return fallo("sesion_cambiada","La sesión de publicación ha cambiado.");
   const r=await solicitud(`${repositorio}/issues`,{
    token,
    body:{title:prefijoTitulo+"Publicación",body:codigo}
   });
   if(!r.ok){
    if(r.codigo===401&&token===credencial)desconectar();
    if(r.codigo==="red"||r.codigo>=500){
     inciertas.add(codigo);
     return fallo("sin_confirmacion","GitHub no confirmó la publicación. Pulsa de nuevo para comprobar si se registró.");
    }
    if([401,403,404].includes(r.codigo))return fallo("sin_permiso","GitHub no permite publicar. Comprueba el acceso de escritura a Issues.");
    return r;
   }
   const publicada=interpretar(r.datos);
   if(!publicada||publicada.codigo!==codigo){
    inciertas.add(codigo);
    return fallo("sin_confirmacion","GitHub no confirmó la ficha. Comprueba el banco antes de repetir la publicación.");
   }
   confirmadas.set(codigo,publicada.numero);
   return exito({build:publicada});
  }finally{publicando=false;}
 }
 return Object.freeze({conectar,conectado,desconectar,consultar,abrir,publicar,enlaceToken});
}

module.exports={crearBancoBuilds};
