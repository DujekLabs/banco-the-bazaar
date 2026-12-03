"""Ensamblado determinista para abrir index.html también con file://, sin dependencias externas."""
import hashlib
import re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/"app"
FRAGMENTOS=("entorno.js","catalogo.js","lectura-vista.js","mesa.js","builds-compartidas.js","fichas.js","rutas-vista.js","parches.js","inicio.js")

def ensamblar(datos=None):
    modules=[APP/"datos.js",*sorted((APP/"comunes").glob("*.cjs")),*sorted((APP/"conceptos").glob("*.cjs")),*sorted((APP/"sincronizaciones").glob("*.cjs"))]
    parts=['// Generado por tools/ensamblar_web.py. Editar los módulos fuente.\n(()=>{"use strict";\nconst modules=Object.create(null),cache=Object.create(null);\n']
    for p in modules:
        name=p.relative_to(APP).as_posix()
        code=datos if datos is not None and name=="datos.js" else p.read_text(encoding="utf-8-sig")
        parts.append(f'modules[{name!r}]=(module,exports,require)=>{{\n{code}\n}};\n')
    parts.append("""function resolver(base,relative){
 const pieces=base.split("/");pieces.pop();
 for(const part of relative.split("/")){if(part==="..")pieces.pop();else if(part!==".")pieces.push(part);}
 return pieces.join("/");
}
function cargar(id){if(cache[id])return cache[id].exports;
 if(!modules[id])throw Error("Módulo no encontrado: "+id);
 const m={exports:{}};cache[id]=m;modules[id](m,m.exports,relative=>cargar(resolver(id,relative)));return m.exports;
}
const require=relative=>cargar(resolver("composicion/entorno.js",relative));
""")
    for name in FRAGMENTOS:
        parts.append(f"\n// composicion/{name}\n"+(APP/"composicion"/name).read_text(encoding="utf-8-sig"))
    parts.append("\n})();\n")
    return "".join(parts)

def actualizar_aplicacion():
    js=ensamblar()
    (APP/"aplicacion.js").write_text(js,encoding="utf-8",newline="\n")
    css=b"".join((APP/n).read_bytes() for n in ("estilos.css","juego.css","rutas.css"))
    v=hashlib.sha256(js.encode()+css).hexdigest()[:8]
    p=ROOT/"index.html"
    html=p.read_text(encoding="utf-8-sig")
    html=re.sub(r'<script defer src="app/[^"]+"></script>\n?', "", html)
    html=re.sub(r'(href="app/[^"?]+)\?v=[^"]+',rf'\g<1>?v={v}',html)
    html=re.sub(r'id="version"(?: data-build="[a-f0-9]{8}")?',f'id="version" data-build="{v}"',html)
    html=html.replace("</head>",f'<script defer src="app/aplicacion.js?v={v}"></script>\n</head>')
    p.write_text(html,encoding="utf-8",newline="\n")
    return v

if __name__=="__main__":
    print("Versión local:",actualizar_aplicacion())
