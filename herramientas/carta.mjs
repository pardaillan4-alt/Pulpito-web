// Vuelve a escribir en index.html la copia fija de la carta (la que ven los buscadores y quien no tiene internet).
// No hace falta correrlo cuando cambian los precios: la página los lee sola del punto de venta.
// Uso:  node herramientas/carta.mjs          (con la copia guardada en datos/menu.json)
//       node herramientas/carta.mjs --bajar  (baja primero el menú de hoy)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), lee = f => fs.readFileSync(path.join(R, f), "utf8"), SITIO = "https://marisqueriaelpulpitopirata.com/";
await import(path.join(R, "js/carta.js")); const C = globalThis.Carta;
if (process.argv.includes("--bajar")) { const d = C.campos((await C.pide("publico/menu", { headers: { Referer: SITIO } }, 20000)).fields); if (!d.it || !d.it.length) throw new Error("El menú llegó vacío"); fs.writeFileSync(path.join(R, "datos/menu.json"), JSON.stringify(d)); console.log("Menú de hoy guardado:", d.it.length, "platillos") }
const mn = JSON.parse(lee("datos/menu.json"));
let h = lee("index.html"); const pon = (m, t) => { const a = `<!--${m}-->`, b = `<!--/${m}-->`, i = h.indexOf(a), j = h.indexOf(b); if (i < 0 || j < 0) throw new Error("Falta la marca " + m); h = h.slice(0, i + a.length) + t + h.slice(j) };
pon("carta", C.html(mn)); pon("loteria", "\n" + C.loteria(mn) + "\n");
pon("filtro", mn.cat.filter(c => mn.it.some(x => x.c == c)).map(c => `<li><a href="#${C.slug(c)}">${C.esc(c)}</a></li>`).join(""));
h = h.replace(/<div id="carta-l"[^>]*>/, `<div id="carta-l" data-at="${mn.at || ""}">`);
/* platillos que sostiene el pulpito en la portada: [foto, platillo, texto, ¿se ve en el celular?] */
const PL = [["tostada", "Tostada", "Tostada", 1], ["vuelve-a-la-vida", "Vuelve a la vida", "Vuelve a la vida", 1], ["ostiones", "Ostiones", "Ostiones", 1], ["mojarra", "Mojarra", "Mojarra", 1], ["empanada", "Empanada", "Empanada", 1], ["coctel-camaron", "Cóctel de camarón", "Cóctel de camarón", 0], ["sincronizadas", "Sincronizadas", "Sincronizadas", 0], ["quesadillas", "Quesadilla", "Quesadillas", 0]];
const SZ = { tostada: "(min-width:1024px) 272px, 38vw", ostiones: "(min-width:1024px) 290px, 41vw", mojarra: "(min-width:1024px) 428px, 53vw", empanada: "(min-width:1024px) 194px, 34vw", sincronizadas: "326px", quesadillas: "188px" };
pon("platos", "\n" + PL.map(([f, n, t, cel]) => { const p = C.precioDe(mn, C.cartaDe(n)); return `    <a class="plato" data-plato="${f}" href="pedir/#${C.info(n).id}"${cel ? "" : " hidden"}>${C.foto(f, { claro: true, alt: "", lazy: cel ? false : true, sizes: SZ[f] || "(min-width:1024px) 170px, 25vw" })}<b>${C.esc(t)} <i data-n="${C.esc(n)}">${C.pesos(p.p)}</i></b></a>` }).join("\n") + "\n");
fs.writeFileSync(path.join(R, "index.html"), h); console.log("index.html listo:", h.length, "letras");
