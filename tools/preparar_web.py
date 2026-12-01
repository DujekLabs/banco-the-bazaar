"""Construye los datos de consulta a partir del banco local y, opcionalmente, el HTML portátil."""
import argparse
import base64
import hashlib
import io
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
BANCO = ROOT / "banco"
PREFIX = "module.exports = "
from ensamblar_web import ensamblar, actualizar_aplicacion

def datos_web():
    fuente = json.loads((BANCO / "catalogo-es.json").read_text(encoding="utf-8"))
    cartas = []
    for carta in fuente["cartas"]:
        rarezas = {}
        for nombre, nivel in carta["rareza"].items():
            lineas = []
            for indice, efecto in zip(nivel["indices_textos"], nivel["efectos"], strict=True):
                lineas.append([carta["textos_originales"][indice]["tipo"], efecto["texto"]])
            rarezas[nombre] = {"efectos": lineas, "segundos": nivel.get("enfriamiento_s")}
        encantamientos = {
            nombre: {rareza: [e["texto"] for e in efectos] for rareza, efectos in valores["por_rareza"].items()}
            for nombre, valores in carta["encantamientos"].items()
        }
        imagen = BANCO / carta["imagen"]
        if not imagen.is_file():
            raise FileNotFoundError(imagen)
        cartas.append({
            "id": carta["id"], "es": carta["nombre"], "en": carta["nombre_en"],
            "tipo": carta["tipo"], "heroes": carta["heroes"], "tags": carta["etiquetas"],
            "size": carta["huecos"], "especial": carta["aparicion"] == "GuidOnly",
            "base": carta["rareza_inicial"], "tiers": rarezas, "ench": encantamientos,
            "img": "banco/" + carta["imagen"], "nota": carta.get("descripcion") or carta.get("ambientacion") or "",
        })
    version = hashlib.sha256((fuente["sha256_datos"] + fuente["sha256_traduccion"]).encode()).hexdigest()[:16]
    return {"version": version, "fecha": fuente["consulta"], "cartas": cartas}

def script(datos):
    return PREFIX + json.dumps(datos, ensure_ascii=False, separators=(",", ":")).replace("<",r"\u003c") + ";\n"

def escribir(ruta, contenido):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(ruta.suffix + ".tmp")
    temporal.write_text(contenido, encoding="utf-8", newline="\n")
    temporal.replace(ruta)

def actualizar(datos):
    archivo = APP / "datos.js"
    if archivo.exists():
        anterior = archivo.read_text(encoding="utf-8")
        previo = json.loads(anterior.removeprefix(PREFIX).removeprefix("window.BANCO = ").strip().removesuffix(";"))
        if previo["version"] != datos["version"]:
            escribir(BANCO / "versiones" / previo["version"] / "datos.js", anterior)
    escribir(archivo, script(datos))

def portatil(datos, destino):
    from PIL import Image
    for carta in datos["cartas"]:
        with Image.open(ROOT / carta["img"]) as imagen:
            imagen.thumbnail((448, 448), Image.Resampling.LANCZOS)
            memoria = io.BytesIO()
            imagen.save(memoria, format="WEBP", quality=80, method=4)
        carta["img"] = "data:image/webp;base64," + base64.b64encode(memoria.getvalue()).decode("ascii")
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    def inline_stylesheet(match):
        path = ROOT / match[1].split("?", 1)[0]
        def inline_asset(asset):
            image = (path.parent / asset[1]).read_bytes()
            return "url(data:image/webp;base64," + base64.b64encode(image).decode("ascii") + ")"
        css = re.sub(r"url\((interfaz/[a-z0-9-]+\.webp)\)", inline_asset, path.read_text(encoding="utf-8"))
        return "<style>" + css + "</style>"
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_stylesheet, html)
    # Inline scripts run after the DOM, matching the deferred files in the normal entry point.
    archivos = re.findall(r'<script defer src="([^"]+)"></script>', html)
    html = re.sub(r'<script defer src="[^"]+"></script>\n?', '', html)
    partes = []
    for referencia in archivos:
        nombre = referencia.split("?", 1)[0]
        js = ensamblar(script(datos)) if nombre == "app/aplicacion.js" else (ROOT / nombre).read_text(encoding="utf-8")
        partes.append("<script>" + js.replace("</script",r"<\/script") + "</script>")
    escribir(destino, html.replace("</body>", "\n".join(partes) + "\n</body>"))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--portatil", type=Path, help="Destino del HTML autónomo con imágenes de hasta 448 px")
    args = parser.parse_args()
    banco = datos_web()
    actualizar(banco)
    actualizar_aplicacion()
    if args.portatil:
        portatil(banco, args.portatil)
