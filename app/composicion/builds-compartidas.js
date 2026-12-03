"use strict";
const direccionBanco="https://dujeklabs.github.io/banco-the-bazaar/";
const puedePublicarBuild=()=>[direccionBanco,direccionBanco+"index.html"].includes(location.origin+location.pathname);
const buildsPublicas=new Map();
const listaPublica={pagina:0,mas:true,cargando:false,error:"",consulta:""};
let buildImportada=null, textoBuildImportada="", cargaPublica=null, vistaPublica=null, recienPublicada=null, envioBuild=false;

const enlaceBuildPublica=numero=>`${direccionBanco}#builds/publica/${numero}`;
const rutaBuildPublica=()=>location.hash.startsWith("#builds/publica/");
const volverABuilds=()=>`<button class="text-btn back" data-act="allBuilds">${icon("left")} Todas las builds</button>`;

function formularioCodigoBuild(){
 return `<section class="panel build-import" aria-labelledby="importar-build-titulo">
  <h2 id="importar-build-titulo">Importar build</h2>
  <label for="codigo-build">Pega el código de la build</label>
  <textarea id="codigo-build" rows="2" maxlength="${intercambioBuild.maxCodigo}" spellcheck="false" aria-describedby="codigo-build-estado"></textarea>
  <p id="codigo-build-estado" class="quiet" role="status"></p>
 </section><div id="build-importada"></div>`;
}

function controlesPublicar(){
 if(!puedePublicarBuild()){
  return `<p><a href="${direccionBanco}#builds">Abre la web publicada para publicar tu build</a>.</p>`;
 }
 if(bancoBuilds.conectado()){
  return `<div class="action-row"><button class="primary" data-act="publicarBuild" ${envioBuild?"disabled":""}>${envioBuild?"Publicando…":"Publicar build"}</button><button class="text-btn" data-act="desconectarBuild" ${envioBuild?"disabled":""}>Desconectar GitHub</button></div><p class="quiet">La mesa y las notas se mostrarán en el banco público.</p><p id="estado-publicacion" role="status"></p>`;
 }
 return `<details class="build-publicar"><summary>Conectar GitHub para publicar</summary>
  <p><a href="${bancoBuilds.enlaceToken}" target="_blank" rel="noopener noreferrer">Crea el token de publicación en GitHub</a> con la cuenta Dujekunbrazo. El enlace prepara siete días y el permiso Issues de escritura. En «Only select repositories», elige solo banco-the-bazaar. El token se usa hasta que cierres o recargues esta página.</p>
  <form id="conectar-build-form" autocomplete="off">
   <label for="build-token">Token de GitHub</label>
   <div class="action-row"><input id="build-token" type="password" maxlength="261" autocomplete="off" aria-describedby="estado-publicacion" required><button class="outline" type="submit">Conectar</button></div>
  </form>
  <p id="estado-publicacion" role="status"></p>
 </details>`;
}

function pintarBuildImportada(){
 const panel=$("#build-importada");
 if(!panel)return;
 vistaPublica=null;
 previewRun=buildImportada?.mesa||null;
 panel.innerHTML=buildImportada?detalleBuild({
  p:buildImportada.mesa,
  pendientes:buildImportada.pendientes,
  origen:"importada",
  acciones:controlesPublicar()
 }):"";
 paintArt(panel);
}

function leerBuildPegada(entrada){
 textoBuildImportada=entrada.value;
 const r=textoBuildImportada.trim()?intercambioBuild.leer(textoBuildImportada):null;
 buildImportada=r?.ok?r:null;
 if(r&&!r.ok)entrada.setAttribute("aria-invalid","true");
 else entrada.removeAttribute("aria-invalid");
 $("#codigo-build-estado").textContent=r?.ok?"Build reconstruida.":r?.mensaje||"";
 pintarBuildImportada();
}

function restaurarBuildImportada(){
 const campo=$("#codigo-build");
 campo.value=textoBuildImportada;
 leerBuildPegada(campo);
}

function limpiarImportacionBuild(){
 buildImportada=null;
 textoBuildImportada="";
 bancoBuilds.desconectar();
}

function pintarBancoBuilds(){
 const contenedor=$("#builds-publicadas");
 if(!contenedor)return;
 const consulta=norm(listaPublica.consulta.trim());
 const builds=[...buildsPublicas.values()].sort((a,b)=>b.numero-a.numero).filter(({mesa})=>{
  const nombres=[...mesa.board,...mesa.skills].map(pieza=>cards.get(pieza.id).es);
  return norm([mesa.name,mesa.hero,mesa.notes,...nombres].join(" ")).includes(consulta);
 });
 const mensaje=listaPublica.cargando?"Cargando builds…":listaPublica.error||
  (builds.length?"":consulta?"Sin resultados entre las builds cargadas.":"Aún no hay builds publicadas.");
 $("#banco-build-estado").textContent=mensaje;
 contenedor.innerHTML=`
 ${builds.length?`<ul class="build-publicaciones">${builds.map(({numero,mesa,pendientes})=>`<li><a href="#builds/publica/${numero}">${esc(mesa.name)}</a><span>${esc(mesa.hero)} · ${mesa.board.length} objetos${pendientes.length?` · ${pendientes.length} pendientes`:""}</span></li>`).join("")}</ul>`:""}
 ${!listaPublica.cargando?`<div class="action-row">${listaPublica.mas?'<button class="outline" data-act="cargarBancoBuilds">Cargar más builds</button>':""}<button class="text-btn" data-act="actualizarBancoBuilds">Actualizar banco</button></div>`:""}`;
}

async function cargarBancoBuilds({reiniciar=false}={}){
 if(listaPublica.cargando||!reiniciar&&!listaPublica.mas)return;
 const pagina=reiniciar?1:listaPublica.pagina+1;
 listaPublica.cargando=true;
 listaPublica.error="";
 pintarBancoBuilds();
 const r=await intercambioBuild.consultar(pagina);
 if(r.ok){
  if(reiniciar)buildsPublicas.clear();
  for(const build of r.builds)buildsPublicas.set(build.numero,build);
  listaPublica.pagina=pagina;
  listaPublica.mas=r.mas;
 }else listaPublica.error=r.mensaje;
 listaPublica.cargando=false;
 pintarBancoBuilds();
}

function iniciarBancoBuilds(){
 $("#buscar-build-publica").value=listaPublica.consulta;
 cargarBancoBuilds({reiniciar:true});
}

function dibujarBuildPublica(el,build){
 vistaPublica=build;
 previewRun=build.mesa;
 el.innerHTML=volverABuilds()+detalleBuild({
  p:build.mesa,
  pendientes:build.pendientes,
  origen:"publica",
  acciones:'<div class="action-row"><button class="outline" data-act="copiarEnlaceBuild">Copiar enlace</button></div>'
 });
 paintArt(el);
}
function mostrarBuildPublica(el){
 vistaPublica=null;
 previewRun=null;
 const trozo=location.hash.slice("#builds/publica/".length);
 const numero=/^[1-9][0-9]{0,15}$/.test(trozo)?Number(trozo):0;
 const confirmada=recienPublicada;
 recienPublicada=null;
 if(confirmada?.numero===numero){
  dibujarBuildPublica(el,confirmada);
  const titulo=el.querySelector("h1");
  titulo.tabIndex=-1;
  titulo.focus({preventScroll:true});
  return;
 }
 const url=location.hash;
 el.innerHTML=volverABuilds()+'<p class="panel" id="build-publica-estado" role="status">Abriendo build…</p>';
 if(cargaPublica?.url===url)return;
 const carga={url};
 cargaPublica=carga;
 intercambioBuild.abrir(numero).then(r=>{
  if(carga!==cargaPublica)return;
  cargaPublica=null;
  if(!r.ok&&r.codigo==="build_ausente")buildsPublicas.delete(numero);
  if(location.hash!==url)return;
  if(r.ok)dibujarBuildPublica(el,r.build);
  else $("#build-publica-estado").textContent=r.mensaje;
 });
}

async function conectarPublicador(formulario){
 const token=formulario.querySelector("#build-token");
 const boton=formulario.querySelector("button");
 const valor=token.value;
 token.value="";
 boton.disabled=true;
 $("#estado-publicacion").textContent="Comprobando la cuenta…";
 const r=await bancoBuilds.conectar(valor);
 if(!formulario.isConnected){
  if(r.ok&&$("#build-importada"))pintarBuildImportada();
  return;
 }
 if(r.ok){
  pintarBuildImportada();
  $("#estado-publicacion").textContent="GitHub conectado.";
  $("#build-importada [data-act='publicarBuild']")?.focus();
 }else{
  if(["token_invalido","cuenta_invalida"].includes(r.codigo))token.setAttribute("aria-invalid","true");
  $("#estado-publicacion").textContent=r.mensaje;
  boton.disabled=false;
  token.focus();
 }
}

async function publicarBuild(){
 if(!buildImportada||envioBuild||!puedePublicarBuild())return;
 const build=buildImportada;
 const control=$("#build-importada [data-act='publicarBuild']");
 const estado=$("#estado-publicacion");
 envioBuild=true;
 control.disabled=true;
 estado.textContent="Publicando en el banco…";
 const r=await intercambioBuild.publicar(build.codigo);
 envioBuild=false;
 if(!control.isConnected&&$("#build-importada"))pintarBuildImportada();
 if(r.ok){
  buildsPublicas.set(r.build.numero,r.build);
  if(control.isConnected&&build===buildImportada){
   previewId=null;
   recienPublicada=r.build;
   go(`builds/publica/${r.build.numero}`);
  }else notice("Build publicada. Ya está en el banco.");
 }else if(control.isConnected){
  if(!bancoBuilds.conectado()){
   pintarBuildImportada();
   $("#build-importada details").open=true;
  }else control.disabled=false;
  $("#estado-publicacion").textContent=r.mensaje;
 }else notice(r.mensaje);
}

async function copiarDatoBuild(texto,etiqueta){
 const zona=$("#build-copia");
 try{
  await navigator.clipboard.writeText(texto);
  if(zona?.isConnected)zona.textContent=`${etiqueta} copiado.`;
 }catch{
  if(!zona?.isConnected)return;
  zona.innerHTML=`<label for="build-copia-texto">${etiqueta}</label><textarea id="build-copia-texto" rows="2" readonly></textarea>`;
  const campo=$("#build-copia-texto");
  campo.value=texto;
  campo.focus();
  campo.select();
 }
}

function copiarCodigoBuild(){
 if(!previewRun)return;
 const original=vistaPublica||(!previewId&&buildImportada);
 const r=intercambioBuild.codificar({mesa:previewRun,pendientes:original?.pendientes});
 if(r.ok)copiarDatoBuild(r.codigo,"Código de build");
 else notice(r.mensaje);
}
