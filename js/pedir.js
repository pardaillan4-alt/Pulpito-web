/* Pedidos en línea de El Pulpito Pirata.
   El pedido llega al punto de venta por el mismo camino y con el mismo formato de siempre (colección «pedidosweb»):
   { at, est:"nuevo", nom, tel, hr, nota, it:[{ n, vi, ms, q, c }], tot, v:1 }
   Aquí solo cambia cómo lo ve y lo arma el cliente. Precios, tamaños y agotados salen del menú en vivo. */
(function () {
  "use strict";
  const C = window.Carta, { esc, pesos, info, nomV, minus, mins, hh, h12 } = C, RAIZ = "../", TELB = "55 5618 7180";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion:reduce)"), ancha = matchMedia("(min-width:1000px)");
  const lee = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v } catch (e) { return d } };
  const guarda = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const h12p = m => h12(m).slice(0, -1); /* la hora cuando la frase ya lleva su propio punto */
  const limpia = t => String(t || "").replace(/[<>&"'`\\{}$«»\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  const yy = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + (/^h?i(?!e)/i.test(a[a.length - 1]) ? " e " : " y ") + a[a.length - 1];
  const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
  const ICO = {
    mas: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', menos: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    bote: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>', x: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    si: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', bolsa: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2"/></svg>'
  };

  const S = { mn: null, vivo: false, F: [], car: lee("pw_cart", []), ped: null, env: 0, busca: "" };
  if (!Array.isArray(S.car)) S.car = [];
  const D = Object.assign({ nom: "", tel: "" }, lee("pw_dat", {}), { hr: "", nota: "" });

  /* ---------- cuentas: las mismas que hace el punto de venta ---------- */
  const it = n => (S.mn ? S.mn.it : []).find(x => x.n == n);
  const precioM = (x, vi, m) => { const e = x.mx && x.mx[m.l]; return m.p + (Array.isArray(e) && e[vi] != null ? e[vi] : 0) };
  const precio1 = l => { const x = it(l.n); return !x || !x.v[l.vi] ? 0 : x.v[l.vi].p + (x.m || []).filter(m => l.ms.includes(m.l)).reduce((a, m) => a + precioM(x, l.vi, m), 0) };
  const precio = l => precio1(l) * l.q;
  const vale = l => { const x = it(l.n); return !!(x && x.v[l.vi] && !x.v[l.vi].a && !(x.m || []).some(m => m.a && l.ms.includes(m.l))) };
  /* lo que cabe junto en un mismo desechable se cobra una sola vez */
  function empaque(car) {
    const e = S.mn && S.mn.emp; if (!car.length || !e) return 0; let t = +e.ped || 0; const G = {};
    car.forEach(l => { const x = it(l.n), v = x && x.v[l.vi]; if (!v) return; if (+v.e > 0) t += +v.e * l.q; (Array.isArray(v.g) ? v.g : []).forEach(g => { const o = G[g.k] || (G[g.k] = { c: +g.c || 1, u: +g.u || 0, n: 0 }); o.n += l.q }) });
    Object.values(G).forEach(o => { const v = Math.ceil(Math.ceil(o.n / o.c) * o.u - 1e-6); if (v > 0) t += v }); return t;
  }
  const suma = () => S.car.reduce((a, l) => a + precio(l), 0), total = () => suma() + empaque(S.car), cuantos = () => S.car.reduce((a, l) => a + l.q, 0);

  /* ---------- horario ---------- */
  function abierto() {
    const mn = S.mn; if (!mn) return { ok: false, t: "" };
    if (!mn.on) return { ok: false, off: true, t: "Por ahora no estamos recibiendo pedidos en línea. Llámanos y te atendemos." };
    const a = mins((mn.h && mn.h[0]) || "10:00"), b = mins((mn.h && mn.h[1]) || "18:30"), n = C.ahora();
    if (n < a) return { ok: true, pre: true, a, b, t: `Abrimos a las ${h12p(a)}. Ya puedes dejar tu pedido y escoger a qué hora pasas.` };
    if (n >= b) return { ok: false, a, b, t: `Por hoy ya cerramos los pedidos. Te esperamos mañana desde las ${h12p(a)}.` };
    return { ok: true, a, b, t: `Recibimos pedidos hasta las ${h12(b)}` };
  }
  function horas() { const o = abierto(); if (!o.ok) return []; const L = []; let m = Math.ceil(Math.max(o.a, C.ahora() + 30) / 15) * 15; for (; m <= o.b + 30 && L.length < 40; m += 15)L.push(m); return L }

  /* ---------- fichas: lo que el cliente ve como un platillo ----------
     Casi siempre es un producto del punto de venta; los pescaditos juntan tres productos en una sola ficha. */
  const PESC = { t: "Pescaditos", d: "Tiras de pescado rebozadas y fritas.", q: "¿Cuántos quieres?", de: [["Pescadito", "Uno"], ["Orden de dos pescaditos", "Dos"], ["Orden de tres pescaditos", "Tres"]] };
  const esPesc = n => PESC.de.findIndex(d => d[0] == n);
  function hazFichas() {
    const F = [], ya = new Set();
    S.mn.it.forEach(x => {
      if (ya.has(x.n) || !x.v || !x.v.length) return;
      if (esPesc(x.n) >= 0) { const xs = PESC.de.map(d => it(d[0])).filter(Boolean); xs.forEach(y => ya.add(y.n)); F.push({ id: "pescadito", t: PESC.t, d: PESC.d, c: x.c, xs, pesc: 1 }); return }
      ya.add(x.n); const i = info(x.n); F.push({ id: i.id, t: i.t, d: i.d || "", f: i.f || "", c: x.c, xs: [x] });
    });
    /* primero los que tienen foto */
    S.F = F.map((f, i) => [f, i]).sort((a, b) => !!b[0].f - !!a[0].f || a[1] - b[1]).map(a => a[0]);
  }
  const fichaDe = n => S.F.find(f => f.xs.some(x => x.n == n)), fichaId = id => S.F.find(f => f.id == id || f.xs.some(x => info(x.n).id == id));
  const agotada = f => f.xs.every(C.agotado);
  function desde(f) { const p = f.xs.flatMap(x => C.disp(x).map(v => v.p)).filter(p => p > 0); return p.length ? { min: Math.min(...p), varios: new Set(p).size > 1 } : { min: 0 } }
  const PALETA = [["turquesa", "olas"], ["oro", "sol"], ["rosa", "puntos"], ["cielo", "olas"], ["coral", "sol"], ["lila", "puntos"]], TONOC = { "Entradas": 0, "Cócteles": 1, "Caldos": 2, "Bebidas": 3, "Platillos": 4, "Postres": 5 };
  const tono = f => { const l = C.cartaDe(f.xs[0].n); if (l) return l; const [c, m] = PALETA[TONOC[f.c] != null ? TONOC[f.c] : S.F.indexOf(f) % 6]; return { c, m, a: 100, g: 0 } };

  /* ---------- qué se le pregunta al cliente ---------- */
  const TAM = "¿De qué tamaño?", PREG = {
    "Tostada": "¿De qué la quieres?", "Empanada": "¿De qué la quieres?", "Quesadilla": "¿De qué la quieres?", "Ostiones": "¿Cómo los quieres?", "Pata de mula": "¿Cuánta quieres?",
    "Cóctel de camarón": TAM, "Cóctel campechano": TAM, "Cóctel de ceviche": TAM, "Cóctel de jaiba": TAM, "Cóctel de pulpo": TAM, "Vuelve a la vida": TAM, "Caldo de camarón": TAM, "Caldo de pescado": TAM, "Caldo combinado": TAM, "Paella": TAM,
    "Consomé": "¿Solo o con algo más?", "Mojarra": "¿Cuál quieres?", "Camarones": "¿Cómo los quieres?", "Pulpo": "¿Cómo lo quieres?", "Filete": "¿Cómo lo quieres?", "Arroz": "¿Cuál quieres?", "Alambre": "¿De qué lo quieres?", "Jaibas": "¿Cómo las quieres?", "Aguacate relleno": "¿De qué lo quieres?", "Sincronizadas": "¿Cuáles quieres?", "Agua fresca": "¿Cuánta quieres?"
  };
  /* variantes que en realidad son dos preguntas. Si el menú trae una que no esté aquí, se muestra la lista completa */
  const PAR = {
    "Quesadilla": { q2: "¿Sencilla o especial?", col: [["Sencilla", "Con pico de gallo, mayonesa y aguacate"], ["Especial", "Con queso Oaxaca, rajas, cebolla y epazote"]], fil: [["Camarón", "Camarón", "Esp/cam"], ["Pescado", "Pescado", "Esp/pescado"], ["Pulpo", "Pulpo", "Esp/pul"], ["Jaiba", "Jaiba", "Esp/jaiba"], ["Marlin", "Marlin", "Esp/marlin"]] },
    "Ostiones": { q2: "¿Cuántos quieres?", col: [["Media orden", ""], ["Orden completa", ""]], fil: [["En su concha", "Concha media", "Concha orden"], ["Rockefeller", "Rockefeller media", "Rockefeller orden"], ["A la diabla", "A la diabla media", "A la diabla"], ["Rasurados", "Rasurados media", "Rasurados"]] }
  };
  const parDe = x => { const p = PAR[x.n]; if (!p) return null; const L = p.fil.flatMap(f => f.slice(1)); return x.v.every(v => L.includes(v.l)) ? p : null };
  /* de estos se pueden pedir varios distintos de una vez */
  const LISTA = ["Orden de", "Refresco", "Jugos y limonadas", "Café"];
  const estilosDe = x => C.CON_ESTILO.includes(x.n) ? (x.m || []).filter(m => C.ESTILOS[m.l]) : [];

  /* las respuestas de la primera pregunta: tamaños, rellenos o estilos, todo en una sola lista */
  function ramas(f) {
    const R = [];
    f.xs.forEach(x => {
      const es = x.n == "Mojarra" ? [] : estilosDe(x), vd = info(x.n).vd || {};
      x.v.forEach((v, vi) => {
        if (es.length && !v.l) es.forEach(m => R.push({ x, vi, ms: [m.l], t: C.ESTILOS[m.l], d: C.ESTD[m.l] || "", p: v.p + precioM(x, vi, m), a: v.a || m.a }));
        else R.push({ x, vi, ms: [], t: f.pesc ? PESC.de[esPesc(x.n)][1] : nomV(x.n, v.l) || f.t, d: vd[v.l] || "", p: v.p, a: v.a });
      });
    });
    return R;
  }

  const QUITA = "¿Le quitamos algo?", PON = "¿Le agregamos algo?", GUSTO = "A tu gusto";
  const TXT = { "Sin pico": "Sin pico de gallo", "Diabla": "Salsa diabla", "Con papas": "Papas", "Con plátano": "Plátano", "Con ensalada": "Ensalada", "Con camarón pelado": "Camarón pelado", "Preparado": "Preparado" };
  /* Las demás opciones, acomodadas como preguntas según lo que ya se escogió.
     Una opción nueva del punto de venta que no esté aquí aparece sola al final, en «le quitamos», «le agregamos» o «a tu gusto». */
  function grupos(x, vi, es) {
    const n = x.n, v = x.v[vi].l, G = [], ya = new Set(), hay = l => (x.m || []).find(m => m.l == l), no = (...L) => L.flat().forEach(l => ya.add(l));
    const g = (q, de, o) => { const ops = de.map(d => Array.isArray(d) ? d : [d, TXT[d] || d]).filter(d => { const si = hay(d[0]) && !ya.has(d[0]); ya.add(d[0]); return si }).map(d => { const m = hay(d[0]); return { l: d[0], t: d[1], p: precioM(x, vi, m), a: m.a } }); if (ops.length) G.push(Object.assign({ q, ops }, o)) };
    const st = estilosDe(x).map(m => m.l), stT = st.map(l => [l, C.ESTILOS[l], C.ESTD[l]]), k = esPesc(n) + 1;
    if (k) {
      const s = k > 1 ? "s" : "";
      g(`¿Cómo lo${s} quieres?`, ["Sin harina", ["Plancha", "A la plancha"]], { uno: 1, nada: "Rebozado" + s });
      g(k > 1 ? "¿Cuántos van preparados?" : "¿Lo quieres preparado?", [["Preparado 1", k > 1 ? "Uno" : "Sí, preparado"], ["Preparado 2", "Dos"], ["Preparado 3", "Tres"]].slice(0, k), { uno: 1, nada: k > 1 ? "Ninguno" : "No, así está bien" }); no("Preparado 2", "Preparado 3", "Preparado 4");
      g("¿Con guarnición?", [["Con arroz", "Arroz"], ["Con ensalada", "Ensalada"], ["Con papas", "Papas"], ["Con arroz y ensalada", "Arroz y ensalada"], ["Con papas y arroz", "Papas y arroz"], ["Con papas y ensalada", "Papas y ensalada"], ["Con todo", "Arroz, ensalada y papas"]], { uno: 1, nada: "Sin guarnición" });
    }
    if (/^Cóctel/.test(n)) {
      if (n == "Cóctel campechano") g("¿De qué lo quieres?", ["Camarón", "Pulpo", "Ostión", "Ceviche", "Jaiba", "Caracol", "Surimi"], { min: 2, nota: "Escoge dos o más." });
      g("¿Cómo lo preparamos?", ["Natural", "Solo", ["Solo capsu", "Solo con salsa de cóctel"], ["Sin capsu", "Sin salsa de cóctel"]], { uno: 1, nada: "Con todo" }); no("En cazuela");
    }
    if (/^Caldo/.test(n)) { no("Con camarón", "Con pescado"); if (n == "Caldo de pescado") no("Camarón pelado") }
    if (n == "Mojarra") { if (v == "Rellena" || v == "Hawaiana") no(st); else g("¿Cómo la quieres?", stT, { uno: 1, min: 1 }) }
    else if (st.length) { if (n == "Camarones" && v == "Combinado") g("¿Cuáles combinas?", stT, { nota: "Escoge los que quieras." }); no(st) }
    if (n == "Camarones" || n == "Filete") {
      if (es == "Aguachile" || (n == "Camarones" && es == "Plancha")) no("Sin arroz", "Sin ensalada"); else no("Con ensalada");
      if (/^Empanizado/.test(es)) no("Con papas"); else no("Sin papas"); if (es == "Aguachile") no("Camarón pelado");
    }
    if (n == "Agua fresca") { const L = ["Jamaica", "Horchata", "Tamarindo", "Piña"]; if (v == "Botella de agua") no(L); else g("¿De qué sabor?", L, { uno: 1, min: 1 }) }
    if (n == "Plátanos fritos") g("¿Cómo los quieres?", ["Con todo", "Con crema", "Con lechera", "Solos"], { uno: 1, min: 1 });
    if (n == "Postres") { no("Solos"); g("¿Le ponemos algo?", ["Con crema", "Con lechera", "Con todo"], { uno: 1, nada: "Así está bien" }) }
    if (n == "Arroz" || n == "Especial de mariscos") { const L = ["Solo camarón", "Solo pulpo"]; if (n == "Arroz" && v != "Con mariscos" && v != "A la tumbada") no(L); else g("¿Con qué mariscos?", L, { uno: 1, nada: "Con todos" }); if (v == "Queso fundido") no("Sin surimi") }
    const R = (x.m || []).filter(m => !ya.has(m.l)), sin = R.filter(m => /^Sin /.test(m.l)), con = R.filter(m => !sin.includes(m) && m.p > 0), otro = R.filter(m => !sin.includes(m) && !con.includes(m));
    g(GUSTO, otro.map(m => m.l)); g(QUITA, sin.map(m => m.l)); g(PON, con.map(m => m.l)); return G;
  }

  /* ---------- cómo se lee cada renglón del pedido ---------- */
  function textos(l) {
    const x = it(l.n); if (!x) return { t: l.n, d: "" };
    const v = x.v[l.vi] ? x.v[l.vi].l : "", i = info(x.n), nv = nomV(x.n, v), es = C.CON_ESTILO.includes(x.n) ? l.ms.find(m => C.ESTILOS[m]) : "", e = es ? " " + minus(C.ESTILOS[es]) : ""; let t, usa = [];
    switch (x.n) {
      case "Quesadilla": t = /^Esp\//.test(v) ? "Quesadilla especial de " + nv.replace(/^Especial de /, "") : "Quesadilla de " + minus(v); break;
      case "Tostada": t = v == "Campechano" ? "Tostada campechana" : "Tostada de " + minus(v); break;
      case "Empanada": t = /ana$/.test(v) ? "Empanada " + minus(v) : "Empanada de " + minus(v); break;
      case "Orden de": case "Refresco": case "Jugos y limonadas": case "Café": case "Chiles": case "Pollo y res": case "Especial de mariscos": case "Postres": t = nv; break;
      case "Consomé": t = v == "Solo" ? i.t : i.t + " " + minus(nv); break;
      case "Sopas": t = "Sopa " + minus(v); break;
      case "Mojarra": t = "Mojarra " + minus(v) + e; usa = [es]; break;
      case "Camarones": t = v ? ({ Brochetas: "Brochetas de camarón", Combinado: "Camarones combinados", Hawaiana: "Camarones a la hawaiana", Reyna: "Camarones Reyna" }[v] || "Camarones " + minus(v)) : "Camarones" + e; if (!v) usa = [es]; break;
      case "Filete": t = v ? "Filete " + minus(nv) : "Filete" + (e || " de pescado"); if (!v) usa = [es]; break;
      case "Pulpo": t = "Pulpo" + e; usa = [es]; break;
      case "Arroz": case "Alambre": case "Jaibas": case "Sincronizadas": case "Aguacate relleno": t = i.t + " " + minus(nv); break;
      case "Agua fresca": { const s = l.ms.find(m => ["Jamaica", "Horchata", "Tamarindo", "Piña"].includes(m)); t = v == "Botella de agua" ? nv : s ? `Agua de ${minus(s)}, ${minus(nv)}` : `Agua fresca, ${minus(nv)}`; usa = [s]; break }
      case "Plátanos fritos": t = i.t; break;
      default: t = i.t + (v ? (/orden|bola/i.test(v) ? ", " : " ") + minus(nv) : "");
    }
    const k = esPesc(x.n), CAMP = ["Camarón", "Pulpo", "Ostión", "Ceviche", "Jaiba", "Caracol", "Surimi"], MT = { "Sin pico": "sin pico de gallo", "Solo capsu": "solo con salsa de cóctel", "Sin capsu": "sin salsa de cóctel", "Diabla": "con salsa diabla", "Plancha": "a la plancha", "Preparado 1": k ? "uno preparado" : "preparado", "Preparado 2": "dos preparados", "Preparado 3": "tres preparados" };
    if (k >= 0) MT["Con todo"] = "con arroz, ensalada y papas";
    let r = l.ms.filter(m => !usa.includes(m)); const d = [];
    if (x.n == "Cóctel campechano") { const c = r.filter(m => CAMP.includes(m)); if (c.length) d.push(yy(c.map(minus))); r = r.filter(m => !c.includes(m)) }
    if (x.n == "Camarones" && v == "Combinado") { const c = r.filter(m => C.ESTILOS[m]); if (c.length) d.push(yy(c.map(m => minus(C.ESTILOS[m])))); r = r.filter(m => !c.includes(m)) }
    r.forEach(m => d.push(MT[m] || minus(m))); return { t, d: d.join(", "), c: l.c || "" };
  }

  /* ---------- la carta ---------- */
  const FC = { "Orden de": "Papas, aguacate, almeja, ensaladas; tortillas y salsas sin costo." };
  const norm = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function resumen(f) { /* renglón chico: descripción o las primeras opciones */
    const x = f.xs[0]; if (FC[x.n]) return FC[x.n]; if (f.d) return f.d;
    const L = [...new Set(ramas(f).filter(r => !r.a).map(r => r.t))]; return L.length < 2 ? "" : mayus(L.length > 4 ? L.slice(0, 3).map(minus).join(", ") + " y más" : C.lista(L.map(minus))) + ".";
  }
  const claves = f => norm([f.t, f.d, f.c, f.xs.map(x => [x.n, x.v.map(v => nomV(x.n, v.l) + " " + v.l).join(" "), estilosDe(x).map(m => C.ESTILOS[m.l]).join(" "), x.n == "Cóctel campechano" || x.n == "Agua fresca" ? x.m.map(m => m.l).join(" ") : ""].join(" ")).join(" ")].join(" "));
  function pintaMenu() {
    const cats = S.mn.cat.filter(c => S.F.some(f => f.c == c));
    $("#filtro").innerHTML = cats.map(c => `<li><a href="#${C.slug(c)}" data-cat="${C.slug(c)}">${esc(c)}</a></li>`).join("");
    $("#menu").innerHTML = cats.map(c => {
      const L = S.F.filter(f => f.c == c), con = L.filter(f => f.f), sin = L.filter(f => !f.f);
      return `<section class="sec" id="${C.slug(c)}" aria-labelledby="s-${C.slug(c)}"><h2 class="got" id="s-${C.slug(c)}">${esc(c)}</h2>${con.length ? `<div class="fotos">${con.map(tarjeta).join("")}</div>` : ""}${sin.length ? `<div class="lisos">${sin.map(renglon).join("")}</div>` : ""}</section>`;
    }).join("") + `<p class="nadie" id="nadie" hidden></p>`;
    S.F.forEach(f => { const e = $(`[data-abre="${f.id}"]`); if (e) e.dataset.k = claves(f) });
    filtra(); marcaCuantos(); vigila();
  }
  const precioF = f => { const p = desde(f); return agotada(f) ? '<span class="ago">Agotado</span>' : `<span class="pre">${p.varios ? "<small>Desde</small> " : ""}<b>${pesos(p.min)}</b></span>` };
  function tarjeta(f) {
    const t = tono(f), ag = agotada(f);
    return `<button type="button" class="pf" data-abre="${f.id}"${ag ? " disabled" : ""}><span class="pf-m"><span class="pf-b c-${t.c} m-${t.m}"><span class="pf-f" style="width:${t.a}%;--g:${t.g}deg">${C.foto(f.f, { raiz: RAIZ, claro: true, sizes: "(min-width:1000px) 270px, (min-width:640px) 32vw, 48vw" })}</span></span>${ag ? "" : `<i class="mas">${ICO.mas}</i>`}</span><span class="pf-t got">${esc(f.t)}</span><span class="pf-d">${esc(resumen(f))}</span><span class="pf-p">${precioF(f)}</span><span class="van" hidden></span></button>`;
  }
  function renglon(f) {
    const ag = agotada(f), r = resumen(f);
    return `<button type="button" class="pl" data-abre="${f.id}"${ag ? " disabled" : ""}><span class="pl-t"><b>${esc(f.t)}</b>${r ? `<small>${esc(r)}</small>` : ""}</span>${precioF(f)}${ag ? "" : `<i class="mas">${ICO.mas}</i>`}<span class="van" hidden></span></button>`;
  }
  /* numerito rojo: cuántos de cada platillo ya van en el pedido */
  function marcaCuantos() { S.F.forEach(f => { const e = $(`[data-abre="${f.id}"] .van`); if (!e) return; const n = S.car.filter(l => f.xs.some(x => x.n == l.n)).reduce((a, l) => a + l.q, 0); e.hidden = !n; e.innerHTML = n ? `${n}<span class="oculto"> en tu pedido</span>` : "" }) }
  function filtra() {
    const q = norm(S.busca).trim().split(/\s+/).filter(Boolean); let hay = 0;
    $$("#menu .sec").forEach(s => { let k = 0; $$("[data-abre]", s).forEach(e => { const si = q.every(p => e.dataset.k.includes(p)); e.hidden = !si; k += si }); s.hidden = !k; hay += k });
    $$(".fotos,.lisos").forEach(g => g.hidden = !$$("[data-abre]", g).some(e => !e.hidden));
    const n = $("#nadie"); if (n) { n.hidden = !!hay; n.innerHTML = hay ? "" : `No encontramos «${esc(limpia(S.busca))}» en la carta. <a href="https://wa.me/52${C.TEL}" target="_blank" rel="noopener">Pregúntanos por WhatsApp</a> si lo tenemos o <button type="button" class="liga" data-limpia>mira toda la carta</button>.` }
    document.body.classList.toggle("buscando", q.length > 0);
  }
  /* en qué parte de la carta va el cliente */
  function vigila() {
    const ls = $$("#filtro a"), secs = $$("#menu .sec"), caja = $("#filtro"); let act = "";
    const ve = () => { let c = ""; for (const s of secs) if (!s.hidden && s.getBoundingClientRect().top <= 210) c = s.id; if (c == act) return; act = c; ls.forEach(a => { const si = a.dataset.cat == c; if (si) { a.setAttribute("aria-current", "true"); caja.scrollTo({ left: a.offsetLeft - (caja.clientWidth - a.offsetWidth) / 2, behavior: quieto.matches ? "auto" : "smooth" }) } else a.removeAttribute("aria-current") }); if (!c) caja.scrollTo({ left: 0 }) };
    vigila.ve = ve; ve();
  }
  addEventListener("scroll", () => { cancelAnimationFrame(vigila.r); vigila.r = requestAnimationFrame(() => vigila.ve && vigila.ve()) }, { passive: true });
  const irA = id => { const s = document.getElementById(id); if (s) s.scrollIntoView({ behavior: quieto.matches ? "auto" : "smooth", block: "start" }) };

  /* ---------- ventanas. El botón «atrás» del celular cierra la ventana, no se sale de la página ---------- */
  const pila = []; let ign = 0;
  function abreV(d) { if (pila.includes(d)) return; const h = document.documentElement; if (!pila.length) h.style.setProperty("--sb", innerWidth - h.clientWidth + "px"); pila.push(d); h.classList.add("quieta"); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); history.pushState({ v: pila.length }, "") }
  function sueltaV(d) { if (d.contains(dicho)) document.body.appendChild(dicho); if (d.close) d.close(); else d.removeAttribute("open"); if (!pila.length) document.documentElement.classList.remove("quieta") }
  function cierraV(d) { const i = pila.indexOf(d); if (i < 0) return; const L = pila.splice(i); L.reverse().forEach(sueltaV); ign++; history.go(-L.length) }
  addEventListener("popstate", () => { if (ign) { ign--; return } const d = pila.pop(); if (d) sueltaV(d) });
  $$("dialog").forEach(d => { d.addEventListener("cancel", e => { e.preventDefault(); cierraV(d) }); d.addEventListener("click", e => { if (e.target == d) cierraV(d) }) });

  /* ---------- la ficha de un platillo ---------- */
  const hoja = $("#hoja"); let H = null;
  function abre(f, op) {
    op = op || {}; const l = op.j != null ? S.car[op.j] : null; if (!f || (!l && agotada(f))) return;
    const x = l ? it(l.n) : f.xs[0], h = H = { f, j: op.j != null ? op.j : null, R: ramas(f), r: null, par: f.xs.length == 1 ? parDe(f.xs[0]) : null, fi: null, co: null, ms: new Set(), q: 1, c: "", lista: !l && f.xs.length == 1 && LISTA.includes(x.n) ? {} : null, azar: op.azar };
    if (l) {
      h.q = l.q; h.c = l.c || ""; l.ms.forEach(m => h.ms.add(m));
      if (h.par) h.par.fil.forEach((r, i) => [1, 2].forEach(k => { if (r[k] == x.v[l.vi].l) { h.fi = i; h.co = k - 1 } }));
      else { h.r = h.R.findIndex(r => r.x.n == l.n && r.vi == l.vi && r.ms.every(m => l.ms.includes(m))); if (h.r < 0) h.r = null; else h.R[h.r].ms.forEach(m => h.ms.delete(m)) }
    } else if (h.R.length == 1) h.r = 0; else if (op.pre) { const k = h.R.findIndex(r => !r.a && C.slug(r.t) == op.pre); if (k >= 0) { h.r = k; const m = op.mas && (x.m || []).find(m => !m.a && C.slug(m.l) == op.mas); if (m) h.ms.add(m.l) } }
    pintaHoja(); abreV(hoja); const s = $(".hj-s", hoja); if (s) s.scrollTop = 0; hoja.scrollTop = 0;
  }
  const base = h => { if (h.par) { if (h.fi == null || h.co == null) return null; const x = h.f.xs[0], vi = x.v.findIndex(v => v.l == h.par.fil[h.fi][h.co + 1]); return vi < 0 || x.v[vi].a ? null : { x, vi, ms: [] } } const r = h.R[h.r]; return r && !r.a ? r : null };
  /* opciones que de verdad aplican, en el orden del punto de venta */
  function elegidas(h, b) { const G = h.G || [], ok = new Set(G.flatMap(g => g.ops.filter(o => !o.a).map(o => o.l))); return (b.x.m || []).map(m => m.l).filter(l => b.ms.includes(l) || (h.ms.has(l) && ok.has(l))).slice(0, 12) }
  function linea(h) { const b = base(h); if (!b) return null; return { n: b.x.n, vi: b.vi, vl: b.x.v[b.vi].l, ms: elegidas(h, b), q: h.q, c: limpia(h.c).slice(0, 80) } }
  function lineas(h) { /* cuando se piden varios de una vez */ const x = h.f.xs[0], ms = (x.m || []).map(m => m.l).filter(l => h.ms.has(l)); return Object.entries(h.lista).filter(e => e[1] > 0).map(([vi, q]) => ({ n: x.n, vi: +vi, vl: x.v[vi].l, ms, q, c: limpia(h.c).slice(0, 80) })) }
  function falta(h) {
    if (h.lista) return lineas(h).length ? null : ["l", "Escoge al menos uno."];
    if (h.par) { if (h.fi == null) return ["f", "Escoge una opción."]; if (h.co == null) return ["k", "Escoge una opción."] } else if (h.r == null) return ["r", "Escoge una opción."];
    const i = (h.G || []).findIndex(g => g.min && g.ops.filter(o => h.ms.has(o.l)).length < g.min); return i < 0 ? null : ["g" + i, h.G[i].min > 1 ? `Escoge al menos ${["", "una", "dos", "tres"][h.G[i].min]}.` : "Escoge una opción."];
  }

  const vt = '<i class="vt" aria-hidden="true">' + ICO.si + "</i>";
  function campo(id, q, ops, o) { /* ops: {v, t, d, p, a, on, abs} */
    o = o || {}; const largo = ops.some(x => x.d) || ops.some(x => x.t.length > 17), tipo = o.uno ? "radio" : "checkbox";
    return `<fieldset class="gp" id="gp-${id}"><legend>${esc(q)}${o.nota ? `<small>${esc(o.nota)}</small>` : o.opc ? "<small>Opcional</small>" : ""}</legend><div class="ops ${o.pild ? "pild" : largo ? "largo" : ops.length == 3 && ops.every(x => x.t.length < 10) ? "corto tres" : "corto"}">${ops.map(x => `<label class="op"><input type="${tipo}" name="${id}" value="${esc(x.v)}"${x.on ? " checked" : ""}${x.a ? " disabled" : ""}><span class="op-c">${o.pild ? "" : vt}<span class="op-t">${esc(x.t)}${x.d ? `<small>${esc(x.d)}</small>` : ""}</span>${x.a ? '<b class="ago">Agotado</b>' : x.p == null ? "" : `<b data-p>${x.p}</b>`}</span></label>`).join("")}</div><p class="falta" role="alert"></p></fieldset>`;
  }
  const extra = p => p > 0 ? "+" + pesos(p) : p < 0 ? "−" + pesos(-p) : null;
  function primeras(h) {
    if (h.lista) return pintaLista(h);
    if (h.par) {
      const x = h.f.xs[0], v = (i, k) => x.v.find(y => y.l == h.par.fil[i][k + 1]), fil = h.par.fil.map((r, i) => i).filter(i => v(i, 0) || v(i, 1)), pf = i => { const a = v(i, h.co == null ? 0 : h.co) || v(i, 1); return a ? pesos(a.p) : "" }, pc = k => { if (h.fi == null) return null; const a = v(h.fi, k); return a ? pesos(a.p) : "" };
      return campo("f", PREG[x.n] || "¿Cuál se te antoja?", fil.map(i => ({ v: i, t: h.par.fil[i][0], p: pf(i), a: [0, 1].every(k => !v(i, k) || v(i, k).a), on: h.fi == i })), { uno: 1 }) +
        campo("k", h.par.q2, h.par.col.map((c, k) => ({ v: k, t: c[0], d: c[1], p: pc(k), a: h.fi != null && (!v(h.fi, k) || v(h.fi, k).a), on: h.co == k })), { uno: 1 });
    }
    if (h.R.length < 2) return "";
    return campo("r", h.f.pesc ? PESC.q : PREG[h.f.xs[0].n] || "¿Cuál se te antoja?", h.R.map((r, i) => ({ v: i, t: r.t, d: r.d, p: r.p > 0 ? pesos(r.p) : "Sin costo", a: r.a, on: h.r == i })), { uno: 1 });
  }
  function pintaLista(h) {
    const x = h.f.xs[0], fila = (v, i) => `<li class="lt"><span class="op-t">${esc(nomV(x.n, v.l))}</span>${v.a ? '<b class="ago">Agotado</b>' : `<b>${v.p > 0 ? pesos(v.p) : "Sin costo"}</b><span class="paso"><button type="button" data-li="${i}" data-d="-1" aria-label="Uno menos: ${esc(nomV(x.n, v.l))}"${h.lista[i] ? "" : " disabled"}>${ICO.menos}</button><output>${h.lista[i] || 0}</output><button type="button" data-li="${i}" data-d="1" aria-label="Uno más: ${esc(nomV(x.n, v.l))}">${ICO.mas}</button></span>`}</li>`;
    const con = [], gra = []; x.v.forEach((v, i) => (v.p > 0 ? con : gra).push(fila(v, i)));
    return `<fieldset class="gp" id="gp-l"><legend>¿Cuáles quieres?</legend><ul class="lts">${con.join("")}</ul>${gra.length ? `<p class="lt-g">Sin costo</p><ul class="lts">${gra.join("")}</ul>` : ""}<p class="falta" role="alert"></p></fieldset>`;
  }
  function segundas(h) {
    if (h.lista) { const x = h.f.xs[0]; h.G = (x.m || []).length ? [{ q: x.n == "Refresco" ? "¿Los quieres preparados?" : PON, ops: x.m.map(m => ({ l: m.l, t: x.n == "Refresco" && m.l == "Preparado" ? "Sí, preparados" : TXT[m.l] || m.l, p: m.p, a: m.a })) }] : [] }
    else { const b = base(h); h.G = b ? grupos(b.x, b.vi, b.ms[0] || "") : [] }
    return h.G.map((g, i) => {
      const on = g.ops.filter(o => h.ms.has(o.l) && !o.a); if (g.uno && on.length > 1) on.slice(1).forEach(o => h.ms.delete(o.l));
      const O = g.ops.map(o => ({ v: o.l, t: o.t, p: extra(o.p), a: o.a, on: on[0] && (g.uno ? on[0].l == o.l : on.includes(o)), d: "" })); if (g.nada) O.unshift({ v: "", t: g.nada, p: null, on: !on.length });
      return campo("g" + i, g.q, O, { uno: g.uno, nota: g.nota, opc: !g.min && !g.nada && !g.nota, pild: 1 });
    }).join("");
  }
  /* foto de la ficha; si el tamaño o el estilo escogido tiene la suya (fv), se enseña esa */
  function fotoN(h) { const b = base(h), v = b && info(b.x.n).fv; return (v && (v[b.ms[0]] || v[b.x.v[b.vi].l])) || h.f.f }
  function fotoH(h) { const f = h.foto = fotoN(h); return f ? `<span class="hj-i${info(h.f.xs[0].n).copa ? " copa" : C.medida(f) > 1.7 ? " larga" : ""}">${C.foto(f, { raiz: RAIZ, claro: true, sizes: "(min-width:1000px) 440px, 78vw", lazy: false })}</span>` : "" }
  function pintaHoja() {
    const h = H, f = h.f, t = tono(f), l = C.cartaDe(f.xs[0].n), ej = { "Bebidas": "Ej. sin hielo", "Caldos": "Ej. bien caliente, limones aparte", "Postres": "Ej. la crema aparte" }[f.c] || "Ej. bien dorado, salsa aparte";
    hoja.innerHTML = `<div class="hj${f.f ? " con-foto" : ""}"><div class="hj-s"><div class="hj-f c-${t.c} m-${t.m}">${fotoH(h)}</div>
<div class="hj-d">${h.azar ? '<p class="azar-t">El pulpito escogió:</p>' : ""}<h2 class="got" id="hj-t" tabindex="-1">${esc(f.t)}</h2>${f.d ? `<p class="hj-p">${esc(f.d)}</p>` : ""}${l && !l.es && !l.solo ? `<p class="hj-v">«${esc(l.v)}»</p>` : ""}
<div id="hj-1">${primeras(h)}</div><div id="hj-2">${segundas(h)}</div>
<label class="cp-l" for="hj-c">¿Algo más que debamos saber? <small>Opcional</small></label><input class="cp" id="hj-c" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${ej}" value="${esc(h.c)}"></div></div>
<div class="hj-pie">${h.lista ? "" : `<span class="paso"><button type="button" data-q="-1" aria-label="Uno menos">${ICO.menos}</button><output id="hj-q" aria-label="Cantidad">${h.q}</output><button type="button" data-q="1" aria-label="Uno más">${ICO.mas}</button></span>`}<button type="button" class="bt" id="hj-ok"></button></div>
<div class="hj-m" aria-hidden="true"><b class="got">${esc(f.t)}</b></div><button type="button" class="redondo hj-x" data-cierra="hoja" aria-label="Cerrar">${ICO.x}</button></div>`;
    pieHoja();
  }
  function pieHoja() {
    const h = H, b = $("#hj-ok", hoja); if (!b) return; let p = 0, n = 0;
    if (h.lista) { const L = lineas(h); L.forEach(l => { p += precio(l); n += l.q }) } else { const l = linea(h); if (l) p = precio(l) }
    const ok = !falta(h), v = h.j != null ? "Guardar" : "Agregar" + (n > 1 ? " " + n : ""), gratis = ok && !p;
    b.innerHTML = `<span>${v}</span>${p > 0 ? `<b>${pesos(p)}</b>` : gratis ? "<b>Sin costo</b>" : ""}`; b.classList.toggle("espera", !ok);
    const q = $("#hj-q", hoja); if (q) { q.textContent = h.q; $('[data-q="-1"]', hoja).disabled = h.q <= 1; $('[data-q="1"]', hoja).disabled = h.q >= 30 }
  }
  hoja.addEventListener("change", e => {
    const i = e.target, h = H; if (!h || !i.name) return; const gp = i.closest(".gp"); gp.classList.remove("mal"); $(".falta", gp).textContent = "";
    if (i.name == "r") h.r = +i.value; else if (i.name == "f") h.fi = +i.value; else if (i.name == "k") h.co = +i.value;
    else { const g = h.G[+i.name.slice(1)]; if (g.uno) g.ops.forEach(o => h.ms.delete(o.l)); if (i.value) i.checked ? h.ms.add(i.value) : h.ms.delete(i.value) }
    if (/^[rfk]$/.test(i.name)) {
      $("#hj-2", hoja).innerHTML = segundas(h); if (fotoN(h) != h.foto) $(".hj-f", hoja).innerHTML = fotoH(h);
      if (h.par) { /* los precios de cada pregunta dependen de la otra */ const y = document.createElement("div"); y.innerHTML = primeras(h); ["f", "k"].forEach(k => { const A = $$(`#gp-${k} .op`, hoja), B = $$(`#gp-${k} .op`, y); A.forEach((a, n) => { const pa = $(".op-c", a), pb = $(".op-c", B[n]); if (pa.innerHTML != pb.innerHTML) pa.innerHTML = pb.innerHTML; $("input", a).disabled = $("input", B[n]).disabled }) }); if (h.co != null && !base(h)) { h.co = null; $$('[name="k"]', hoja).forEach(r => r.checked = false) } }
      if (!ancha.matches) { const gps = $$(".gp", hoja), s = gps[gps.indexOf(gp) + 1]; /* asoma la siguiente pregunta */ if (s) { const c = $(".hj-s", hoja), y = s.getBoundingClientRect(), z = c.getBoundingClientRect(); if (y.top > z.bottom - 90) c.scrollBy({ top: y.top - z.bottom + Math.min(200, y.height), behavior: quieto.matches ? "auto" : "smooth" }) } }
    }
    pieHoja();
  });
  hoja.addEventListener("input", e => { if (e.target.id == "hj-c") H.c = e.target.value });
  /* al bajar, el nombre del platillo se queda arriba */
  hoja.addEventListener("scroll", e => { const c = e.target, t = $("#hj-t", hoja); if (c.classList && c.classList.contains("hj-s") && t) c.parentNode.classList.toggle("bajo", t.getBoundingClientRect().bottom < c.getBoundingClientRect().top + 34) }, { capture: true, passive: true });
  hoja.addEventListener("keydown", e => { if (e.target.id == "hj-c" && e.key == "Enter") { e.preventDefault(); e.target.blur() } });
  hoja.addEventListener("click", e => {
    const q = e.target.closest("[data-q]"), li = e.target.closest("[data-li]");
    if (q) { H.q = Math.max(1, Math.min(30, H.q + +q.dataset.q)); return pieHoja() }
    if (li) { const i = li.dataset.li, n = Math.max(0, Math.min(30, (H.lista[i] || 0) + +li.dataset.d)); H.lista[i] = n; const c = li.closest(".paso"); $("output", c).textContent = n; $("[data-d='-1']", c).disabled = !n; const g = $("#gp-l", hoja); g.classList.remove("mal"); $(".falta", g).textContent = ""; return pieHoja() }
    if (e.target.closest("#hj-ok")) agrega();
  });
  function agrega() {
    const h = H, m = falta(h);
    if (m) { const g = $("#gp-" + m[0], hoja); if (!g) return; g.classList.remove("mal"); void g.offsetWidth; g.classList.add("mal"); $(".falta", g).textContent = m[1]; g.scrollIntoView({ behavior: quieto.matches ? "auto" : "smooth", block: "center" }); const i = $("input:not(:disabled),button:not(:disabled)", g); if (i) i.focus({ preventScroll: true }); return }
    const L = h.lista ? lineas(h) : [linea(h)], igual = (a, b) => a.n == b.n && a.vi == b.vi && (a.c || "") == (b.c || "") && a.ms.slice().sort().join("|") == b.ms.slice().sort().join("|");
    let toca = [];
    if (h.j != null) { const k = S.car.findIndex((o, i) => i != h.j && igual(o, L[0])); if (k >= 0) { S.car[k].q = Math.min(30, S.car[k].q + L[0].q); S.car.splice(h.j, 1); toca = [Math.min(k, S.car.length - 1)] } else { S.car[h.j] = L[0]; toca = [h.j] } }
    else L.forEach(l => { const k = S.car.findIndex(o => igual(o, l)); if (k >= 0) { S.car[k].q = Math.min(30, S.car[k].q + l.q); toca.push(k) } else { if (S.car.length >= 30) return di("Son muchos platillos para un solo pedido. Llámanos y te ayudamos: " + TELB); S.car.push(l); toca.push(S.car.length - 1) } });
    if (h.j == null) vuela(); cierraV(hoja); cambio(toca);
    if (h.j == null && toca.length) di(L.length > 1 ? `Agregamos ${L.reduce((a, l) => a + l.q, 0)} cosas a tu pedido` : `Agregamos: ${textos(L[0]).t}`);
  }
  /* el platillo brinca al pedido */
  function vuela() {
    if (quieto.matches || !document.body.animate) return; const img = $(".hj-i img", hoja); if (!img) return; const a = img.getBoundingClientRect(), d = ancha.matches ? $("#tkt") : $("#barra"); if (!a.width || !d) return;
    const z = document.createElement("img"); z.src = img.currentSrc || img.src; z.alt = ""; z.className = "vuela"; Object.assign(z.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" }); document.body.appendChild(z);
    const b = d.getBoundingClientRect(), x = (b.width ? b.left + b.width / 2 : innerWidth / 2) - a.left - a.width / 2, y = (b.width && ancha.matches ? b.top + 60 : innerHeight - 40) - a.top - a.height / 2;
    z.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * .45}px,${y * .35 - 90}px) scale(.55) rotate(-14deg)`, opacity: 1, offset: .5 }, { transform: `translate(${x}px,${y}px) scale(.12) rotate(24deg)`, opacity: .7 }], { duration: 620, easing: "cubic-bezier(.4,.1,.5,1)" }).onfinish = () => z.remove(); setTimeout(() => z.remove(), 1200);
  }

  /* ---------- aviso cortito abajo ---------- */
  const dicho = $("#dicho"); let td = 0;
  function di(t, bot, fn) { clearTimeout(td); const en = pila[pila.length - 1] || document.body; if (dicho.parentNode != en) en.appendChild(dicho); dicho.innerHTML = `<span>${esc(t)}</span>${bot ? `<button type="button">${esc(bot)}</button>` : ""}`; if (bot) $("button", dicho).onclick = () => { dicho.classList.remove("on"); fn() }; dicho.classList.add("on"); td = setTimeout(() => dicho.classList.remove("on"), bot ? 6000 : 2600) }

  /* ---------- tu pedido ---------- */
  const pedido = $("#pedido"), cuenta = $("#cuenta"), lado = $("#lado"), barra = $("#barra");
  function acomoda() { /* en computadora va al lado; en celular, en su propia ventana */ if (ancha.matches) { if (pila.includes(cuenta)) cierraV(cuenta); if (pedido.parentNode != lado) lado.appendChild(pedido) } else if (pedido.parentNode != cuenta) cuenta.appendChild(pedido); pintaBarra() }
  const cambio = toca => { guarda("pw_cart", S.car); pintaPedido(toca); marcaCuantos() };
  function sugiere() { /* solo lo que le falta al pedido */
    const cats = new Set(S.car.map(l => (it(l.n) || {}).c)), L = [], f = id => fichaId(id), hay = id => f(id) && !agotada(f(id));
    if ((cats.has("Platillos") || cats.has("Caldos")) && !S.car.some(l => l.n == "Orden de") && hay("complementos") && it("Orden de").v.some(v => !v.p && !v.a)) L.push(["complementos", "Tortillas y salsas", "Sin costo"]);
    if (!cats.has("Bebidas")) { if (hay("agua-fresca")) L.push(["agua-fresca", "Agua fresca", "Desde " + pesos(desde(f("agua-fresca")).min)]); if (hay("refresco")) L.push(["refresco", "Refresco", pesos(desde(f("refresco")).min)]) }
    if (L.length < 3 && !cats.has("Postres") && hay("platanos-fritos")) L.push(["platanos-fritos", "Plátanos fritos", pesos(desde(f("platanos-fritos")).min)]);
    return L.slice(0, 3);
  }
  function pintaPedido(toca) {
    if (!S.mn) return; const tk = $("#tkt"), em = empaque(S.car), n = cuantos(), foc = document.activeElement && tk.contains(document.activeElement) ? document.activeElement.dataset.foco : "";
    tk.innerHTML = S.car.length ? `<ul class="lns">${S.car.map((l, j) => { const t = textos(l), ok = vale(l); return `<li class="ln${toca && toca.includes(j) ? " nuevo" : ""}${ok ? "" : " roto"}"><div class="ln-t"><b>${esc(t.t)}</b>${t.d || t.c ? `<small>${esc(mayus(t.d))}${t.c ? (t.d ? ". " : "") + "«" + esc(t.c) + "»" : ""}</small>` : ""}${ok ? "" : '<small class="err">Se acaba de agotar. Cámbialo o quítalo para poder enviar.</small>'}</div><b class="ln-p">${precio(l) ? pesos(precio(l)) : "Sin costo"}</b><div class="ln-b"><span class="paso chico"><button type="button" data-mas="-1" data-j="${j}" data-foco="m${j}" aria-label="${l.q > 1 ? "Uno menos" : "Quitar"}: ${esc(t.t)}">${l.q > 1 ? ICO.menos : ICO.bote}</button><output>${l.q}</output><button type="button" data-mas="1" data-j="${j}" data-foco="p${j}" aria-label="Uno más: ${esc(t.t)}"${l.q > 29 ? " disabled" : ""}>${ICO.mas}</button></span><button type="button" class="liga" data-cambia="${j}" aria-label="Cambiar: ${esc(t.t)}">Cambiar</button></div></li>` }).join("")}</ul>
${(() => { const L = sugiere(); return L.length ? `<div class="sug"><p>¿Se te olvida algo?</p><div>${L.map(s => `<button type="button" data-abre2="${s[0]}">${ICO.mas}<span>${esc(s[1])}<small>${esc(s[2])}</small></span></button>`).join("")}</div></div>` : "" })()}
<dl class="tots">${em > 0 ? `<div><dt>Empaque para llevar</dt><dd>${pesos(em)}</dd></div>` : ""}<div class="tot"><dt>Total</dt><dd>${pesos(total())}</dd></div></dl>` : `<div class="vacio"><img src="${RAIZ}img/pulpito-cara.svg" width="92" height="105" alt=""><p><b>Aquí va tu pedido</b>Toca un platillo y yo lo voy anotando.</p></div>`;
    if (foc) { const b = $(`[data-foco="${foc}"]`, tk); if (b) b.focus() }
    pedido.classList.toggle("sin", !S.car.length); pintaDatos(); pintaBarra(toca);
  }
  function pintaBarra(toca) { const n = cuantos(), si = !!(S.mn && n && !ancha.matches && document.body.dataset.vista != "pedido"); barra.hidden = !si; document.body.classList.toggle("con-barra", si); if (!si) return; $("#barra-n").textContent = n; $("#barra-t").textContent = pesos(total()); if (toca && !quieto.matches) { barra.classList.remove("late"); void barra.offsetWidth; barra.classList.add("late") } }

  /* datos del cliente: se dibujan una sola vez para no perder lo que ya escribió */
  function pintaDatos() {
    const o = abierto(), Hs = horas(), f = $("#datos"), av = $("#pd-av"), sel = $("#hr"), ok = o.ok && S.car.length > 0; f.hidden = !ok; $("#pd-pie").hidden = !ok; av.hidden = o.ok || !S.car.length;
    if (!av.hidden) { const cerca = !o.off && C.ahora() < 19 * 60; av.innerHTML = `<p>${esc(o.t)}${o.off ? "" : " Tu pedido se queda guardado aquí."}</p>${o.off || cerca ? `<a class="bt bt-claro bt-chico" href="tel:+52${C.TEL}">${cerca ? "Para hoy, llámanos" : "Llamar"}</a>` : ""}` }
    if (!ok) return;
    if (D.hr && !Hs.includes(mins(D.hr))) D.hr = ""; if (o.pre && !D.hr && Hs.length) D.hr = hh(Hs[0]);
    $("#hr-ya").closest(".op").hidden = !!o.pre; $("#hr-ot").closest(".op").hidden = !!o.pre || !Hs.length;
    const op = Hs.map(m => `<option value="${hh(m)}">${h12(m)}</option>`).join(""); if (sel.dataset.h != op) { sel.dataset.h = op; sel.innerHTML = op } if (D.hr) sel.value = D.hr;
    $("#hr-ya").checked = !D.hr; $("#hr-ot").checked = !!D.hr; $("#hr-c").hidden = !D.hr; botonEnvia();
  }
  function botonEnvia() { const b = $("#enviar"); b.innerHTML = S.env ? '<span>Enviando tu pedido…</span>' : `<span>Enviar pedido</span><b>${pesos(total())}</b>`; b.setAttribute("aria-busy", S.env ? "true" : "false") }
  const telLimpio = () => { let t = D.tel.replace(/\D/g, ""); if (t.length > 10 && /^(52|521|044|045)/.test(t)) t = t.slice(-10); return t };
  const mal = { nom: () => limpia(D.nom).length < 2 ? "Escribe tu nombre para saber de quién es el pedido." : "", tel: () => telLimpio().length != 10 ? "Escribe los 10 dígitos de tu teléfono." : "" };
  function revisa(k, forzar) { const i = $("#" + k), m = mal[k](), e = $("#e-" + k); if (m && !forzar && !i.dataset.t) return m; e.textContent = m; i.setAttribute("aria-invalid", m ? "true" : "false"); return m }
  const problema = (t, liga) => { const e = $("#pd-e"); e.innerHTML = t ? esc(t) + (liga ? ` <a href="tel:+52${C.TEL}">Llamar al ${TELB}</a>` : "") : ""; e.hidden = !t; if (t) e.scrollIntoView({ block: "nearest", behavior: quieto.matches ? "auto" : "smooth" }) };
  $("#datos").addEventListener("input", e => { const i = e.target; if (i.id == "nom" || i.id == "tel") { D[i.id] = i.value; guarda("pw_dat", { nom: D.nom, tel: D.tel }); if (i.dataset.t) revisa(i.id) } if (i.id == "nota") D.nota = i.value });
  $("#datos").addEventListener("focusout", e => { const i = e.target; if ((i.id == "nom" || i.id == "tel") && i.value.trim()) { i.dataset.t = 1; if (i.id == "tel") { const t = telLimpio(); if (t.length == 10) { D.tel = i.value = t.replace(/(\d{2})(\d{4})(\d{4})/, "$1 $2 $3"); guarda("pw_dat", { nom: D.nom, tel: D.tel }) } } revisa(i.id) } });
  $("#datos").addEventListener("change", e => { const i = e.target; if (i.name == "cuando") { D.hr = i.value == "ya" ? "" : $("#hr").value || hh(horas()[0] || 0); pintaDatos(); if (D.hr) $("#hr").focus() } if (i.id == "hr") { D.hr = i.value; pintaDatos() } });
  $("#datos").addEventListener("submit", e => { e.preventDefault(); envia() });
  $("#nom").value = D.nom; $("#tel").value = D.tel;

  /* ---------- enviar ---------- */
  const nuevoId = () => { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", b = crypto.getRandomValues(new Uint8Array(20)); return [...b].map(n => A[n % 62]).join("") };
  const aFb = v => typeof v == "string" ? { stringValue: v } : typeof v == "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(aFb) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, aFb(x)])) } };
  const elPedido = id => C.pide("pedidosweb/" + id).then(r => C.campos(r.fields || {}));
  async function envia() {
    if (S.env) return; problema("");
    const o = abierto(); if (!o.ok) { pintaPedido(); return }
    if (!S.car.length) return; if (S.car.some(l => !vale(l))) { const r = $(".ln.roto"); if (r) r.scrollIntoView({ block: "center" }); return problema("Hay algo agotado en tu pedido. Cámbialo o quítalo para poder enviarlo.") }
    let foco = null; ["nom", "tel"].forEach(k => { $("#" + k).dataset.t = 1; if (revisa(k, true) && !foco) foco = $("#" + k) }); if (foco) { foco.focus(); foco.scrollIntoView({ block: "center", behavior: quieto.matches ? "auto" : "smooth" }); return }
    const u = +lee("pw_t", 0); if (Date.now() - u < 60e3) return problema("Acabas de mandar un pedido. Espera un minuto para mandar otro.");
    S.env = 1; botonEnvia();
    try {
      /* ¿un intento anterior sí llegó aunque se haya cortado el internet? */
      const pend = lee("pw_pend", null); if (pend && Date.now() - pend.at < 30 * 60e3) { let hay = null; try { hay = await elPedido(pend.id) } catch (e) { if (e.http != 404) throw e } guarda("pw_pend", null); if (hay) return llego(pend) } else guarda("pw_pend", null);
      /* precios y agotados de este momento */
      const antes = total(), reng = S.car.length; pone((await C.trae({ fresco: true })).d, true);
      if (!abierto().ok) { S.env = 0; return pintaPedido() }
      if (S.car.some(l => !vale(l)) || !S.car.length) { S.env = 0; pintaPedido(); return problema("Algo de tu pedido se acaba de agotar. Revísalo, por favor.") }
      if (S.car.length != reng) { S.env = 0; pintaPedido(); return problema(`Quitamos algo de tu pedido porque ya no está en la carta: ahora son ${pesos(total())}. Si estás de acuerdo, envíalo otra vez.`) }
      if (total() != antes) { S.env = 0; pintaPedido(); return problema(`Acaba de cambiar un precio: ahora son ${pesos(total())}. Si estás de acuerdo, envíalo otra vez.`) }
      const doc = { at: Date.now(), est: "nuevo", nom: limpia(D.nom).slice(0, 30).trim(), tel: telLimpio(), hr: /^\d{1,2}:\d{2}$/.test(D.hr) ? D.hr : "", nota: limpia(D.nota).slice(0, 140), it: S.car.slice(0, 30).map(l => ({ n: l.n, vi: l.vi, ms: l.ms.slice(0, 12), q: l.q, c: l.c || "" })), tot: total(), v: 1 };
      const p = { id: nuevoId(), at: doc.at, hr: doc.hr, nom: doc.nom, tot: doc.tot, em: empaque(S.car), L: S.car.map(l => { const t = textos(l); return { t: t.t, d: t.d, c: t.c, q: l.q, p: precio(l) } }), car: S.car };
      guarda("pw_pend", p);
      try { await C.pide("pedidosweb?documentId=" + p.id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: aFb(doc).mapValue.fields }) }, 15000) }
      catch (e) { if (e.http == 409) { /* ya había llegado */ } else { if (e.http) guarda("pw_pend", null); throw e } }
      llego(p);
    } catch (e) {
      S.env = 0; botonEnvia(); problema(e.http == 403 ? "No pudimos recibir tu pedido por aquí." : "No se pudo enviar. Revisa tu internet e inténtalo otra vez, o llámanos.", true);
    }
  }
  function llego(p) {
    guarda("pw_t", Date.now()); guarda("pw_pend", null); guarda("pw_ult", { at: p.at, car: p.car }); const g = Object.assign({}, p); delete g.car; guarda("pw_ped", g);
    S.env = 0; S.car = []; D.nota = ""; $("#nota").value = ""; D.hr = ""; guarda("pw_cart", []); if (pila.length) cierraV(pila[0]); S.ped = Object.assign({ est: "nuevo" }, g); pintaPedido(); vista("pedido"); marcaCuantos(); intentos = 0; consulta();
  }

  /* ---------- cómo va el pedido ---------- */
  const seguir = $("#seguir"); let tc = 0, intentos = 0;
  function vista(v) { document.body.dataset.vista = v; seguir.hidden = v != "pedido"; $("#carta").hidden = v == "pedido"; pintaTira(); pintaBarra(); if (v == "pedido") { pintaSeguir(); scrollTo({ top: 0, behavior: "instant" }); const t = $("#sg-t"); if (t) t.focus({ preventScroll: true }) } else { document.title = TITULO; vigila.ve && vigila.ve() } }
  const TITULO = document.title;
  async function consulta() {
    clearTimeout(tc); const p = S.ped; if (!p || p.est != "nuevo" || document.hidden) return;
    try { const d = await elPedido(p.id); if (S.ped != p) return; const antes = p.est; Object.assign(p, { est: d.est || "nuevo", tp: d.tp, ua: d.ua, hr: d.hr || p.hr, nom: d.nom || p.nom }); if (p.est != antes) { const g = Object.assign({}, p); guarda("pw_ped", g); avisa() } }
    catch (e) { if (e.http == 404 && ++intentos > 2) { p.est = "x"; avisa() } }
    const s = (Date.now() - p.at) / 1000; if (p.est == "nuevo") { if (s < 3000) tc = setTimeout(consulta, s < 120 ? 6e3 : s < 600 ? 10e3 : 20e3); const l = $("#sg-l"); if (l) l.hidden = s < 300 }
  }
  function avisa() { pintaTira(); if (document.body.dataset.vista == "pedido") pintaSeguir(true); if (S.ped.est == "ok") { document.title = "¡Pedido aceptado! · El Pulpito Pirata"; try { navigator.vibrate && navigator.vibrate([120, 60, 120]) } catch (e) { } } }
  const horaDe = ms => h12(C.ahora(new Date(ms)));
  function pintaTira() { /* si vuelve a la carta, su pedido sigue a la vista */
    const t = $("#tira"), p = S.ped, si = p && document.body.dataset.vista != "pedido"; t.hidden = !si; if (!si) return;
    t.innerHTML = `<div class="env"><div class="tira-c"><span><b>Tu pedido de las ${horaDe(p.at)}</b> ${p.est == "ok" ? "ya fue aceptado" : p.est == "no" ? "no se pudo aceptar" : p.est == "x" ? "no aparece" : "está en revisión"}</span><button type="button" class="liga" data-ver>Ver cómo va</button></div></div>`;
  }
  function pintaSeguir(anima) {
    const p = S.ped; if (!p) return; const e = p.est, hr = p.hr ? h12(mins(p.hr)) : "", sp = t => t.replace(/\.$/, ""), wa = (S.mn && S.mn.wa) || C.TEL, tot = p.tp != null ? p.tp : p.tot, dif = p.tp != null && Math.round(p.tp) != Math.round(p.tot), listo = p.ua ? h12(Math.ceil((C.ahora(new Date(p.ua)) + 30) / 5) * 5 % 1440) : "";
    const waT = encodeURIComponent(`Hola, hice un pedido en la página a nombre de ${p.nom}.`), bLl = `<a class="bt bt-claro" href="tel:+52${C.TEL}">Llamar</a>`, bWa = `<a class="bt bt-claro" href="https://wa.me/52${esc(wa)}?text=${waT}" target="_blank" rel="noopener">Escribir por WhatsApp</a>`;
    const T = {
      nuevo: ["pulpito", "¡Ya recibimos tu pedido!", `<p>Lo estamos revisando. En cuanto lo aceptemos lo verás aquí mismo: deja esta página abierta.</p><p id="sg-l" hidden><b>¿Se está tardando?</b> Llámanos y lo vemos al momento.</p>`, bLl + bWa],
      ok: ["pulpito-feliz", "¡Pedido aceptado!", `<p class="gr">${hr ? `Te esperamos a las <b>${sp(hr)}</b>.` : `Estará listo en unos 30 minutos${listo ? `, como a las <b>${sp(listo)}</b>` : ""}.`}</p><p>Di que es a nombre de <b>${esc(p.nom)}</b>. Pagas ${pesos(tot)} al recoger, en efectivo o con tarjeta.</p>`, `<a class="bt" href="${C.MAPA}" target="_blank" rel="noopener">Cómo llegar</a>` + bWa],
      no: ["pulpito", "No pudimos aceptar tu pedido", `<p>Una disculpa. Llámanos y te decimos qué sí tenemos hoy.</p>`, `<a class="bt" href="tel:+52${C.TEL}">Llamar al ${TELB}</a><button type="button" class="bt bt-claro" data-otravez>Cambiar mi pedido</button>`],
      x: ["pulpito", "No encontramos tu pedido", `<p>Llámanos para confirmarlo, por favor.</p>`, `<a class="bt" href="tel:+52${C.TEL}">Llamar al ${TELB}</a>`]
    }[e] || null; if (!T) return;
    const paso = e == "ok" ? 2 : 1, malo = e == "no" || e == "x";
    seguir.innerHTML = `<div class="sg sg-${e}${anima ? " cambia" : ""}"><div class="env sg-g"><div class="sg-d"><img class="sg-p" src="${RAIZ}img/${T[0]}.svg" width="612" height="698" alt="">${e == "ok" ? `<span class="papelitos" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 96 + (i * 53) % 150; return `<i style="--x:${Math.round(Math.cos(a) * r * 1.15)}px;--y:${Math.round(Math.sin(a) * r * .8 + 130)}px;--r:${(i * 137) % 720 - 360}deg;--k:${i % 7}"></i>` }).join("")}</span>` : ""}
<div aria-live="polite"><h1 class="got" id="sg-t" tabindex="-1">${T[1]}</h1>${T[2]}</div>
${malo ? "" : `<ol class="sg-c" aria-label="Avance del pedido">${["Enviado", "Aceptado", hr ? "Pasas a las " + hr.replace(/\s[ap]\.\sm\./, "") : "Listo para ti"].map((t, i) => `<li class="${i < paso ? "ya" : i == paso ? "va" : ""}"><span class="vent">${i < paso ? ICO.si : i + 1}</span>${esc(t)}</li>`).join("")}</ol>`}
<div class="bts">${T[3]}</div><p class="sg-o"><button type="button" class="liga" data-otro>${malo ? "Volver a la carta" : "Pedir algo más"}</button></p></div>
<div class="tkt sg-k"><h2 class="got">El Pulpito Pirata</h2><p class="tk-s">${esc(p.nom)}<br>${hr ? "Pasa a las " + hr : "Lo antes posible"} · Pedido de las ${horaDe(p.at)}</p><ul class="lns">${(p.L || []).map(l => `<li class="ln"><div class="ln-t"><b>${l.q > 1 ? l.q + " × " : ""}${esc(l.t)}</b>${l.d || l.c ? `<small>${esc(mayus(l.d || ""))}${l.c ? (l.d ? ". " : "") + "«" + esc(l.c) + "»" : ""}</small>` : ""}</div><b class="ln-p">${l.p ? pesos(l.p) : "Sin costo"}</b></li>`).join("")}</ul><dl class="tots">${p.em > 0 ? `<div><dt>Empaque para llevar</dt><dd>${pesos(p.em)}</dd></div>` : ""}<div class="tot"><dt>Total</dt><dd>${pesos(tot)}</dd></div>${dif ? `<div class="tk-s">En tu pedido decía ${pesos(p.tot)}; ${pesos(tot)} es el total que confirmó el restaurante.</div>` : ""}</dl><p class="tk-s">Pagas al recoger<br>Av. Santa Úrsula esquina con Santo Tomás 648-L 5</p></div></div></div>`;
  }

  /* ---------- pedir lo mismo de la otra vez ---------- */
  function pintaUltimo() {
    const u = lee("pw_ult", null), z = $("#otra"); z.hidden = true; if (!u || !Array.isArray(u.car) || S.car.length || S.ped || Date.now() - u.at > 120 * 864e5) return; const L = u.car.map(ajustaL).filter(l => l && vale(l)); if (!L.length) return;
    const t = L.map(l => (l.q > 1 ? l.q + " × " : "") + textos(l).t); z.hidden = false; z.innerHTML = `<div class="env"><div class="otra"><p><b>¿Lo mismo de la otra vez?</b><span>${esc(yy(t.length > 4 ? t.slice(0, 3).concat((t.length - 3) + " más") : t))}</span></p><button type="button" class="bt bt-oro bt-chico" data-repite>Pedir lo mismo</button></div></div>`; z.L = L;
  }

  /* ---------- menú ---------- */
  /* si en el punto de venta se movió una variante, el pedido guardado la sigue por su nombre */
  function ajustaL(l) { const x = it(l && l.n); if (!x) return null; const o = { n: l.n, vi: l.vi, vl: l.vl, ms: (l.ms || []).filter(m => (x.m || []).some(y => y.l == m)), q: Math.max(1, Math.min(30, +l.q || 1)), c: l.c || "" }; if (o.vl != null && (!x.v[o.vi] || x.v[o.vi].l != o.vl)) { o.vi = x.v.findIndex(v => v.l == o.vl); if (o.vi < 0) return null } if (!x.v[o.vi]) return null; o.vl = x.v[o.vi].l; return o }
  function pone(d, vivo) {
    const igual = S.mn && JSON.stringify(S.mn) == JSON.stringify(d); S.mn = d; S.vivo = vivo; if (igual) { pintaEstado(); return }
    hazFichas(); const a = JSON.stringify(S.car), fuera = S.car.filter(l => !ajustaL(l)); S.car = S.car.map(ajustaL).filter(Boolean); if (JSON.stringify(S.car) != a) guarda("pw_cart", S.car);
    pintaMenu(); pintaPedido(); pintaEstado(); pintaUltimo(); if (fuera.length) di(`Ya no está en la carta y lo quitamos de tu pedido: ${yy(fuera.map(l => minus(textos(l).t)))}`);
  }
  function pintaEstado() {
    const o = abierto(), e = $("#estado"), a = $("#aviso"); if (!S.mn) return; e.hidden = false; e.classList.toggle("si", o.ok && !o.pre); e.innerHTML = "<span>" + (o.ok ? (o.pre ? `<span class="mas-t">Abrimos a las ${h12(o.a)}</span><span class="menos-t">Abre ${h12(o.a).replace(/\s.*/, "")}</span>` : `Abierto<span class="mas-t">, pide hasta las ${h12(o.b)}</span>`) : "Cerrado") + "</span>";
    const t = !o.ok || o.pre ? o.t : ""; a.hidden = !t; a.innerHTML = t ? `<div class="env"><p>${esc(t)}</p></div>` : "";
  }
  async function refresca() { try { const r = await C.trae({ copia: RAIZ + "datos/menu.json" }); if (S.env) return; if (!pila.includes(hoja)) pone(r.d, r.vivo); else S.luego = r } catch (e) { if (!S.mn) $("#menu").innerHTML = `<p class="nadie">No pudimos cargar la carta. Revisa tu internet o llámanos al <a href="tel:+52${C.TEL}">${TELB}</a>.</p>` } }
  hoja.addEventListener("close", () => { if (S.luego) { const r = S.luego; S.luego = null; pone(r.d, r.vivo) } });

  /* ---------- toques ---------- */
  function suerte() { const L = S.F.filter(f => f.f && !agotada(f) && f.id != suerte.u), f = L[Math.floor(Math.random() * L.length)]; if (!f) return; suerte.u = f.id; const p = $("#ph-p"); if (p && !quieto.matches) { p.classList.remove("piensa"); void p.offsetWidth; p.classList.add("piensa"); setTimeout(() => abre(f, { azar: 1 }), 620) } else abre(f, { azar: 1 }) }
  document.addEventListener("click", e => {
    const q = s => e.target.closest(s); let b;
    if ((b = q("[data-abre]"))) return abre(fichaId(b.dataset.abre));
    if ((b = q("[data-abre2]"))) return abre(fichaId(b.dataset.abre2));
    if ((b = q("[data-cat]"))) { e.preventDefault(); return irA(b.dataset.cat) }
    if ((b = q("[data-cierra]"))) return cierraV(document.getElementById(b.dataset.cierra));
    if ((b = q("[data-mas]"))) { const j = +b.dataset.j, l = S.car[j]; if (!l) return; if (+b.dataset.mas < 0 && l.q == 1) { S.car.splice(j, 1); cambio(); di("Quitamos: " + textos(l).t, "Deshacer", () => { S.car.splice(j, 0, l); cambio([j]) }); if (!S.car.length && pila.includes(cuenta)) cierraV(cuenta); return } l.q = Math.max(1, Math.min(30, l.q + +b.dataset.mas)); return cambio() }
    if ((b = q("[data-cambia]"))) { const j = +b.dataset.cambia, l = S.car[j]; return l && abre(fichaDe(l.n), { j }) }
    if (q("#suerte")) return suerte();
    if (q("#ver")) { abreV(cuenta); pintaPedido(); return }
    if (q("[data-repite]")) { const z = $("#otra"); S.car = z.L || []; z.hidden = true; cambio(S.car.map((l, i) => i)); if (!ancha.matches) { abreV(cuenta) } return }
    if (q("[data-ver]")) return vista("pedido");
    if (q("[data-limpia]")) { sinBusca(); return irA("carta-c") }
    if (q("[data-otro]")) { if (S.ped && S.ped.est != "nuevo" && S.ped.est != "ok") { S.ped = null; guarda("pw_ped", null) } vista("menu"); return }
    if (q("[data-otravez]")) { const u = lee("pw_ult", null); S.car = ((u && u.car) || []).map(ajustaL).filter(Boolean); S.ped = null; guarda("pw_ped", null); guarda("pw_t", null); vista("menu"); cambio(); if (!ancha.matches && S.car.length) abreV(cuenta); return }
  });
  const bus = $("#busca"); bus.addEventListener("input", () => { S.busca = bus.value; filtra(); $("#borra").hidden = !bus.value; if (bus.value) { const y = $("#filtro-n").getBoundingClientRect().top; if (y < 0) return } }); bus.closest("form").addEventListener("submit", e => { e.preventDefault(); bus.blur(); if (S.busca.trim()) irA("carta-c") });
  const sinBusca = () => { bus.value = S.busca = ""; $("#borra").hidden = true; filtra() };
  $("#borra").addEventListener("click", () => { sinBusca(); bus.focus() });
  const tope = $("#tope"), fija = () => tope.classList.toggle("fijo", scrollY > 24); addEventListener("scroll", fija, { passive: true }); fija();
  if (ancha.addEventListener) ancha.addEventListener("change", acomoda); else ancha.addListener(acomoda);
  document.addEventListener("visibilitychange", () => { if (document.hidden) return; consulta(); refresca() }); addEventListener("online", () => { consulta(); refresca() });
  setInterval(() => { if (document.hidden || !S.mn) return; pintaEstado(); if (!S.env) pintaDatos(); refresca() }, 60e3);

  /* ---------- arranque ---------- */
  acomoda();
  const g = lee("pw_ped", null); if (g && g.id && Date.now() - (+g.at || 0) < 8 * 3600e3) { S.ped = Object.assign({ est: "nuevo" }, g); vista("pedido"); consulta() } else document.body.dataset.vista = "menu";
  const cache = C.guardado(), liga = (() => { try { return decodeURIComponent(location.hash.slice(1)) } catch (e) { return "" } })(); let abrio = false;
  const deLiga = () => { if (abrio || !liga || !S.mn) return; abrio = true; const [id, pre, mas] = liga.split("/"), f = fichaId(id); if (f) { if (S.ped) vista("menu"); history.replaceState(null, "", location.pathname + location.search); const e = $(`[data-abre="${f.id}"]`); if (e) e.scrollIntoView({ block: "center", behavior: "instant" }); abre(f, { pre, mas }) } else if (document.getElementById(liga)) irA(liga) };
  (async () => {
    /* primero lo que ya esté a la mano, para que la carta aparezca al instante; luego, lo de este momento */
    if (cache) pone(cache.d, false); else { const r = fetch(RAIZ + "datos/menu.json").then(r => r.json()).then(d => { if (!S.mn) pone(d, false) }).catch(() => { }); await Promise.race([r, new Promise(s => setTimeout(s, 1500))]) }
    if (S.ped) pintaSeguir(); const v = refresca(); if (cache) deLiga(); await v; deLiga(); if (S.ped && document.body.dataset.vista == "pedido") pintaSeguir();
  })();
})();
