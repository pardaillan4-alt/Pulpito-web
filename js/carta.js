/* La carta del Pulpito: aquí vive todo lo que comparten la página principal y la de pedidos.
   - Precios, tamaños y «agotado» llegan solos del punto de venta (documento público «publico/menu»).
   - Este archivo solo agrega lo bonito: nombre para el cliente, descripción y foto de cada platillo.

   ¿Foto nueva? 1) súbela con herramientas/foto.py  2) escribe su nombre en «f» del platillo, aquí abajo. */
(function (G) {
  "use strict";

  const TEL = "5556187180",
    MAPA = "https://www.google.com/maps/search/?api=1&query=Avenida%20Santa%20%C3%9Arsula%20%26%20Santo%20Tom%C3%A1s%2C%20Pedregal%20de%20Santa%20%C3%9Arsula%2C%20Coyoac%C3%A1n%2C%20CDMX",
    FB = "https://firestore.googleapis.com/v1/projects/pulpito-pos/databases/(default)/documents/",
    LLAVE = "AIzaSyC4DpdS49DUpKBT2agRdLaS-na9vBh0DGY"; /* llave pública de la web de Firebase (la misma que ya usa la página del punto de venta); no es una contraseña */

  /* n = nombre exacto en el punto de venta (no cambiar) · id = liga corta · t = como lo ve el cliente
     d = descripción · f = foto recortada · v = nombre bonito de cada variante · vd = descripción de una variante
     fv = foto propia de un tamaño o estilo (nombre exacto del punto de venta): sale al escogerlo en pedidos */
  const PLATILLOS = {
    "Pescadito": { id: "pescadito", t: "Pescadito", d: "Tira de pescado rebozada y frita." },
    "Orden de dos pescaditos": { id: "dos-pescaditos", t: "Orden de dos pescaditos", d: "Dos tiras de pescado, rebozadas y fritas." },
    "Orden de tres pescaditos": { id: "tres-pescaditos", t: "Orden de tres pescaditos", d: "Tres tiras de pescado, rebozadas y fritas." },
    "Quesadilla": { id: "quesadilla", t: "Quesadilla frita", f: "quesadillas", d: "Con pico de gallo, mayonesa y aguacate.",
      v: { "Esp/cam": "Especial de camarón", "Esp/pul": "Especial de pulpo", "Esp/pescado": "Especial de pescado", "Esp/marlin": "Especial de marlin", "Esp/jaiba": "Especial de jaiba" },
      vg: [[/^Esp\//, "Especial", "Con queso Oaxaca, rajas, cebolla y epazote"]] },
    "Tostada": { id: "tostada", t: "Tostada", f: "tostada", d: "Con mayonesa, pico de gallo, lechuga y aguacate." },
    "Empanada": { id: "empanada", t: "Empanada", f: "empanada", d: "Frita, con mayonesa, cebolla, cilantro y aguacate." },
    "Orden de": { id: "complementos", t: "Complementos", d: "Para acompañar." },
    "Cóctel de camarón": { id: "coctel-de-camaron", t: "Cóctel de camarón", c: "Camarón", f: "coctel-camaron", fv: { "Bola": "coctel-bola" }, copa: 1, d: "Con salsa de cóctel, cebolla, cilantro, aguacate y aceite de olivo." },
    "Cóctel campechano": { id: "coctel-campechano", t: "Cóctel campechano", c: "Campechano", d: "Tú armas la mezcla: camarón, pulpo, ostión, ceviche, jaiba, caracol o surimi." },
    "Cóctel de ceviche": { id: "coctel-de-ceviche", t: "Cóctel de ceviche", c: "Ceviche", d: "Pescado curtido en limón, con salsa de cóctel, cebolla, cilantro y aguacate." },
    "Cóctel de jaiba": { id: "coctel-de-jaiba", t: "Cóctel de jaiba", c: "Jaiba", d: "Con salsa de cóctel, cebolla, cilantro, aguacate y aceite de olivo." },
    "Cóctel de pulpo": { id: "coctel-de-pulpo", t: "Cóctel de pulpo", c: "Pulpo", d: "Con salsa de cóctel, cebolla, cilantro, aguacate y aceite de olivo." },
    "Vuelve a la vida": { id: "vuelve-a-la-vida", t: "Vuelve a la vida", f: "vuelve-a-la-vida", copa: 1, d: "Ostión, caracol, calamar, ceviche, pulpo, surimi, camarón y pata de mula." },
    "Ostiones": { id: "ostiones", t: "Ostiones", f: "ostiones", d: "En su concha, Rockefeller, a la diabla o rasurados.",
      v: { "Concha media": "En su concha, media orden", "Concha orden": "En su concha, orden", "Rockefeller media": "Rockefeller, media orden", "Rockefeller orden": "Rockefeller, orden", "A la diabla media": "A la diabla, media orden", "A la diabla": "A la diabla, orden", "Rasurados media": "Rasurados, media orden", "Rasurados": "Rasurados, orden" } },
    "Pata de mula": { id: "pata-de-mula", t: "Pata de mula", v: { "Una orden": "Orden" } },
    "Caldo de camarón": { id: "caldo-de-camaron", t: "Caldo de camarón", d: "Con almeja y jaiba." },
    "Caldo de pescado": { id: "caldo-de-pescado", t: "Caldo de pescado", d: "Con almeja y jaiba." },
    "Caldo combinado": { id: "caldo-combinado", t: "Caldo combinado", d: "Pescado, camarón, almejas y jaiba." },
    "Consomé": { id: "consome", t: "Consomé de camarón", f: "consome", d: "Caldo de camarón bien caliente.", v: { "Almeja": "Con almeja", "Jaiba": "Con jaiba", "Almeja y jaiba": "Con almeja y jaiba" } },
    "Sopas": { id: "sopas", t: "Sopas",
      vd: { "De mariscos": "Pescado, almeja, camarón, pulpo, surimi, caracol, calamar, jaiba y ostión", "De tortilla marisqueña": "Camarón, pulpo, surimi, queso Oaxaca, aguacate y crema" } },
    "Mojarra": { id: "mojarra", t: "Mojarra", f: "mojarra", d: "Con arroz y ensalada.",
      vd: { "Rellena": "Pulpo, camarón y surimi, empapelada con jitomate, cebolla y epazote" } },
    "Camarones": { id: "camarones", t: "Camarones", f: "camarones-diabla", fv: { "Empanizados": "camarones-empanizados" }, d: "Casi todos van con arroz y ensalada; los empanizados, también con papas.",
      v: { "": "Al gusto", "Combinado": "Combinados", "Hawaiana": "A la hawaiana" },
      vd: { "Brochetas": "Con plátano, cebolla morada, jitomate, apio y morrón", "Hawaiana": "Tocino, piña, cilantro y salsa de durazno", "Reyna": "Rellenos de queso Oaxaca y envueltos en tocino, con arroz" } },
    "Pulpo": { id: "pulpo", t: "Pulpo", d: "" },
    "Paella": { id: "paella", t: "Paella", d: "Mariscos, pescado, pollo, lomo, tocino y salchicha." },
    "Filete": { id: "filete", t: "Filete de pescado", d: "Con arroz y ensalada; empanizado, también con papas.",
      v: { "": "Al gusto", "Veracruz": "A la veracruzana", "Hawaiana": "A la hawaiana" },
      vd: { "Hawaiana": "Con piña, jamón y queso Oaxaca", "Relleno": "Pulpo, camarón y surimi, empapelado con jitomate, cebolla y epazote" } },
    "Arroz": { id: "arroz", t: "Arroz", f: "arroz-platano",
      vd: { "Con mariscos": "Camarón, pulpo, surimi, almejas y jaiba", "A la tumbada": "Camarón, calamar, pulpo, caracol y almejas, con rajas y epazote" } },
    "Alambre": { id: "alambre", t: "Alambre", d: "Con tocino, queso y morrón." },
    "Especial de mariscos": { id: "especiales", t: "Especiales de mariscos", f: "queso-fundido",
      v: { "Encazuelada": "Encazuelada de mariscos", "Omelet": "Omelet de mariscos", "Ensalada": "Ensalada de mariscos", "Espagueti": "Espagueti a la marinera", "Queso fundido": "Queso fundido con mariscos" },
      vd: { "Queso fundido": "Con pulpo, camarón y tortillas de harina", "Encazuelada": "Pescado, ostión, calamar, caracol, pulpo, almejas y camarón gratinados", "Omelet": "Relleno de pulpo, camarón y surimi" } },
    "Jaibas": { id: "jaibas", t: "Jaibas" },
    "Chiles": { id: "chiles", t: "Chiles",
      v: { "De tres": "Chiles de tres", "En nogada": "Chile en nogada", "Rellenos": "Chiles rellenos" },
      vd: { "De tres": "Cuaresmeños rellenos de queso, camarón y atún, sobre arroz", "En nogada": "Relleno de carne y fruta seca", "Rellenos": "Poblano con camarón, pulpo, surimi y queso" } },
    "Pollo y res": { id: "pollo-y-res", t: "Pollo y res", d: "Con arroz y ensalada.", v: { "Pechuga asado": "Pechuga asada", "Pechuga empanizado": "Pechuga empanizada" } },
    "Aguacate relleno": { id: "aguacate-relleno", t: "Aguacate relleno", v: { "Uno y uno": "Uno de camarón y uno de atún" } },
    "Sincronizadas": { id: "sincronizadas", t: "Sincronizadas", f: "sincronizadas",
      vd: { "De camarón": "Con queso Oaxaca, aguacate y salsa de chipotle", "Hawaianas": "Con camarón, queso, piña y jamón" } },
    "Agua fresca": { id: "agua-fresca", t: "Agua fresca", d: "Jamaica, horchata, tamarindo o piña.", v: { "Jarra 1 lt": "Jarra de 1 litro", "Jarra 2 lt": "Jarra de 2 litros", "Botella de agua": "Botella de agua natural" } },
    "Refresco": { id: "refresco", t: "Refresco", v: { "Coca": "Coca-Cola", "Coca sin azúcar": "Coca-Cola sin azúcar", "Boing M": "Boing de mango", "Boing G": "Boing de guayaba", "Valle guayaba": "Del Valle guayaba", "Valle mango": "Del Valle mango", "Mundet rojo": "Sidral Mundet rojo" } },
    "Jugos y limonadas": { id: "jugos", t: "Jugos y limonadas" },
    "Café": { id: "cafe", t: "Café y té", v: { "Agua para té": "Té" } },
    "Plátanos fritos": { id: "platanos-fritos", t: "Plátanos fritos", d: "Con crema, con lechera, con todo o solos." },
    "Postres": { id: "postres", t: "Postres" }
  };

  /* solo se sirven en el local: no pasan por la página de pedidos */
  const LOCAL = [
    ["Cervezas", "Victoria y Corona 47. Pacífico, Negra Modelo y Modelo Especial 52.", [["Victoria, Corona", 47], ["Pacífico, Negra Modelo, Modelo Especial", 52]]],
    ["Para prepararla", "", [["Michelada", 8], ["Con clamato u ostiones", 19], ["Con camarón", 28]]],
    ["Vino", "", [["Copa", 63], ["Botella", 250]]]
  ];


  /* Opciones de cada platillo. Clave = etiqueta exacta del punto de venta; valor = cómo la lee el cliente.
     Las que no estén aquí se muestran tal cual, así que una opción nueva en el punto de venta aparece sola. */
  const ESTILOS = {
    "Al mojo": "Al mojo de ajo", "Mojo": "Al mojo de ajo", "Frita": "Frita", "Diabla": "A la diabla", "Ajillo": "Al ajillo", "Mantequilla": "A la mantequilla", "Enchilada": "Enchilada", "Enchilado": "Enchilado", "Enchilados": "Enchilados", "Empapelada": "Empapelada", "Veracruz": "A la veracruzana",
    "Empanizados": "Empanizados", "Empanizado": "Empanizado", "Coco": "Al coco", "Crema chipotle": "A la crema de chipotle", "Aguachile": "En aguachile", "Plancha": "A la plancha", "Rancheros": "Rancheros", "Tequila": "Al tequila", "Cucaracha": "A la cucaracha", "BBQ": "BBQ",
    "En su tinta": "En su tinta", "Enamorado": "Enamorado", "Encebollado": "Encebollado", "Finas hierbas": "A las finas hierbas"
  };
  const ESTD = { "Enamorado": "Con crema y chipotle", "Rancheros": "Con pico de gallo y chile cuaresmeño", "Tequila": "Con crema, morrón y tequila", "Cucaracha": "Con salsa Huichol" };
  const CON_ESTILO = ["Mojarra", "Camarones", "Pulpo", "Filete"];
  const estilos = x => CON_ESTILO.includes(x.n) ? (x.m || []).filter(m => ESTILOS[m.l] && !m.a) : [];

  const esc = t => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pesos = n => "$" + Math.round(n).toLocaleString("es-MX");
  const slug = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const info = n => PLATILLOS[n] || { id: slug(n), t: n };
  const nomV = (n, l) => { const v = info(n).v; return v && v[l] != null ? v[l] : l };
  const porId = (mn, id) => (mn.it || []).find(x => info(x.n).id == id);

  /* ---------- hora de la Ciudad de México ---------- */
  function ahora(d) { const p = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d || new Date()), g = t => +(p.find(x => x.type == t) || {}).value || 0; return (g("hour") % 24) * 60 + g("minute") }
  const mins = t => { const a = String(t || "").split(":"); return (+a[0] || 0) * 60 + (+a[1] || 0) };
  const h12 = m => { const h = Math.floor(m / 60), mi = String(m % 60).padStart(2, "0"); return (h % 12 || 12) + ":" + mi + (h < 12 ? "\u00a0a.\u00a0m." : "\u00a0p.\u00a0m.") };
  const hh = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");

  /* ---------- menú en vivo ---------- */
  function valor(v) {
    if (!v) return null;
    if ("stringValue" in v) return v.stringValue; if ("integerValue" in v) return +v.integerValue; if ("doubleValue" in v) return +v.doubleValue; if ("booleanValue" in v) return v.booleanValue;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(valor); if ("mapValue" in v) return campos(v.mapValue.fields || {});
    return null;
  }
  function campos(f) { const o = {}; for (const k in f) o[k] = valor(f[k]); return o }
  const sirve = d => !!(d && Array.isArray(d.it) && d.it.length && Array.isArray(d.cat));

  /* Se lee una sola vez y se guarda 5 minutos, para no gastar lecturas del punto de venta.
     Si no hay internet, se usa el último menú guardado y, si no, la copia que viene con la página. */
  const GUARDA = "pulpito_menu";
  function guardado() { try { const g = JSON.parse(localStorage.getItem(GUARDA) || "null"); return g && sirve(g.d) ? g : null } catch (e) { return null } }
  async function pide(ruta, op, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 9000);
    try { const r = await fetch(FB + ruta + (ruta.includes("?") ? "&" : "?") + "key=" + LLAVE, Object.assign({ signal: c.signal, cache: "no-store" }, op)); const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error((j.error && j.error.status) || "HTTP " + r.status); e.http = r.status; throw e } return j }
    finally { clearTimeout(t) }
  }
  async function trae(op) {
    op = op || {}; const g = guardado(), copia = op.copia || "datos/menu.json";
    if (g && !op.fresco && Date.now() - g.t < 5 * 60e3) return { d: g.d, vivo: true };
    try {
      const d = campos((await pide("publico/menu")).fields || {}); if (!sirve(d)) throw new Error("vacío");
      try { localStorage.setItem(GUARDA, JSON.stringify({ t: Date.now(), d })) } catch (e) { }
      return { d, vivo: true };
    } catch (e) {
      if (op.fresco && !op.respaldo) throw e;
      if (g && Date.now() - g.t < 12 * 3600e3) return { d: g.d, vivo: false };
      return { d: await (await fetch(copia)).json(), vivo: false };
    }
  }

  /* ---------- precios ---------- */
  const disp = x => x.v.filter(v => !v.a);
  const agotado = x => !disp(x).length;
  function desde(x) { const p = disp(x).map(v => v.p).filter(p => p > 0); return p.length ? { min: Math.min(...p), varios: new Set(p).size > 1 } : { min: 0, varios: false } }

  /* foto recortada con tamaños para cada pantalla */
  const FOTOS = { "tostada": [1100, 1070], "ostiones": [1100, 769], "mojarra": [1100, 526], "empanada": [1100, 858], "quesadillas": [1100, 906], "sincronizadas": [1100, 845], "arroz-platano": [1100, 970], "consome": [1094, 1072], "vuelve-a-la-vida": [674, 1088], "coctel-camaron": [692, 1100],
    "camarones-diabla": [1100, 928], "camarones-empanizados": [1100, 997], "queso-fundido": [1100, 952], "coctel-bola": [697, 1100] };
  const medida = f => FOTOS[f] ? FOTOS[f][0] / FOTOS[f][1] : 0; /* ancho entre alto */
  function foto(f, op) {
    op = op || {}; const m = FOTOS[f]; if (!m) return ""; const r = (op.raiz || "") + "fotos/", k = m[0] / Math.max(m[0], m[1]), a = f + (op.claro && (f == "vuelve-a-la-vida" || f == "coctel-camaron") ? "-claro" : "");
    const w = t => Math.round(t * k);
    return `<img src="${r}${a}-720.webp" srcset="${r}${a}-360.webp ${w(360)}w, ${r}${a}-720.webp ${w(720)}w, ${r}${a}-1100.webp ${w(1100)}w" sizes="${op.sizes || "300px"}" width="${m[0]}" height="${m[1]}" alt="${esc(op.alt || "")}"${op.lazy === false ? "" : ' loading="lazy"'} decoding="async">`;
  }

  /* ---------- la carta completa, en HTML (la usa la página y también el generador) ---------- */
  const lista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + (/^h?o/i.test(a[a.length - 1]) ? " u " : " o ") + a[a.length - 1];
  const minus = t => /^(Rockefeller|Reyna|BBQ|Coca|Boing|Sidral|Tehuac|Squirt|Fanta|Sprite|Del Valle|Fresca)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
  const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);

  function html(mn, op) {
    op = op || {}; const L = (op.pedir || "pedir/") + "#", usados = new Set(), P = n => { const x = mn.it.find(y => y.n == n); if (x) usados.add(n); return x };
    const ag = '<i class="ago">Agotado</i>';
    const liga = (x, t, f) => `<a class="pl-n" href="${L}${info(x.n).id}"><span>${esc(t)}</span>${agotado(x) ? "" : '<svg class="mas" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg><span class="oculto">: pedir en línea</span>'}</a>`;
    const precio = v => v.a ? ag : v.p > 0 ? `<b>${pesos(v.p)}</b>` : "<b>Sin costo</b>";
    const fila = (t, d, p) => `<li><span class="pl-v">${esc(t)}${d ? `<small>${esc(d)}</small>` : ""}</span><i class="pts" aria-hidden="true"></i>${p}</li>`;

    /* un platillo suelto: las variantes con el mismo precio se juntan en un renglón */
    function suelto(x) {
      const i = info(x.n), vs = x.v, solo = vs.length == 1 && !vs[0].l, es = estilos(x); let cu = "";
      const ge = es.length ? `<p class="pl-e"><b>${{ Mojarra: "Pídela", Camarones: "Pídelos" }[x.n] || "Pídelo"} a tu gusto:</b> ${esc(lista(es.map(m => minus(ESTILOS[m.l]) + (m.p > 0 ? ` (+${pesos(m.p)})` : ""))))}.</p>` : "";
      if (solo) return `<div class="pl pl-solo"><div class="pl-c">${liga(x, i.t)}<i class="pts" aria-hidden="true"></i>${precio(vs[0])}</div>${i.d ? `<p>${esc(i.d)}</p>` : ""}${ge}</div>`;
      const vg = i.vg || [], G = [];
      vs.forEach(v => {
        const g = vg.find(z => z[0].test(v.l)), conD = i.vd && i.vd[v.l], k = v.a ? "a" + v.l : conD ? "d" + v.l : (g ? g[1] : "") + "|" + v.p; let o = G.find(z => z.k == k);
        if (!o) G.push(o = { k, g, p: v, d: conD || (g ? g[2] : ""), l: [] });
        o.l.push(g ? nomV(x.n, v.l).replace(new RegExp("^" + g[1] + " de ", "i"), "") : nomV(x.n, v.l));
      });
      G.sort((a, b) => !!a.g - !!b.g).forEach(o => { const t = o.g ? o.g[1] + " de " + lista(o.l.map(minus)) : mayus(lista(o.l.map((z, n) => n ? minus(z) : z))); cu += fila(t, o.d, precio(o.p)) });
      return `<div class="pl"><div class="pl-c">${liga(x, i.t)}</div>${i.d ? `<p>${esc(i.d)}</p>` : ""}<ul>${cu}</ul>${ge}</div>`;
    }
    /* platillos que comparten tamaños: van en tabla */
    function tabla(tit, cols, filas, nota) {
      const f = filas.filter(Boolean); if (!f.length) return "";
      return `<div class="pl pl-tab"><table><caption>${esc(tit)}${nota ? `<small>${esc(nota)}</small>` : ""}</caption><thead><tr><th scope="col"><span class="oculto">Platillo</span></th>${cols.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${f.map(r => `<tr><th scope="row">${r.h}${r.d ? `<small>${esc(r.d)}</small>` : ""}</th>${cols.map((c, k) => { const v = r.v[k]; return `<td>${!v ? '<span class="nada" aria-hidden="true">–</span><span class="oculto">no hay</span>' : v.a ? ag : `<b>${pesos(v.p)}</b>`}</td>` }).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    const porTam = (n, t, cols, d) => { const x = P(n); if (!x) return null; const v = cols.map(c => x.v.find(y => y.l == c)); if (x.v.some(y => !cols.includes(y.l))) { usados.delete(n); return null } return { h: liga(x, t), d, v } };

    const CAT = {
      "Entradas": () => {
        const a = ["Pescadito", "Orden de dos pescaditos", "Orden de tres pescaditos"].map(P), pz = ["Uno", "Orden de dos", "Orden de tres"]; let h = "";
        if (a[0]) h += `<div class="pl"><div class="pl-c">${liga(a[0], "Pescaditos")}</div><p>${esc(info("Pescadito").d)}</p><ul>${a.map((x, k) => x ? fila(pz[k], "", precio(x.v[0])) : "").join("")}</ul></div>`; else a.forEach(x => x && usados.delete(x.n));
        return h;
      },
      "Cócteles": () => {
        const T = ["Chico", "Grande", "Bola"], c = "Con salsa de cóctel, cebolla, cilantro y aguacate.";
        let h = tabla("En copa", T, ["Cóctel de camarón", "Cóctel campechano", "Cóctel de ceviche", "Cóctel de jaiba", "Cóctel de pulpo", "Vuelve a la vida"].map(n => porTam(n, info(n).c || info(n).t, T, n == "Cóctel campechano" || n == "Vuelve a la vida" ? info(n).d : "")), c);
        const o = P("Ostiones"), F = [], v = (x, l) => x && x.v.find(y => y.l == l);
        if (o) [["En su concha", "Concha media", "Concha orden"], ["Rockefeller", "Rockefeller media", "Rockefeller orden"], ["A la diabla", "A la diabla media", "A la diabla"], ["Rasurados", "Rasurados media", "Rasurados"]].forEach(r => { const m = v(o, r[1]), e = v(o, r[2]); if (m || e) F.push({ h: liga(o, "Ostiones " + minus(r[0])), v: [m, e] }) });
        const p = P("Pata de mula"); if (p) F.push({ h: liga(p, "Pata de mula"), v: [v(p, "Media orden"), v(p, "Una orden")] });
        return h + tabla("Conchas", ["Media", "Orden"], F);
      },
      "Caldos": () => { const T = ["Chico", "Grande"]; return tabla("En cazuela de barro", T, ["Caldo de camarón", "Caldo de pescado", "Caldo combinado"].map(n => porTam(n, info(n).t.replace("Caldo ", "").replace(/^de /, "De ").replace(/^c/, "C"), T, info(n).d))) }
    };
    const N = { "Bebidas": "Bebidas" }, F = { "Entradas": "empanada", "Cócteles": "coctel-bola", "Caldos": "consome", "Platillos": "mojarra" };
    return mn.cat.filter(c => mn.it.some(x => x.c == c)).map(c => {
      let h = CAT[c] ? CAT[c]() : ""; mn.it.filter(x => x.c == c && !usados.has(x.n)).forEach(x => { usados.add(x.n); if (x.n == "Orden de") { const y = Object.assign({}, x, { v: x.v.filter(v => v.p > 0) }); if (y.v.length) h += suelto(y) } else h += suelto(x) });
      if (c == "Bebidas") h += `<div class="pl pl-local"><div class="pl-c"><span class="pl-n">Cerveza y vino</span></div><p>Solo en el local.</p><ul>${LOCAL.map(l => l[2].map(r => fila((l[0] == "Vino" ? "Vino, " + minus(r[0]) : l[0] == "Cervezas" ? r[0] : r[0]), "", `<b>${l[0] == "Para prepararla" ? "+" : ""}${pesos(r[1])}</b>`)).join("")).join("")}</ul></div>`;
      return `<section class="cat" id="${slug(c)}" aria-labelledby="t-${slug(c)}"><header><h3 id="t-${slug(c)}">${esc(N[c] || c)}</h3>${F[c] ? `<span class="cat-f">${foto(F[c], { claro: true, raiz: op.raiz, sizes: "(min-width:900px) 420px, 46vw" })}</span>` : ""}</header><div class="cat-l">${h}</div></section>`;
    }).join("\n");
  }

  /* ---------- la lotería: el número de cada carta es su precio ----------
     n = platillo · va = variante cuyo precio se muestra (si no, el más bajo) · c = color · m = dibujo del fondo · a = ancho de la foto dentro de la carta (%) · g = giro
     k = clave, solo si un platillo tiene más de una carta · f = foto, si no es la del platillo
     es = estilo que se enseña · mas = opción que también lleva la foto · solo = la carta es de esa variante: si se agota, la carta sale agotada */
  const LOTERIA = [
    { n: "Quesadilla", t: "La Quesadilla", v: "¿Con queso o sin queso? Mientras lo discuten, yo me la como.", c: "turquesa", m: "olas", a: 104, g: -8 },
    { n: "Consomé", va: "Solo", t: "El Consomé", v: "El que levanta muertos… y también crudos.", c: "rosa", m: "sol", a: 98, g: 0 },
    { n: "Arroz", va: "Con plátano", t: "El Arroz con plátano", v: "Este arroz ya se coció.", c: "coral", m: "puntos", a: 104, g: 6 },
    { n: "Tostada", t: "La Tostada", v: "La que truena y no es cohete.", c: "lila", m: "sol", a: 106, g: -6 },
    { n: "Empanada", t: "La Empanada", v: "Cofre de masa, tesoro de mar.", c: "cielo", m: "olas", a: 106, g: 7 },
    { n: "Ostiones", va: "Concha media", t: "Los Ostiones", v: "En su concha y con limón, ¿para qué más explicación?", c: "coral", m: "sol", a: 116, g: -4 },
    { n: "Cóctel de camarón", va: "Chico", t: "El Cóctel", v: "Camarón que se duerme amanece en cóctel.", c: "oro", m: "olas", a: 64, g: 3 },
    { n: "Sincronizadas", va: "De camarón", t: "Las Sincronizadas", v: "Llegan juntas y se acaban juntas.", c: "rosa", m: "puntos", a: 118, g: -5 },
    { n: "Vuelve a la vida", va: "Chico", t: "Vuelve a la vida", v: "El que ayer se fue de fiesta, con esta copa se endereza.", c: "turquesa", m: "sol", a: 63, g: -3 },
    { n: "Especial de mariscos", va: "Queso fundido", solo: 1, t: "El Queso fundido", v: "Se estira más que la quincena.", c: "lila", m: "puntos", a: 106, g: -4 },
    { n: "Camarones", va: "", es: "Diabla", mas: "Camarón pelado", t: "Los Endiablados", v: "Camarones a la diabla, pelados: el diablo ya les quitó el saco.", c: "cielo", m: "sol", a: 110, g: 5 },
    { n: "Camarones", k: "Camarones empanizados", va: "", es: "Empanizados", f: "camarones-empanizados", t: "Los Empanizados", v: "Se fueron a la playa y volvieron dorados.", c: "turquesa", m: "olas", a: 108, g: -5 },
    { n: "Mojarra", va: "Mediana", t: "La Mojarra", v: "El pez por la boca muere; la mojarra, por la tuya.", c: "oro", m: "puntos", a: 168, g: -38 }
  ];
  const clave = l => l.k || l.n, cartaDe = k => LOTERIA.find(l => clave(l) == k);
  /* liga para pedir; si la carta es de un estilo o una variante, llega ya escogido */
  const ligaDe = l => info(l.n).id + (l.es ? "/" + slug(ESTILOS[l.es]) + (l.mas ? "/" + slug(l.mas) : "") : l.solo ? "/" + slug(nomV(l.n, l.va)) : "");
  function precioDe(mn, l) { const x = mn.it.find(y => y.n == l.n); if (!x) return null; const e = l.es && (x.m || []).find(m => m.l == l.es), u = l.solo && x.v.find(y => y.l == l.va); if ((l.es && !e) || (l.solo && !u)) return null; const ag = agotado(x) || !!(e && e.a) || !!(u && u.a), v = l.va != null && x.v.find(y => y.l == l.va && (ag || !y.a)); if (ag) return { p: v ? v.p : Math.min(...x.v.map(y => y.p)), a: 1 }; return { p: v ? v.p : desde(x).min } }
  function loteria(mn, op) {
    op = op || {}; const L = (op.pedir || "pedir/") + "#";
    const cs = LOTERIA.map(l => ({ l, p: precioDe(mn, l) })).filter(o => o.p).sort((a, b) => a.p.p - b.p.p);
    return cs.map(({ l, p }, i) => { const f = l.f || info(l.n).f; return `<li class="lc" style="--i:${i}"><a href="${L}${ligaDe(l)}" data-carta="${esc(clave(l))}"><span class="lc-m c-${l.c} m-${l.m}"><b class="lc-p">${p.a ? "Agotado" : pesos(p.p)}</b><span class="lc-f" style="width:${l.a}%;--g:${l.g}deg">${foto(f, { claro: true, raiz: op.raiz, sizes: "(min-width:1100px) 230px, (min-width:700px) 30vw, 48vw" })}</span></span><span class="lc-t">${esc(l.t)}</span><span class="lc-v">${esc(l.v)}</span></a></li>` }).join("\n");
  }

  G.Carta = { TEL, MAPA, PLATILLOS, ESTILOS, ESTD, CON_ESTILO, estilos, esc, pesos, slug, info, nomV, porId, ahora, mins, h12, hh, trae, pide, campos, guardado, disp, agotado, desde, foto, medida, html, minus, lista, LOTERIA, clave, cartaDe, ligaDe, precioDe, loteria };
})(typeof window !== "undefined" ? window : globalThis);
