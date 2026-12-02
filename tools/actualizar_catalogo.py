"""Renueva las colecciones del Banco desde el mismo lote de la caché local."""

import argparse
import hashlib
import json
import re
import shutil
from datetime import date
from pathlib import Path
from tempfile import mkdtemp

from incorporar_dooley import conservar_rareza, ficha, leer_cliente, referencias_de, sha256
from preparar_web import BANCO, datos_web, leer_lote


def referencias_sin_cambios(anterior, actual, fuente, traducciones):
    anteriores = {ref["clave"]: ref for ref in referencias_de(anterior)}
    tooltips = (fuente.get("Localization") or {}).get("Tooltips") or []
    textos = {t["Content"]["Key"]: t["Content"]["Text"] for t in tooltips}
    conservadas = set()
    for ref in actual["referencias_textos"]:
        clave = ref["clave"]
        es, en = traducciones.get(clave), textos[clave]
        huella = hashlib.sha256(json.dumps([es, en]).encode("utf-8")).hexdigest()
        ref["huella_texto"] = huella
        previa = anteriores.get(clave, {})
        if (previa.get("tipo") == ref["tipo"] and
                (previa.get("huella_texto") == huella or
                 ("es" in previa and (previa["es"], previa.get("en")) == (es, en)))):
            conservadas.add(clave)
    return conservadas


def conservar_redaccion(anteriores, actuales):
    cifras = re.compile(r"-?\d+(?:[,.]\d+)?")
    return [anterior if cifras.findall(anterior["texto"]) == cifras.findall(actual["texto"])
            else actual for anterior, actual in zip(anteriores, actuales, strict=True)]


def conservar_textos(anterior, actual, fuente, traducciones):
    conservadas = referencias_sin_cambios(anterior, actual, fuente, traducciones)
    niveles_iguales = set()
    for nombre, nivel in actual["rareza"].items():
        antes = anterior["rareza"].get(nombre, {})
        if antes.get("historica") or antes.get("atributos_base") != nivel["atributos_base"]:
            continue
        niveles_iguales.add(nombre)
        antes_claves = [referencias_de(anterior)[i]["clave"] for i in antes["indices_textos"]]
        claves = [actual["referencias_textos"][i]["clave"] for i in nivel["indices_textos"]]
        if claves == antes_claves and conservadas.issuperset(claves):
            nivel["efectos"] = conservar_redaccion(antes["efectos"], nivel["efectos"])
    for nombre, encanto in actual["encantamientos"].items():
        antes = anterior["encantamientos"].get(nombre, {})
        claves = [ref["clave"] for ref in encanto["referencias_textos"]]
        iguales = referencias_sin_cambios(antes, encanto, fuente["Enchantments"][nombre], traducciones)
        if claves == [ref["clave"] for ref in referencias_de(antes)] and iguales.issuperset(claves):
            for rareza in niveles_iguales.intersection(antes.get("por_rareza", {})):
                encanto["por_rareza"][rareza] = conservar_redaccion(antes["por_rareza"][rareza], encanto["por_rareza"][rareza])


def regenerar(carta, traducciones, marcador, anterior, fecha, *, compacto):
    actual = ficha(carta, traducciones, marcador, compacto=compacto)
    if not compacto:
        huella = hashlib.sha256(json.dumps(carta, sort_keys=True).encode("utf-8")).hexdigest()
        actual["huella_cliente"] = huella
        texto_previo = anterior if anterior and anterior.get("huella_cliente", huella) == huella else None
        conservar_textos(texto_previo or {"rareza": {}, "encantamientos": {}}, actual, carta, traducciones)
    if anterior is not None:
        for campo in ("imagen", "arte_pendiente", "fuente_arte", "descripcion", "ambientacion"):
            if campo in anterior:
                actual[campo] = anterior[campo]
            else:
                actual.pop(campo, None)
        conservar_rareza(anterior, actual, fecha)
    return actual


def pertenece(carta, heroes):
    return (carta.get("Type") in ("Item", "Skill")
            and carta.get("SpawningEligibility") in ("Always", "GuidOnly")
            and bool(heroes.intersection(carta.get("Heroes") or [])))


def metadatos_del_lote(db, tr):
    return {"sha256_datos": sha256(db), "sha256_traduccion": sha256(tr)}


def generar_colecciones(cache):
    lote_anterior = leer_lote()
    db, tr = cache / "GameData.db", cache / "translations/es-ES.bytes"
    huellas = metadatos_del_lote(db, tr)
    origen, traducciones = leer_cliente(db, tr)
    if huellas != metadatos_del_lote(db, tr):
        raise ValueError("La caché cambió durante la lectura")

    manifiesto_cliente = json.loads((cache / "manifest.json").read_text(encoding="utf-8"))
    etag = manifiesto_cliente["Entries"]["GameData"]["ETag"].strip('"')
    if not re.fullmatch(r"[a-f0-9]{32}", etag):
        raise ValueError("El ETag de la caché no tiene el formato esperado")
    fecha = lote_anterior["consulta"] if all(lote_anterior[k] == v for k, v in huellas.items()) else date.today().isoformat()
    colecciones = json.loads((BANCO / "colecciones.json").read_text(encoding="utf-8"))["colecciones"]
    marcador = sha256(BANCO / "imagenes/arte-pendiente.webp")
    ids_antiguos = {c["id"] for c in lote_anterior["cartas"]}
    cartas = {fila["Id"]: fila for fila in origen}
    if len(cartas) != len(origen) or not ids_antiguos.issubset(cartas):
        raise ValueError("La caché contiene IDs duplicados o le faltan fichas del Banco")

    salida = {}
    nuevas = set()
    for indice, entrada in enumerate(colecciones):
        ruta = BANCO / entrada["archivo"]
        coleccion = json.loads(ruta.read_text(encoding="utf-8"))
        previa = {c["id"]: c for c in coleccion["cartas"]}
        heroes = set(entrada["heroes"]) | ({"Common"} if indice == 0 else set())
        ids = set(previa)
        encontrados = {id_carta for id_carta, carta in cartas.items() if pertenece(carta, heroes)}
        ids_nuevos = encontrados - ids_antiguos - nuevas
        nuevas.update(ids_nuevos)
        normalizadas = [regenerar(cartas[k], traducciones, marcador, previa.get(k), coleccion["consulta"],
                                  compacto=ruta.name != "catalogo-es.json") for k in ids | ids_nuevos]
        coleccion.update(huellas, consulta=fecha, etag_datos=etag,
                         cartas=sorted(normalizadas, key=lambda c: (c["nombre"].casefold(), c["id"])))
        salida[ruta] = coleccion

    seleccion = [carta for coleccion in salida.values() for carta in coleccion["cartas"]]
    datos_web({**huellas, "consulta": fecha, "cartas": seleccion,
               "heroes_disponibles": lote_anterior["heroes_disponibles"]})
    return salida, fecha, len(seleccion), len(nuevas)


def guardar_colecciones(colecciones):
    directorio = Path(mkdtemp(prefix="actualizar-catalogo-", dir=BANCO))
    conservar_copias = False
    try:
        reemplazos = []
        for ruta, datos in colecciones.items():
            anterior = directorio / (ruta.name + ".original")
            anterior.write_bytes(ruta.read_bytes())
            nuevo = directorio / ruta.name
            nuevo.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + "\n",
                             encoding="utf-8", newline="\n")
            reemplazos.append((ruta, anterior, nuevo))

        try:
            for ruta, _, nuevo in reemplazos:
                nuevo.replace(ruta)
        except (OSError, KeyboardInterrupt):
            try:
                for ruta, anterior, nuevo in reversed(reemplazos):
                    if not nuevo.exists():
                        anterior.replace(ruta)
            except (OSError, KeyboardInterrupt) as error:
                conservar_copias = True
                raise RuntimeError(f"No se pudo restaurar el lote. Copias de recuperación en {directorio}") from error
            raise
    finally:
        if not conservar_copias:
            shutil.rmtree(directorio)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    args = parser.parse_args()
    colecciones, fecha, total, nuevas = generar_colecciones(args.cache.resolve())
    guardar_colecciones(colecciones)
    print(f"Lote {fecha}: {total} fichas ({nuevas} nuevas)")
