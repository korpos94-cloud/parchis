/* ============================================================
   app.js — EL QUE LO CONECTA TODO
   ------------------------------------------------------------
   Al abrir el juego, este archivo:
     1. carga los ajustes guardados (la primera vez detecta
        el idioma del teléfono) y aplica idioma y tema,
     2. pone todos los textos desde src/idiomas/,
     3. conecta los botones del menú, ajustes y cómo se juega,
     4. arranca y para las partidas hablando con juego.js,
     5. registra el service worker (jugar sin conexión).

   Al cambiar el idioma en Ajustes se repinta todo al
   momento —menú, ajustes, cómo se juega y la partida si
   está en curso, sin perder su estado—, también en mitad
   de una partida.

   La partida se guarda sola tras cada jugada (juego.js y
   guardado.js): si hay una a medias, el menú ofrece
   «Continuar partida»; empezar una nueva la sustituye y
   al terminar se borra sola. Una guardada dañada se
   descarta sin ofrecerla ni bloquear el juego.

   En un juego nuevo normalmente NO hay que tocar este
   archivo. Si añades un ajuste nuevo, se añade su fila en
   index.html y su valor en ajustes.js; aquí solo haría falta
   tocar si el ajuste hace algo especial al cambiar.
   ============================================================ */

(function () {
  'use strict';

  var partidaEnCurso = false;
  // En el parchís una visita es una serie de partidas y cada
  // partida terminada enseña su cartel una sola vez: por
  // eso la clave lleva el número de partida.
  var rondasTerminadas = 0;

  function $(id) { return document.getElementById(id); }
  function t(clave, parametros) { return window.Idiomas.t(clave, parametros); }

  // Los números de las reglas (config.js), para rellenar los
  // huecos de los textos: subtítulo, leyenda y «Cómo se
  // juega» enseñan el mismo número que aplica logica.js.
  function numerosReglas() {
    var reglas = window.CONFIG_JUEGO && window.CONFIG_JUEGO.reglas;
    var parchis = reglas && reglas.parchis;
    return parchis || { salirCon: 5, repetirCon: 6,
                        premioCaptura: 20, premioMeta: 10 };
  }

  // --- Todos los textos, desde el idioma elegido ---
  function pintarTextos() {
    document.title = t('juego.titulo');
    $('metaDescripcion').setAttribute('content',
      t('juego.descripcion', numerosReglas()));
    $('metaTituloApp').setAttribute('content', t('juego.titulo'));
    $('subtituloJuego').textContent =
      t('juego.subtitulo', numerosReglas());
    var leyenda = $('leyendaTexto');
    if (leyenda) leyenda.textContent =
      t('partida.leyenda', numerosReglas());

    // Menú, ajustes, botones, opciones de los desplegables…
    // todo lo que lleva data-i18n en index.html.
    window.Idiomas.aplicar(document);

    // «Cómo se juega»: una frase por línea, del archivo de
    // idioma (comoSeJuega.linea1, linea2…). Se para en la
    // primera que no exista, así cada juego pone las suyas.
    var lista = $('listaComoSeJuega');
    while (lista.firstChild) lista.removeChild(lista.firstChild);
    for (var i = 1; i <= 50; i++) {
      var clave = 'comoSeJuega.linea' + i;
      var frase = t(clave, numerosReglas());
      if (frase === clave) break; // ya no hay más líneas
      var li = document.createElement('li');
      li.textContent = frase;
      lista.appendChild(li);
    }

    // Si hay partida en curso, su pantalla también se
    // repinta en el idioma nuevo, sin perder el estado ni
    // la elección de ficha que estuviera pendiente.
    if (window.Juego && window.Juego.repintar) window.Juego.repintar();
    // Y el botón de continuar, en el idioma nuevo.
    pintarBotonContinuar();
  }

  // «Continuar partida» del menú: solo si hay una guardada
  // válida en el teléfono. El botón dice las tiradas y, para
  // el lector de pantalla, el modo y de quién es el turno.
  function pintarBotonContinuar() {
    var boton = $('btnContinuarPartida');
    if (!boton || !window.Juego || !window.Juego.resumenGuardada) {
      return;
    }
    var resumen = window.Juego.resumenGuardada();
    boton.classList.toggle('oculta', !resumen);
    if (!resumen) {
      boton.removeAttribute('aria-label');
      return;
    }
    var colores = ['amarillo', 'azul', 'rojo', 'verde'];
    $('detalleContinuar').textContent =
      t('menu.continuarDetalle', { tiradas: resumen.tiradas });
    boton.setAttribute('aria-label', t('menu.continuarAria', {
      modo: t(resumen.modo === 'local'
        ? 'menu.modoLocalCorto'
        : (resumen.modo === 'local2'
            ? 'menu.modoLocal2Corto' : 'menu.modoMaquinaCorto')),
      turno: t('color.' + colores[resumen.turno]),
      tiradas: resumen.tiradas
    }));
  }

  // --- Tema visual: se aplica poniendo data-tema en <html>;
  // los colores de cada tema están en base.css como variables.
  function aplicarTema(tema) {
    document.documentElement.setAttribute('data-tema', tema);
  }

  // Ayuda para daltonismo: solo cambia cómo se ve (símbolos
  // además de color, en juego.css). No es una regla: se puede
  // cambiar en mitad de partida y vale al momento.
  function aplicarDaltonismo(activa) {
    document.documentElement.setAttribute(
      'data-daltonismo', activa ? 'si' : 'no');
  }

  // Desde dónde se entró en Ajustes, para volver al mismo
  // sitio: al menú, o a la partida en curso sin perderla.
  var origenAjustes = 'pantallaMenu';

  // --- Ajustes en pantalla: la pantalla refleja lo que dice
  // Ajustes (la única fuente), nunca al revés.
  function pintarAjustes() {
    var a = window.Ajustes.obtener();
    $('ajIdioma').value = a.idioma;
    $('ajTema').value = a.tema;
    $('ajVelocidad').value = a.velocidad;
    $('ajDaltonismo').checked = a.daltonismo;
    $('ajSonido').checked = a.sonido;
    $('ajVolumen').value = Math.round(a.volumen * 100);

    // El parchís no tiene reglas ajustables de momento, así
    // que no hay nada que bloquear en partida; el idioma, el
    // sonido, el tema, la velocidad y la ayuda para
    // daltonismo se pueden tocar siempre, también en partida.
    $('ajIdioma').disabled = false;
    $('notaBloqueo').textContent = '';
  }

  function cambiarAjuste(clave, valor) {
    var resultado = window.Ajustes.cambiar(clave, valor, partidaEnCurso);
    if (resultado.ok && clave === 'idioma') {
      // Cambiar de idioma repinta todo al momento, también
      // en partida y sin perder su estado. Lo que aún no
      // esté traducido sale en español (caída al español
      // del motor de idiomas), sin traducciones inventadas.
      window.Idiomas.cambiar(valor);
      pintarTextos();
    }
    if (resultado.ok && clave === 'tema') aplicarTema(valor);
    if (resultado.ok && clave === 'daltonismo') {
      aplicarDaltonismo(valor);
      // Repintar por si hay partida detrás: los símbolos y
      // las marcas de destino se ven ya, sin esperar al turno.
      if (window.Juego && window.Juego.repintar) window.Juego.repintar();
    }
    if (resultado.ok && clave === 'sonido' && valor) window.Sonidos.clic();
    pintarAjustes(); // si no se pudo, la pantalla vuelve a lo guardado
  }

  // --- Partida ---
  function avisosPartida() {
    return {
      fin: function (titulo, texto) {
        partidaEnCurso = false;
        pintarAjustes();
        // Al terminar, el guardado se borró solo: el menú
        // ya no ofrece continuar esa partida.
        pintarBotonContinuar();
        rondasTerminadas++;
        window.Pantallas.cartelUnaVez(
          'fin-ronda-' + rondasTerminadas, titulo, texto);
      },
      // Al empezar cada partida (también la primera), el
      // estado de «hay partida» vuelve a ser verdad: vive
      // aquí y tiene que decir la verdad durante todas las
      // partidas, no solo la primera.
      nuevaRonda: function () {
        partidaEnCurso = true;
        pintarAjustes();
      },
      salir: salirAlMenu
    };
  }

  function empezarPartida(modo) {
    partidaEnCurso = true;
    window.Pantallas.reiniciarCarteles();
    window.Pantallas.mostrar('pantallaJuego');
    pintarAjustes();

    // Empezar una partida nueva sustituye la guardada.
    window.Juego.iniciar(modo, window.Ajustes.obtener(),
                         avisosPartida());
  }

  function continuarPartida() {
    window.Pantallas.reiniciarCarteles();
    window.Pantallas.mostrar('pantallaJuego');
    pintarAjustes();
    var modo = window.Juego.continuar(avisosPartida());
    if (!modo) {
      // No había nada válido que continuar (p. ej. guardado
      // dañado, ya descartado): de vuelta al menú, sin
      // bloquear el juego.
      partidaEnCurso = false;
      window.Pantallas.mostrar('pantallaMenu');
      pintarBotonContinuar();
      return;
    }
    partidaEnCurso = true;
    pintarAjustes();
  }

  function salirAlMenu() {
    // Salir no borra la guardada: en el menú se ofrece
    // «Continuar partida» para seguirla.
    window.Juego.detener();
    partidaEnCurso = false;
    pintarAjustes();
    window.Pantallas.mostrar('pantallaMenu');
    pintarBotonContinuar();
  }

  // --- Arranque ---
  function arrancar() {
    // Primero los ajustes: de ahí sale el idioma (guardado, o
    // detectado del teléfono la primera vez), el tema y la
    // ayuda para daltonismo.
    var ajustes = window.Ajustes.cargar();
    window.Idiomas.cambiar(ajustes.idioma);
    window.Idiomas.rellenarSelector($('ajIdioma'));
    aplicarTema(ajustes.tema);
    aplicarDaltonismo(ajustes.daltonismo);
    pintarTextos();
    pintarAjustes();
    window.Pantallas.mostrar('pantallaMenu');

    // Botones del menú
    $('btnContinuarPartida').onclick = continuarPartida;
    $('btnJugarMaquina').onclick = function () { empezarPartida('maquina'); };
    $('btnJugarLocal').onclick = function () { empezarPartida('local'); };
    $('btnJugarLocal2').onclick = function () { empezarPartida('local2'); };
    // El botón online queda bloqueado «Próximamente» hasta que
    // se prepare de verdad (servidor, cuentas: decisiones tuyas).
    $('btnAjustes').onclick = function () {
      origenAjustes = 'pantallaMenu';
      window.Pantallas.mostrar('pantallaAjustes');
    };
    // Ajustes también desde la partida (p. ej. la ayuda para
    // daltonismo en mitad de juego): la partida sigue detrás
    // y «Volver» regresa a ella tal como estaba.
    $('btnAjustesPartida').onclick = function () {
      origenAjustes = 'pantallaJuego';
      window.Pantallas.mostrar('pantallaAjustes');
    };
    $('btnComoSeJuega').onclick = function () { window.Pantallas.mostrar('pantallaComoSeJuega'); };
    $('btnVolverAjustes').onclick = function () {
      window.Pantallas.mostrar(origenAjustes);
      if (origenAjustes === 'pantallaJuego' &&
          window.Juego && window.Juego.repintar) {
        window.Juego.repintar();
      }
    };
    $('btnVolverComoSeJuega').onclick = function () { window.Pantallas.mostrar('pantallaMenu'); };
    $('btnSalirPartida').onclick = salirAlMenu;
    $('btnCerrarCartel').onclick = function () { window.Pantallas.cerrarCartel(); };

    // Ajustes: cada control escribe pasando por Ajustes
    $('ajIdioma').onchange = function () { cambiarAjuste('idioma', this.value); };
    $('ajTema').onchange = function () { cambiarAjuste('tema', this.value); };
    $('ajVelocidad').onchange = function () { cambiarAjuste('velocidad', this.value); };
    $('ajDaltonismo').onchange = function () { cambiarAjuste('daltonismo', this.checked); };
    $('ajSonido').onchange = function () { cambiarAjuste('sonido', this.checked); };
    $('ajVolumen').onchange = function () { cambiarAjuste('volumen', this.value / 100); };
  }

  // Service worker: guarda el juego en el teléfono para poder
  // jugar sin conexión. Solo funciona servido por http(s),
  // no abriendo el archivo suelto; por eso va con su if.
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./service-worker.js',
        { updateViaCache: 'none' }).catch(function () {
        // Sin service worker el juego funciona igual, solo
        // que necesitará conexión. Nunca debe romper el arranque.
      });
    });
  }

  document.addEventListener('DOMContentLoaded', arrancar);
})();
