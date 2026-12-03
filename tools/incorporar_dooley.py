"""Añade los datos mecánicos de Dooley del mismo lote local, sin copiar arte.

La caché solo se abre en modo lectura. El JSON normalizado sigue siendo la
fuente canónica; no se distribuyen la base, la localización ni las guías.
"""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from contextlib import closing
from sqlite3 import connect

from preparar_web import BANCO, escribir, leer_lote

RAREZAS = dict(Bronze="Bronce", Silver="Plata", Gold="Oro", Diamond="Diamante", Legendary="Legendaria")
TAMANOS = dict(Small=1, Medium=2, Large=3)
ATRIBUTOS = {
    "TActionPlayerDamage": "DamageAmount", "TActionPlayerShieldApply": "ShieldApplyAmount",
    "TActionPlayerBurnApply": "BurnApplyAmount", "TActionPlayerPoisonApply": "PoisonApplyAmount",
    "TActionPlayerHeal": "HealAmount", "TActionPlayerRegenApply": "RegenApplyAmount",
    "TActionCardCharge": "ChargeAmount", "TActionCardHaste": "HasteAmount",
    "TActionCardSlow": "SlowAmount", "TActionCardFreeze": "FreezeAmount",
    "TActionCardReload": "ReloadAmount", "TActionPlayerRageApply": "RageApplyAmount",
    "TActionPlayerTempoApply": "TempoApplyAmount",
}
OBJETIVOS = {f"TActionCard{accion}": atributo for accion, atributo in (
    ("Charge", "ChargeTargets"), ("Haste", "HasteTargets"), ("Slow", "SlowTargets"),
    ("Freeze", "FreezeTargets"), ("FlyingStart", "FlyingTargets"), ("FlyingStop", "FlyingTargets"),
    ("Disable", "DisableTargets"),
    ("Reload", "ReloadTargets"), ("Upgrade", "UpgradeTargets"),
)}
TIEMPO = {"ChargeAmount", "HasteAmount", "SlowAmount", "FreezeAmount", "CooldownMax"}
UNIDADES = {"DamageAmount": "daño", "ShieldApplyAmount": "escudo", "BurnApplyAmount": "quemadura",
            "PoisonApplyAmount": "veneno", "HealAmount": "curación", "RegenApplyAmount": "regeneración"}
MARCADOR = "valor variable o por confirmar"


def sha256(archivo):
    return hashlib.sha256(archivo.read_bytes()).hexdigest()


def valor_expresion(expresion, atributos):
    """Resuelve constantes y referencias a atributos propios, nunca valores de combate."""
    if not expresion:
        return None
    tipo = expresion.get("$type")
    if tipo == "TFixedValue":
        return expresion.get("Value")
    if tipo != "TReferenceValueCardAttribute" or (expresion.get("Target") or {}).get("$type") != "TTargetCardSelf":
        return None
    valor = atributos.get(expresion.get("AttributeType"))
    modificador = expresion.get("Modifier")
    if valor is None or not modificador:
        return valor
    factor = valor_expresion(modificador.get("Value"), atributos)
    if factor is None:
        return None
    operador = modificador.get("ModifyMode")
    if operador == "Multiply":
        resultado = valor * factor
    elif operador == "Add":
        resultado = valor + factor
    else:
        return None
    return round(resultado) if modificador.get("ShouldRound") else resultado


def accion_referenciada(grupo, token):
    clase, clave, *_ = token.split(".")
    return (grupo.get("Abilities" if clase == "ability" else "Auras", {}).get(clave, {}).get("Action") or {})


def resolver_token(grupo, atributos, token, texto):
    _, _, *sufijo = token.split(".")
    accion = accion_referenciada(grupo, token)
    tipo = accion.get("$type")
    expresion = accion.get("ReferenceValue") or accion.get("Value")
    atributo = ATRIBUTOS.get(tipo) or accion.get("AttributeType")
    if sufijo == ["mod"]:
        valor = valor_expresion((expresion or {}).get("Modifier", {}).get("Value"), atributos)
    elif sufijo in (["target"], ["targets"]):
        valor = valor_expresion(accion.get("TargetCount"), atributos)
        if valor is None and accion.get("TargetCount") is None:
            valor = atributos.get(OBJETIVOS.get(tipo))
    elif expresion:
        valor = valor_expresion(expresion, atributos)
    elif atributo:
        valor = atributos.get(atributo)
    elif tipo == "TActionGameSpawnCards":
        valor = valor_expresion((accion.get("SpawnContext") or {}).get("Limit"), atributos)
    elif not accion and texto.startswith("When you use an adjacent item, Haste the other"):
        # Metrónomo: la ficha tiene dos acciones direccionales; ambas utilizan HasteAmount.
        atributo = "HasteAmount"
        valor = atributos.get(atributo)
    else:
        valor = None
    if valor is None:
        return MARCADOR
    fuente = (expresion or {}).get("AttributeType") or atributo or ""
    segundos = re.search(re.escape("{" + token + "}") + r"\s*second", texto)
    if not sufijo and (atributo in TIEMPO or (segundos and not fuente.startswith("Custom_"))):
        valor /= 1000
    return f"{valor:g}".replace(".", ",")


def resumen(tooltip, grupo, atributos, traducciones, *, compacto=True):
    """Presenta hechos mecánicos en forma condición → resultado, no prosa de las guías."""
    contenido = tooltip["Content"]
    texto = traducciones.get(contenido["Key"])
    if not texto:
        return "Efecto pendiente de traducción y revisión"
    tokens = re.compile(r"\{([^{}]+)\}")
    # Los indicadores entre corchetes de un valor de combate no son cifras base.
    texto = re.sub(r"\[\{(?:ability|aura)\.[^{}]+\}(?:/\{(?:ability|aura)\.[^{}]+\})*\]",
                   "(varía con la partida)", texto)
    def valor_con_unidad(m):
        valor = resolver_token(grupo, atributos, m[1], contenido["Text"])
        atributo = accion_referenciada(grupo, m[1]).get("AttributeType")
        # Algunas traducciones omiten la unidad porque el cliente la muestra con un icono.
        if (atributo in UNIDADES
                and re.search(r"(?:ganan?|tienen?|obtienen?)(?:\s+\+\{[^{}]+\}\s+y)?\s*\+?\s*$",
                              texto[:m.start()], re.I)
                and re.match(r"(?:$|[.]| por cada | cada |,| y \+\{|\s*\()", texto[m.end():])):
            valor += f" de {UNIDADES[atributo]}"
        if atributo in TIEMPO and re.match(r"\s+de duración", texto[m.end():]):
            valor += " s"
        return valor
    texto = tokens.sub(valor_con_unidad, texto)
    texto = re.sub(r"</?[^>]+>", "", texto)
    if not compacto:
        return texto
    texto = texto.replace("segundo(s)", "s").replace("ítem(s)", "ítems")
    if texto.startswith(("Cuando ", "Al ", "Si ")) and texto.count(", ") == 1:
        condicion, efecto = texto.split(", ", 1)
        texto = f"{condicion} → {efecto[0].lower() + efecto[1:]}" if efecto else condicion
    for expresion, sustitucion in [
        (r"^Inflige ([\d,]+) de Daño", r"Daño: \1"),
        (r"^Escuda ([\d,]+)$", r"Escudo: \1"),
        (r"^Quema ([\d,]+)$", r"Quemadura: \1"),
        (r"^Envenena ([\d,]+)$", r"Veneno: \1"),
        (r"^Cura ([\d,]+)$", r"Curación: \1"),
    ]:
        texto = re.sub(expresion, sustitucion, texto, flags=re.IGNORECASE)
    return texto


def referencias(tooltips):
    return [{"clave": t["Content"]["Key"], "tipo": t.get("TooltipType", "Passive")} for t in tooltips]


def referencias_de(registro):
    return registro.get("referencias_textos", registro.get("textos_originales", []))


def conservar_rareza(anterior, actual, fecha):
    referencias = actual["referencias_textos"]
    anteriores = referencias_de(anterior)
    for rareza, nivel in anterior["rareza"].items():
        if rareza in actual["rareza"]:
            continue
        indices = []
        for indice in nivel["indices_textos"]:
            texto = anteriores[indice]
            indices.append(len(referencias))
            referencias.append({"clave": texto["clave"], "tipo": texto["tipo"]})
        actual["rareza"][rareza] = {**nivel, "indices_textos": indices,
                                    "historica": nivel.get("historica", fecha)}
        for nombre, datos in anterior["encantamientos"].items():
            if rareza not in datos["por_rareza"]:
                continue
            destino = actual["encantamientos"].setdefault(nombre, {
                "referencias_textos": [{"clave": x["clave"], "tipo": x["tipo"]}
                                       for x in referencias_de(datos)], "por_rareza": {},
            })
            destino["por_rareza"][rareza] = datos["por_rareza"][rareza]
    actual["rareza"] = {nivel: actual["rareza"][nivel] for nivel in RAREZAS.values() if nivel in actual["rareza"]}


def atributos_de_presentacion(carta, tier, base):
    """Resuelve Custom_N calculados por auras propias deterministas; conserva la base intacta."""
    salida = dict(base)
    for clave in tier.get("AuraIds") or []:
        aura = carta.get("Auras", {}).get(clave, {})
        accion = aura.get("Action") or {}
        atributo = accion.get("AttributeType", "")
        destino = accion.get("Target") or {}
        if not atributo.startswith("Custom_") or destino.get("$type") != "TTargetCardSelf":
            continue
        valor = valor_expresion(accion.get("Value"), base)
        if aura.get("Prerequisites") or destino.get("Conditions") or valor is None or accion.get("Operation") != "Add":
            salida[atributo] = None
        else:
            salida[atributo] = base.get(atributo, 0) + valor
    return salida


def variantes(carta, traducciones, *, compacto=True):
    acumulados, niveles, atributos_por_tier = {}, {}, {}
    tooltips = carta["Localization"].get("Tooltips") or []
    for inglesa, castellana in RAREZAS.items():
        tier = carta["Tiers"].get(inglesa)
        if tier is None:
            continue
        atributos = tier.get("Attributes") or {}
        if any(type(valor) not in (int, float) or not math.isfinite(valor) for valor in atributos.values()):
            raise ValueError(f"Atributos de rareza no válidos para {carta['Id']}")
        acumulados.update(atributos)
        indices = list(tier.get("TooltipIds") or [])
        para_texto = atributos_de_presentacion(carta, tier, acumulados)
        efectos = [{"texto": resumen(tooltips[i], carta, para_texto, traducciones, compacto=compacto)} for i in indices]
        nivel = {"efectos": efectos, "atributos_base": dict(acumulados), "indices_textos": indices}
        if acumulados.get("CooldownMax", 0) > 0:
            nivel["enfriamiento_s"] = acumulados["CooldownMax"] / 1000
        niveles[castellana], atributos_por_tier[castellana] = nivel, para_texto
    return niveles, atributos_por_tier


def encantamientos(carta, atributos_por_tier, traducciones, *, compacto=True):
    salida = {}
    for nombre, datos in (carta.get("Enchantments") or {}).items():
        tooltips = (datos.get("Localization") or {}).get("Tooltips") or []
        por_rareza = {tier: [{"texto": resumen(t, datos, {**atributos, **(datos.get("Attributes") or {})}, traducciones,
                                              compacto=compacto)}
                            for t in tooltips] for tier, atributos in atributos_por_tier.items()}
        salida[nombre] = {"referencias_textos": referencias(tooltips), "por_rareza": por_rareza}
    return salida


def ficha(carta, traducciones, marcador, *, compacto=True):
    loc = carta["Localization"]
    titulo = loc["Title"]
    objeto = carta["Type"] == "Item"
    niveles, atributos = variantes(carta, traducciones, compacto=compacto)
    tipo = "Objeto" if objeto else "Habilidad"
    rareza = RAREZAS[carta["StartingTier"]]
    return {"id": carta["Id"], "nombre": traducciones[titulo["Key"]], "nombre_en": titulo["Text"],
            "tipo": tipo, "heroes": carta["Heroes"], "aparicion": carta["SpawningEligibility"],
            "huecos": TAMANOS[carta["Size"]] if objeto else 0, "etiquetas": carta.get("Tags") or [],
            "rareza_inicial": rareza, "imagen": "imagenes/arte-pendiente.webp",
            "arte_pendiente": True, "fuente_arte": {"tipo": "marcador propio", "sha256_webp": marcador},
            "referencias_textos": referencias(loc.get("Tooltips") or []), "rareza": niveles,
            "encantamientos": encantamientos(carta, atributos, traducciones, compacto=compacto)}


def leer_cliente(db, tr):
    with closing(connect(tr.as_uri() + "?mode=ro", uri=True)) as conexion:
        traducciones = dict(conexion.execute("SELECT hash, text FROM translation"))
    with closing(connect(db.as_uri() + "?mode=ro", uri=True)) as conexion:
        origen = [json.loads(data) for data, in conexion.execute("SELECT Data FROM cards")]
    return origen, traducciones


def incorporar(cache, banco):
    db, tr = cache / "GameData.db", cache / "translations/es-ES.bytes"
    if sha256(db) != banco["sha256_datos"] or sha256(tr) != banco["sha256_traduccion"]:
        raise ValueError("El cliente no corresponde al lote existente. No mezclar versiones.")
    origen, traducciones = leer_cliente(db, tr)
    existentes = {c["id"] for c in banco["cartas"]}
    marcador = sha256(BANCO / "imagenes/arte-pendiente.webp")
    nuevas = []
    for carta in origen:
        if (carta.get("Type") in ("Item", "Skill") and "Dooley" in carta.get("Heroes", [])
                and carta.get("SpawningEligibility") in ("Always", "GuidOnly") and carta["Id"] not in existentes):
            nuevas.append(ficha(carta, traducciones, marcador))
            existentes.add(carta["Id"])
    print(f"Dooley: {len(nuevas)} fichas añadidas; banco de {len(existentes)} IDs.")
    return nuevas


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    args = parser.parse_args()
    destino = BANCO / "catalogo-dooley-es.json"
    coleccion = json.loads(destino.read_text(encoding="utf-8"))
    anteriores = {c["id"]: c for c in coleccion["cartas"]}
    nuevas = incorporar(args.cache.resolve(), leer_lote(omitir=destino.name))
    if not set(anteriores).issubset({c["id"] for c in nuevas}):
        raise ValueError("La actualización perdería IDs de Dooley; revisa el lote.")
    for carta in nuevas:
        anterior = anteriores.get(carta["id"], {})
        if anterior:
            conservar_rareza(anterior, carta, coleccion["consulta"])
        if anterior and not anterior.get("arte_pendiente"):
            for campo in ("imagen", "arte_pendiente", "fuente_arte"):
                if campo in anterior:
                    carta[campo] = anterior[campo]
    coleccion["fuente"] = "Cliente local de The Bazaar (GameData.db y translations/es-ES.bytes); arte no incluido."
    coleccion["cartas"] = sorted(nuevas, key=lambda c: (c["nombre"].casefold(), c["id"]))
    escribir(destino, json.dumps(coleccion, ensure_ascii=False, separators=(",", ":")) + "\n")
