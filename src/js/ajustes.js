/* ============================================================
   ajustes.js — LOS AJUSTES GUARDADOS
   ------------------------------------------------------------
   Guarda las preferencias del jugador en el propio teléfono
   (localStorage), para que al cerrar y volver sigan ahí.

   La regla de oro aprendida con el dominó: el estado vive en
   UN SOLO SITIO. Aquí, ese sitio es este archivo. La pantalla
   no guarda su propia copia: lee y escribe siempre pasando
   por Ajustes. Así no pasa lo de «la pantalla busca el dato
   donde no está» que dejó a la máquina sin jugar en Brave.

   Otra regla de tus juegos: los ajustes de REGLAS (los que
   cambian la partida) se bloquean mientras hay partida en
   curso. El idioma, el sonido, el tema, la velocidad y la
   ayuda para daltonismo se pueden cambiar en cualquier
   momento, también en partida: no son reglas.
   ============================================================ */

(function () {
  'use strict';

  // Valores de fábrica: los que se usan la primera vez.
  // El idioma es la excepción: la primera vez, sin nada
  // guardado, se detecta el idioma del teléfono (ver cargar).
  var POR_DEFECTO = {
    idioma: 'es',         // 'es' | 'en' | 'fr' | 'ro' | 'pt' | 'it'
    tema: 'clasico',      // 'clasico'|'oscuro'|'claro'|'tablero'|'madera'
    velocidad: 'normal',  // 'lenta' | 'normal' | 'rapida' (animación)
    sonido: true,         // sonidos sí / no
    daltonismo: false,    // ayuda para daltonismo: símbolos además de color
    volumen: 0.7          // de 0 a 1
    // El parchís de esta fase no tiene dificultad que elegir:
    // la máquina juega sencilla siempre. Si un día se añade
    // una regla propia (p. ej. premios de 20 sí/no), va aquí
    // y su nombre entra en clavesBloqueadas de config.js.
  };

  // Ajustes que son reglas del juego: bloqueados en partida.
  // La lista la define config.js (reglas.clavesBloqueadas);
  // en el parchís, de momento, ninguna regla ajustable.
  var reglasConfig = window.CONFIG_JUEGO && window.CONFIG_JUEGO.reglas;
  var REGLAS = (reglasConfig &&
    Array.isArray(reglasConfig.clavesBloqueadas))
    ? reglasConfig.clavesBloqueadas.slice()
    : [];

  // Valores válidos de cada ajuste de lista. Si llega algo
  // raro (un dato viejo o corrupto), se ignora y se usa el
  // de fábrica, en vez de romper el juego.
  var VALIDOS = {
    idioma: window.Idiomas
      ? window.Idiomas.CODIGOS.slice()
      : ['es', 'en', 'fr', 'ro', 'pt', 'it'],
    tema: ['clasico', 'oscuro', 'claro', 'tablero', 'madera'],
    velocidad: ['lenta', 'normal', 'rapida']
  };

  var actuales = Object.assign({}, POR_DEFECTO);

  function claveGuardado() {
    // Cada juego guarda con su propio nombre (config.js),
    // para que los ajustes de un juego no pisen los de otro.
    var id = (window.CONFIG_JUEGO && window.CONFIG_JUEGO.id) || 'juego';
    return id + '-ajustes-v1';
  }

  function esValido(clave, valor) {
    if (!(clave in POR_DEFECTO)) return false;
    if (VALIDOS[clave]) return VALIDOS[clave].indexOf(valor) !== -1;
    if (clave === 'sonido' || clave === 'daltonismo') {
      return typeof valor === 'boolean';
    }
    if (clave === 'volumen') {
      return typeof valor === 'number' && valor >= 0 && valor <= 1;
    }
    return true;
  }

  // Lee los ajustes guardados. Se llama una vez al arrancar.
  function cargar() {
    var idiomaGuardado = false;
    try {
      var texto = window.localStorage.getItem(claveGuardado());
      if (texto) {
        var guardados = JSON.parse(texto);
        Object.keys(POR_DEFECTO).forEach(function (clave) {
          if (esValido(clave, guardados[clave])) {
            actuales[clave] = guardados[clave];
            if (clave === 'idioma') idiomaGuardado = true;
          }
        });
      }
    } catch (e) {
      // Si el guardado falla (modo privado, etc.), el juego
      // sigue con los valores de fábrica. Nunca se rompe.
    }
    // Primera vez (o guardado viejo sin idioma): se detecta
    // el idioma del teléfono. En cuanto el jugador elige un
    // idioma en Ajustes, queda guardado y manda lo guardado.
    if (!idiomaGuardado && window.Idiomas) {
      actuales.idioma = window.Idiomas.detectar();
    }
    return obtener();
  }

  function guardar() {
    try {
      window.localStorage.setItem(claveGuardado(), JSON.stringify(actuales));
    } catch (e) { /* sin guardado, pero el juego sigue */ }
  }

  // Copia de los ajustes actuales (copia, para que nadie
  // cambie el original sin pasar por cambiar()).
  function obtener() {
    return Object.assign({}, actuales);
  }

  // Cambia un ajuste. Devuelve { ok: true } o
  // { ok: false, motivo: '...' } si no se puede:
  //  - valor no válido, o
  //  - es una regla y hay partida en curso.
  function cambiar(clave, valor, partidaEnCurso) {
    if (!esValido(clave, valor)) {
      return { ok: false, motivo: 'valor-no-valido' };
    }
    if (partidaEnCurso && REGLAS.indexOf(clave) !== -1) {
      return { ok: false, motivo: 'regla-bloqueada-en-partida' };
    }
    actuales[clave] = valor;
    guardar();
    return { ok: true };
  }

  window.Ajustes = {
    cargar: cargar,
    obtener: obtener,
    cambiar: cambiar,
    REGLAS: REGLAS.slice(),
    POR_DEFECTO: Object.assign({}, POR_DEFECTO)
  };
})();
