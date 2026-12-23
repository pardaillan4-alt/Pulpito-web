/* Los tentáculos del Pulpito.
   Cada brazo es una línea de puntos: de ahí salen el cuerpo, el brillo, la sombra, la panza crema y las ventosas, con los colores del logotipo.
   En la portada nacen de la tinta, suben y sostienen un platillo. Si la persona pidió «menos movimiento», quedan quietos. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg", R = Math.PI / 180, f1 = n => Math.round(n * 10) / 10;

  /* Acomodo de la portada por tamaño de pantalla, en px sobre un lienzo de w × h.
     b = de dónde nace · via = por dónde pasa · g = grosor · l = lado de las ventosas
     p = platillo (x, y centro; a ancho; r giro; en/sal = grados por donde entra y sale el brazo; v = sentido del rizo; copa = se abraza del tallo)
     riz = brazo libre que termina en rizo (x, y, radio, ángulo inicial, sentido) */
  const ESCENAS = {
    movil: { w: 390, h: 446, pulpo: [196, 307, 190], brazos: [
      { b: [52, 480], via: [[14, 384], [18, 290]], g: 32, l: 1, p: { id: "tostada", x: 70, y: 126, a: 146, r: -8, en: 112, sal: -16, v: -1 } },
      { b: [338, 480], via: [[378, 392], [374, 300]], g: 32, l: -1, p: { id: "ostiones", x: 322, y: 162, a: 160, r: 6, en: 66, sal: 252, v: 1 } },
      { b: [146, 480], via: [[130, 430]], g: 30, l: -1, p: { id: "mojarra", x: 50, y: 330, a: 206, r: -9, en: 66, sal: -30, v: -1 } },
      { b: [262, 480], via: [[278, 426]], g: 30, l: 1, p: { id: "empanada", x: 344, y: 336, a: 132, r: 8, en: 142, sal: 212, v: 1 } },
      { b: [250, 480], via: [[292, 372], [262, 226]], g: 25, l: -1, atras: 1, p: { id: "vuelve-a-la-vida", copa: 1, x: 198, y: 90, a: 98, r: 6, v: -1 } }
    ] },
    tableta: { w: 820, h: 570, pulpo: [410, 412, 256], brazos: [
      { b: [120, 620], via: [[40, 500], [58, 356]], g: 46, l: 1, p: { id: "tostada", x: 132, y: 176, a: 214, r: -8, en: 108, sal: -18, v: -1 } },
      { b: [706, 620], via: [[784, 500], [764, 350]], g: 46, l: -1, p: { id: "ostiones", x: 690, y: 188, a: 232, r: 6, en: 70, sal: 200, v: 1 } },
      { b: [292, 620], via: [[272, 562]], g: 42, l: -1, p: { id: "mojarra", x: 132, y: 432, a: 320, r: -8, en: 60, sal: -32, v: -1 } },
      { b: [540, 620], via: [[572, 556]], g: 42, l: 1, p: { id: "empanada", x: 706, y: 434, a: 200, r: 8, en: 146, sal: 212, v: 1 } },
      { b: [330, 620], via: [[262, 470], [292, 330]], g: 34, l: 1, atras: 1, p: { id: "vuelve-a-la-vida", copa: 1, x: 326, y: 150, a: 128, r: -4, v: 1 } },
      { b: [500, 620], via: [[562, 460], [540, 326]], g: 34, l: -1, atras: 1, p: { id: "coctel-camaron", copa: 1, x: 494, y: 158, a: 130, r: 8, v: -1 } }
    ] },
    escritorio: { w: 1440, h: 820, pulpo: [720, 645, 284], brazos: [
      { b: [60, 900], via: [[-40, 690], [-6, 470]], g: 64, l: 1, p: { id: "tostada", x: 132, y: 236, a: 272, r: -8, en: 112, sal: -20, v: -1 } },
      { b: [500, 900], via: [[420, 746], [412, 604]], g: 48, l: 1, p: { id: "vuelve-a-la-vida", copa: 1, x: 348, y: 388, a: 180, r: -5, v: 1 } },
      { b: [324, 900], via: [[318, 806]], g: 52, l: -1, p: { id: "mojarra", x: 158, y: 616, a: 428, r: -8, en: 62, sal: -34, v: -1 } },
      { b: [600, 900], via: [[552, 820]], g: 42, l: 1, p: { id: "quesadillas", x: 448, y: 724, a: 188, r: -6, en: 48, sal: 206, v: 1 } },
      { b: [1384, 900], via: [[1478, 690], [1450, 470]], g: 64, l: -1, p: { id: "ostiones", x: 1302, y: 238, a: 290, r: 6, en: 66, sal: 202, v: 1 } },
      { b: [944, 900], via: [[1024, 752], [1034, 626]], g: 48, l: -1, p: { id: "coctel-camaron", copa: 1, x: 1098, y: 400, a: 180, r: 6, v: -1 } },
      { b: [1126, 900], via: [[1128, 806]], g: 52, l: 1, p: { id: "sincronizadas", x: 1288, y: 590, a: 326, r: 7, en: 128, sal: 214, v: 1 } },
      { b: [850, 900], via: [[892, 828]], g: 42, l: -1, p: { id: "empanada", x: 1000, y: 728, a: 194, r: 6, en: 132, sal: -26, v: -1 } }
    ] }
  };
  /* alto/ancho de cada recorte y dónde está el tallo de las copas (fracción del recorte) */
  const RAZON = { tostada: .972, ostiones: .699, mojarra: .478, empanada: .78, quesadillas: .824, sincronizadas: .768, "arroz-platano": .881, consome: .98, "vuelve-a-la-vida": 1.614, "coctel-camaron": 1.589 };
  const TALLO = { "vuelve-a-la-vida": [.625, .745], "coctel-camaron": [.52, .775] };

  /* Curva suave que pasa por todos los puntos (Catmull-Rom centrípeta: no hace picos ni nudos).
     Devuelve los puntos y en qué lugar quedó cada punto de control. */
  function curva(P, paso) {
    const L = P.length - 1, ref = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], E = [ref(P[0], P[1]), ...P, ref(P[L], P[L - 1])], Q = [], ix = [];
    const kn = (a, b) => Math.max(.01, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))), mz = (a, b, ta, tb, t) => { const k = (t - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] };
    for (let i = 0; i < L; i++) {
      const p0 = E[i], p1 = E[i + 1], p2 = E[i + 2], p3 = E[i + 3], t0 = 0, t1 = kn(p0, p1), t2 = t1 + kn(p1, p2), t3 = t2 + kn(p2, p3), n = Math.max(3, Math.min(16, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / paso)));
      ix.push(Q.length);
      for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, a1 = mz(p0, p1, t0, t1, t), a2 = mz(p1, p2, t1, t2, t), a3 = mz(p2, p3, t2, t3, t); Q.push(mz(mz(a1, a2, t0, t2, t), mz(a2, a3, t1, t3, t), t1, t2, t)) }
    }
    ix.push(Q.length); Q.push(P[L].slice()); return { Q, ix };
  }
  const suave = p => { let d = "M" + f1(p[0][0]) + " " + f1(p[0][1]); for (let i = 1; i < p.length - 1; i++) d += "Q" + f1(p[i][0]) + " " + f1(p[i][1]) + " " + f1((p[i][0] + p[i + 1][0]) / 2) + " " + f1((p[i][1] + p[i + 1][1]) / 2); const z = p[p.length - 1]; return d + "L" + f1(z[0]) + " " + f1(z[1]) };

  /* Dibuja un brazo. capas = [{X: trazos, a: desde, b: hasta}]; g(k) = grosor a lo largo (k de 0 a 1); l = lado de las ventosas;
     libre = [x, y, radio] de los lugares donde no van ventosas */
  function brazoEn(Q, g, l, capas, libre) {
    const N = Q.length - 1, L = [0]; for (let i = 1; i <= N; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const T = L[N], W = L.map(x => g(x / T) / 2), nor = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(N, i + 1)], x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1; return [-y / h, x / h] });
    const lado = (k, a, b) => { const r = []; for (let i = a; i <= b; i++) r.push([Q[i][0] + nor[i][0] * W[i] * k, Q[i][1] + nor[i][1] * W[i] * k]); if (a) r[0] = [(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2]; return r }, tapa = (k1, k2, a, b) => suave(lado(k1, a, b).concat(lado(k2, a, b).reverse())) + "Z";
    capas.forEach(({ X, a, b }) => {
      X.cuerpo.setAttribute("d", tapa(1, -1, a, b)); X.brillo.setAttribute("d", tapa(-l, -l * .68, a, b)); X.sombra.setAttribute("d", tapa(l * .24, -l * .2, a, b)); X.panza.setAttribute("d", tapa(l, l * .16, a, b)); X.borde.setAttribute("d", suave(lado(1, a, b).concat(lado(-1, a, b).reverse())));
      let v = "", s = L[0] + W[0] * .6; const ini = L[a], fin = Math.min(L[b], T * .965);
      for (let i = 1; i <= N && s < fin; i++) while (L[i] >= s && s < fin) {
        /* ventosas ovaladas, acostadas a lo largo del brazo, como en el logotipo */
        const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), w = W[i - 1] + (W[i] - W[i - 1]) * k, r = w * .34, q = w * .25;
        if (s >= ini - r && q > 1.1) { const u = nor[i][1], z = -nor[i][0], x = Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * k + nor[i][0] * w * .58 * l, y = Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * k + nor[i][1] * w * .58 * l, e = `a${f1(r)} ${f1(q)} ${Math.round(Math.atan2(z, u) / R)} 1 0 `; if (!libre || !libre.some(c => Math.hypot(x - c[0], y - c[1]) < c[2] + r)) v += `M${f1(x - u * r)} ${f1(y - z * r)}${e}${f1(2 * u * r)} ${f1(2 * z * r)}${e}${f1(-2 * u * r)} ${f1(-2 * z * r)}` }
        s += Math.max(5.5, w * 1.22);
      }
      X.vent.setAttribute("d", v);
    });
    return { L, W, nor };
  }
  const trazo = (g, c) => { const e = document.createElementNS(NS, "path"); e.setAttribute("class", c); g.appendChild(e); return e };
  const capa = padre => { const g = document.createElementNS(NS, "g"); padre.appendChild(g); return { g, cuerpo: trazo(g, "bz-c"), brillo: trazo(g, "bz-l"), sombra: trazo(g, "bz-s"), panza: trazo(g, "bz-p"), vent: trazo(g, "bz-v"), borde: trazo(g, "bz-b") } };
  const punta = (g0, min) => k => g0 * (Math.pow(1 - k, .72) * (1 - min) + min) * (k > .93 ? Math.sqrt(Math.max(0, (1 - k) / .07)) * .75 + .25 : 1);

  /* puntos con los que el brazo agarra el plato, relativos a su centro */
  function agarre(d) {
    if (d.riz) { const r = d.riz[2], a = d.riz[3], v = d.riz[4], P = []; for (let k = 0; k < 7; k++) { const t = (a + v * k * 58) * R, q = r * (1 - k * .115); P.push([q * Math.cos(t), q * Math.sin(t)]) } return P }
    const p = d.p, h = p.a * RAZON[p.id];
    if (p.copa) { const s = p.v, sx = (TALLO[p.id][0] - .5) * p.a, sy = (TALLO[p.id][1] - .5) * h, k = p.a / 176; return [[-72, 78], [-32, 28], [30, 10], [60, -10], [34, -34], [-20, -30], [-62, -34], [-78, -62], [-58, -78], [-44, -62]].map(q => [sx + q[0] * k * s, sy + q[1] * k]) }
    const rx = p.a / 2, ry = h / 2, e = (g, m) => [rx * m * Math.cos(g * R), ry * m * Math.sin(g * R)], v = p.v, o = p.sal;
    return [e(p.en, 1.16), e(p.en, .5), e(o - v * 6, .66), e(o, 1.1), e(o + v * 13, 1.27), e(o + v * 29, 1.23), e(o + v * 40, 1.01), e(o + v * 39, .79), e(o + v * 25, .7), e(o + v * 16, .81)];
  }
  const FRENTE = 3; /* desde este punto del agarre, el brazo pasa por delante del plato */

  function crea(raiz) {
    const quieto = matchMedia("(prefers-reduced-motion:reduce)"), atras = raiz.querySelector(".br-atras"), frente = raiz.querySelector(".br-frente"), pulpo = raiz.querySelector(".pulpo"), pupila = raiz.querySelector("#pupila"), lienzo = raiz.querySelector(".lienzo"), rot = raiz.querySelector(".rotulo"), platos = {};
    raiz.querySelectorAll("[data-plato]").forEach(e => platos[e.dataset.plato] = e);
    let E = null, B = [], nom = "", visible = true, ti = 0, activo = -1, meta = null, ojo = [0, 0], cada = 23;

    function arma() {
      const w = raiz.clientWidth, mide = m => matchMedia(`(min-width:${m}px)`).matches, n = mide(1024) ? "escritorio" : mide(620) ? "tableta" : "movil"; E = ESCENAS[n]; raiz.dataset.escena = n;
      const esc = n == "escritorio" ? Math.min(1.3, w / E.w, raiz.clientHeight / E.h) : w / E.w; raiz.style.setProperty("--esc", f1(esc * 1000) / 1000);
      /* en pantallas muy anchas los platos de las orillas se abren para llenar el ancho */
      const abre = n == "escritorio" ? Math.min(330, Math.max(0, (w / esc - E.w) / 2)) : 0, corre = x => abre * Math.sign(x - E.w / 2) * Math.min(1, Math.max(0, (Math.abs(x - E.w / 2) - 90) / 420));
      if (n != nom) {
        nom = n; atras.textContent = frente.textContent = ""; Object.values(platos).forEach(e => e.hidden = true); activo = -1;
        B = E.brazos.map((d, i) => { const el = d.p && platos[d.p.id]; if (el) { el.hidden = false; el.style.width = d.p.a + "px"; el.style.zIndex = d.atras ? 1 : 2 } return { d, el, A: capa(atras), F: capa(frente), ag: agarre(d), f: i * 1.7 + .6, alza: 0 } });
        [atras, frente].forEach(s => s.setAttribute("viewBox", `0 0 ${E.w} ${E.h}`)); lienzo.style.width = E.w + "px"; lienzo.style.height = E.h + "px";
        if (pulpo) { pulpo.style.left = E.pulpo[0] + "px"; pulpo.style.top = E.pulpo[1] + "px"; pulpo.style.width = E.pulpo[2] + "px" }
      }
      B.forEach(o => { const c = o.d.p || { x: o.d.riz[0], y: o.d.riz[1] }, dx = corre(c.x); o.x = c.x + dx; o.y = c.y; o.base = [o.d.b, ...o.d.via].map(q => [q[0] + dx, q[1]]) });
      pinta(ti);
    }

    function mueve(o, t) {
      const d = o.d, m = quieto.matches ? 0 : 1, chico = nom == "movil", am = (chico ? 4.2 : 7.5) * (d.riz ? 1.5 : 1);
      const mx = u => m * am * u * Math.sin(t * .8 + o.f - u * 1.5), my = u => m * am * 1.1 * u * Math.sin(t * 1.05 + o.f * 1.9 - u * 1.2) - o.alza * u * (chico ? 7 : 13);
      const px = o.x + mx(1), py = o.y + my(1), gi = m * (d.riz ? 7 : 1.8) * Math.sin(t * .7 + o.f * 1.3), c = Math.cos(gi * R), s = Math.sin(gi * R), nv = o.base.length;
      const C = o.base.map((q, i) => { const u = i / nv; return [q[0] + mx(u), q[1] + my(u)] }).concat(o.ag.map(q => [px + q[0] * c - q[1] * s, py + q[0] * s + q[1] * c]));
      const { Q, ix } = curva(C, chico ? 11 : 15), capas = [{ X: o.A, a: 0, b: Q.length - 1 }];
      if (d.p) capas.push({ X: o.F, a: ix[nv + FRENTE], b: Q.length - 1 });
      brazoEn(Q, punta(d.g, d.riz ? .2 : .15), d.l, capas);
      if (o.el) o.el.style.transform = `translate(${f1(px)}px,${f1(py)}px) translate(-50%,-50%) rotate(${f1(d.p.r + gi)}deg)`;
      return [px, py];
    }

    function pinta(t) {
      B.forEach((o, i) => { o.alza += ((i == activo ? 1 : 0) - o.alza) * (quieto.matches ? 1 : .09); const c = mueve(o, t); if (i == activo) { meta = c; if (rot && o.el) { const p = o.d.p, h = p.a * RAZON[p.id]; rot.style.transform = `translate(${f1(c[0])}px,${f1(c[1] + h * (p.copa ? .5 : .36))}px)` } } });
      if (pupila && E) { const m = activo >= 0 ? meta : null, dx = m ? m[0] - E.pulpo[0] : 0, dy = m ? m[1] - E.pulpo[1] : 0, h = Math.hypot(dx, dy) || 1, k = quieto.matches ? 1 : .1; /* en el logotipo mira hacia abajo a la derecha: hacia allá le queda menos blanco para moverse */ ojo[0] += (dx / h * (dx > 0 ? 4 : 9) - ojo[0]) * k; ojo[1] += (dy / h * (dy > 0 ? 4 : 8) - ojo[1]) * k; pupila.setAttribute("transform", `translate(${f1(ojo[0])} ${f1(ojo[1])})`) }
    }
    /* un vaivén lento no necesita 60 cuadros por segundo; en celulares lentos baja solo el ritmo */
    let ult = 0, raf = 0, lento = 0;
    function ciclo(ms) {
      raf = 0; if (!visible || document.hidden) return;
      if (ms - ult >= cada) { ti += Math.min(.06, (ms - ult) / 1000); ult = ms; const a = performance.now(); pinta(ti); const c = performance.now() - a; lento += ((c > 9 ? 1 : 0) - lento) * .05; if (lento > .6 && cada < 45) { cada = 48; lento = 0 } }
      raf = requestAnimationFrame(ciclo);
    }
    const anda = () => { if (!raf && visible && !document.hidden && !quieto.matches) { ult = performance.now(); raf = requestAnimationFrame(ciclo) } };

    /* el pulpito va ofreciendo los platillos, uno por uno */
    let orden = [], fijo = false;
    let trt = 0;
    const muestra = i => {
      if (i == activo) return; activo = i; const o = B[i]; B.forEach((x, k) => x.el && x.el.classList.toggle("on", k == i));
      if (rot) { rot.classList.remove("on"); clearTimeout(trt); trt = setTimeout(() => { const b = o && o.el && o.el.querySelector("b"); if (!b || activo != i) return; rot.firstElementChild.innerHTML = b.innerHTML; pinta(ti); rot.classList.add("on") }, quieto.matches ? 0 : 200) }
      if (quieto.matches) pinta(ti);
    };
    function sigue() { if (fijo || document.hidden || !visible) return; if (!orden.length) orden = B.map((o, i) => i).filter(i => B[i].el).sort((a, b) => (a * 5 + 2) % 7 - (b * 5 + 2) % 7); const i = orden.shift(); if (B[i] && B[i].el) muestra(i) }
    Object.values(platos).forEach(e => {
      const yo = () => B.findIndex(o => o.el == e);
      e.addEventListener("pointerenter", ev => { if (ev.pointerType == "mouse") { fijo = true; muestra(yo()) } }); e.addEventListener("pointerleave", () => fijo = false);
      e.addEventListener("focus", () => { if (e.matches(":focus-visible")) { fijo = true; muestra(yo()) } }); e.addEventListener("blur", () => fijo = false);
    });

    arma(); let rt = 0; addEventListener("resize", () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(arma) });
    if ("IntersectionObserver" in window) new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; anda() }).observe(raiz);
    document.addEventListener("visibilitychange", anda); if (quieto.addEventListener) quieto.addEventListener("change", () => { pinta(ti); anda() });
    raiz.classList.add("lista"); anda();
    if (!quieto.matches) { setTimeout(sigue, 1300); setInterval(sigue, 3300) }
  }

  /* Un tentáculo quieto que pasa por los puntos que se le den (lo usan los pasos para pedir). */
  function linea(svg, P, op) { svg.textContent = ""; const { Q } = curva(P, 14); return brazoEn(Q, op.g, op.l || 1, [{ X: capa(svg), a: 0, b: Q.length - 1 }], op.libre) }

  window.Brazos = { crea, linea, punta };
})();
