"""Genera la copia pública de las notas de parche del RSS oficial de Steam."""

import json
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import HTTPRedirectHandler, build_opener
from xml.etree import ElementTree


DESTINO = Path(__file__).resolve().parents[1] / "app/conceptos/parches.cjs"
RSS = "https://store.steampowered.com/feeds/news/app/1617400/"
HISTORIAL = "https://store.steampowered.com/news/app/1617400"
LIMITE_BYTES = 2 * 1024 * 1024
TITULO_PARCHE = re.compile(r"^(?:the bazaar\s+)?(?:patch(?: notes)?\s+\d+\.\d+\b|hotfix\b)", re.I)
ENLACE_NOTA = re.compile(re.escape(HISTORIAL) + r"/view/([0-9]{1,24})")


class SinRedirecciones(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class RSSSinDTD(ElementTree.TreeBuilder):
    def doctype(self, name, pubid, system):
        raise ValueError("El RSS declara un DTD")


def notas_de_parche(contenido):
    if len(contenido) > LIMITE_BYTES:
        raise ValueError("El RSS supera el tamaño permitido")
    parser = ElementTree.XMLParser(target=RSSSinDTD())
    canal = ElementTree.fromstring(contenido, parser=parser).find("channel")
    if canal is None:
        raise ValueError("El RSS no contiene un canal")

    notas = {}
    for entrada in canal.findall("item"):
        titulo = " ".join(entrada.findtext("title", "").split())
        if not TITULO_PARCHE.match(titulo):
            continue
        enlace = entrada.findtext("link", "").strip()
        publicacion = parsedate_to_datetime(entrada.findtext("pubDate", ""))
        identificador = ENLACE_NOTA.fullmatch(enlace)
        if not identificador or not publicacion.tzinfo or len(titulo) > 160:
            raise ValueError("Una nota de parche contiene metadatos inesperados")
        notas[identificador[1]] = {
            "titulo": titulo, "enlace": enlace,
            "publicado": publicacion.astimezone(timezone.utc).isoformat(timespec="seconds"),
        }
    if not notas:
        raise ValueError("Steam no devolvió notas de parche válidas")
    return sorted(notas.values(), key=lambda nota: nota["publicado"], reverse=True)


def actualizar():
    with build_opener(SinRedirecciones()).open(RSS, timeout=20) as respuesta:
        notas = notas_de_parche(respuesta.read(LIMITE_BYTES + 1))
    datos = {"rss": RSS, "historial": HISTORIAL,
             "consultado": datetime.now(timezone.utc).date().isoformat(), "notas": notas}
    contenido = json.dumps(datos, ensure_ascii=True, indent=2).replace("<", "\\u003c")
    temporal = None
    try:
        with NamedTemporaryFile(dir=DESTINO.parent, delete=False, mode="w",
                                encoding="utf-8", newline="\n") as archivo:
            temporal = Path(archivo.name)
            archivo.write("// Generado por tools/actualizar_parches.py desde el RSS de Steam.\n")
            archivo.write(f"module.exports = {contenido};\n")
        temporal.replace(DESTINO)
    finally:
        if temporal is not None:
            temporal.unlink(missing_ok=True)
    print(f"Copia de Steam actualizada con {len(notas)} notas de parche")


if __name__ == "__main__":
    actualizar()
