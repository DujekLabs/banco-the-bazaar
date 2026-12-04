"""Construye los datos de consulta a partir del banco local y, opcionalmente, el HTML portátil."""
import argparse
import base64
import csv
import hashlib
import io
import json
import math
import re
from pathlib import Path
from datetime import date
from uuid import UUID

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
BANCO = ROOT / "banco"
PREFIX = "module.exports = "
from ensamblar_web import ensamblar, actualizar_aplicacion

def leer_lote(omitir=None):
    """Cada ID pertenece a una única colección del banco, todas del mismo lote."""
    manifest = json.loads((BANCO / "colecciones.json").read_text(encoding="utf-8"))
    fichas, heroes, ids = [], [], set()
    fuente = None
    for entrada in manifest["colecciones"]:
        archivo = entrada["archivo"]
        if archivo == omitir:
            continue
        if not re.fullmatch(r"catalogo(?:-[a-z]+)?-es\.json", archivo):
            raise ValueError(f"Colección desconocida: {archivo}")
        coleccion = json.loads((BANCO / archivo).read_text(encoding="utf-8"))
        if fuente is None:
            fuente = {k: v for k, v in coleccion.items() if k != "cartas"}
        if any(coleccion[k] != fuente[k] for k in ("sha256_datos", "sha256_traduccion")):
            raise ValueError(f"Colección de otro lote: {archivo}")
        for carta in coleccion["cartas"]:
            if carta["id"] in ids:
                raise ValueError(f"ID duplicado en el banco: {carta['id']}")
            ids.add(carta["id"])
            fichas.append(carta)
        heroes.extend(h for h in entrada["heroes"] if h not in heroes)
    if fuente is None:
        raise ValueError("El banco no tiene ninguna colección")
    return {**fuente, "heroes_disponibles": heroes,
            "cartas": sorted(fichas, key=lambda c: (c["nombre"].casefold(), c["id"]))}


def datos_web(fuente=None):
    if fuente is None:
        fuente = leer_lote()
    cartas = []
    for carta in fuente["cartas"]:
        if str(UUID(carta["id"])) != carta["id"]:
            raise ValueError("El ID de una carta debe ser un UUID canónico")
        referencias = carta.get("referencias_textos", carta.get("textos_originales"))
        rarezas = {}
        for nombre, nivel in carta["rareza"].items():
            lineas = []
            for indice, efecto in zip(nivel["indices_textos"], nivel["efectos"], strict=True):
                lineas.append([referencias[indice]["tipo"], efecto["texto"]])
            rarezas[nombre] = {"efectos": lineas, "segundos": nivel.get("enfriamiento_s")}
            atributos = nivel.get("atributos_base", {})
            for origen, destino, minimo in (("AmmoMax", "municion", 0), ("Multicast", "multilanzamiento", 1)):
                valor = atributos.get(origen)
                if type(valor) is int and valor > minimo:
                    rarezas[nombre][destino] = valor
            probabilidad = atributos.get("CritChance")
            if type(probabilidad) in (int, float) and math.isfinite(probabilidad) and probabilidad > 0:
                rarezas[nombre]["criticoBase"] = probabilidad
            for campo in ("accion_critica", "reglas_critico"):
                if campo in nivel:
                    rarezas[nombre][campo] = nivel[campo]
            if "historica" in nivel:
                rarezas[nombre]["historica"] = nivel["historica"]
        encantamientos = {
            nombre: {rareza: [e["texto"] for e in efectos] for rareza, efectos in valores["por_rareza"].items()}
            for nombre, valores in carta["encantamientos"].items()
        }
        critico_encantamientos = {
            nombre: {campo: valores[campo] for campo in ("accion_critica", "reglas_critico") if campo in valores}
            for nombre, valores in carta["encantamientos"].items()
            if "accion_critica" in valores or "reglas_critico" in valores
        }
        imagen = BANCO / carta["imagen"]
        if not imagen.is_file():
            raise FileNotFoundError(imagen)
        nota = carta.get("descripcion") or carta.get("ambientacion") or ""
        historicas = [f"{nombre} es una variante histórica del {date.fromisoformat(nivel['historica']):%d/%m/%Y} "
                      "conservada para partidas guardadas."
                      for nombre, nivel in carta["rareza"].items() if "historica" in nivel]
        cartas.append({
            "id": carta["id"], "es": carta["nombre"], "en": carta["nombre_en"],
            "tipo": carta["tipo"], "heroes": carta["heroes"], "tags": carta["etiquetas"],
            "size": carta["huecos"], "especial": carta["aparicion"] == "GuidOnly",
            "base": carta["rareza_inicial"], "tiers": rarezas, "ench": encantamientos,
            "img": "banco/" + carta["imagen"], "artePendiente": bool(carta.get("arte_pendiente")),
            "nota": " ".join(filter(None, [nota, *historicas])),
        })
        if critico_encantamientos:
            cartas[-1]["criticoEncantos"] = critico_encantamientos
    version = hashlib.sha256((fuente["sha256_datos"] + fuente["sha256_traduccion"]).encode()).hexdigest()[:16]
    return {"version": version, "fecha": fuente["consulta"], "heroes": fuente["heroes_disponibles"], "cartas": cartas}

def script(datos):
    return PREFIX + json.dumps(datos, ensure_ascii=False, separators=(",", ":")).replace("<",r"\u003c") + ";\n"

def escribir(ruta, contenido):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(ruta.suffix + ".tmp")
    temporal.write_text(contenido, encoding="utf-8", newline="\n")
    temporal.replace(ruta)


def exportar_descripciones(fuente):
    memoria = io.StringIO(newline="")
    tabla = csv.writer(memoria, delimiter=";", lineterminator="\n")
    tabla.writerow(["Nombre", "Tipo", "Héroes", "Disponibilidad en el cliente", "Rareza", "Enfriamiento (s)",
                    "Efectos", "Nombre inglés", "ID", "Imagen", "Rareza de aparición"])
    for carta in fuente["cartas"]:
        for tier, nivel in carta["rareza"].items():
            tabla.writerow([carta["nombre"], carta["tipo"], ", ".join(carta["heroes"]), carta["aparicion"], tier,
                            nivel.get("enfriamiento_s", ""), " | ".join(e["texto"] for e in nivel["efectos"]),
                            carta["nombre_en"], carta["id"], carta["imagen"], carta["rareza_inicial"]])
    escribir(BANCO / "descripciones-local-es.csv", "\ufeff" + memoria.getvalue())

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
    fuente = leer_lote()
    banco = datos_web(fuente)
    exportar_descripciones(fuente)
    actualizar(banco)
    actualizar_aplicacion()
    if args.portatil:
        portatil(banco, args.portatil)
