"""Recorridos de la candidata en Chromium real, con datos de juego de prueba.

No usa partidas del usuario, servicios externos ni despliega la web. El servidor
solo escucha en loopback y se cierra cuando termina la prueba.
"""

import argparse
from base64 import urlsafe_b64encode
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from io import BytesIO
from pathlib import Path
import re
from threading import Thread
from time import time
from urllib.parse import urlsplit

from PIL import Image, ImageStat
from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
SECTIONS = {"Catálogo": "Catálogo", "Mi mesa": "Mi mesa", "Builds": "Builds",
            "Rutas": "Despegue y aterrizaje", "Parches": "Parches oficiales"}
VIEWPORTS = {"escritorio": 1440, "reflujo": 720, "estrecho": 320}
CARD_IDS = ("Clockwork Disc", "Freefall Simulator", "Hang Glider", "Paper Airplane")
PAGES = "https://dujeklabs.github.io/banco-the-bazaar"
GITHUB = "https://api.github.com"


class LocalHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        # Chromium puede solicitar un favicon que el sitio no declara.
        if self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()


@contextmanager
def serve_checkout():
    handler = partial(LocalHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            thread.join()


def fixtures():
    bank = json.loads((ROOT / "banco/catalogo-es.json").read_text(encoding="utf-8-sig"))
    by_name = {card["nombre_en"]: card["nombre"] for card in bank["cartas"]}
    return {name: by_name[name] for name in CARD_IDS}


@contextmanager
def isolated_context(browser, origin, width):
    errors = []
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  reduced_motion="reduce")
    def allow_local(route):
        if route.request.url.startswith(origin + "/"):
            route.continue_()
        elif route.request.url.startswith(GITHUB + "/repos/DujekLabs/banco-the-bazaar/issues?"):
            route.fulfill(json=[], headers={"access-control-allow-origin": "*"})
        else:
            errors.append("Petición ajena a la candidata: " + route.request.url)
            route.abort()

    context.route("**/*", allow_local)
    def observe(page):
        page.set_default_timeout(10000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
        page.on("response", lambda response: errors.append(f"HTTP {response.status}: {response.url}")
                if response.status >= 400 else None)
        # Las navegaciones pueden cancelar una imagen diferida que ya no se necesita.
        page.on("requestfailed", lambda request: errors.append(f"{request.failure}: {request.url}")
                if request.failure != "net::ERR_ABORTED" else None)

    context.on("page", observe)
    try:
        yield context
        assert not errors, "Errores del navegador:\n" + "\n".join(errors)
    finally:
        context.close()


@contextmanager
def isolated_page(browser, origin, width):
    with isolated_context(browser, origin, width) as context:
        yield context.new_page()


def navigate(page, section):
    link = page.get_by_role("navigation", name="Navegación principal").get_by_role(
        "link", name=section, exact=True)
    link.click()
    expect(link).to_have_attribute("aria-current", "page")
    expect(page.get_by_role("heading", name=SECTIONS[section], exact=True)).to_be_visible()


def check_overflow(page):
    outside = page.evaluate("""() => {
      const root = document.documentElement;
      const allowed = '.board-scroll,.route-board-scroll';
      const overflow = [...document.querySelectorAll('body *')].filter(el => {
        if (!el.getClientRects().length || el.scrollWidth <= el.clientWidth + 2) return false;
        return /auto|scroll/.test(getComputedStyle(el).overflowX) && !el.matches(allowed);
      }).map(el => el.tagName + '.' + el.className);
      return {page: root.scrollWidth - root.clientWidth, overflow};
    }""")
    assert outside["page"] <= 2, f"La página desborda horizontalmente: {outside}"
    assert not outside["overflow"], f"Scroll horizontal fuera de la mesa: {outside}"


def check_art(page):
    images = page.locator("img:visible")
    for image in images.all():
        if not image.evaluate("img => img.complete && img.naturalWidth > 0"):
            image.scroll_into_view_if_needed()
        assert image.evaluate("async img => {await img.decode(); return img.naturalWidth > 0;}")
    frames = page.locator(".native-art:visible").evaluate_all("""elements => elements.map(el => {
      const size = Number([...el.classList].find(name => /^size-[0-3]$/.test(name))?.slice(5));
      const rect = el.getBoundingClientRect();
      const img = el.querySelector('img'), art = img.getBoundingClientRect();
      const rim = getComputedStyle(el, '::after');
      return {size, width: rect.width, height: rect.height,
              artWidth: art.width, artHeight: art.height, artTop: art.top - rect.top,
              artCenter: art.left + art.width / 2 - rect.left - rect.width / 2,
              fit: getComputedStyle(img).objectFit,
              frameWidth: parseFloat(rim.width), frame: rim.backgroundImage !== 'none'};
    })""")
    expected = {0: 1, 1: .5, 2: 1, 3: 1.5}
    for frame in frames:
        assert frame["width"] > 0 and frame["height"] > 0, f"Marco sin tamaño: {frame}"
        actual = frame["width"] / frame["height"]
        assert abs(actual - expected[frame["size"]]) < .04, f"Proporción incorrecta: {frame}"
        assert frame["frame"], f"Marco sin imagen: {frame}"
        if frame["size"] == 0:
            assert frame["fit"] == "contain", f"Icono de habilidad deformado: {frame}"
        else:
            assert frame["fit"] == "fill", f"Textura del objeto no proyectada en su abertura: {frame}"
            height = frame["height"]
            # Las medidas proceden de los marcos existentes, no del tamaño del WebP.
            assert abs(frame["artWidth"] - (frame["frameWidth"] - 14 * height / 225)) < 1
            assert abs(frame["artTop"] - 9 * height / 225) < 1
            assert abs(frame["artHeight"] - 201 * height / 225) < 1
            assert abs(frame["artCenter"]) < 1, f"Arte descentrado: {frame}"
    return {frame["size"] for frame in frames}


def check_texture_pixels(card, source, capture):
    """Compara píxeles de la abertura renderizada con la textura completa.

    Comprueba también los extremos, donde contain dejaba franjas oscuras.
    No depende solo de una declaración CSS ni de las dimensiones del marco.
    """
    native = card.locator(".native-art")
    native.scroll_into_view_if_needed()
    native.locator("img").evaluate("img => img.decode()")
    geometry = native.evaluate("""el => {
      const frame = el.getBoundingClientRect(), art = el.querySelector('img').getBoundingClientRect();
      return {x:art.left-frame.left, y:art.top-frame.top, w:art.width, h:art.height};
    }""")
    rendered = Image.open(BytesIO(native.screenshot(path=capture, animations="disabled"))).convert("RGB")
    with Image.open(source) as texture:
        expected = texture.convert("RGB").resize((round(geometry["w"]), round(geometry["h"])), Image.Resampling.BILINEAR)
    for u in (.12, .5, .88):
        for v in (.12, .5, .88):
            x, y = round(u * expected.width), round(v * expected.height)
            render_x, render_y = round(geometry["x"] + x), round(geometry["y"] + y)
            wanted = ImageStat.Stat(expected.crop((x - 3, y - 3, x + 3, y + 3))).mean
            actual = ImageStat.Stat(rendered.crop((render_x - 3, render_y - 3, render_x + 3, render_y + 3))).mean
            difference = sum(abs(a - b) for a, b in zip(wanted, actual)) / 3
            assert difference < 30, f"Textura mal encuadrada en {source.name}, ({u}, {v}): {difference:.1f}"


def texture_checks(page, captures):
    bank = json.loads((ROOT / "banco/catalogo-es.json").read_text(encoding="utf-8"))["cartas"]
    by_name = {card["nombre_en"]: card for card in bank}
    for english in ("Flame Jet Drone", "Balloon Engine", "MagShield"):
        data = by_name[english]
        card = search_card(page, english, data["nombre"])
        check_art(page)
        check_texture_pixels(card, ROOT / "banco" / data["imagen"], captures / f"arte-{data['huecos']}x.png")
    print("Proyección comprobada por píxeles: 1x, 2x y 3x sin franjas oscuras")


def dooley_checks(page, captures):
    """El filtro clasifica por aparición y la ficha conserva su propia variante."""
    page.get_by_role("radio", name="Dooley", exact=True).check()
    shared = page.get_by_role("checkbox", name="Incluir comunes", exact=True)
    shared.uncheck()
    tier = page.get_by_role("combobox", name="Rareza de aparición", exact=True)
    tier.select_option("Plata")
    query = page.get_by_role("searchbox", name="Buscar por nombre, etiqueta o efecto")
    query.fill("Harmadillo")
    expect(page.get_by_role("button", name=re.compile(r"^Ver Arma Dillo,"))).to_have_count(0)
    card = search_card(page, "Duct Tape", "Cinta Adhesiva")
    expect(card).to_have_accessible_name(re.compile(r"Plata$"))
    expect(card.get_by_text("Arte pendiente", exact=True)).to_have_count(0)
    dialog = open_card(page, card)
    dialog.get_by_role("button", name="Oro", exact=True).click()
    expect(dialog.get_by_role("button", name="Oro", exact=True)).to_have_attribute("aria-pressed", "true")
    page.keyboard.press("Escape")
    expect(card).to_have_accessible_name(re.compile(r"Plata$"))
    shortcut = page.get_by_role("button", name="Ver núcleos de Dooley", exact=True)
    shortcut.focus()
    shortcut.press("Enter")
    expect(shortcut).to_be_focused()
    expect(page.locator(".cards-grid .card")).to_have_count(11)
    expect(page.get_by_role("button", name=re.compile(r"^Ver Núcleo Blindado,.*Plata$"))).to_be_visible()
    expect(page.locator(".cards-grid").get_by_text("Arte pendiente", exact=True)).to_have_count(0)
    expect(page.get_by_role("button", name=re.compile(r"^Ver Núcleo del Olvido,.*Legendaria$"))).to_be_visible()
    check_art(page)
    check_overflow(page)
    page.screenshot(path=captures / "dooley-nucleos.png", animations="disabled")
    navigate(page, "Mi mesa")
    page.get_by_role("combobox", name="Héroe", exact=True).select_option("Dooley")
    page.locator('[data-picker="skills"]').click()
    expect(page.get_by_text("Elige una habilidad", exact=True)).to_be_visible()
    expect(page.locator('[data-act="showCores"]')).not_to_be_visible()
    expect(page.locator('.catalog-kinds [data-kind="Habilidad"]')).to_have_attribute("aria-pressed", "true")
    print("Dooley: filtro por aparición, ficha de variante y once cartas con etiqueta Núcleo comprobados")


def image_error_checks(page, origin, captures):
    cards = json.loads((ROOT / "banco/catalogo-es.json").read_text(encoding="utf-8-sig"))["cartas"]
    affected = [card for card in cards if card["nombre_en"] in {"Clockwork Disc", "Some Like It Hot"}]
    assert len(affected) == 2
    for card in affected:
        page.route(origin + "/banco/" + card["imagen"], lambda route:
                   route.fulfill(status=200, content_type="image/webp", body=b"invalid webp"))
    page.goto(origin + "/index.html", wait_until="load")
    page.get_by_role("button", name=re.compile("^Cartas y habilidades")).click()
    for card in affected:
        result = search_card(page, card["nombre_en"], card["nombre"])
        result.scroll_into_view_if_needed()
        check_missing_art(result)
        expect(result).to_have_accessible_description("No se pudo cargar la imagen")
        result.click()
        dialog = page.get_by_role("dialog")
        expect(dialog).to_be_visible()
        expect(dialog.get_by_role("status").filter(has_text="Sin imagen")).to_be_visible()
        check_missing_art(dialog)
        page.screenshot(path=captures / ("imagen-no-disponible-" + card["imagen"].split("/")[-1] + ".png"),
                        animations="disabled")
        dialog.press("Escape")
    print("Imagen ilegible en objeto y habilidad: aviso accesible y contenido en el marco")


def check_missing_art(container):
    marker = container.get_by_text("Sin imagen", exact=True)
    expect(marker).to_be_visible()
    assert marker.evaluate("""el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const frame = el.closest('.native-art').getBoundingClientRect();
        return text.left >= frame.left && text.right <= frame.right &&
               text.top >= frame.top && text.bottom <= frame.bottom;
    }"""), "El indicador de imagen no disponible desborda el marco"


def visible_label(control):
    return control.evaluate("""el => {
      const labels = [...(el.labels || []), ...(el.getAttribute('aria-labelledby') || '').split(/\\s+/)
        .map(id => document.getElementById(id)).filter(Boolean)];
      return labels.some(label => {
        const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode;
          const parent = text.parentElement;
          if (text.textContent.trim() && !parent.closest('input,select,textarea,button,svg') &&
              parent.getClientRects().length && getComputedStyle(parent).visibility === 'visible') return true;
        }
        return false;
      });
    }""")


def check_visible_label(control):
    expect(control).to_be_visible()
    assert visible_label(control), "El control no tiene una etiqueta visible y asociada"


def check_focus(page):
    assert page.evaluate("""() => {
      const el = document.activeElement;
      if (!el || el === document.body || !el.matches(':focus-visible')) return false;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(innerWidth - 1, rect.left + rect.width / 2));
      const y = Math.max(0, Math.min(innerHeight - 1, rect.top + rect.height / 2));
      const hit = document.elementFromPoint(x, y);
      const visiblyFocused = node => {
        const s = getComputedStyle(node);
        return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none';
      };
      return rect.width > 0 && rect.height > 0 && (el.contains(hit) || hit?.contains(el)) &&
             [el, ...el.labels || []].some(visiblyFocused);
    }"""), "El siguiente foco de teclado no tiene un indicador visible"


def check_contrast(control):
    ratios = control.evaluate("""el => {
      const rgba = text => (text.match(/[\\d.]+/g) || []).map(Number);
      const over = (front, back) => front.slice(0,3).map((v,i) => v * (front[3] ?? 1) + back[i] * (1-(front[3] ?? 1)));
      const bg = node => node ? over(rgba(getComputedStyle(node).backgroundColor),bg(node.parentElement)) : [255,255,255];
      const lum = rgb => rgb.slice(0,3).map(n => n/255).map(n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4)
        .reduce((sum,n,i) => sum + n*[.2126,.7152,.0722][i],0);
      const ratio = (x,y) => (Math.max(lum(x),lum(y))+.05)/(Math.min(lum(x),lum(y))+.05);
      while (el && (!parseFloat(getComputedStyle(el).borderTopWidth) || getComputedStyle(el).borderTopStyle === 'none')) el=el.parentElement;
      if (!el) return null;
      const border = over(rgba(getComputedStyle(el).borderTopColor),bg(el));
      return [ratio(border,bg(el)), ratio(border,bg(el.parentElement))];
    }""")
    assert ratios and min(ratios) >= 3, f"Borde de control con contraste insuficiente: {ratios}"


def search_card(page, english, spanish):
    query = page.get_by_role("searchbox", name="Buscar por nombre, etiqueta o efecto")
    check_visible_label(query)
    query.fill(english)
    card = page.get_by_role("button", name=re.compile(r"^Ver " + re.escape(spanish) + r","))
    expect(card).to_be_visible()
    return card


def open_card(page, card):
    card.click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    assert dialog.evaluate("el => el.contains(document.activeElement)")
    check_art(dialog)
    return dialog


def catalog_checks(page, cards):
    page.keyboard.press("Tab")
    check_focus(page)
    expect(page.get_by_role("link", name="Saltar al contenido")).to_be_focused()
    before_skip = page.url
    page.keyboard.press("Enter")
    expect(page.get_by_role("main")).to_be_focused()
    assert page.url == before_skip, "Saltar al contenido cambió la vista"
    query = page.get_by_role("searchbox", name="Buscar por nombre, etiqueta o efecto")
    check_visible_label(query)
    check_contrast(query)
    check_visible_label(page.get_by_role("combobox", name="Orden del catálogo"))
    filters = page.get_by_role("button", name="Filtros", exact=True)
    if filters.is_visible():
        filters.click()
    radio = page.get_by_role("radio", name="Stelle", exact=True)
    radio.check()
    expect(radio).to_be_checked()
    assert radio.evaluate("el => Number(getComputedStyle(el).opacity)>0 && el.getBoundingClientRect().width>0"), "Radio seleccionado invisible"
    sizes = set()
    for english in CARD_IDS[:3]:
        card = search_card(page, english, cards[english])
        sizes |= check_art(page)
        open_card(page, card)
        page.keyboard.press("Escape")
        expect(page.get_by_role("dialog")).not_to_be_visible()
        expect(card).to_be_focused()
    assert {1, 2, 3} <= sizes, f"No se comprobaron los tres tamaños: {sizes}"
    check_overflow(page)


def board_checks(page, cards):
    navigate(page, "Mi mesa")
    day = page.get_by_role("spinbutton", name="Día", exact=True)
    check_contrast(day)
    day.fill("100")
    day.press("Tab")
    expect(day).to_have_attribute("aria-invalid", "true")
    description = day.evaluate("el => (el.getAttribute('aria-describedby') || '').split(/\\s+/).map(id => document.getElementById(id)?.innerText || '').join(' ')")
    assert re.search(r"día", description, re.I) and "99" in description, f"Error de día sin corrección asociada: {description}"
    day.fill("2")
    day.press("Tab")
    expect(day).to_have_value("2")
    expect(day).not_to_have_attribute("aria-invalid", "true")
    page.get_by_role("button", name="Hueco 1", exact=True).click()
    expect(page.get_by_role("button", name="Volver a mi mesa", exact=True)).to_be_visible()
    page.get_by_role("link", name="Banco de The Bazaar, inicio").click()
    expect(page.get_by_role("button", name="Volver a mi mesa", exact=True)).not_to_be_visible()
    navigate(page, "Mi mesa")
    for pos, english in ((1, CARD_IDS[0]), (2, CARD_IDS[1])):
        if pos == 1:
            page.get_by_role("button", name="Hueco 1", exact=True).click()
        else:
            # Tras colocar el primer objeto sigue seleccionado: el hueco libre lo movería.
            tablero = page.locator(".panel").filter(has=page.get_by_role("heading", name="Tablero", exact=True))
            tablero.get_by_role("button", name="Objeto", exact=True).click()
        dialog = open_card(page, search_card(page, english, cards[english]))
        dialog.get_by_role("button", name="Añadir a la mesa").click()
        expect(page.get_by_role("heading", name="Mi mesa", exact=True)).to_be_visible()
    # Sólo el cuarto hueco debe conservar un control de selección/arrastre propio.
    for pos in (1, 2, 3):
        expect(page.get_by_role("button", name=f"Hueco {pos}", exact=True)).to_have_count(0)
    free = page.get_by_role("button", name="Hueco 4", exact=True)
    expect(free).to_be_enabled()
    check_contrast(free)
    check_contrast(page.get_by_role("button", name="Exportar mesa", exact=True))
    connections = page.get_by_role("region", name="Conexiones por pieza")
    name = cards[CARD_IDS[1]]
    node = connections.locator(".graph-pieces").get_by_role("button", name=re.compile("^" + re.escape(name)))
    node.press("Enter")
    connections.get_by_role("button", name="Ver ficha de " + name, exact=True).press("Enter")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_have_accessible_description("Ya está en tu mesa.")
    expect(dialog.get_by_text("Ya está en tu mesa.", exact=True)).to_be_visible()
    expect(dialog.get_by_role("button", name="Añadir a la mesa")).to_have_count(0)
    dialog.get_by_role("button", name="Guardar cambios").press("Enter")
    expect(dialog).not_to_be_visible()
    expect(node).to_be_focused()
    expect(node).to_have_attribute("aria-pressed", "true")
    piece = page.get_by_role("button", name=re.compile(r"^" + re.escape(cards[CARD_IDS[0]]) + r", .*hueco 1", re.I))
    piece.click()
    expect(page.get_by_role("button", name="Mover a la izquierda")).to_be_disabled()
    piece.focus()
    page.keyboard.press("Tab")
    check_focus(page)
    navigate(page, "Catálogo")
    dialog = open_card(page, search_card(page, CARD_IDS[2], cards[CARD_IDS[2]]))
    dialog.get_by_role("button", name="Al baúl", exact=True).click()
    expect(dialog).not_to_be_visible()
    navigate(page, "Mi mesa")
    assert {1, 2, 3} <= check_art(page), "Mesa y baúl no muestran los tres tamaños"
    check_overflow(page)
    page.get_by_role("button", name="Guardar build", exact=True).click()
    expect(page.get_by_role("status").filter(has_text=re.compile("Build guardada"))).to_be_visible()


def builds_checks(page):
    navigate(page, "Builds")
    expect(page.get_by_role("button", name=re.compile("Mi partida"))).to_be_visible()
    page.get_by_role("button", name=re.compile("Corazón de Dragón", re.I)).click()
    expect(page.get_by_role("heading", name="Mapa de sinergias")).to_be_visible()
    connections = page.get_by_role("region", name="Conexiones por pieza")
    expect(connections).to_be_visible()
    selected = connections.locator('button[data-graph-node][aria-pressed="true"]')
    expect(selected).to_have_count(1)
    pieces = connections.get_by_role("group", name="Piezas de la mesa y habilidades")
    if page.viewport_size["width"] <= 560:
        assert pieces.evaluate("el => el.clientHeight <= 200 && el.scrollHeight > el.clientHeight")
    drone = pieces.get_by_role("button", name=re.compile("^Dron de Propulsión a Llama"))
    drone.press("Enter")
    expect(drone).to_be_focused()
    expect(drone).to_have_attribute("aria-pressed", "true")
    panel = connections.locator(".graph-connections:visible")
    expect(panel).to_have_count(1)
    expect(panel.get_by_role("heading", name="Dron de Propulsión a Llama")).to_be_visible()
    expect(panel.get_by_role("heading", name="Recibe de")).to_be_visible()
    expect(panel.get_by_role("heading", name="Afecta a")).to_be_visible()
    expect(panel.get_by_role("heading", name="Efectos propios")).to_be_visible()
    expect(panel.get_by_text("Condicional", exact=True).first).to_be_visible()
    ficha = panel.get_by_role("button", name="Ver ficha de Dron de Propulsión a Llama")
    if page.viewport_size["width"] == 320:
        viewport = page.viewport_size
        page.set_viewport_size({"width": viewport["width"], "height": 480})
        ficha.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.clock.install()
        ficha.hover()
        page.clock.run_for(200)
        assert ficha.evaluate("""el => {
            const box = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }"""), "La vista previa tapa el botón Ver ficha"
    ficha.click()
    dialog = page.get_by_role("dialog")
    expect(dialog.get_by_role("button", name="Añadir a la mesa")).to_be_enabled()
    expect(dialog.get_by_role("button", name="Guardar cambios")).to_have_count(0)
    dialog.press("Escape")
    if page.viewport_size["width"] == 320:
        page.set_viewport_size(viewport)
    expect(connections.locator(".graph-edge")).to_have_count(0)
    check_art(page)
    check_overflow(page)


def route_checks(page, cards):
    navigate(page, "Rutas")
    page.get_by_role("button", name="Seguir esta ruta").click()
    query = page.get_by_role("searchbox", name="Buscar carta de la tienda")
    check_visible_label(query)
    check_visible_label(page.get_by_role("searchbox", name="Buscar objeto para registrar"))
    query.fill("ningun-objeto-de-prueba-en-el-catalogo")
    status = page.get_by_role("status").filter(has_text=re.compile(r"(?:0|no hay|ning[uú]n).*(?:resultado|coincid|carta)", re.I))
    expect(status.first).to_be_visible()
    expect(query).to_be_focused()
    english = CARD_IDS[3]
    query.fill(english)
    found = page.get_by_role("status").filter(has_text=re.compile(r"(?:\b1\b|una).*(?:resultado|coincid|carta)", re.I))
    expect(found.first).to_be_visible()
    match = page.get_by_role("button", name=re.compile(r"^Me ofrecen " + re.escape(cards[english]) + r"\s+·"))
    expect(match).to_be_visible()
    match.click()
    page.get_by_role("button", name=re.compile("^Previsualizar cambio")).click()
    expect(page.get_by_role("heading", name="Mesa si confirmas")).to_be_visible()
    page.get_by_role("button", name=re.compile("^Ya lo compré")).click()
    expect(page.get_by_role("button", name=re.compile("^Ya lo compré"))).to_have_count(0)
    expect(page.get_by_role("heading", name="Mapa de sinergias")).to_be_visible()
    check_art(page)
    check_overflow(page)


def hero_change_checks(page):
    navigate(page, "Mi mesa")
    hero = page.get_by_role("combobox", name="Héroe", exact=True)
    help_text = page.get_by_text(re.compile("Si cambias de héroe, dejarás de seguir esta ruta"))
    expect(help_text).to_be_visible()
    assert hero.evaluate("el => (el.getAttribute('aria-describedby') || '').split(/\\s+/).includes('hero-change-help')")
    before = page.locator(".board-card, .strip-card").count()
    hero.select_option("Jules")
    expect(hero).to_have_value("Jules")
    expect(help_text).not_to_be_visible()
    expect(page.locator(".board-card, .strip-card")).to_have_count(before)
    navigate(page, "Rutas")
    expect(page.get_by_role("button", name="Seguir esta ruta")).to_be_disabled()
    expect(page.get_by_role("button", name="Dejar de seguir")).to_have_count(0)


def patch_checks(page):
    navigate(page, "Parches")
    assert page.locator(".top").evaluate("""el => {
        const header = el.getBoundingClientRect();
        return [...el.querySelectorAll('nav a')].every(link => {
            const rect = link.getBoundingClientRect();
            return rect.top >= header.top && rect.bottom <= header.bottom;
        });
    }"""), "La navegación sale de la cabecera"
    feed = page.locator("#parches")
    expect(feed.get_by_role("link", name="Abrir el RSS oficial")).to_have_attribute(
        "href", "https://store.steampowered.com/feeds/news/app/1617400/")
    expect(feed.get_by_role("link", name="Ver historial en Steam")).to_have_attribute(
        "href", "https://store.steampowered.com/news/app/1617400")
    notes = feed.locator("li")
    assert notes.count() > 0
    dates = []
    for note in notes.all():
        expect(note.get_by_role("link")).to_have_attribute(
            "href", re.compile(r"^https://store\.steampowered\.com/news/app/1617400/view/[0-9]+$"))
        dates.append(note.locator("time").get_attribute("datetime"))
    assert dates == sorted(dates, reverse=True)
    check_overflow(page)


def browser_scenario(page, origin, width, captures, name):
    cards = fixtures()
    page.goto(origin + "/index.html", wait_until="load")
    for screen, action in (("catalogo", lambda: catalog_checks(page, cards)),
                           ("mesa", lambda: board_checks(page, cards)),
                           ("builds", lambda: builds_checks(page)),
                           ("rutas", lambda: route_checks(page, cards)),
                           ("parches", lambda: patch_checks(page))):
        try:
            action()
        finally:
            page.screenshot(path=captures / f"{name}-{screen}.png", animations="disabled")
    hero_change_checks(page)
    if name == "escritorio":
        navigate(page, "Catálogo")
        texture_checks(page, captures)
        dooley_checks(page, captures)
    print(f"Recorrido Chromium completado: {name}, {width}px")


def portable_scenario(page, origin, captures):
    external = []
    page.on("request", lambda request: external.append(request.url)
            if request.url.startswith(origin + "/") and request.url not in {
                origin + "/Banco-The-Bazaar.html", origin + "/favicon.ico"} else None)
    page.goto(origin + "/Banco-The-Bazaar.html", wait_until="load")
    for section in SECTIONS:
        navigate(page, section)
        check_overflow(page)
        check_art(page)
        assert page.locator("img:visible").evaluate_all("imgs => imgs.every(img => img.src.startsWith('data:image/'))")
    assert not external, f"El portátil depende de otros ficheros: {external}"
    page.screenshot(path=captures / "portatil.png", animations="disabled")
    print("HTML autónomo comprobado en Chromium (servido localmente)")


def open_board(context, origin):
    page = context.new_page()
    page.goto(origin + "/index.html#mesa", wait_until="load")
    expect(page.get_by_role("heading", name="Mi mesa", exact=True)).to_be_visible()
    return page


def day_level(page):
    return tuple(page.get_by_role("spinbutton", name=name, exact=True).input_value()
                 for name in ("Día", "Nivel"))


def schedule_change(page, name, value, when):
    # Dos eventos del formulario se despachan a la misma hora, en distintos documentos.
    # No se accede a localStorage, al bloqueo ni a funciones internas de la aplicación.
    page.get_by_role("spinbutton", name=name, exact=True).evaluate("""(el, args) => {
      window.__bazaarCambioPrueba = false;
      setTimeout(() => {
        el.focus(); el.value = args.value;
        el.dispatchEvent(new Event('input', {bubbles:true}));
        el.dispatchEvent(new Event('change', {bubbles:true}));
        el.blur(); window.__bazaarCambioPrueba = true;
      }, Math.max(0, args.when-Date.now()));
    }""", {"value": value, "when": when})


def concurrent_tabs(context, origin, captures):
    first, second = open_board(context, origin), open_board(context, origin)
    assert day_level(first) == day_level(second) == ("1", "1")
    assert first.evaluate("isSecureContext && Boolean(navigator.locks)"), "Chromium no dispone de Web Locks"
    when = round(time() * 1000) + 1000
    schedule_change(first, "Día", "2", when)
    schedule_change(second, "Nivel", "3", when)
    for page in (first, second):
        page.wait_for_function("window.__bazaarCambioPrueba === true", timeout=10000)
    reload_name = "Recargar datos guardados"
    # Esperamos la señal visible de conflicto, no una pausa para suponer que se guardó.
    limit = time() + 10
    while time() < limit and not any(p.get_by_role("button", name=reload_name).is_visible() for p in (first, second)):
        first.wait_for_timeout(50)
    observer = open_board(context, origin)
    persisted = day_level(observer)
    assert persisted in {("2", "1"), ("1", "3")}, f"Se perdieron o mezclaron escrituras: {persisted}"
    loser, winner = (second, first) if persisted == ("2", "1") else (first, second)
    loser.get_by_role("button", name=reload_name).wait_for(state="visible")
    name, value = ("Nivel", "3") if loser is second else ("Día", "2")
    expect(loser.get_by_role("spinbutton", name=name, exact=True)).to_have_value("1")
    expect(winner.get_by_role("button", name=reload_name)).not_to_be_visible()
    loser.screenshot(path=captures / "conflicto-pestanas.png", animations="disabled")
    loser.get_by_role("button", name=reload_name).click()
    expect(loser.get_by_role("button", name=reload_name)).not_to_be_visible()
    assert day_level(loser) == persisted
    field = loser.get_by_role("spinbutton", name=name, exact=True)
    field.fill(value)
    field.press("Tab")
    expect(winner.get_by_role("button", name=reload_name)).to_be_visible()
    observer.reload(wait_until="load")
    expect(observer.get_by_role("spinbutton", name="Día", exact=True)).to_have_value("2")
    expect(observer.get_by_role("spinbutton", name="Nivel", exact=True)).to_have_value("3")
    print("Dos pestañas: conflicto visible, recarga y conservación de ambas ediciones")


def build_code():
    banco = json.loads((ROOT / "banco/catalogo-es.json").read_text(encoding="utf-8-sig"))
    carta = next(c for c in banco["cartas"] if c["nombre_en"] == "Freefall Simulator")
    mesa = {
        "name": "Stelle de prueba", "hero": "Stelle", "day": None, "level": None,
        "capacity": 10, "stash": [], "skills": [], "sockets": {}, "notes": "",
        "version": None, "board": [{
            "id": carta["id"], "key": "prueba", "tier": carta["rareza_inicial"], "ench": "", "start": 1,
        }],
    }
    dato = json.dumps({"mesa": mesa, "pendientes": [{"start": 0, "size": 1}]}).encode()
    return "TB1." + urlsafe_b64encode(dato).decode().rstrip("=")


def builds_por_heroe(page, origin, captures):
    manifiesto = json.loads((ROOT / "banco/colecciones.json").read_text(encoding="utf-8"))
    cartas = [
        carta
        for entrada in manifiesto["colecciones"]
        for carta in json.loads((ROOT / "banco" / entrada["archivo"]).read_text(encoding="utf-8"))["cartas"]
    ]
    fichas = {carta["id"]: carta for carta in cartas}
    page.goto(origin + "/index.html", wait_until="load")
    for hero in ("Stelle", "Jules", "Dooley", "Mak"):
        propias = [carta for carta in cartas if hero in carta["heroes"]]
        objetos = [next(c for c in propias if c["huecos"] == ancho) for ancho in (1, 2, 3)]
        habilidad = next(c for c in propias if c["tipo"] == "Habilidad")
        if hero == "Dooley":
            nombres = ("Hacksaw", "Metronome", "Primal Core")
            objetos = [next(c for c in propias if c["nombre_en"] == nombre) for nombre in nombres] + objetos[2:]
            habilidad = next(c for c in propias if c["nombre_en"] == "Data Transfer")
        piezas = [
            {"id": c["id"], "key": f"prueba-{i}", "tier": c["rareza_inicial"], "ench": ""}
            for i, c in enumerate([*objetos, habilidad])
        ]
        for indice, pieza in enumerate(piezas[:-1]):
            pieza["start"] = sum(c["huecos"] for c in objetos[:indice])
        mesa = {
            "name": f"{hero} por código", "hero": hero, "day": None, "level": None,
            "capacity": 10, "stash": [], "skills": piezas[-1:], "sockets": {}, "notes": "",
            "version": None, "board": piezas[:-1],
        }
        codigo = "TB1." + urlsafe_b64encode(json.dumps({"mesa": mesa, "pendientes": []}).encode()).decode().rstrip("=")
        navigate(page, "Builds")
        page.get_by_label("Pega el código de la build").fill(codigo)
        expect(page.get_by_role("heading", name=mesa["name"], exact=True)).to_be_visible()
        page.get_by_role("button", name="Usar en mi mesa").click()
        expect(page.get_by_label("Nombre de la partida")).to_have_value(mesa["name"])
        for recargar in (False, True):
            if recargar:
                page.reload(wait_until="load")
            expect(page.get_by_role("combobox", name="Héroe", exact=True)).to_have_value(hero)
            for pieza in piezas:
                ficha = fichas[pieza["id"]]
                if "start" in pieza:
                    tarjeta = page.locator(f'#mesa .board-card[data-pos="{pieza["start"]}"]')
                else:
                    tarjeta = page.locator('#mesa .strip-card[data-zone="skills"]')
                expect(tarjeta).to_be_visible()
                imagen = tarjeta.locator(".native-art img")
                expect(imagen).to_have_attribute("src", re.compile(re.escape(ficha["imagen"]) + r"(?:\?.*)?$"))
                assert imagen.evaluate(
                    "async img => {await img.decode(); return img.naturalWidth > 0 && img.naturalHeight > 0;}"
                ), ficha["nombre"]
        if hero == "Dooley":
            page.screenshot(path=captures / "dooley-importado.png", animations="disabled")
    print("TB1: arte, posiciones y persistencia de objetos y habilidades de los cuatro héroes")


def mak_checks(page, origin, captures):
    page.goto(origin + "/index.html", wait_until="load")
    page.get_by_role("button", name=re.compile("^Cartas y habilidades")).click()
    page.get_by_role("radio", name="Mak", exact=True).check()
    banco = json.loads((ROOT / "banco/catalogo-mak-es.json").read_text(encoding="utf-8"))["cartas"]
    por_nombre = {carta["nombre_en"]: carta for carta in banco}
    for nombre in ("Aludel", "Potion Distillery", "Hemlock"):
        ficha = por_nombre[nombre]
        card = search_card(page, nombre, ficha["nombre"])
        expect(card.get_by_text("Arte pendiente", exact=True)).to_have_count(0)
        check_texture_pixels(card, ROOT / "banco" / ficha["imagen"], captures / f"mak-arte-{ficha['huecos']}x.png")
    card = search_card(page, "Hemlock", "Cicuta")
    dialog = open_card(page, card)
    expect(dialog.get_by_role("heading", name="Cicuta")).to_be_visible()
    expect(dialog.get_by_role("img", name="Mak", exact=True)).to_have_text("M")
    assert dialog.locator(".native-art img").evaluate("async img => {await img.decode(); return img.naturalWidth > 0;}")
    check_overflow(page)
    page.screenshot(path=captures / "mak-ficha.png", animations="disabled")
    page.keyboard.press("Escape")
    navigate(page, "Mi mesa")
    page.get_by_role("combobox", name="Héroe", exact=True).select_option("Mak")
    expect(page.get_by_role("combobox", name="Héroe", exact=True)).to_have_value("Mak")
    page.reload(wait_until="load")
    expect(page.get_by_role("combobox", name="Héroe", exact=True)).to_have_value("Mak")
    print("Mak: catálogo, ficha en castellano y selección de héroe persistente")


def simular_movimiento_mak(page, origin, captures, ancho):
    page.set_viewport_size({"width": ancho, "height": 480 if ancho == 320 else 900})
    archivos = ("catalogo-mak-es.json", "catalogo-dooley-es.json", "catalogo-es.json")
    cartas = {
        carta["nombre_en"]: carta
        for archivo in archivos
        for carta in json.loads((ROOT / "banco" / archivo).read_text(encoding="utf-8"))["cartas"]
    }
    posiciones = (
        ("Philosopher's Stone", "Plata", 0), ("Sword Cane", "Plata", 1), ("Emerald", "Bronce", 3),
        ("Shrinking Potion", "Plata", 4), ("Aludel", "Plata", 5), ("Show Globe", "Bronce", 8),
    )
    board = [
        {"id": cartas[nombre]["id"], "key": f"ensayo-{start}", "tier": tier, "ench": "", "start": start}
        for nombre, tier, start in posiciones
    ]
    skills = [
        {"id": cartas[nombre]["id"], "key": f"skill-{i}", "tier": tier, "ench": ""}
        for i, (nombre, tier) in enumerate((("Gunner", "Plata"), ("Final Flame", "Bronce")))
    ]
    mesa = {
        "name": "Ensayo de posiciones de Mak", "hero": "Mak", "day": None, "level": None,
        "capacity": 10, "stash": [], "skills": skills, "sockets": {}, "notes": "",
        "version": None, "board": board,
    }
    dato = json.dumps({"mesa": mesa, "pendientes": []}).encode()
    page.goto(origin + "/index.html#builds", wait_until="load")
    page.get_by_label("Pega el código de la build").fill("TB1." + urlsafe_b64encode(dato).decode().rstrip("="))
    page.get_by_role("button", name="Usar en mi mesa").click()
    mesa_visible = page.locator("#mesa")
    potion = mesa_visible.locator(".board-card").filter(has_text="Poción Encogedora")
    aludel = mesa_visible.locator(".board-card").filter(has_text="Aludel")
    capa = aludel.locator('[data-board-effect="multilanzamiento"]')
    espada = mesa_visible.locator(".board-card").filter(has_text="Bastón Espada")
    expect(capa).to_have_text("×2")
    expect(espada.locator('[data-board-effect="veneno"]')).to_have_text("6")
    if ancho == 1440:
        espada.hover()
        expect(espada).to_have_attribute("aria-describedby", re.compile(r"board-effects-mesa-\S+ vista-carta"))
        page.keyboard.press("Escape")
        expect(espada).to_have_attribute("aria-describedby", re.compile(r"^board-effects-mesa-\S+$"))
    expect(potion.locator('[data-board-effect="saludmaxima"]')).to_have_text("10 %")
    veneno = mesa_visible.locator(".combat-metrics dd").nth(1)
    expect(veneno).to_have_text("66")
    duration = mesa_visible.get_by_role("combobox", name="Duración")
    duration.select_option("30")
    expect(veneno).to_have_text("158")
    duration.select_option("15")
    potion.click()
    probar = mesa_visible.get_by_role("button", name="Probar posición")
    probar.press("Enter")
    destino = mesa_visible.get_by_role("combobox", name="Destino")
    expect(destino).to_be_focused()
    expect(destino).to_be_in_viewport(ratio=0.8)
    destino.select_option("3")
    preview = mesa_visible.locator("[data-move-comparison]")
    expect(preview).to_contain_text("Veneno aplicado 66 → 28 (-38)")
    expect(preview).to_contain_text("Multilanzamiento")
    expect(capa.locator("b")).to_have_text("×1")
    expect(mesa_visible.locator("[data-board-preview-note]")).to_be_visible()
    expect(capa.locator("small")).to_have_text("-1")
    expect(aludel).to_have_accessible_description(re.compile(r"Multilanzamiento ×1, antes ×2"))
    expect(espada.locator('[data-board-effect="veneno"] b')).to_have_text("0")
    expect(espada.locator('[data-board-effect="veneno"] small')).to_have_text("-6")
    expect(potion).to_have_attribute("data-pos", "4")
    check_overflow(page)
    page.screenshot(path=captures / f"mak-comparacion-{ancho}.png", animations="disabled")
    mesa_visible.get_by_role("button", name="Cancelar", exact=True).press("Enter")
    expect(probar).to_be_focused()
    expect(probar).to_be_in_viewport(ratio=0.8)
    expect(mesa_visible.locator("[data-board-preview-note]")).to_be_hidden()
    expect(capa).to_have_text("×2")
    expect(potion).to_have_attribute("data-pos", "4")
    probar.press("Enter")
    destino.select_option("3")
    notas = mesa_visible.get_by_role("textbox", name="Notas de la partida")
    notas.fill("La comparación sigue disponible tras editar las notas.")
    notas.press("Tab")
    expect(preview).to_contain_text("Veneno aplicado 66 → 28 (-38)")
    mesa_visible.get_by_role("button", name="Aplicar movimiento").press("Enter")
    expect(potion).to_have_attribute("data-pos", "3")
    expect(potion).to_be_focused()
    expect(potion).to_be_in_viewport(ratio=0.8)
    expect(veneno).to_have_text("28")
    expect(capa).to_have_count(0)
    expect(espada.locator('[data-board-effect="veneno"]')).to_have_count(0)
    page.reload(wait_until="load")
    expect(potion).to_have_attribute("data-pos", "3")
    expect(veneno).to_have_text("28")
    print(f"Simulación y comparación de Mak comprobadas a {ancho}px")


def comprobar_critico_stelle(page, origin, captures, ancho):
    archivos = ("catalogo-es.json", "catalogo-dooley-es.json", "catalogo-mak-es.json")
    cartas = {
        carta["nombre_en"]: carta["id"]
        for archivo in archivos
        for carta in json.loads((ROOT / "banco" / archivo).read_text(encoding="utf-8"))["cartas"]
    }
    board = [
        {"id": cartas[name], "key": key, "tier": "Bronce", "ench": "", "start": start}
        for name, key, start in (
            ("Balloon Engine", "motor", 0), ("Flame Jet Drone", "dron", 2), ("Agility Boots", "botas", 3)
        )
    ]
    mesa = {
        "name": "Ensayo de crítico de Stelle", "hero": "Stelle", "day": None, "level": None,
        "capacity": 7, "stash": [], "sockets": {}, "notes": "", "version": None, "board": board,
        "skills": [{"id": cartas["Keen Eye"], "key": "ojo", "tier": "Bronce", "ench": ""}],
    }
    dato = json.dumps({"mesa": mesa, "pendientes": []}).encode()
    page.goto(origin + "/index.html#builds", wait_until="load")
    page.get_by_label("Pega el código de la build").fill("TB1." + urlsafe_b64encode(dato).decode().rstrip("="))
    page.get_by_role("button", name="Usar en mi mesa").click()

    panel = page.locator("#mesa")
    motor = panel.locator(".board-card").filter(has_text="Motor de Globo")
    dron = panel.locator(".board-card").filter(has_text="Dron de Propulsión a Llama")
    botas = panel.locator(".board-card").filter(has_text="Botas de Agilidad")
    critico = dron.locator('[data-board-effect="critico"]')
    lineas = panel.locator("[data-board-links]")
    expect(motor.locator('[data-board-effect="critico"]')).to_have_count(0)
    expect(motor.locator('[data-board-effect="quemadura"]')).to_have_text("3*")
    expect(critico.locator("b")).to_have_text("7 %")
    panel.get_by_role("button", name=re.compile(r"^Ojo Agudo Habilidad")).click()
    leyenda = panel.locator("[data-board-links-label]")
    expect(leyenda).to_contain_text("Ojo Agudo")
    expect(lineas.locator('svg > path:not(.board-line-conditional)')).to_have_count(1)
    botas.click()
    expect(leyenda).to_contain_text("Botas de Agilidad")
    expect(lineas.locator('svg > path:not(.board-line-conditional)')).to_have_count(1)
    flecha_critico = lineas.locator('svg > path:not(.board-line-conditional)')
    anclaje = flecha_critico.get_attribute("d")
    panel.get_by_role("button", name="Probar posición").press("Enter")
    destino = panel.get_by_role("combobox", name="Destino")
    destino.select_option("2")
    expect(flecha_critico).to_have_attribute("d", anclaje)
    destino.select_option("6")
    expect(critico.locator("b")).to_have_text("4 %")
    expect(critico.locator("small")).to_have_text("-3")
    expect(leyenda).to_contain_text("Conexiones en la vista previa")
    expect(lineas.locator('svg > path:not(.board-line-conditional)')).to_have_count(0)
    panel.get_by_role("button", name="Cancelar", exact=True).press("Enter")
    expect(critico.locator("b")).to_have_text("7 %")
    expect(lineas.locator("svg")).to_be_visible()
    check_overflow(page)
    if ancho == 1440:
        leyenda.locator("..").screenshot(path=captures / "stelle-critico.png", animations="disabled")
    panel.get_by_role("button", name="Probar posición").press("Enter")
    panel.get_by_role("combobox", name="Destino").select_option("6")
    panel.get_by_role("button", name="Aplicar movimiento").press("Enter")
    expect(botas).to_have_attribute("data-pos", "6")
    expect(critico.locator("b")).to_have_text("4 %")
    page.reload(wait_until="load")
    expect(botas).to_have_attribute("data-pos", "6")
    expect(critico.locator("b")).to_have_text("4 %")
    print(f"Crítico de Stelle y líneas de posición comprobados a {ancho}px")


def builds_compartidas(browser, captures):
    with isolated_context(browser, PAGES, 800) as context:
        publicaciones = []
        token = "github_pat_" + "prueba" * 4
        cabeceras = {"access-control-allow-origin": "*",
                     "access-control-allow-headers": "authorization,content-type",
                     "access-control-allow-methods": "GET,POST,OPTIONS"}

        def simular_pages(route):
            recurso = urlsplit(route.request.url).path.removeprefix("/banco-the-bazaar/")
            route.fulfill(path=ROOT / (recurso or "index.html"))

        def simular_github(route):
            solicitud = route.request
            ruta = urlsplit(solicitud.url).path
            if solicitud.method == "OPTIONS":
                route.fulfill(status=204, headers=cabeceras)
                return
            estado = 200
            if ruta == "/user":
                assert solicitud.headers["authorization"] == "Bearer " + token
                datos = {"id": 243517237}
            elif solicitud.method == "POST":
                assert solicitud.headers["authorization"] == "Bearer " + token
                datos = {**solicitud.post_data_json, "number": 123, "state": "open", "user": {"id": 243517237}}
                publicaciones.append(datos)
                estado = 201
            elif ruta.endswith("/123"):
                assert "authorization" not in solicitud.headers
                datos = publicaciones[0]
            else:
                assert "authorization" not in solicitud.headers
                datos = publicaciones
            route.fulfill(status=estado, json=datos, headers=cabeceras)

        context.route(PAGES + "/**", simular_pages)
        context.route(GITHUB + "/**", simular_github)
        pagina = context.new_page()
        pagina.goto(PAGES + "/#builds")
        campo = pagina.get_by_label("Pega el código de la build")
        campo.fill("TB1.invalido")
        expect(campo).to_have_attribute("aria-invalid", "true")
        campo.fill(build_code())
        expect(pagina.get_by_role("heading", name="Stelle de prueba")).to_be_visible()
        expect(pagina.locator(".board-card.build-pendiente")).to_have_text("Sin identificar")
        expect(pagina.locator(".board-card[data-pos='1']")).to_be_visible()
        pagina.screenshot(path=captures / "build-importada.png", full_page=True)
        pagina.set_viewport_size({"width": 320, "height": 720})
        assert pagina.evaluate("document.documentElement.scrollWidth <= innerWidth")
        pagina.locator(".board-card[data-pos='1']").scroll_into_view_if_needed()
        pagina.screenshot(path=captures / "build-importada-movil.png", full_page=True)
        pagina.get_by_text("Conectar GitHub para publicar").click()
        pagina.get_by_label("Token de GitHub").fill(token)
        pagina.get_by_role("button", name="Conectar", exact=True).click()
        pagina.get_by_role("button", name="Publicar build", exact=True).click()
        expect(pagina).to_have_url(re.compile(r"#builds/publica/123$"))
        expect(pagina.get_by_role("button", name="Copiar enlace")).to_be_visible()
        expect(pagina.get_by_role("heading", name="Stelle de prueba")).to_be_visible()
        assert len(publicaciones) == 1
        assert not pagina.evaluate("token => JSON.stringify(localStorage).includes(token)", token)
        nueva = context.new_page()
        nueva.goto(pagina.url)
        expect(nueva.get_by_role("heading", name="Stelle de prueba")).to_be_visible()
        nueva.get_by_role("button", name="Usar en mi mesa").click()
        expect(nueva).to_have_url(re.compile(r"#mesa$"))
        expect(nueva.locator(".board-card[data-pos='1']")).to_be_visible()
        expect(nueva.locator(".build-pendiente")).to_have_count(0)
        pagina.screenshot(path=captures / "build-publicada.png", full_page=True)
        publicaciones[0]["state"] = "closed"
        pagina.get_by_role("button", name="Todas las builds").click()
        pagina.goto(PAGES + "/#builds/publica/123")
        expect(pagina.get_by_role("status").filter(has_text="Esta build ya no está disponible")).to_be_visible()
        print("Builds: código a mesa, cuenta autorizada, publicación, enlace y copia editable")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capturas", required=True, type=Path)
    args = parser.parse_args()
    args.capturas.mkdir(parents=True, exist_ok=True)
    with serve_checkout() as origin, sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for name, width in VIEWPORTS.items():
                with isolated_page(browser, origin, width) as page:
                    browser_scenario(page, origin, width, args.capturas, name)
            with isolated_page(browser, origin, 800) as page:
                page.goto(origin + "/index.html", wait_until="load")
                patch_checks(page)
            with isolated_page(browser, origin, 800) as page:
                mak_checks(page, origin, args.capturas)
            with isolated_page(browser, origin, 1440) as page:
                builds_por_heroe(page, origin, args.capturas)
            for ancho in (320, 1440):
                with isolated_page(browser, origin, ancho) as page:
                    simular_movimiento_mak(page, origin, args.capturas, ancho)
                with isolated_page(browser, origin, ancho) as page:
                    comprobar_critico_stelle(page, origin, args.capturas, ancho)
            with isolated_page(browser, origin, VIEWPORTS["escritorio"]) as page:
                portable_scenario(page, origin, args.capturas)
            with isolated_page(browser, origin, VIEWPORTS["estrecho"]) as page:
                image_error_checks(page, origin, args.capturas)
            with isolated_context(browser, origin, VIEWPORTS["escritorio"]) as context:
                concurrent_tabs(context, origin, args.capturas)
            builds_compartidas(browser, args.capturas)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
