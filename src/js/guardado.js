/* ============================================================
   guardado.js — GUARDAR Y CONTINUAR LA PARTIDA
   ------------------------------------------------------------
   Mismo patrón que el dominó: la partida se guarda sola en
   el teléfono (localStorage) tras cada acción, y al volver
   el menú ofrece «Continuar partida». Este archivo no dibuja
   nada: solo convierte la partida en texto, la guarda y la
   reconstruye comprobando que lo guardado tiene sentido
   antes de fiarse de él. Si está dañado o es de una versión
   desconocida, se descarta sin bloquear el juego.

   Qué se guarda: las 16 fichas (por su progreso), los
   jugadores, el turno, las tiradas, los seises seguidos, el
   modo, la dificultad (la máquina sencilla; en local no
   aplica), las reglas con las que empezó la partida, el
   marcador de victorias, quién abrió, la última ficha
   movida, el dado que se ve y la FASE en la que estaba la
   partida, para continuar idéntica:

     - 'tirar': le toca tirar a quien tiene el turno.
     - 'dado-pendiente': el dado ya se tiró (dado) pero aún
       no se ha resuelto: al volver se resuelve ese dado,
       sin tirar otra vez.
     - 'elegir-ficha': dado ya tirado y persona eligiendo
       ficha; las fichas movibles y sus destinos se
       recalculan al volver con ese mismo dado.
     - 'elegir-premio': premio pendiente (premio) por contar
       eligiendo ficha, con el dado de la tirada guardado
       para decidir el turno después.
     - 'premio-automatico': premio que se cuenta solo (una
       única ficha vale, o lo cuenta la máquina): se guarda
       qué ficha lo cuenta.
     - 'movimiento': una ficha ya se movió en el motor y se
       estaba animando; se guarda el resultado entero para
       terminarlo al volver (captura, premio o victoria).
     - 'sin-movimiento': tirada sin fichas que mover, a la
       espera de pasar el turno.
     - 'castigo': tres seises ya aplicados, a la espera de
       anunciar el turno siguiente.

   Las barreras no se guardan porque se derivan de las
   fichas (logica.js las recalcula). Al terminar la partida
   el guardado se borra, y empezar una partida nueva lo
   sustituye: solo hay una partida guardada cada vez.
   ============================================================ */

(function () {
  'use strict';

  var CLAVE = 'parchis-partida-guardada-v1';
  var VERSION = 1;
  var MODOS = ['maquina', 'local', 'local2'];
  var FASES = ['tirar', 'dado-pendiente', 'elegir-ficha',
               'elegir-premio', 'premio-automatico',
               'movimiento', 'sin-movimiento', 'castigo'];
  var SALIDAS = [5, 22, 39, 56]; // como en logica.js
  var SEGUROS = [5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68];

  function esEntero(v) { return Number.isInteger(v); }
  function esEnteroEntre(v, min, max) {
    return esEntero(v) && v >= min && v <= max;
  }
  function esObjeto(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function jugadoresDelModo(modo) {
    return modo === 'local2' ? [0, 2] : [0, 1, 2, 3];
  }

  function casillaComun(color, progreso) {
    return ((SALIDAS[color] - 1 + progreso) % 68) + 1;
  }

  // Reglas con las que empezó la partida: los números tienen
  // que tener sentido y el tablero tiene que ser este (68
  // casillas, 4 fichas por color); si no, es incompatible.
  function limpiarReglas(reglas) {
    if (!esObjeto(reglas)) return null;
    if (reglas.casillas !== 68 || reglas.fichasPorColor !== 4) {
      return null;
    }
    if (!esEnteroEntre(reglas.salirCon, 1, 6) ||
        !esEnteroEntre(reglas.repetirCon, 1, 6) ||
        !esEnteroEntre(reglas.premioCaptura, 1, 71) ||
        !esEnteroEntre(reglas.premioMeta, 1, 71) ||
        !esEnteroEntre(reglas.seisesSeguidos, 2, 6) ||
        typeof reglas.obligacionAbrirBarrera !== 'boolean') {
      return null;
    }
    var limpias = {
      casillas: 68,
      fichasPorColor: 4,
      salirCon: reglas.salirCon,
      repetirCon: reglas.repetirCon,
      premioCaptura: reglas.premioCaptura,
      premioMeta: reglas.premioMeta,
      seisesSeguidos: reglas.seisesSeguidos,
      obligacionAbrirBarrera: reglas.obligacionAbrirBarrera,
      obligacionSalir: false,
      obligacionCapturar: false,
      barrerasEnPasillo: false
    };
    for (var i = 0; i < 3; i++) {
      var clave = ['obligacionSalir', 'obligacionCapturar',
                   'barrerasEnPasillo'][i];
      if (reglas[clave] !== undefined) {
        if (typeof reglas[clave] !== 'boolean') return null;
        limpias[clave] = reglas[clave];
      }
    }
    return limpias;
  }

  function limpiarFichas(fichas, jugadores) {
    if (!Array.isArray(fichas) || fichas.length !== 4) return null;
    var limpias = [];
    for (var color = 0; color < 4; color++) {
      if (!Array.isArray(fichas[color]) ||
          fichas[color].length !== 4) return null;
      var deUnColor = [];
      for (var ficha = 0; ficha < 4; ficha++) {
        var progreso = fichas[color][ficha];
        if (!esEnteroEntre(progreso, -1, 71)) return null;
        // Quien no juega (azul y verde en el 1 contra 1)
        // tiene sus fichas en casa siempre.
        if (jugadores.indexOf(color) === -1 && progreso !== -1) {
          return null;
        }
        deUnColor.push(progreso);
      }
      limpias.push(deUnColor);
    }
    // Coherencia del tablero: en una casilla del recorrido
    // no puede haber más de dos fichas del mismo color (la
    // barrera bloquea la llegada de la tercera), y fuera de
    // un seguro no conviven colores (al caer se come).
    var porCasilla = {};
    limpias.forEach(function (deUnColor, color) {
      deUnColor.forEach(function (progreso) {
        if (progreso < 0 || progreso >= 64) return;
        var casilla = casillaComun(color, progreso);
        if (!porCasilla[casilla]) porCasilla[casilla] = {};
        porCasilla[casilla][color] =
          (porCasilla[casilla][color] || 0) + 1;
      });
    });
    var casillas = Object.keys(porCasilla);
    for (var i = 0; i < casillas.length; i++) {
      var colores = Object.keys(porCasilla[casillas[i]]);
      for (var j = 0; j < colores.length; j++) {
        if (porCasilla[casillas[i]][colores[j]] > 2) return null;
      }
      if (colores.length > 1 &&
          SEGUROS.indexOf(Number(casillas[i])) === -1) {
        return null;
      }
    }
    return limpias;
  }

  // Resultado de un movimiento ya aplicado (fase
  // 'movimiento'): tiene que cuadrar con las fichas.
  function limpiarResultado(resultado, datos, reglas, fichas) {
    if (!esObjeto(resultado)) return null;
    var tipos = ['salir', 'avanzar', 'pasillo', 'meta', 'premio'];
    if (tipos.indexOf(resultado.tipo) === -1) return null;
    if (resultado.color !== datos.estado.turno) return null;
    if (!esEnteroEntre(resultado.ficha, 0, 3)) return null;
    if (!esEnteroEntre(resultado.desde, -1, 70) ||
        !esEnteroEntre(resultado.hasta, 0, 71) ||
        !esEnteroEntre(resultado.cantidad, 1, 71)) return null;
    if (fichas[resultado.color][resultado.ficha] !==
        resultado.hasta) return null;
    if (typeof resultado.formaBarrera !== 'boolean' ||
        typeof resultado.abreBarrera !== 'boolean' ||
        typeof resultado.gana !== 'boolean') return null;
    if (!Array.isArray(resultado.captura)) return null;
    var captura = [];
    var vistas = {};
    for (var i = 0; i < resultado.captura.length; i++) {
      var comida = resultado.captura[i];
      if (!esObjeto(comida) ||
          !esEnteroEntre(comida.color, 0, 3) ||
          comida.color === resultado.color ||
          datos.estado.jugadores.indexOf(comida.color) === -1 ||
          !esEnteroEntre(comida.ficha, 0, 3)) return null;
      var claveComida = comida.color + '-' + comida.ficha;
      if (vistas[claveComida]) return null;
      vistas[claveComida] = true;
      // La comida ya volvió a casa en el motor.
      if (fichas[comida.color][comida.ficha] !== -1) return null;
      captura.push({ color: comida.color, ficha: comida.ficha });
    }
    var dado = datos.fase.dado;
    if (resultado.tipo === 'salir') {
      if (resultado.desde !== -1 || resultado.hasta !== 0 ||
          resultado.cantidad !== dado ||
          dado !== reglas.salirCon || captura.length > 0) {
        return null;
      }
    } else if (resultado.tipo === 'premio') {
      if (resultado.desde < 0 ||
          resultado.hasta !== resultado.desde + resultado.cantidad ||
          (resultado.cantidad !== reglas.premioCaptura &&
           resultado.cantidad !== reglas.premioMeta)) return null;
    } else {
      if (resultado.desde < 0 || resultado.cantidad !== dado ||
          resultado.hasta !== resultado.desde + dado) return null;
      var tipoEsperado = resultado.hasta === 71 ? 'meta'
        : (resultado.hasta >= 64 && resultado.desde < 64)
          ? 'pasillo' : 'avanzar';
      if (resultado.tipo !== tipoEsperado) return null;
    }
    // Premio que toca después, como lo decide logica.js.
    var premioEsperado = resultado.gana ? null
      : (captura.length > 0 ? reglas.premioCaptura
         : (resultado.hasta === 71 ? reglas.premioMeta : null));
    if (resultado.premio !== premioEsperado) return null;
    var ganaEsperado = fichas[resultado.color].every(function (p) {
      return p === 71;
    });
    if (resultado.gana !== ganaEsperado) return null;
    return {
      color: resultado.color,
      ficha: resultado.ficha,
      desde: resultado.desde,
      hasta: resultado.hasta,
      tipo: resultado.tipo,
      cantidad: resultado.cantidad,
      captura: captura,
      formaBarrera: resultado.formaBarrera,
      abreBarrera: resultado.abreBarrera,
      premio: resultado.premio,
      gana: resultado.gana
    };
  }

  function limpiarFase(datos, reglas, fichas) {
    var fase = datos.fase;
    if (!esObjeto(fase) || FASES.indexOf(fase.tipo) === -1) {
      return null;
    }
    var limpia = { tipo: fase.tipo };
    var conDado = ['dado-pendiente', 'elegir-ficha',
                   'elegir-premio', 'premio-automatico',
                   'movimiento', 'sin-movimiento', 'castigo'];
    if (conDado.indexOf(fase.tipo) !== -1) {
      if (!esEnteroEntre(fase.dado, 1, 6)) return null;
      limpia.dado = fase.dado;
    }
    // Elegir ficha o premio solo pasa en turno de persona:
    // contra la máquina, solo en tu turno (amarillo).
    if ((fase.tipo === 'elegir-ficha' ||
         fase.tipo === 'elegir-premio') &&
        datos.modo === 'maquina' && datos.estado.turno !== 0) {
      return null;
    }
    if (fase.tipo === 'elegir-premio' ||
        fase.tipo === 'premio-automatico') {
      if (fase.premio !== reglas.premioCaptura &&
          fase.premio !== reglas.premioMeta) return null;
      limpia.premio = fase.premio;
    }
    if (fase.tipo === 'premio-automatico') {
      if (!esEnteroEntre(fase.ficha, 0, 3)) return null;
      limpia.ficha = fase.ficha;
    }
    if (fase.tipo === 'castigo') {
      // Tres seises ya aplicados: el turno ya pasó al
      // siguiente y la cuenta de seises volvió a cero.
      if (fase.dado !== reglas.repetirCon) return null;
      if (datos.estado.jugadores.indexOf(fase.color) === -1) {
        return null;
      }
      if (fase.ficha !== null &&
          !esEnteroEntre(fase.ficha, 0, 3)) return null;
      if (fase.ficha !== null &&
          fichas[fase.color][fase.ficha] !== -1) return null;
      var jugadores = datos.estado.jugadores;
      var siguiente = jugadores[
        (jugadores.indexOf(fase.color) + 1) % jugadores.length];
      if (datos.estado.turno !== siguiente ||
          datos.estado.seisesSeguidos !== 0) return null;
      limpia.color = fase.color;
      limpia.ficha = fase.ficha;
    }
    if (fase.tipo === 'movimiento') {
      var resultado = limpiarResultado(
        fase.resultado, datos, reglas, fichas);
      if (!resultado) return null;
      limpia.resultado = resultado;
    }
    return limpia;
  }

  /**
   * Comprueba la partida entera y devuelve una copia limpia
   * con solo los campos conocidos, o null si algo no cuadra.
   * Es la misma comprobación al guardar y al cargar: nunca
   * se guarda ni se restaura una partida que no pase por aquí.
   */
  function limpiar(datos) {
    if (!esObjeto(datos)) return null;
    if (MODOS.indexOf(datos.modo) === -1) return null;
    // Dificultad: la máquina sencilla; en local no aplica.
    var dificultad = datos.modo === 'maquina' ? 'sencilla' : null;
    if (datos.dificultad !== dificultad) return null;

    var reglas = limpiarReglas(datos.reglas);
    if (!reglas) return null;
    if (!esObjeto(datos.estado)) return null;

    var jugadores = jugadoresDelModo(datos.modo);
    if (JSON.stringify(datos.estado.jugadores) !==
        JSON.stringify(jugadores)) return null;
    if (jugadores.indexOf(datos.estado.turno) === -1) return null;
    if (datos.estado.ganador !== null &&
        jugadores.indexOf(datos.estado.ganador) === -1) return null;
    if (!esEntero(datos.estado.tiradas) ||
        datos.estado.tiradas < 0) return null;
    if (!esEnteroEntre(datos.estado.seisesSeguidos, 0,
                       reglas.seisesSeguidos - 1)) return null;

    var fichas = limpiarFichas(datos.estado.fichas, jugadores);
    if (!fichas) return null;

    var fase = limpiarFase(datos, reglas, fichas);
    if (!fase) return null;

    // Una partida ya ganada no se continúa (al ganar, el
    // guardado se borra), salvo que se cerrara justo en la
    // animación del movimiento ganador: esa fase sí vale y
    // al volver se anuncia la victoria y se borra.
    var hayGanador = jugadores.some(function (color) {
      return fichas[color].every(function (p) { return p === 71; });
    });
    if (hayGanador &&
        !(fase.tipo === 'movimiento' && fase.resultado.gana)) {
      return null;
    }
    // El ganador solo puede venir en esa misma fase, y tiene
    // que ser quien hizo el movimiento ganador.
    if (datos.estado.ganador !== null &&
        !(fase.tipo === 'movimiento' && fase.resultado.gana &&
          datos.estado.ganador === fase.resultado.color)) {
      return null;
    }

    if (!Array.isArray(datos.victorias) ||
        datos.victorias.length !== 4 ||
        !datos.victorias.every(function (v) {
          return esEntero(v) && v >= 0;
        })) return null;
    if (jugadores.indexOf(datos.abrePartida) === -1) return null;
    if (!esEnteroEntre(datos.dadoActual, 1, 6)) return null;

    var ultimaMovida = null;
    if (datos.ultimaMovida !== null) {
      if (!esObjeto(datos.ultimaMovida) ||
          jugadores.indexOf(datos.ultimaMovida.color) === -1 ||
          !esEnteroEntre(datos.ultimaMovida.ficha, 0, 3)) {
        return null;
      }
      ultimaMovida = {
        color: datos.ultimaMovida.color,
        ficha: datos.ultimaMovida.ficha
      };
    }

    return {
      modo: datos.modo,
      dificultad: dificultad,
      reglas: reglas,
      estado: {
        fichas: fichas,
        jugadores: jugadores.slice(),
        turno: datos.estado.turno,
        ganador: datos.estado.ganador,
        tiradas: datos.estado.tiradas,
        seisesSeguidos: datos.estado.seisesSeguidos
      },
      victorias: datos.victorias.slice(),
      abrePartida: datos.abrePartida,
      dadoActual: datos.dadoActual,
      ultimaMovida: ultimaMovida,
      fase: fase
    };
  }

  function serializar(datos) {
    var limpia = limpiar(datos);
    if (!limpia) return null;
    limpia.version = VERSION;
    limpia.guardadaEn = new Date().toISOString();
    return JSON.stringify(limpia);
  }

  function analizar(texto) {
    if (typeof texto !== 'string' || texto.length === 0) {
      return null;
    }
    var datos;
    try {
      datos = JSON.parse(texto);
    } catch (e) {
      return null;
    }
    if (!esObjeto(datos) || datos.version !== VERSION) return null;
    return limpiar(datos);
  }

  // --- Guardado en el teléfono (localStorage), sin romper
  // si falla: sin guardado, el juego sigue igual, solo que
  // esa partida no se podrá continuar. ---

  function guardar(storage, datos) {
    try {
      var texto = serializar(datos);
      // Si no vale, no se toca lo que hubiera: la fase
      // anterior guardada sigue siendo continuable.
      if (texto === null) return false;
      storage.setItem(CLAVE, texto);
      return true;
    } catch (e) {
      return false;
    }
  }

  function cargar(storage) {
    try {
      var texto = storage.getItem(CLAVE);
      var datos = analizar(texto);
      // Dañado o incompatible: se descarta y no se ofrece
      // continuar, sin bloquear el juego.
      if (!datos && texto) storage.removeItem(CLAVE);
      return datos;
    } catch (e) {
      return null;
    }
  }

  function borrar(storage) {
    try {
      storage.removeItem(CLAVE);
    } catch (e) { /* sin guardado, pero el juego sigue */ }
  }

  window.GuardadoParchis = {
    CLAVE: CLAVE,
    VERSION: VERSION,
    limpiar: limpiar,
    serializar: serializar,
    analizar: analizar,
    guardar: guardar,
    cargar: cargar,
    borrar: borrar
  };
})();
