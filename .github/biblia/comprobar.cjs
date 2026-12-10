#!/usr/bin/env node
// Comprobador del manual de estilo (plugin «biblia»): convierte reglas del manual en comprobaciones automáticas.
//
// Uso (en la carpeta del proyecto):
//   node comprobar.cjs arquitectura   → dependencias entre conceptos, código sin dueño, registro
//   node comprobar.cjs revision       → el último commit es una revisión del manual de su commit anterior
//   node comprobar.cjs seguridad      → secretos en el repo, TLS, manifiesto Android, registros, SQL, dependencias
//   node comprobar.cjs todo           → las tres (es lo que ejecuta el check de GitHub); también vale «arquitectura,seguridad»
//   Opciones: --json (salida para máquinas) · --ref <commit> (revisión de otro commit; por defecto HEAD)
//             --base <rama> (falla si el cambio apunta deudas nuevas frente a esa rama; lo usa el check de GitHub)
//             --deudas (escribe los errores de arquitectura actuales con el formato de «deudas», para apuntarlos)
// Sale con código 1 si hay errores (incumplimientos de reglas obligatorias) y 0 si no; los avisos no fallan.
//
// Configuración del proyecto: .biblia.json en la raíz (lo crea /biblia:arrancar):
// {
//   "registro": "Docs/especificacion/REGISTRO.md",
//   "codigo": ["src"],                                   // carpetas donde todo fichero debe tener dueño
//   "conceptos": { "Partida": { "rutas": ["src/partida"], "paquetes": ["com.app.partida"], "alias": ["@/partida"] } },
//   "sincronizaciones": { "rutas": ["src/sincronizaciones"], "paquetes": [], "alias": [] },
//   "comunes": { "rutas": ["src/comun"], "paquetes": [], "alias": [] },  // utilidades genéricas que cualquiera puede usar
//   "raiz_composicion": { "rutas": ["src/main.ts"] },     // donde se montan conceptos y sincronizaciones (puede verlo todo)
//   "ignorar": ["node_modules", "build", "dist", "test", "tests", "__tests__"],
//   "deudas": [ { "regla": "ARQ-002", "fichero": "src/ruta/ruta.ts", "clave": "../partida/partida", "motivo": "…" } ]
// }
// «deudas» son incumplimientos que ya estaban cuando se arrancó el proyecto: salen como aviso, no como error, para
// que el check no esté siempre en rojo; lo nuevo sí falla. Una deuda que ya no aparece sale como «saldada: quítala».
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const args = process.argv.slice(2);
const modo = args.find((a) => !a.startsWith("--")) || "todo";
const comoJson = args.includes("--json");
const listarDeudas = args.includes("--deudas");
const base = (() => { const i = args.indexOf("--base"); return i >= 0 ? args[i + 1] : null; })();
const ref = (() => { const i = args.indexOf("--ref"); return i >= 0 ? args[i + 1] : "HEAD"; })();
const raiz = process.cwd();
const hallazgos = []; // {nivel: "error"|"aviso"|"deuda", regla, fichero, linea, texto, clave}
const anota = (nivel, regla, texto, fichero = "", linea = 0, clave = "") => hallazgos.push({ nivel, regla, texto, fichero, linea, clave });
let deudas = []; // de .biblia.json
const norm = (p) => p.split(path.sep).join("/").replace(/^\.\//, "").replace(/\/+$/, "");

// ---------------------------------------------------------------- arquitectura
const EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte", ".py", ".kt", ".kts", ".java",
  ".cs", ".swift", ".dart", ".go"]);

function importsDe(texto, ext) {
  const out = []; // {spec, linea}
  const lineaDe = (i) => texto.slice(0, i).split("\n").length;
  const busca = (re) => { let m; while ((m = re.exec(texto))) out.push({ spec: m[1], linea: lineaDe(m.index) }); };
  if ([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte"].includes(ext)) {
    busca(/\b(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]/g);
    busca(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g);
    busca(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g);
  } else if (ext === ".py") {
    busca(/^\s*from\s+([.\w]+)\s+import\b/gm);
    busca(/^\s*import\s+([\w.]+)/gm);
  } else if ([".kt", ".kts", ".java"].includes(ext)) {
    busca(/^\s*import\s+(?:static\s+)?([\w.]+)/gm);
  } else if (ext === ".cs") {
    busca(/^\s*using\s+(?:static\s+)?([\w.]+)\s*;/gm);
  } else if (ext === ".dart") {
    busca(/^\s*(?:import|export)\s+['"]([^'"]+)['"]/gm);
  } else if (ext === ".swift") {
    busca(/^\s*import\s+(?:\w+\s+)?([\w.]+)/gm);
  } else if (ext === ".go") {
    busca(/^\s*import\s+(?:\w+\s+)?"([^"]+)"/gm);
    const bloque = /import\s*\(([\s\S]*?)\)/g; let m;
    while ((m = bloque.exec(texto))) for (const l of m[1].matchAll(/"([^"]+)"/g)) out.push({ spec: l[1], linea: lineaDe(m.index) });
  }
  return out;
}

function grupos(cfg) {
  // Lista plana de grupos: {nombre, tipo: concepto|sincronizaciones|comunes|raiz, rutas, paquetes, alias}
  const g = [];
  for (const [nombre, c] of Object.entries(cfg.conceptos || {})) g.push({ nombre, tipo: "concepto", ...c });
  if (cfg.sincronizaciones) g.push({ nombre: "sincronizaciones", tipo: "sincronizaciones", ...cfg.sincronizaciones });
  if (cfg.comunes) g.push({ nombre: "comunes", tipo: "comunes", ...cfg.comunes });
  if (cfg.raiz_composicion) g.push({ nombre: "raíz de composición", tipo: "raiz", ...cfg.raiz_composicion });
  for (const x of g) {
    x.rutas = (x.rutas || []).map(norm);
    x.paquetes = x.paquetes || [];
    x.alias = x.alias || [];
  }
  return g;
}

const grupoDeRuta = (gs, rel) => {
  let mejor = null; // la ruta más larga que encaja gana (permite raíz de composición dentro de una carpeta)
  for (const x of gs) for (const r of x.rutas)
    if ((rel === r || rel.startsWith(r + "/")) && (!mejor || r.length > mejor.r.length)) mejor = { x, r };
  return mejor && mejor.x;
};

function grupoDeImport(gs, spec, desde) {
  // 1 · relativo (./ ../ o Python .x)
  if (spec.startsWith(".")) {
    let destino;
    if (/^\.+\w/.test(spec) && !spec.includes("/")) { // Python: ..partida.modelo
      const puntos = spec.match(/^\.+/)[0].length;
      destino = path.join(path.dirname(desde), ...Array(puntos - 1).fill(".."), spec.slice(puntos).split(".").join("/"));
    } else destino = path.join(path.dirname(desde), spec);
    return grupoDeRuta(gs, norm(path.relative(raiz, destino)));
  }
  // 2 · por paquete o alias declarados
  const conPunto = spec.replace(/\//g, ".");
  let mejor = null;
  for (const x of gs) {
    for (const p of x.paquetes) if ((conPunto === p || conPunto.startsWith(p + ".")) && (!mejor || p.length > mejor.l)) mejor = { x, l: p.length };
    for (const a of x.alias) if ((spec === a || spec.startsWith(a.replace(/\/$/, "") + "/")) && (!mejor || a.length > mejor.l)) mejor = { x, l: a.length };
  }
  if (mejor) return mejor.x;
  // 3 · ruta desde la raíz del proyecto (src/partida/x, o paquete.con.puntos que coincide con una carpeta)
  return grupoDeRuta(gs, norm(spec)) || grupoDeRuta(gs, norm(spec.replace(/\./g, "/")));
}

function recorre(dir, ignorar, out) {
  let entradas = [];
  try { entradas = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entradas) {
    if (e.name.startsWith(".") || ignorar.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) recorre(p, ignorar, out);
    else if (EXT.has(path.extname(e.name))) out.push(p);
  }
  return out;
}

let cfgCache; // undefined = sin leer · null = no hay o no vale
function configuracion() {
  if (cfgCache !== undefined) return cfgCache;
  let ficheroCfg = path.join(raiz, ".biblia.json");
  cfgCache = null;
  if (!fs.existsSync(ficheroCfg) && fs.existsSync(path.join(raiz, ".biblias.json"))) {
    ficheroCfg = path.join(raiz, ".biblias.json"); // nombre antiguo: vale, pero se avisa
    anota("aviso", "PRO-048", "El fichero se llama .biblias.json (nombre antiguo): renómbralo a .biblia.json.", ".biblias.json");
  }
  if (!fs.existsSync(ficheroCfg)) return null;
  try { cfgCache = JSON.parse(fs.readFileSync(ficheroCfg, "utf8")); }
  catch (e) { anota("error", "PRO-048", ".biblia.json no es un JSON válido: " + e.message, ".biblia.json"); }
  return cfgCache;
}

function arquitectura() {
  const cfg = configuracion();
  if (!cfg) {
    if (!fs.existsSync(path.join(raiz, ".biblia.json")) && !fs.existsSync(path.join(raiz, ".biblias.json")))
      anota("aviso", "PRO-048", "El proyecto no tiene .biblia.json: no se puede comprobar la arquitectura. Créalo con /biblia:arrancar.");
    return;
  }
  const gs = grupos(cfg);
  const ignorar = new Set(cfg.ignorar || ["node_modules", "build", "dist", "out", "target", "bin", "obj", "test", "tests", "__tests__", "venv", ".venv"]);

  // Registro: cada concepto del código debe estar registrado
  if (cfg.registro) {
    const reg = path.join(raiz, cfg.registro);
    if (!fs.existsSync(reg)) anota("error", "ARQ-001", `El registro de conceptos «${cfg.registro}» no existe.`, cfg.registro);
    else {
      const texto = fs.readFileSync(reg, "utf8").toLowerCase();
      for (const x of gs.filter((g) => g.tipo === "concepto"))
        if (!texto.includes(x.nombre.toLowerCase()))
          anota("error", "ARQ-001", `El concepto «${x.nombre}» está en el código pero no en el registro.`, cfg.registro, 0, x.nombre);
    }
  }
  for (const x of gs) for (const r of x.rutas)
    if (!fs.existsSync(path.join(raiz, r))) anota("aviso", "PRO-048", `La ruta «${r}» del grupo «${x.nombre}» no existe.`, ".biblia.json");

  // Ficheros a revisar: los de todas las rutas declaradas y los de las carpetas de código
  const raices = new Set([...(cfg.codigo || []), ...gs.flatMap((g) => g.rutas)].map(norm));
  const ficheros = new Set();
  for (const r of raices) {
    const abs = path.join(raiz, r);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) ficheros.add(abs);
    else recorre(abs, ignorar, []).forEach((f) => ficheros.add(f));
  }
  let revisados = 0;
  for (const f of ficheros) {
    const rel = norm(path.relative(raiz, f));
    const origen = grupoDeRuta(gs, rel);
    if (!origen) {
      if ((cfg.codigo || []).some((c) => rel === norm(c) || rel.startsWith(norm(c) + "/")))
        anota("aviso", "ARQ-001", "Código sin dueño: no pertenece a ningún concepto, ni a las sincronizaciones, ni a los comunes.", rel);
      continue;
    }
    revisados++;
    const texto = fs.readFileSync(f, "utf8");
    for (const { spec, linea } of importsDe(texto, path.extname(f))) {
      const destino = grupoDeImport(gs, spec, f);
      if (!destino || destino === origen) continue;
      if (origen.tipo === "concepto" && destino.tipo === "concepto")
        anota("error", "ARQ-002", `El concepto «${origen.nombre}» importa el concepto «${destino.nombre}» (${spec}). Lo que los une va en una sincronización.`, rel, linea, spec);
      else if (origen.tipo === "concepto" && destino.tipo === "sincronizaciones")
        anota("error", "ARQ-007", `El concepto «${origen.nombre}» conoce las sincronizaciones (${spec}). Un concepto no sabe quién reacciona a sus acciones.`, rel, linea, spec);
      else if (origen.tipo === "concepto" && destino.tipo === "raiz")
        anota("error", "ARQ-002", `El concepto «${origen.nombre}» importa la raíz de composición (${spec}).`, rel, linea, spec);
      else if (origen.tipo === "comunes" && destino.tipo === "concepto")
        anota("aviso", "ARQ-004", `Los comunes importan el concepto «${destino.nombre}» (${spec}): dejan de ser genéricos.`, rel, linea);
    }
  }
  if (!revisados && !hallazgos.length) anota("aviso", "PRO-048", "No se ha encontrado ningún fichero de código en las rutas de .biblia.json.");
}

function aplicarDeudas() {
  // Deudas apuntadas: bajan a aviso; las que ya no aparecen, se avisa de quitarlas
  const cfg = configuracion();
  if (!cfg) return;
  // Solo cuentan las deudas de lo que se ha comprobado en esta pasada (SEG → seguridad; lo demás → arquitectura)
  const comprobado = (d) => (/^SEG-/.test(d.regla || "") ? modos.includes("seguridad") : modos.includes("arquitectura"));
  deudas = (Array.isArray(cfg.deudas) ? cfg.deudas : []).filter(comprobado);
  const igual = (d, h) => d.regla === h.regla && norm(d.fichero || "") === h.fichero && String(d.clave || "") === h.clave;
  for (const h of hallazgos) if (h.nivel === "error" && deudas.some((d) => igual(d, h))) h.nivel = "deuda";
  // Con --base <rama>: las deudas solo se apuntan al arrancar; si el cambio añade alguna, es un error (lo nuevo se arregla)
  if (base) {
    let antes = [];
    try { antes = JSON.parse(git("show", base + ":.biblia.json")).deudas || []; }
    catch { try { antes = JSON.parse(git("show", base + ":.biblias.json")).deudas || []; } catch { antes = null; } }
    if (antes) {
      const clave = (d) => [d.regla, norm(d.fichero || ""), String(d.clave || "")].join("|");
      const viejas = new Set(antes.map(clave));
      for (const d of deudas.filter((x) => !viejas.has(clave(x))))
        anota("error", d.regla || "?", `Este cambio apunta una deuda nueva (${d.clave || ""}) en .biblia.json frente a ${base}. Las deudas solo se apuntan al arrancar: lo nuevo se arregla.`, d.fichero || "");
    }
  }
  for (const d of deudas)
    if (!hallazgos.some((h) => igual(d, h)))
      anota("aviso", d.regla || "?", `Deuda saldada (${d.clave || ""}): ya no aparece; quítala de «deudas» en .biblia.json.`, d.fichero || "");
}

// ---------------------------------------------------------------- revisión
// NoDefaultCurrentDirectoryInExePath: en Windows, que no se busque git en la carpeta del repositorio
function git(...a) { return execFileSync("git", a, { cwd: raiz, env: { ...process.env, NoDefaultCurrentDirectoryInExePath: "1" }, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }

function revision() {
  let sha, padre, mensaje;
  try {
    sha = git("rev-parse", ref);
    mensaje = git("log", "-1", "--format=%B", sha);
    padre = git("rev-parse", sha + "^");
  } catch {
    anota("error", "PRO-056", `No se puede leer el commit «${ref}» o no tiene commit anterior.`);
    return;
  }
  const m = mensaje.match(/^Biblias?-Revisado:\s*([0-9a-f]{7,40})\s*$/m);
  if (!m) {
    anota("error", "PRO-056", "El último commit no es una revisión del manual. Ejecuta /biblia:revisar ($biblia:revisar en Codex): revisa, arregla y deja el commit de revisión.");
    return;
  }
  if (!padre.startsWith(m[1]))
    anota("error", "PRO-056", `El commit de revisión dice haber revisado ${m[1].slice(0, 8)}, pero su commit anterior es ${padre.slice(0, 8)}.`);
  let cambia = "";
  try { cambia = git("diff", "--name-only", padre, sha); } catch {}
  if (cambia) anota("error", "PRO-056", "El commit de revisión no puede cambiar ficheros (debe ir vacío). Cambia: " + cambia.split("\n").join(", "));
}

// ---------------------------------------------------------------- seguridad
// Lo que se puede comprobar solo (reglas SEG del manual: OWASP ASVS, MASVS, Top 10 y la calidad básica de Android).
// ERROR = incumplimiento seguro (un secreto real, un componente sin «exported», TLS desactivado…);
// aviso = sospecha que mira una persona (un registro que nombra «token», MD5, SQL montado a mano…).
const SECRETOS = [
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/, "una clave privada", "error"],
  [/\bAKIA[0-9A-Z]{16}\b/, "una clave de AWS", "error"],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/, "un token de GitHub", "error"],
  [/\bgithub_pat_[A-Za-z0-9_]{50,}\b/, "un token de GitHub", "error"],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, "un token de Slack", "error"],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}/, "una clave de Anthropic", "error"],
  [/\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/, "una clave de OpenAI", "error"],
  [/\b[sr]k_live_[0-9a-zA-Z]{20,}\b/, "una clave de Stripe", "error"],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, "una clave de Google (si es de Firebase o Maps, debe estar restringida)", "aviso"],
  [/\b(?:password|passwd|pwd|contrase(?:ñ|n)a|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*["'][^"'\s$<{]{8,}["']/i, "lo que parece un secreto escrito en el código", "aviso"],
];
const TEXTO = new Set([...EXT, ".json", ".xml", ".yml", ".yaml", ".properties", ".gradle", ".toml", ".env", ".ini", ".cfg",
  ".conf", ".txt", ".md", ".html", ".sh", ".ps1", ".rb", ".php", ".rs", ".sql"]);

function ficherosDelProyecto(ignorar) {
  let lista;
  try { lista = git("ls-files", "-z").split("\0").filter(Boolean); }
  catch {
    lista = [];
    const anda = (dir) => {
      let es = []; try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of es) {
        if (e.name === ".git" || ignorar.has(e.name)) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) anda(p); else lista.push(norm(path.relative(raiz, p)));
      }
    };
    anda(raiz);
  }
  // Se salta a sí mismo: sus expresiones parecen las trampas que busca
  return lista.filter((f) => !f.split("/").some((t) => ignorar.has(t)) && !/^\.github\/biblias?\//.test(f));
}

function lineasDe(rel) {
  try {
    const abs = path.join(raiz, rel);
    if (fs.statSync(abs).size > 1024 * 1024) return null;
    return fs.readFileSync(abs, "utf8").split(/\r?\n/);
  } catch { return null; }
}

function seguridad() {
  const cfg = configuracion() || {};
  const ignorar = new Set(cfg.ignorar_seguridad || ["node_modules", "build", "dist", "out", "target", "bin", "obj", "venv", ".venv", ".gradle", ".idea"]);
  const ficheros = ficherosDelProyecto(ignorar);
  const esPrueba = (f) => /(^|\/)(test|tests|__tests__|androidTest|spec|fixtures?)(\/|$)|\.(test|spec)\.\w+$/i.test(f);
  const esEjemplo = (f) => /\.(example|sample|template|dist)(\.|$)|(^|\/)(README|CHANGELOG)/i.test(f);

  for (const f of ficheros) {
    const nombre = f.split("/").pop();
    // Ficheros que nunca deben estar en el repositorio
    if (/^\.env(\.|$)/.test(nombre) && !esEjemplo(nombre))
      anota("error", "SEG-020", "Un fichero .env está en el repositorio: los secretos van en un almacén seguro, no en git (y el historial los conserva).", f, 0, "env");
    if (/\.(jks|keystore|p12|pfx|pem|key)$/i.test(nombre) && !/public|\.pub\./i.test(nombre))
      anota("error", "SEG-020", "Un almacén de claves o una clave privada está en el repositorio.", f, 0, "almacen");

    const ext = path.extname(nombre).toLowerCase();
    if (!TEXTO.has(ext) && !/^\.env/.test(nombre)) continue;
    const lineas = lineasDe(f);
    if (!lineas) continue;
    const codigo = EXT.has(ext);

    lineas.forEach((l, i) => {
      const n = i + 1;
      for (const [re, que, nivel] of SECRETOS) {
        if (!re.test(l)) continue;
        if (nivel === "aviso" && (esPrueba(f) || esEjemplo(f))) continue;
        anota(nivel === "error" && !esEjemplo(f) ? "error" : "aviso", "SEG-020", `Hay ${que}. Los secretos van en un almacén seguro (en Android, el Keystore), nunca en el código.`, f, n, que);
        break;
      }
      if (!codigo || esPrueba(f)) return;
      if (/\b(?:Log\.[vdiwe]|Timber\.[vdiwe]|println|console\.(?:log|info|debug|warn|error)|logger\.\w+|logging\.\w+|print)\s*\(.*\b(?:password|contrase|token|secret|api_?key|authorization|bearer)\b/i.test(l))
        anota("aviso", "SEG-027", "Un registro nombra un dato sensible (contraseña, token, clave): comprueba que no lo escribe.", f, n);
      if (/http:\/\/(?!localhost|127\.0\.0\.1|10\.0\.2\.2|0\.0\.0\.0|\[::1\]|schemas\.|www\.w3\.org|xmlns|example\.)/i.test(l))
        anota("aviso", "SEG-023", "Una dirección http:// sin cifrar: todo el tráfico va por TLS (https).", f, n);
      if (/(["'`])\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b(?:(?!\1).)*\1\s*\+|(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[^`]*\$\{/i.test(l))
        anota("aviso", "SEG-002", "Una consulta SQL se monta pegando texto: los datos van siempre como parámetros.", f, n);
      if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(l) && /\.(m?[jt]sx?|cjs|vue|svelte)$/.test(f))
        anota("aviso", "SEG-004", "eval o new Function: nunca se ejecuta código montado con datos.", f, n);
      if (/\b(?:hasRole|hasAnyRole|isAdmin|is_admin|esAdmin)\s*\(|\b(?:rol|role)\s*===?\s*["'](?:admin|ADMIN|manager|MANAGER|entrenador)/.test(l))
        anota("aviso", "SEG-054", "Se pregunta por un rol escrito en el código: pregunta por un permiso concreto, decidido en un solo sitio.", f, n);
      if (/\bObjectInputStream\b|\bpickle\.loads?\(|\bunserialize\s*\(|\byaml\.load\((?![^)]*SafeLoader)|\bBinaryFormatter\b/.test(l))
        anota("aviso", "SEG-058", "Se reconstruyen objetos a partir de datos: con datos de fuera, usa JSON con tipos simples.", f, n);
      if (/addJavascriptInterface\s*\(/.test(l))
        anota("aviso", "SEG-048", "addJavascriptInterface: solo con contenido propio y de confianza.", f, n);
      if (/checkServerTrusted\s*\([^)]*\)\s*(?::\s*Unit\s*)?\{\s*\}|ALLOW_ALL_HOSTNAME_VERIFIER|HostnameVerifier\s*\{[^}]*->\s*true|verify\s*\([^)]*\)\s*(?::\s*Boolean)?\s*(?:=\s*true|\{\s*return\s+true)|rejectUnauthorized\s*:\s*false|verify\s*=\s*False|NODE_TLS_REJECT_UNAUTHORIZED/.test(l))
        anota("error", "SEG-023", "Se desactiva la verificación del certificado del servidor: nunca, ni en pruebas.", f, n, "tls-sin-verificar");
      if (/getInstance\(\s*"(?:MD5|SHA-?1)"|createHash\(\s*['"](?:md5|sha1)['"]|hashlib\.(?:md5|sha1)\(|"AES\/ECB|getInstance\(\s*"AES"\s*\)|"DES(?:ede)?[/"]/i.test(l))
        anota("aviso", "SEG-022", "Algoritmo débil (MD5, SHA-1, DES o AES en modo ECB): no vale para nada de seguridad.", f, n);
    });

    // Android: manifiesto
    if (nombre === "AndroidManifest.xml") {
      const t = lineas.join("\n");
      const lineaDe = (i) => t.slice(0, i).split("\n").length;
      const re = /<(activity|activity-alias|service|receiver|provider)\b([^>]*)>/g;
      let m;
      while ((m = re.exec(t))) {
        if (/android:exported\s*=/.test(m[2])) continue;
        const cual = (m[2].match(/android:name\s*=\s*"([^"]+)"/) || [, m[1]])[1];
        anota("error", "SEG-035", `<${m[1]} ${cual}> no dice android:exported: ponlo a propósito (true solo si otras apps deben llamarlo).`, f, lineaDe(m.index), cual);
      }
      const app = t.match(/<application\b([^>]*)>/);
      if (/android:usesCleartextTraffic\s*=\s*"true"/.test(t))
        anota("error", "SEG-023", "android:usesCleartextTraffic=\"true\": la app permite tráfico sin cifrar.", f, lineaDe(t.search(/usesCleartextTraffic/)), "cleartext");
      if (/android:debuggable\s*=\s*"true"/.test(t))
        anota("error", "SEG-036", "android:debuggable=\"true\" en el manifiesto: la versión publicada no puede ser depurable.", f, lineaDe(t.search(/debuggable/)), "debuggable");
      if (app && !/android:networkSecurityConfig\s*=/.test(app[1]))
        anota("aviso", "SEG-023", "El manifiesto no declara networkSecurityConfig (Google lo pide: Network_Security_Configuration).", f, lineaDe(t.search(/<application\b/)));
      if (app && !/android:allowBackup\s*=\s*"false"/.test(app[1]) && !/android:(dataExtractionRules|fullBackupContent)\s*=/.test(app[1]))
        anota("aviso", "SEG-033", "La copia de seguridad está activa sin reglas (dataExtractionRules): comprueba que excluye lo sensible.", f, lineaDe(t.search(/<application\b/)));
    }
    if (/network_security_config.*\.xml$|res\/xml\/.*\.xml$/.test(f) && lineas.some((l) => /<base-config[^>]*cleartextTrafficPermitted\s*=\s*"true"/.test(l)))
      anota("error", "SEG-023", "La configuración de red permite tráfico sin cifrar para todo (base-config).", f, 0, "cleartext-base");

    // Bases en la nube (Supabase/Postgres): cada tabla creada en una migración necesita su seguridad por filas
    if (ext === ".sql") {
      const sql = lineas.join("\n");
      const todas = ficheros.filter((g) => g.endsWith(".sql")).map((g) => (lineasDe(g) || []).join("\n")).join("\n");
      for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?\w+"?\.)?"?(\w+)"?/gi)) {
        const tabla = m[1];
        const rls = new RegExp(`alter\\s+table\\s+(?:if\\s+exists\\s+)?(?:only\\s+)?(?:"?\\w+"?\\.)?"?${tabla}"?\\s+enable\\s+row\\s+level\\s+security`, "i");
        if (!rls.test(todas))
          anota("aviso", "SEG-056", `La tabla «${tabla}» no activa la seguridad por filas (ENABLE ROW LEVEL SECURITY) en ninguna migración.`, f, sql.slice(0, m.index).split("\n").length);
      }
    }

    // Dependencias: versiones fijadas
    if (/^build\.gradle(\.kts)?$|^libs\.versions\.toml$/.test(nombre))
      lineas.forEach((l, i) => {
        if (/["':]\s*[\d.]*\+["']|latest\.(release|integration)/.test(l))
          anota("aviso", "SEG-037", "Versión de dependencia sin fijar (+ o latest): fija la versión.", f, i + 1);
        if (/^\s*(implementation|api)\b.*(leakcanary|stetho|chucker(?!-no-op)|flipper)/i.test(l))
          anota("aviso", "SEG-036", "Biblioteca de depuración en la versión publicada: usa debugImplementation.", f, i + 1);
        const sdk = l.match(/targetSdk(?:Version)?\s*=?\s*(\d+)/);
        if (sdk && +sdk[1] < 35)
          anota("aviso", "SEG-036", `targetSdk ${sdk[1]}: Google Play exige un SDK reciente (Target_SDK_Version); comprueba el mínimo vigente.`, f, i + 1);
      });
    if (nombre === "package.json" && !ficheros.some((g) => path.dirname(g) === path.dirname(f) && /^(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?)$/.test(g.split("/").pop())))
      anota("aviso", "SEG-037", "package.json sin fichero de bloqueo (package-lock, yarn.lock…): las versiones no quedan fijadas.", f);
    if (nombre === "requirements.txt")
      lineas.forEach((l, i) => {
        if (/^[A-Za-z0-9_.\-\[\]]+\s*(>=|>|~=)?\s*[\d.]*\s*$/.test(l.trim()) && l.trim() && !/==/.test(l))
          anota("aviso", "SEG-037", "Dependencia de Python sin versión fijada (==).", f, i + 1);
      });
  }
}

// ---------------------------------------------------------------- salida
const modos = modo === "todo" ? ["arquitectura", "seguridad", "revision"] : modo.split(",");
if (modos.includes("arquitectura")) arquitectura();
if (modos.includes("seguridad")) seguridad();
aplicarDeudas();
if (listarDeudas) {
  const lista = hallazgos.filter((h) => h.nivel === "error" && h.clave)
    .map((h) => ({ regla: h.regla, fichero: h.fichero, clave: h.clave, motivo: "estaba al arrancar" }));
  process.stdout.write(JSON.stringify(lista, null, 2) + "\n");
  process.exit(0);
}
if (modos.includes("revision")) revision();
const errores = hallazgos.filter((h) => h.nivel === "error");
if (comoJson) {
  process.stdout.write(JSON.stringify({ modo, errores: errores.length, deudas: hallazgos.filter((h) => h.nivel === "deuda").length, avisos: hallazgos.filter((h) => h.nivel === "aviso").length, hallazgos }, null, 2) + "\n");
} else {
  const orden = { error: 0, deuda: 1, aviso: 2 };
  const ordenados = [...hallazgos].sort((a, b) => orden[a.nivel] - orden[b.nivel]);
  for (const h of ordenados) {
    const donde = h.fichero ? ` ${h.fichero}${h.linea ? ":" + h.linea : ""}` : "";
    console.log(`${h.nivel === "error" ? "ERROR" : h.nivel} ${h.regla}${donde} · ${h.texto}`);
  }
  const nDeudas = hallazgos.filter((h) => h.nivel === "deuda").length;
  console.log(`\nManual de estilo (${modo}): ${errores.length} error(es), ${nDeudas} deuda(s) apuntada(s), ${hallazgos.length - errores.length - nDeudas} aviso(s).` +
    (errores.length ? " No cumple." : " Cumple."));
}
process.exit(errores.length ? 1 : 0);
