/* ============================================================
   config.js — LA FICHA DEL JUEGO: EL PARCHÍS
   ------------------------------------------------------------
   Aquí va la identidad y las REGLAS como configuración
   (números y opciones, sin textos). logica.js y juego.js
   leen estos valores en vez de llevarlos escritos por
   dentro, así una regla se cambia en un solo sitio y los
   textos de «Cómo se juega» enseñan el mismo número.

   Los TEXTOS ya no van aquí: viven en src/idiomas/, un
   archivo por idioma (es.js, en.js, fr.js, ro.js, pt.js,
   it.js). El título, el subtítulo y las frases de «Cómo se
   juega» están en es.js, y los demás idiomas se rellenan
   por tandas con las mismas claves; mientras tanto, lo que
   falte sale en español.

   OJO, dos archivos no pueden leer esta configuración porque
   el navegador los lee antes que el juego: manifest.json y
   service-worker.js. El nombre está cambiado también ahí.
   ============================================================ */

window.CONFIG_JUEGO = {
  // Identificador corto: los ajustes se guardan con este
  // nombre, sin mezclarse con los de tus otros juegos.
  id: 'parchis',

  // Las reglas del juego, como configuración.
  reglas: {
    // Ajustes que son reglas: se bloquean mientras hay
    // partida en curso (ajustes.js lee esta lista). El
    // idioma, el tema, el sonido, la velocidad y la ayuda
    // para daltonismo NO son reglas: se pueden cambiar en
    // cualquier momento, también en partida. El parchís no
    // tiene de momento ninguna regla ajustable en Ajustes.
    clavesBloqueadas: [],

    // El parchís clásico español, tal como se juega hoy.
    // Estos valores los lee logica.js (con los mismos de
    // reserva si esta ficha no estuviera).
    parchis: {
      casillas: 68,          // recorrido común
      fichasPorColor: 4,
      salirCon: 5,           // dado exacto para salir de casa
      repetirCon: 6,         // dado que da otra tirada
      premioCaptura: 20,     // contar al comer
      premioMeta: 10,        // contar al llegar a meta
      seisesSeguidos: 3,     // tres seises: castigo
      // Con un 6, abrir tu barrera si se puede es obligatorio.
      obligacionAbrirBarrera: true,

      // Decisiones de Petru que siguen abiertas, tal como
      // se juega hoy. No son opciones de Ajustes y cambiar
      // estos valores no cambia el juego: quedan apuntadas
      // para que conste cómo se juega hasta que él decida.
      obligacionSalir: false,    // no: eliges ficha libremente
      obligacionCapturar: false, // no: eliges ficha libremente
      barrerasEnPasillo: false   // no: en el pasillo no hay barreras
    }
  }
};
