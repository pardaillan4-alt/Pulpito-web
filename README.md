# El Pulpito Pirata · Página web

Página para clientes de la marisquería El Pulpito Pirata (Santa Úrsula, Coyoacán, CDMX).

- **https://marisqueriaelpulpitopirata.com/**: portada, lotería de platillos, carta completa, cómo pedir y ubicación.
- **https://marisqueriaelpulpitopirata.com/pedir/**: pedidos en línea para recoger.

Se publica sola con GitHub Pages desde la rama `main`. No hay que instalar ni compilar nada.

## Precios y agotados: no se tocan aquí

Las dos páginas leen el menú que publica el punto de venta. Si cambias un precio, agregas un platillo o marcas algo
como agotado en el punto de venta, la página lo muestra sola en unos minutos. El horario de los pedidos en línea también
sale de ahí. `datos/menu.json` es solo una copia de respaldo, por si no hay conexión.

Lo que sí está escrito a mano:

- El horario del local (10 a 7): en `index.html`, en `pedir/index.html` y en `js/inicio.js`.
- Cerveza y vino, que solo se sirven en el local: lista `LOCAL`, en `js/carta.js`.

Los pedidos llegan al punto de venta igual que siempre: mismos campos, mismos nombres y mismas cuentas.

## Dónde está cada cosa

| Archivo | Qué es |
| --- | --- |
| `index.html`, `css/inicio.css`, `js/inicio.js` | Página principal |
| `pedir/index.html`, `css/pedir.css`, `js/pedir.js` | Pedidos en línea |
| `js/carta.js` | Nombre bonito, descripción y foto de cada platillo; versos de la lotería |
| `js/brazos.js` | Los tentáculos de la portada |
| `css/base.css` | Colores, letras y botones que comparten las dos páginas |
| `fotos/` | Fotos de los platillos, recortadas y en varios tamaños |
| `img/` | Dibujos del pulpito, imagen para compartir e ícono |
| `herramientas/` | Programas para preparar fotos y actualizar la copia fija de la carta |
| `CNAME` | Conecta el dominio. **No borrar ni cambiar.** |

## Agregar la foto de un platillo

1. Quitarle el fondo a la foto y guardarla como PNG.
2. `python3 herramientas/foto.py paella --recorte paella.png --foto paella-original.jpg`
3. En `js/carta.js`: agregar la línea que escribe el programa en `FOTOS` y poner `f: "paella"` en ese platillo.
   Con eso aparece en la página de pedidos. Para que también salga en la lotería, agregar su carta en `LOTERIA`.
4. `node herramientas/carta.mjs` para actualizar la copia fija de la carta en `index.html`.

## Probar en la computadora

`python3 -m http.server 8000` y abrir `http://localhost:8000`. Ojo: un pedido enviado desde ahí **sí llega** al
punto de venta.
