/* ============================================================
   sonidos.js — SONIDOS SIN ARCHIVOS
   ------------------------------------------------------------
   Los sonidos se fabrican al momento con el altavoz del
   navegador (WebAudio): no hay archivos de audio que cargar,
   así el juego pesa poco y funciona sin conexión.

   Los navegadores no dejan sonar nada hasta que el jugador
   toca algo (para que las webs no hagan ruido solas), por
   eso el «altavoz» se crea en el primer toque, no al cargar.
   ============================================================ */

(function () {
  'use strict';

  var contexto = null; // el «altavoz», creado al primer uso

  function altavoz() {
    if (!contexto) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      contexto = new AudioCtx();
    }
    if (contexto.state === 'suspended') contexto.resume();
    return contexto;
  }

  // Una nota: frecuencia (tono), cuánto dura y cuándo empieza.
  function nota(frecuencia, duracion, retraso) {
    var ajustes = window.Ajustes ? window.Ajustes.obtener() : { sonido: true, volumen: 0.7 };
    if (!ajustes.sonido || ajustes.volumen <= 0) return;

    var ctx = altavoz();
    if (!ctx) return;

    var inicio = ctx.currentTime + (retraso || 0);
    var oscilador = ctx.createOscillator();
    var volumen = ctx.createGain();

    oscilador.type = 'sine';
    oscilador.frequency.value = frecuencia;

    // Volumen que baja poco a poco: suena suave, sin chasquido.
    volumen.gain.setValueAtTime(ajustes.volumen * 0.25, inicio);
    volumen.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);

    oscilador.connect(volumen);
    volumen.connect(ctx.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + duracion);
  }

  // Los sonidos con nombre que usa el juego. El parchís usa
  // el dado rodando, el paso de la ficha, salir de casa, la
  // captura (grave, te comen), llegar a meta y el fin.
  window.Sonidos = {
    clic:   function () { nota(600, 0.08, 0); },
    acierto: function () { nota(880, 0.12, 0); nota(1320, 0.16, 0.09); },
    error:  function () { nota(200, 0.2, 0); },
    fin:    function () { nota(523, 0.15, 0); nota(659, 0.15, 0.14); nota(784, 0.3, 0.28); },
    dado:   function () { nota(300, 0.05, 0); nota(240, 0.05, 0.12); nota(340, 0.05, 0.24); nota(260, 0.05, 0.38); },
    paso:   function () { nota(520, 0.06, 0); },
    salir:  function () { nota(660, 0.09, 0); nota(880, 0.09, 0.08); nota(1175, 0.14, 0.16); },
    captura: function () { nota(392, 0.14, 0); nota(311, 0.14, 0.13); nota(233, 0.22, 0.26); },
    meta:   function () { nota(784, 0.12, 0); nota(988, 0.12, 0.11); nota(1319, 0.22, 0.22); },
    // Nuevos de la tanda 14: cada momento suena distinto
    // para seguir la partida sin mirar fijamente el tablero.
    premio: function () { nota(1047, 0.1, 0); nota(1319, 0.1, 0.09); nota(1568, 0.18, 0.18); },
    barrera: function () { nota(196, 0.16, 0); nota(147, 0.24, 0.1); },
    seguro: function () { nota(988, 0.1, 0); nota(988, 0.14, 0.13); },
    castigo: function () { nota(466, 0.14, 0); nota(440, 0.14, 0.15); nota(415, 0.3, 0.3); }
  };
})();
