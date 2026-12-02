const parches = require("../conceptos/parches.cjs");
const fechaDeParche = new Intl.DateTimeFormat("es-ES", {dateStyle: "medium", timeZone: "UTC"});

function parchesView(){
 const notas=parches.notas.map(({titulo,enlace,publicado})=>`<li>
  <a href="${esc(enlace)}" lang="en">${esc(titulo)}</a>
  <time datetime="${esc(publicado)}">${fechaDeParche.format(new Date(publicado))}</time></li>`).join("");
 $("#parches").innerHTML=`<div class="page-head"><h1>Parches oficiales</h1></div>
 <div class="panel patch-feed"><p>Notas de Tempo en Steam. Consulta del <time datetime="${esc(parches.consultado)}">${fechaDeParche.format(new Date(parches.consultado))}</time>.</p>
 <ul class="patch-list">${notas}</ul>
 <div class="patch-links"><a href="${esc(parches.historial)}">Ver historial en Steam</a><a href="${esc(parches.rss)}">Suscribirse al RSS oficial</a></div></div>`;
}
