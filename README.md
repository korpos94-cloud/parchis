# El parchís — reglas completas, pulido, accesibilidad, idiomas y guardado (tandas 12, 13 y 14)

Parchís clásico español en local, construido sobre la base común
de la tanda 6. La primera parte dejó el tablero y la partida
entera jugable; la segunda (tanda 13) completó las reglas finas:
premios, barreras, tres seises y el 1 contra 1 local. Esta copia
es la de la tanda 14: pulido visual y de manejo y diseño del
online a futuro (en `../DISENO-ONLINE.md`, sin montar nada). Las
reglas no han cambiado: salir con un 5, repetir con un 6,
capturas con premio de 20, meta con premio de 10, barreras,
seguros y tres seises, tal como quedaron en la tanda 13.
**No está subido a GitHub ni publicado en ningún sitio**:
está listo para subir en cuanto exista su repositorio
(nombre sugerido: `parchis`) y se active GitHub Pages.

## Qué trae

- **Tablero clásico legible en el teléfono**: rejilla de 19 × 19
  con las cuatro casas de colores en las esquinas, el recorrido
  común de **68 casillas numeradas**, los seguros con ★, las
  salidas de cada color, los **pasillos de meta** de 7 casillas
  y la meta en el centro con los cuatro colores.
- **Cuatro colores, 4 fichas cada uno** (amarillo, azul, rojo y
  verde). Contra la máquina tú eres el amarillo y ella lleva los
  otros tres colores con una máquina sencilla; en local, cada
  color lo mueve una persona por turnos en el mismo teléfono; y
  **1 contra 1 local** amarillo contra rojo (los opuestos), con
  azul y verde apagados sin jugar.
- **Reglas completas**: salir de casa solo con un 5 (salvo salida
  bloqueada por una barrera), mover una ficha por tirada
  tocándola, con un 6 se tira otra vez, **comer cuenta un premio
  de 20** con la ficha que quieras de las que están fuera (y el
  premio puede comer y encadenar otro), **seguros** donde nadie
  come, **barreras** de dos fichas del mismo color que bloquean
  el paso a todos (con un 6 es obligatorio abrir la tuya si se
  puede; en el pasillo no hay barreras), **tres seises seguidos**
  mandan tu ficha más adelantada a casa y pierdes el turno,
  pasillo de meta al completar la vuelta, llegada a meta con
  número exacto contando un **premio de 10** con otra ficha, y
  victoria al meter las 4 fichas.
- **Máquina sencilla con criterio básico**: come, llega a meta,
  sale de casa, forma barreras, entra en el pasillo, busca seguro,
  sale de peligro y avanza su ficha más adelantada; cuenta los
  premios con el mismo criterio.
- Todo el patrón de tus juegos: menú de inicio, ajustes guardados
  (tema, velocidad de las fichas, sonido, volumen), «Cómo se
  juega», sonidos sin archivos, temas (clásico, oscuro, claro,
  «Tablero de cartón» y «Mesa de madera»), manifest y service
  worker para jugar sin conexión, iconos SVG propios, online
  bloqueado «Próximamente» y diseño que encaja en vertical y en
  horizontal sin cortes, con el tablero grande como protagonista
  y las tarjetas de jugador compactas sin nombres cortados. Las
  fichas avanzan en sentido contrario a las agujas del reloj,
  como en el parchís español (amarillo arriba a la derecha,
  azul arriba a la izquierda, rojo abajo a la izquierda y verde
  abajo a la derecha). El dado también se puede tocar para
  tirar, y se enciende con anillo dorado cuando te toca.
- **Guardado de partida (2026-12-29)**: la partida se guarda
  sola en el teléfono (`localStorage`, `src/js/guardado.js`,
  mismo patrón que el dominó) después de cada jugada y también
  justo al tirar el dado, antes de mover. Guarda las 16 fichas,
  el turno, el modo (máquina con tres colores, local a 4 o
  1 contra 1 amarillo contra rojo), la dificultad de la máquina
  sencilla, las reglas con las que empezó la partida, el
  marcador de victorias, quién abrió, los seises seguidos y la
  fase exacta (tirar, dado ya tirado pendiente, elegir ficha,
  premio de 20 o de 10 pendiente a elegir o automático,
  movimiento animándose, tirada sin movimiento o castigo de
  tres seises), así que al cerrar y volver se continúa idéntica
  desde «Continuar partida» del menú, con el mismo dado ya
  tirado sin volver a tirar y las fichas movibles y destinos
  recalculados. Empezar una partida nueva sustituye la guardada,
  al terminar se borra sola, salir al menú no la borra y un
  guardado dañado o incompatible se descarta sin bloquear el
  juego ni ofrecer continuar. Caché la caché de `src/js/version.js`.
- **Idiomas (2026-12-29)**: todos los textos viven en
  `src/idiomas/` (español completo; inglés, francés, rumano,
  portugués e italiano preparados y vacíos, con caída al
  español y sin traducciones inventadas), con selector
  «Idioma» en Ajustes, detección del idioma del teléfono la
  primera vez, guardado y cambiable en mitad de partida sin
  perder el estado ni la elección de ficha. Las reglas viven
  como configuración en `src/js/config.js`
  (`reglas.parchis`: salir con 5, repetir con 6, premios de
  20 y 10, tres seises, obligación de abrir barrera) y
  `logica.js` las lee de ahí; las decisiones abiertas de
  Petru quedan como hoy (sin obligación de salir ni de
  capturar, sin barreras en el pasillo) y apuntadas en la
  configuración. Los archivos de idiomas están en la lista
  sin conexión de la caché (ahora la caché de `src/js/version.js`).
- **Accesibilidad (adelanto del 2026-12-28)**: «Ayuda para
  daltonismo» en Ajustes, guardada y cambiable en mitad de
  partida (botón de Ajustes dentro de la partida, que vuelve a
  ella sin perderla): símbolo por color (amarillo ●, azul ▲,
  rojo ■, verde ◆) en fichas, casas, salidas, pasillos y
  marcador; destino de cada ficha con ◎ (✕ si comería) además
  del anillo; seguros con ★ grande y borde punteado; última
  ficha movida con rombo; turno con ▶ en el marcador. Respeta
  «menos movimiento» del teléfono (el dado no rueda y las
  fichas saltan a su casilla; la pausa de leer respeta la
  velocidad elegida). Lector de pantalla: dado, turno, ficha
  elegible con su destino (y si comería), capturas, premios y
  resultado se anuncian.
- **Pulido de la tanda 14**: al elegir ficha, su casilla de
  destino se marca en el tablero (en rojo si comería a alguien),
  también al contar un premio; la ficha que puedes mover crece un
  poco para acertar con el dedo; la última ficha movida lleva un
  punto blanco; caer en seguro se cuenta en pantalla; y cada
  momento suena distinto (premio, barrera, seguro y tres seises
  tienen sonido propio). La velocidad (lenta/normal/rápida) se
  guarda y vale desde la siguiente tirada.

## Lo que aún no tiene (estado real)

- La máquina es sencilla: mira solo la tirada actual, sin pensar
  en la siguiente, y contra ti lleva tres colores.
- No se puede elegir color ni nombres, ni jugar 2 o 3 personas en
  local (solo 4 o 1 contra 1), ni por parejas.
- La ficha comida vuelve a casa de golpe, sin animación; los
  sonidos son notas fabricadas, sin música de fondo.
- Sin probar en un teléfono de verdad: si los números se leen, si
  las fichas se tocan sin fallar y si los destinos se distinguen
  solo lo puede decir Petru probándolo.
- Icono de iPhone en PNG pendiente, como en el dominó.

## Decisiones que quedan para Petru

- Obligación de salir de casa con el 5 si se puede, y de comer si
  se puede: de momento eliges ficha libremente (salvo abrir
  barrera con un 6, que sí es obligatorio).
- En el pasillo de meta no hay barreras, y el premio de 20 lo
  puede contar también la ficha que ha comido. Si en tu casa se
  juega distinto, se cambia.
- Una máquina más lista que mire más allá de la tirada, si quieres.

## Cómo está hecho, en dos ideas

- **Las reglas están separadas de la pantalla** (`src/js/logica.js`
  no sabe nada de botones). Cada ficha se guarda por su
  **progreso**: -1 en casa, 0–63 en el recorrido común (0 es su
  salida y 63 la entrada a su pasillo), 64–70 en el pasillo y 71
  en la meta. La casilla común se calcula sumando la salida del
  color (amarillo 5, azul 22, rojo 39, verde 56), así que el
  recorrido completo es el mismo para los cuatro colores y se
  verifica entero en las pruebas. Los jugadores activos viajan en
  el estado (`jugadores`), así el 1 contra 1 usa el mismo motor
  saltando los colores que no juegan.
- **La geometría sale de los brazos del tablero**: cada brazo
  aporta 17 casillas (subir por un lado, la punta y bajar por el
  otro) y 17 × 4 = 68. Las casas ocupan las esquinas de 8 × 8 y
  el centro de 3 × 3 es la meta. La pantalla solo pinta donde la
  lógica dice.

## Archivos

- `index.html` — pantallas (menú, ajustes, cómo se juega, partida),
  con marcas `data-i18n` en vez de textos escritos.
- `src/idiomas/` — los textos por idioma (es completo; en, fr,
  ro, pt e it preparados con caída al español) y
  `src/js/idiomas.js` — el motor que los sirve.
- `src/js/config.js` — identidad y reglas como configuración.
- `src/js/logica.js` — reglas puras del parchís, completas.
- `src/js/guardado.js` — guardar y continuar la partida en el
  teléfono, con comprobación de lo guardado antes de fiarse.
- `src/js/juego.js` — tablero, fichas, dado, premios y turnos.
- `src/js/app.js`, `ajustes.js`, `pantallas.js`, `sonidos.js` y
  `src/css/base.css` — la base común de la tanda 6.
- `src/css/juego.css` — el aspecto del tablero y las fichas.
- `manifest.json`, `service-worker.js`, `icons/` — instalar y
  jugar sin conexión. Ojo: el nombre del juego también está en
  manifest y service worker, porque el navegador los lee antes
  que el juego; y cada versión nueva debe subir el número de
  caché (ahora la caché de `src/js/version.js`).

## Probarlo en local

Servir la carpeta por http (el service worker no funciona
abriendo el archivo suelto), por ejemplo:

    python3 -m http.server 8000

y abrir `http://localhost:8000/` en el navegador. Las pruebas
automáticas están en `../pruebas.mjs` (`node pruebas.mjs`).

## Versión visible y memoria sin conexión

En la esquina inferior derecha se ve en pequeño la versión
que se está jugando, también con lector de
pantalla («Versión» y su número). El número vive en un único sitio,
`src/js/version.js`: de ahí salen el indicador y el nombre de
la caché sin conexión. Para publicar cualquier arreglo
futuro basta subir ese número; no hay que tocar el indicador
ni la caché a mano.

## Cómo se numeran las versiones

Este juego usa el sistema de versiones de tres números, como los
programas serios. La versión se ve en pequeño en la esquina inferior
derecha de la pantalla y su única fuente es `src/js/version.js`.

- **0.x.y** — antes de la primera publicación pública: el juego se
  está preparando y probando.
- **1.0.0** — la primera publicación pública (en itch.io).
- **1.1.0** — funciones nuevas: sube el número del medio.
- **1.1.1** — correcciones de fallos: sube el último número.
- **2.0.0** — cambios grandes que rompen lo anterior: sube el
  primer número.

El historial de qué lleva cada versión está en
[CHANGELOG.md](CHANGELOG.md). Aparte va un contador interno e
invisible (`CACHE_BUILD` en `version.js`) que solo renueva la
memoria sin conexión en cada subida, para que el teléfono descargue
siempre el juego nuevo entero.

> **Cambio de numeración (29 de diciembre de 2026):** hasta ahora contábamos las subidas de prueba y este juego iba por la «v8» interna. Desde hoy se usa el sistema serio de tres números y esa misma versión se ve como **0.8.0**. Es solo un cambio de nombre de la versión: no cambia cómo se juega.
