/* Página principal: abierto/cerrado, menú en vivo, lotería, pasos y mapa. */
(function () {
  "use strict";
  const C = window.Carta, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion:reduce)"), ABRE = 10 * 60, CIERRA = 19 * 60;
  let mn = null;

  /* portada */
  const escena = $("#escena"); if (escena && window.Brazos) Brazos.crea(escena);
  const tope = $("#tope"), fija = () => tope.classList.toggle("fijo", scrollY > 24); addEventListener("scroll", fija, { passive: true }); fija();

  /* abierto o cerrado, con la hora de la Ciudad de México */
  function estado() { const n = C.ahora(), si = n >= ABRE && n < CIERRA, t = si ? (CIERRA - n <= 60 ? "Abierto, cerramos a las 7" : "Abierto ahora") : n < ABRE ? "Abrimos hoy a las 10" : "Cerrado, abrimos mañana a las 10"; $$("[data-estado]").forEach(e => { e.hidden = false; e.classList.toggle("si", si); e.textContent = e.dataset.estado == "corto" ? (si ? "Abierto" : "Cerrado") : t }) }
  estado(); setInterval(estado, 60e3);

  /* ---------- lotería ---------- */
  const tabla = $("#tabla"), mesa = $("#mesa"), mesaT = $("#mesa-t"), OP = { "Consomé": "50% 66%", "Mojarra": "50% 50%", "Ostiones": "50% 74%", "Cóctel de camarón": "50% 45%", "Vuelve a la vida": "40% 62%", "Tostada": "50% 60%", "Sincronizadas": "50% 64%", "Especial de mariscos": "50% 62%", "Camarones": "50% 58%", "Camarones empanizados": "50% 62%" };
  if (tabla) { if (!quieto.matches && "IntersectionObserver" in window) { const o = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) { tabla.classList.add("ya"); o.disconnect(); setTimeout(() => tabla.classList.remove("reparte", "ya"), 1700) } }, { rootMargin: "0px 0px -18% 0px" }); o.observe(tabla) } else tabla.classList.remove("reparte") }

  function saca(n) {
    const l = C.cartaDe(n), x = l && mn && mn.it.find(y => y.n == l.n); if (!x) return false;
    const i = C.info(l.n), p = C.precioDe(mn, l), vs = x.v.filter(v => v.p > 0), mas = vs.length > 5;
    mesaT.innerHTML = `<div class="mesa-f"><img src="fotos/${l.f || i.f}-mesa-1200.webp" alt="Foto de ${C.esc((l.k || (l.es ? i.t + " " + C.ESTILOS[l.es] : l.solo ? C.nomV(l.n, l.va) : i.t)).toLowerCase())}" style="--op:${OP[n] || "50% 58%"}"><b class="lc-p">${p.a ? "Agotado" : C.pesos(p.p)}</b></div>
<div class="mesa-d"><h3 class="got" id="mesa-n">${C.esc(l.t)}</h3><p class="verso">${C.esc(l.v)}</p>
<ul>${vs.slice(0, mas ? 4 : 5).map(v => `<li class="fila"><span>${C.esc(l.es && !v.l ? i.t + " " + C.minus(C.ESTILOS[l.es]) : C.nomV(l.n, v.l) || i.t)}</span><i class="pts" aria-hidden="true"></i>${v.a ? '<i class="ago">Agotado</i>' : `<b>${C.pesos(v.p)}</b>`}</li>`).join("")}${mas ? `<li class="fila"><span>Y ${vs.length - 4} opciones más</span></li>` : ""}</ul>
<div class="bts">${p.a ? "" : `<a class="bt" href="pedir/#${C.ligaDe(l)}">Pedir</a>`}<button type="button" class="bt bt-claro" data-otra>Otra carta</button></div></div>
<button type="button" class="mesa-x" data-cierra aria-label="Cerrar"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    mesaT.style.animation = "none"; void mesaT.offsetWidth; mesaT.style.animation = "";
    if (!mesa.open) mesa.showModal(); ult = n; return true;
  }
  let ult = "", girando = 0;
  const azar = () => { const L = C.LOTERIA.filter(l => C.clave(l) != ult && !((C.precioDe(mn, l) || { a: 1 }).a)); return L[Math.floor(Math.random() * L.length)] };
  function suerte() {
    if (girando || !mn) return; const fin = azar(); if (!fin) return;
    const cs = $$("[data-carta]", tabla), li = n => cs.find(a => a.dataset.carta == n);
    if (quieto.matches || !cs.length) return saca(C.clave(fin));
    /* las cartas se barajan sobre «La Suerte», que es donde el cliente está mirando */
    const sobre = document.createElement("span"), pasos = 10, antes = () => $$(".gira", tabla).forEach(e => e.classList.remove("gira")); let k = 0;
    girando = 1; $("#suerte .lc-m").appendChild(sobre);
    (function sig() {
      antes(); const c = k >= pasos ? li(C.clave(fin)) : cs[(k * 3 + 1) % cs.length];
      if (c) { c.parentNode.classList.add("gira"); const m = $(".lc-m", c); sobre.className = m.className.replace("lc-m", "baraja"); sobre.textContent = ""; sobre.appendChild($(".lc-f", m).cloneNode(true)) }
      if (k++ >= pasos) return setTimeout(() => { antes(); sobre.parentNode.removeChild(sobre); girando = 0; saca(C.clave(fin)) }, 460);
      setTimeout(sig, 64 + k * k * 1.9);
    })();
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-carta]"); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && saca(a.dataset.carta)) return e.preventDefault();
    if (e.target.closest("#suerte")) return suerte();
    if (e.target.closest("[data-otra]")) { const o = azar(); return o && saca(C.clave(o)) }
    if (e.target.closest("[data-cierra]") || e.target == mesa || (mesa.open && e.target.classList.contains("mesa-c"))) mesa.close();
  });

  /* ---------- la carta: marca en qué parte vas ---------- */
  const filtro = $("#filtro");
  function marcas() {
    if (!filtro || !("IntersectionObserver" in window)) return; const cats = $$(".cat"), ligas = $$("a", filtro); let act = "";
    const pon = id => { if (id == act) return; act = id; if (!id) filtro.scrollTo({ left: 0 }); ligas.forEach(a => { const si = a.hash == "#" + id; if (si) { a.setAttribute("aria-current", "true"); const u = filtro, x = a.offsetLeft - (u.clientWidth - a.offsetWidth) / 2; u.scrollTo({ left: x, behavior: quieto.matches ? "auto" : "smooth" }) } else a.removeAttribute("aria-current") }) };
    const ve = () => { const y = 220; let c = ""; for (const s of cats) if (s.getBoundingClientRect().top <= y) c = s.id; pon(c) };
    addEventListener("scroll", () => { cancelAnimationFrame(ve.r); ve.r = requestAnimationFrame(ve) }, { passive: true }); ve();
  }
  marcas();

  /* menú en vivo: si algo cambió en el punto de venta, se vuelve a dibujar */
  const caja = $("#carta-l"), pone = (d, forzar) => {
    const at = String(d.at || ""), nuevo = forzar || (caja && caja.dataset.at != at); mn = d; if (!nuevo) return;
    if (caja) { caja.dataset.at = at; caja.innerHTML = C.html(d); marcas() }
    if (tabla) { $$("[data-carta]", tabla).forEach(a => a.closest(".lc").remove()); const t = document.createElement("template"); t.innerHTML = C.loteria(d); tabla.insertBefore(t.content, tabla.lastElementChild) }
    $$("[data-plato] b i").forEach(i => { const l = C.cartaDe(i.dataset.n), p = l && C.precioDe(d, l); if (p) i.textContent = p.a ? "agotado" : C.pesos(p.p) });
  };
  C.trae().then(r => pone(r.d)).catch(() => fetch("datos/menu.json").then(r => r.json()).then(d => { mn = d }).catch(() => { }));

  /* ---------- el tentáculo que lleva de un paso al otro ---------- */
  const camino = $("#camino");
  function dibuja() {
    if (!camino || !window.Brazos) return; const svg = $("svg", camino), r = camino.getBoundingClientRect(), v = $$(".vent", camino).map(e => { const b = e.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, b.width] });
    if (v.length < 3 || !r.width) return; svg.setAttribute("viewBox", `0 0 ${Math.round(r.width)} ${Math.round(r.height)}`);
    const fila = Math.abs(v[0][1] - v[2][1]) < 40, g = v[0][2] * (fila ? 1.12 : 1.08), izq = -r.left - 130; /* entra desde fuera de la pantalla */
    /* la punta se enrosca: del ángulo a, dando s grados, con el radio cerrándose de q a q × f */
    const rizo = (x, y, q, a, s, f, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = (a + s * t) * Math.PI / 180, z = q * (1 - (1 - f) * t); return [x + z * Math.cos(w), y + z * Math.sin(w)] });
    let P, desde;
    if (fila) { const d = v[1][0] - v[0][0], h = 26, [x, y] = v[2]; desde = .7; P = [[Math.min(izq, v[0][0] - d * .8), v[0][1] + 190], [v[0][0] - d * .36, v[0][1] + 46], [v[0][0], v[0][1]], [v[0][0] + d * .5, v[0][1] + h], [v[1][0], v[1][1]], [v[1][0] + d * .5, v[1][1] - h], [x, y], [x + d * .24, y + 27], ...rizo(x + d * .24 + 84, y - 46, 66, 78, -400, .26, 9)] }
    else { const a = v[1][1] - v[0][1], b = v[2][1] - v[1][1], [x, y] = v[2]; desde = .66; P = [[izq, v[0][1] - 20], [v[0][0] - 52, v[0][1] - 34], [v[0][0], v[0][1]], [v[0][0] + 7, v[0][1] + a * .5], [v[1][0], v[1][1]], [v[1][0] - 8, v[1][1] + b * .5], [x, y], ...rizo(x - 33, y + 62, 38, -4, 318, .4, 7)] }
    Brazos.linea(svg, P, { g: k => g * (k < desde ? 1 - k * .22 : Brazos.punta(1, .11)((k - desde) / (1 - desde)) * (1 - desde * .22)), l: 1, libre: v.map(q => [q[0], q[1], q[2] * .54]) });
  }
  dibuja(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibuja); addEventListener("resize", () => { cancelAnimationFrame(dibuja.r); dibuja.r = requestAnimationFrame(dibuja) });

  /* el mapa de Google se carga hasta que hace falta */
  const mapa = $("#mapa");
  if (mapa) { const pon = () => { const f = document.createElement("iframe"); f.title = "Mapa: Av. Santa Úrsula esquina con Santo Tomás"; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade"; f.src = "https://maps.google.com/maps?q=Avenida%20Santa%20%C3%9Arsula%20%26%20Santo%20Tom%C3%A1s%2C%20Pedregal%20de%20Santa%20%C3%9Arsula%2C%20Coyoac%C3%A1n%2C%20CDMX&z=17&output=embed"; mapa.appendChild(f) }; if ("IntersectionObserver" in window) { const o = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) { o.disconnect(); pon() } }, { rootMargin: "500px" }); o.observe(mapa) } else pon() }
})();
