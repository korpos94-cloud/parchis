/* ============================================================
   logica.js — LAS REGLAS DEL PARCHÍS (reglas completas)
   ------------------------------------------------------------
   Este archivo no sabe nada de botones ni de pantalla: solo
   el tablero, las fichas y qué pasa con cada tirada. La
   pantalla (juego.js) usa estas mismas funciones, así que lo
   que se prueba en las simulaciones es lo que se juega.

   EL TABLERO CLÁSICO ESPAÑOL, EN NÚMEROS
   - Recorrido común: 68 casillas numeradas del 1 al 68.
   - Cuatro colores, cada uno con su casa y 4 fichas:
       amarillo: salida 5,  entrada a su pasillo 68
       azul:     salida 22, entrada a su pasillo 17
       rojo:     salida 39, entrada a su pasillo 34
       verde:    salida 56, entrada a su pasillo 51
   - Seguros (ahí no te comen): 5, 12, 17, 22, 29, 34, 39,
     46, 51, 56, 63 y 68 (las salidas y las entradas a los
     pasillos son seguros, como en el tablero de cartón).
   - Pasillo de meta: 7 casillas del color de cada jugador,
     y después la meta en el centro.

   CÓMO SE GUARDA UNA FICHA: por su PROGRESO, no por el
   número de casilla, porque cada color empieza en un sitio
   distinto del recorrido:
       -1      en casa (aún no ha salido)
       0..63   en el recorrido común (0 = su salida,
               63 = la entrada a su pasillo)
       64..70  en su pasillo de meta (7 casillas)
       71      en la meta (ya ha llegado)
   La casilla común de un progreso se calcula sumando la
   salida del color. Así, el recorrido completo de una ficha
   es siempre el mismo sea del color que sea, y se puede
   verificar entero en simulación.

   REGLAS (primera parte + tanda 13)
   - Se sale de casa solo con un 5, a la casilla de salida,
     salvo que la salida esté ocupada por una barrera.
   - En tu turno tiras el dado y mueves UNA ficha las
     casillas que marque. Si ninguna ficha puede moverse
     (p. ej. todas en casa y no sale el 5), pasas turno.
   - Con un 6 tiras otra vez. Con un 6, si tienes una
     barrera que se puede abrir, estás obligado a abrirla.
   - Si caes en una casilla común que no es seguro y hay
     fichas rivales, las comes: vuelven a su casa y cuentas
     un PREMIO DE 20 con una de tus fichas que esté fuera
     (la que quieras, también la que ha comido). El premio
     puede comer a su vez (y dar otro premio) o llegar a
     la meta (y dar el premio de 10).
   - En los seguros nadie come a nadie: se convive.
   - BARRERA: dos fichas del mismo color juntas en una
     casilla del recorrido común bloquean el paso: nadie
     puede saltarla ni caer en ella, ni siquiera las fichas
     del mismo color. Solo se abre moviendo una de las dos
     fichas de la barrera (con un 6 es obligatorio si se
     puede). En el pasillo de meta no hay barreras.
   - TRES SEISES SEGUIDOS en el mismo turno: con el tercer
     6 no mueves; tu ficha más adelantada que no esté en la
     meta vuelve a casa y pierdes el turno.
   - Al completar la vuelta entras en tu pasillo de color;
     ahí ya nadie puede comerte.
   - A la meta se llega con el número exacto: si te pasas,
     esa ficha no puede moverse con esa tirada. Al meter
     una ficha en la meta cuentas un PREMIO DE 10 con otra
     de tus fichas que esté fuera (si ninguna puede contar
     el premio entero, el premio se pierde).
   - Gana quien mete sus 4 fichas en la meta.
   - Jugadores: los cuatro colores, o dos opuestos
     (amarillo contra rojo) en el 1 contra 1 local.

   QUEDA COMO DECISIÓN DE PETRU (no hecho):
   - Obligación de salir de casa con el 5 si se puede, y de
     comer si se puede (aquí el jugador elige ficha, salvo
     la obligación de abrir barrera con un 6).
   - Barreras también en el pasillo de meta (aquí no las hay).
   - Una máquina más lista que mire más allá de la tirada.

   Los números de las reglas (salir con un 5, repetir con un
   6, premios de 20 y 10, tres seises) viven como
   configuración en config.js (reglas.parchis) y aquí se
   leen, con los mismos valores de reserva si la ficha no
   estuviera. Los textos viven en src/idiomas/: este archivo
   no lleva ningún texto para el jugador, solo ids.
   ============================================================ */

(function () {
  'use strict';

  var COLUMNAS = 19; // el tablero es una rejilla de 19 x 19
  var FILAS = 19;
  var META = 71;          // progreso de una ficha en la meta
  var PASILLO_DESDE = 64; // progreso al entrar en el pasillo
  var EN_CASA = -1;

  // Sin nombre visible: el nombre de cada color es un texto
  // y vive en src/idiomas/ (color.amarillo, color.azul…).
  var COLORES = [
    { id: 'amarillo', salida: 5,  entrada: 68 },
    { id: 'azul',     salida: 22, entrada: 17 },
    { id: 'rojo',     salida: 39, entrada: 34 },
    { id: 'verde',    salida: 56, entrada: 51 }
  ];

  // Reglas como configuración (config.js): se leen en cada
  // uso, con los valores clásicos de reserva. Así el número
  // que aplica el motor y el que enseñan los textos es el
  // mismo, y cambiar una regla es tocar un solo sitio.
  function regla(clave, reserva) {
    var reglas = window.CONFIG_JUEGO && window.CONFIG_JUEGO.reglas;
    var parchis = reglas && reglas.parchis;
    return (parchis && parchis[clave] !== undefined)
      ? parchis[clave] : reserva;
  }

  var SEGUROS = [5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68];

  // --- Geometría: dónde está cada casilla en la rejilla ---
  // El recorrido se construye por brazos: cada brazo del
  // tablero aporta 17 casillas (subir por un lado, la punta
  // y bajar por el otro), y 17 x 4 = 68. Las casas ocupan
  // las esquinas (8 x 8) y el centro (3 x 3) es la meta.
  // El orden de la lista es el sentido de avance: contrario
  // a las agujas del reloj, como en el parchís español
  // (arriba se va hacia la izquierda, a la izquierda hacia
  // abajo, abajo hacia la derecha y a la derecha hacia
  // arriba). Las casas quedan amarillo arriba a la derecha,
  // azul arriba a la izquierda, rojo abajo a la izquierda
  // y verde abajo a la derecha, para que cada salida y cada
  // pasillo caigan junto a su casa con este sentido.
  function construirRecorrido() {
    var lista = [];
    var i;
    // Brazo de arriba: subir por la columna 10, punta,
    // bajar por la columna 8.
    for (i = 7; i >= 0; i--) lista.push({ fila: i, columna: 10 });
    lista.push({ fila: 0, columna: 9 });
    for (i = 0; i <= 7; i++) lista.push({ fila: i, columna: 8 });
    // Brazo de la izquierda: fila 8 hacia fuera, punta,
    // volver por la fila 10.
    for (i = 7; i >= 0; i--) lista.push({ fila: 8, columna: i });
    lista.push({ fila: 9, columna: 0 });
    for (i = 0; i <= 7; i++) lista.push({ fila: 10, columna: i });
    // Brazo de abajo: bajar por la columna 8, punta, subir
    // por la columna 10.
    for (i = 11; i <= 18; i++) lista.push({ fila: i, columna: 8 });
    lista.push({ fila: 18, columna: 9 });
    for (i = 18; i >= 11; i--) lista.push({ fila: i, columna: 10 });
    // Brazo de la derecha: fila 10 hacia fuera, punta,
    // volver por la fila 8.
    for (i = 11; i <= 18; i++) lista.push({ fila: 10, columna: i });
    lista.push({ fila: 9, columna: 18 });
    for (i = 18; i >= 11; i--) lista.push({ fila: 8, columna: i });
    return lista; // 68 posiciones, en orden de avance
  }

  var RECORRIDO = construirRecorrido();

  // La casilla 1 del tablero de cartón no es el principio de
  // nuestra lista: está en el brazo derecho. Este desfase
  // hace que las salidas caigan donde deben (amarillo en la
  // 5 junto a su casa, etc.), verificado en las pruebas.
  var DESFASE = 58; // índice en RECORRIDO de la casilla 1

  function coordenadaCasilla(casilla) { // casilla 1..68
    return RECORRIDO[(DESFASE + casilla - 1) % 68];
  }

  // Pasillos de meta: 7 casillas del color, desde la entrada
  // hacia el centro. Cada pasillo está en el brazo que la
  // ficha recorre justo antes de completar su vuelta.
  var PASILLOS = {
    amarillo: [17, 16, 15, 14, 13, 12, 11].map(function (c) {
      return { fila: 9, columna: c };
    }),
    azul: [1, 2, 3, 4, 5, 6, 7].map(function (f) {
      return { fila: f, columna: 9 };
    }),
    rojo: [1, 2, 3, 4, 5, 6, 7].map(function (c) {
      return { fila: 9, columna: c };
    }),
    verde: [17, 16, 15, 14, 13, 12, 11].map(function (f) {
      return { fila: f, columna: 9 };
    })
  };

  // Huecos de cada casa: dónde espera cada ficha sin salir.
  var HUECOS_CASA = {
    amarillo: [{ fila: 2, columna: 13 }, { fila: 2, columna: 16 },
               { fila: 5, columna: 13 }, { fila: 5, columna: 16 }],
    azul:     [{ fila: 2, columna: 2 }, { fila: 2, columna: 5 },
               { fila: 5, columna: 2 }, { fila: 5, columna: 5 }],
    rojo:     [{ fila: 13, columna: 2 }, { fila: 13, columna: 5 },
               { fila: 16, columna: 2 }, { fila: 16, columna: 5 }],
    verde:    [{ fila: 13, columna: 13 }, { fila: 13, columna: 16 },
               { fila: 16, columna: 13 }, { fila: 16, columna: 16 }]
  };

  function colorDe(indiceColor) { return COLORES[indiceColor]; }

  function esSeguro(casilla) { return SEGUROS.indexOf(casilla) !== -1; }

  // Casilla común (1..68) de un progreso 0..63 de un color.
  function casillaComun(indiceColor, progreso) {
    return ((COLORES[indiceColor].salida - 1 + progreso) % 68) + 1;
  }

  // Dónde se pinta una ficha según su progreso.
  function coordenadaDe(indiceColor, progreso, indiceFicha) {
    var id = COLORES[indiceColor].id;
    if (progreso === EN_CASA) return HUECOS_CASA[id][indiceFicha];
    if (progreso >= PASILLO_DESDE && progreso < META) {
      return PASILLOS[id][progreso - PASILLO_DESDE];
    }
    if (progreso === META) return { fila: 9, columna: 9 }; // centro
    return coordenadaCasilla(casillaComun(indiceColor, progreso));
  }

  function tirarDado(azar) {
    var r = (azar || Math.random)();
    return 1 + Math.floor(r * 6);
  }

  // Estado nuevo: las 16 fichas en casa y turno para quien
  // abra (índice de color 0..3). `jugadores` dice qué
  // colores juegan: los cuatro, o [0, 2] en el 1 contra 1
  // local (amarillo contra rojo, los opuestos del tablero).
  function nuevoEstado(abre, jugadores) {
    var activos = (jugadores && jugadores.length)
      ? jugadores.slice() : [0, 1, 2, 3];
    return {
      fichas: COLORES.map(function () {
        return [EN_CASA, EN_CASA, EN_CASA, EN_CASA];
      }),
      jugadores: activos,
      turno: (abre !== undefined && activos.indexOf(abre) !== -1)
        ? abre : activos[0],
      ganador: null, // índice de color cuando alguien gana
      tiradas: 0,
      seisesSeguidos: 0 // seises seguidos en el turno actual
    };
  }

  function siguienteJugador(estado, desde) {
    var activos = estado.jugadores || [0, 1, 2, 3];
    var i = activos.indexOf(desde);
    return activos[(i + 1) % activos.length];
  }

  // --- Barreras ---
  // Dos o más fichas del mismo color en la misma casilla
  // del recorrido común forman una barrera. Devuelve un
  // mapa casilla -> { color, fichas: [índices] }.
  function barrerasEn(estado) {
    var porCasilla = {};
    COLORES.forEach(function (color, indiceColor) {
      estado.fichas[indiceColor].forEach(function (progreso, ficha) {
        if (progreso < 0 || progreso >= PASILLO_DESDE) return;
        var casilla = casillaComun(indiceColor, progreso);
        if (!porCasilla[casilla]) porCasilla[casilla] = {};
        if (!porCasilla[casilla][indiceColor]) {
          porCasilla[casilla][indiceColor] = [];
        }
        porCasilla[casilla][indiceColor].push(ficha);
      });
    });
    var barreras = {};
    Object.keys(porCasilla).forEach(function (casilla) {
      Object.keys(porCasilla[casilla]).forEach(function (indiceColor) {
        var fichas = porCasilla[casilla][indiceColor];
        if (fichas.length >= 2) {
          barreras[casilla] = {
            color: Number(indiceColor), fichas: fichas.slice()
          };
        }
      });
    });
    return barreras;
  }

  function esBarrera(estado, casilla) {
    return !!barrerasEn(estado)[casilla];
  }

  // ¿El camino de una ficha (sin contar la casilla de la
  // que sale, contando la de llegada si es del recorrido
  // común) pasa por una barrera? Entonces no puede pasar:
  // ni saltarla ni caer en ella, sea de quien sea.
  function caminoBloqueado(estado, indiceColor, desde, hasta) {
    var barreras = barrerasEn(estado);
    var ultimoComun = Math.min(hasta, PASILLO_DESDE - 1);
    for (var p = desde + 1; p <= ultimoComun; p++) {
      if (barreras[casillaComun(indiceColor, p)]) return true;
    }
    return false;
  }

  // Cuántas fichas propias hay en la casilla común de un
  // progreso (para saber si al llegar se forma barrera o
  // si al salir se abre una).
  function propiasEn(estado, indiceColor, progreso) {
    var casilla = casillaComun(indiceColor, progreso);
    var n = 0;
    estado.fichas[indiceColor].forEach(function (p) {
      if (p >= 0 && p < PASILLO_DESDE &&
          casillaComun(indiceColor, p) === casilla) n++;
    });
    return n;
  }

  // Fichas rivales que serían comidas si el color cae en esa
  // casilla común. En un seguro no se come a nadie.
  function rivalesEn(estado, indiceColor, casilla) {
    var comidas = [];
    if (esSeguro(casilla)) return comidas;
    COLORES.forEach(function (color, otro) {
      if (otro === indiceColor) return;
      estado.fichas[otro].forEach(function (progreso, ficha) {
        if (progreso >= 0 && progreso < PASILLO_DESDE &&
            casillaComun(otro, progreso) === casilla) {
          comidas.push({ color: otro, ficha: ficha });
        }
      });
    });
    return comidas;
  }

  // Un movimiento de avance (con dado o con premio) ya
  // comprobado: a dónde va, a quién comería, si forma o
  // abre barrera y qué premio daría al llegar.
  function movimientoDeAvance(estado, indiceColor, ficha,
                              desde, hasta, tipo, cantidad) {
    var captura = [];
    if (hasta < PASILLO_DESDE) {
      captura = rivalesEn(estado, indiceColor,
                          casillaComun(indiceColor, hasta));
    }
    return {
      ficha: ficha, desde: desde, hasta: hasta, tipo: tipo,
      cantidad: cantidad, captura: captura,
      formaBarrera: hasta < PASILLO_DESDE &&
        propiasEn(estado, indiceColor, hasta) === 1,
      abreBarrera: desde >= 0 && desde < PASILLO_DESDE &&
        propiasEn(estado, indiceColor, desde) >= 2,
      entraEnPasillo: hasta >= PASILLO_DESDE &&
        desde < PASILLO_DESDE && hasta < META,
      premio: captura.length > 0 ? regla('premioCaptura', 20)
        : (hasta === META ? regla('premioMeta', 10) : null)
    };
  }

  // Qué fichas puede mover un color con esta tirada. Cada
  // movimiento dice de dónde a dónde va (en progreso) y a
  // quién comería. Lista vacía = no puede mover, pasa turno.
  // Con un 6 y una barrera que se puede abrir, solo valen
  // los movimientos que la abren (obligación clásica).
  function movimientosPosibles(estado, indiceColor, dado) {
    var movimientos = [];
    if (estado.ganador !== null) return movimientos;
    var barreras = barrerasEn(estado);
    estado.fichas[indiceColor].forEach(function (progreso, ficha) {
      if (progreso === META) return;
      if (progreso === EN_CASA) {
        // Salir solo con un 5, y no si la salida está
        // bloqueada por una barrera (propia o rival).
        if (dado === regla('salirCon', 5) &&
            !barreras[COLORES[indiceColor].salida]) {
          movimientos.push({
            ficha: ficha, desde: EN_CASA, hasta: 0, tipo: 'salir',
            cantidad: dado, captura: [], // la salida es seguro
            formaBarrera: propiasEn(estado, indiceColor, 0) === 1,
            abreBarrera: false, entraEnPasillo: false, premio: null
          });
        }
        return;
      }
      var hasta = progreso + dado;
      if (hasta > META) return; // a la meta, número exacto
      if (caminoBloqueado(estado, indiceColor, progreso, hasta)) return;
      movimientos.push(movimientoDeAvance(
        estado, indiceColor, ficha, progreso, hasta,
        hasta === META ? 'meta' :
          (hasta >= PASILLO_DESDE && progreso < PASILLO_DESDE)
            ? 'pasillo' : 'avanzar', dado));
    });
    if (dado === regla('repetirCon', 6) &&
        regla('obligacionAbrirBarrera', true)) {
      var abren = movimientos.filter(function (m) { return m.abreBarrera; });
      if (abren.length > 0) return abren;
    }
    return movimientos;
  }

  // Qué fichas pueden contar un premio (20 al comer, 10 al
  // llegar a meta): las que están fuera, sin pasarse de la
  // meta y sin cruzar barreras. Lista vacía = premio perdido.
  function movimientosPremio(estado, indiceColor, cantidad) {
    var movimientos = [];
    if (estado.ganador !== null) return movimientos;
    estado.fichas[indiceColor].forEach(function (progreso, ficha) {
      if (progreso === EN_CASA || progreso === META) return;
      var hasta = progreso + cantidad;
      if (hasta > META) return;
      if (caminoBloqueado(estado, indiceColor, progreso, hasta)) return;
      movimientos.push(movimientoDeAvance(
        estado, indiceColor, ficha, progreso, hasta,
        'premio', cantidad));
    });
    return movimientos;
  }

  // Aplica un movimiento de movimientosPosibles al estado.
  // Devuelve lo que ha pasado, para que la pantalla lo cuente.
  function aplicarMovimiento(estado, indiceColor, movimiento) {
    estado.fichas[indiceColor][movimiento.ficha] = movimiento.hasta;
    movimiento.captura.forEach(function (comida) {
      estado.fichas[comida.color][comida.ficha] = EN_CASA;
    });
    var gana = estado.fichas[indiceColor].every(function (p) {
      return p === META;
    });
    if (gana) estado.ganador = indiceColor;
    return {
      color: indiceColor,
      ficha: movimiento.ficha,
      desde: movimiento.desde,
      hasta: movimiento.hasta,
      tipo: movimiento.tipo,
      cantidad: movimiento.cantidad,
      captura: movimiento.captura,
      formaBarrera: !!movimiento.formaBarrera,
      abreBarrera: !!movimiento.abreBarrera,
      // Premio que toca contar después: 20 si ha comido,
      // 10 si ha metido la ficha en la meta. Si con eso ha
      // ganado la partida, ya no hay premio que contar.
      premio: gana ? null
        : (movimiento.captura.length > 0
           ? regla('premioCaptura', 20)
           : (movimiento.hasta === META
              ? regla('premioMeta', 10) : null)),
      gana: gana
    };
  }

  // De quién es el turno después de una tirada: con un 6 se
  // repite; si no, pasa al siguiente jugador activo y la
  // cuenta de seises vuelve a cero. Si hay ganador, no hay
  // siguiente turno.
  function decidirTurno(estado, dado) {
    if (estado.ganador !== null) return estado.turno;
    if (dado !== regla('repetirCon', 6)) {
      estado.seisesSeguidos = 0;
      estado.turno = siguienteJugador(estado, estado.turno);
    }
    return estado.turno;
  }

  // Registra la tirada antes de mover, por los tres seises:
  // si es el tercer 6 seguido del mismo turno, no se mueve
  // con él; la ficha más adelantada que no esté en la meta
  // vuelve a casa y el turno pasa al siguiente. Devuelve el
  // castigo (para que la pantalla lo cuente) o null si la
  // tirada se juega normal. Ojo: si devuelve castigo, el
  // turno ya ha pasado y no hay que llamar a decidirTurno.
  function registrarTirada(estado, dado) {
    if (dado !== regla('repetirCon', 6)) return null;
    estado.seisesSeguidos = (estado.seisesSeguidos || 0) + 1;
    if (estado.seisesSeguidos < regla('seisesSeguidos', 3)) return null;
    var color = estado.turno;
    var castigada = null;
    estado.fichas[color].forEach(function (progreso, ficha) {
      if (progreso >= 0 && progreso < META &&
          (castigada === null ||
           progreso > estado.fichas[color][castigada])) {
        castigada = ficha;
      }
    });
    var desde = castigada === null ? null
      : estado.fichas[color][castigada];
    if (castigada !== null) estado.fichas[color][castigada] = EN_CASA;
    estado.seisesSeguidos = 0;
    estado.turno = siguienteJugador(estado, color);
    return {
      tipo: 'tres-seises', color: color, ficha: castigada,
      desde: desde, hasta: castigada === null ? null : EN_CASA,
      captura: [], premio: null, gana: false
    };
  }

  // ¿Hay un rival detrás, a 6 casillas o menos, que podría
  // comer en esa casilla en su próxima tirada? Criterio
  // básico de la máquina, sin mirar barreras de por medio.
  function enPeligro(estado, indiceColor, casilla) {
    if (esSeguro(casilla)) return false;
    var peligro = false;
    COLORES.forEach(function (color, otro) {
      if (otro === indiceColor) return;
      estado.fichas[otro].forEach(function (progreso) {
        if (progreso < 0 || progreso >= PASILLO_DESDE) return;
        var distancia = (casilla - casillaComun(otro, progreso) + 68) % 68;
        if (distancia >= 1 && distancia <= 6) peligro = true;
      });
    });
    return peligro;
  }

  // La máquina sencilla: puntúa cada movimiento posible y
  // se queda con el mejor. Prioridades, de más a menos:
  // comer, llegar a meta, salir de casa, formar barrera,
  // entrar en el pasillo, caer en seguro, salir de peligro
  // y avanzar la ficha más adelantada; caer donde te pueden
  // comer resta. Sin mirar más allá de esta tirada.
  function puntuarMovimiento(estado, indiceColor, mov) {
    var puntos = mov.hasta / 10; // avanzar, y la más adelantada
    if (mov.captura.length > 0) puntos += 60;
    if (mov.hasta === META) puntos += 55;
    if (mov.tipo === 'salir') puntos += 50;
    if (mov.formaBarrera) puntos += 35;
    if (mov.entraEnPasillo) puntos += 30;
    // Caer en seguro suma, salvo al salir: la salida ya es
    // seguro y su premio va en el «salir» de arriba (si no,
    // salir ganaría a comer, y comer manda).
    if (mov.tipo !== 'salir' && mov.hasta < PASILLO_DESDE &&
        esSeguro(casillaComun(indiceColor, mov.hasta))) puntos += 15;
    if (mov.desde >= 0 && mov.desde < PASILLO_DESDE &&
        enPeligro(estado, indiceColor,
                  casillaComun(indiceColor, mov.desde))) puntos += 8;
    if (mov.hasta < PASILLO_DESDE && mov.captura.length === 0 &&
        enPeligro(estado, indiceColor,
                  casillaComun(indiceColor, mov.hasta))) puntos -= 12;
    return puntos;
  }

  function elegirMejor(estado, indiceColor, movimientos) {
    var mejor = null;
    var mejorPuntos = -Infinity;
    movimientos.forEach(function (mov) {
      var puntos = puntuarMovimiento(estado, indiceColor, mov);
      if (puntos > mejorPuntos) { mejorPuntos = puntos; mejor = mov; }
    });
    return mejor; // null si no puede mover
  }

  function elegirMovimientoMaquina(estado, indiceColor, dado) {
    return elegirMejor(estado, indiceColor,
                       movimientosPosibles(estado, indiceColor, dado));
  }

  // La máquina contando un premio: el mismo criterio básico.
  function elegirMovimientoPremio(estado, indiceColor, cantidad) {
    return elegirMejor(estado, indiceColor,
                       movimientosPremio(estado, indiceColor, cantidad));
  }

  // Una tirada completa de máquina (o de simulación): tira,
  // elige, mueve, cuenta los premios que toquen (pueden
  // encadenarse: un premio que come da otro premio) y
  // decide el turno. La pantalla del jugador usa las piezas
  // sueltas porque el jugador elige ficha y premio.
  function jugarTiradaMaquina(estado, dado) {
    var color = estado.turno;
    estado.tiradas++;
    var castigo = registrarTirada(estado, dado);
    if (castigo) {
      castigo.dado = dado;
      castigo.repite = false;
      castigo.premios = [];
      return castigo; // el turno ya ha pasado en registrarTirada
    }
    var movimiento = elegirMovimientoMaquina(estado, color, dado);
    var resultado = movimiento
      ? aplicarMovimiento(estado, color, movimiento)
      : { color: color, ficha: null, desde: null, hasta: null,
          tipo: 'sin-movimiento', captura: [], premio: null,
          formaBarrera: false, abreBarrera: false, gana: false };
    resultado.dado = dado;
    resultado.premios = [];
    // Cadena de premios: cada premio avanza fichas, así que
    // la cadena siempre termina; el tope es solo un seguro.
    var premio = resultado.premio;
    var capturasPremio = [];
    var vueltas = 0;
    while (premio !== null && estado.ganador === null && vueltas < 20) {
      vueltas++;
      var movPremio = elegirMovimientoPremio(estado, color, premio);
      if (!movPremio) break; // ninguna ficha puede contarlo: se pierde
      var resPremio = aplicarMovimiento(estado, color, movPremio);
      resultado.premios.push({
        cantidad: premio, ficha: resPremio.ficha,
        desde: resPremio.desde, hasta: resPremio.hasta,
        captura: resPremio.captura,
        formaBarrera: resPremio.formaBarrera
      });
      capturasPremio = capturasPremio.concat(resPremio.captura);
      if (resPremio.gana) resultado.gana = true;
      premio = resPremio.premio;
    }
    // captura = todas las comidas de la tirada (principal
    // más premios), para contarlas en las simulaciones.
    resultado.captura = resultado.captura.concat(capturasPremio);
    resultado.repite = dado === regla('repetirCon', 6) &&
      estado.ganador === null;
    decidirTurno(estado, dado);
    return resultado;
  }

  // Partida entera simulada: los jugadores activos con la
  // máquina sencilla. Sirve para comprobar que el juego
  // siempre termina y nadie se queda bloqueado.
  function simularPartida(azar, abre, jugadores) {
    var estado = nuevoEstado(abre || 0, jugadores);
    var capturas = 0;
    var salidas = 0;
    var premios20 = 0;
    var premios10 = 0;
    var tresSeises = 0;
    var barreras = 0;
    while (estado.ganador === null && estado.tiradas < 20000) {
      var resultado = jugarTiradaMaquina(estado, tirarDado(azar));
      capturas += resultado.captura.length;
      if (resultado.tipo === 'salir') salidas++;
      if (resultado.tipo === 'tres-seises') tresSeises++;
      if (resultado.formaBarrera) barreras++;
      (resultado.premios || []).forEach(function (p) {
        if (p.cantidad === regla('premioCaptura', 20)) premios20++;
        if (p.cantidad === regla('premioMeta', 10)) premios10++;
        if (p.formaBarrera) barreras++;
      });
    }
    return {
      ganador: estado.ganador,
      tiradas: estado.tiradas,
      capturas: capturas,
      salidas: salidas,
      premios20: premios20,
      premios10: premios10,
      tresSeises: tresSeises,
      barreras: barreras,
      jugadores: estado.jugadores,
      fichas: estado.fichas
    };
  }

  // El recorrido completo de una ficha de un color, paso a
  // paso: casa, salida, las 64 casillas comunes que pisa,
  // las 7 del pasillo y la meta. Para verificarlo en pruebas
  // y para que se vea el camino entero de un vistazo.
  function recorridoCompleto(indiceColor) {
    var pasos = [{ progreso: EN_CASA, zona: 'casa', casilla: null }];
    for (var progreso = 0; progreso < PASILLO_DESDE; progreso++) {
      pasos.push({
        progreso: progreso, zona: 'recorrido',
        casilla: casillaComun(indiceColor, progreso)
      });
    }
    for (var p = PASILLO_DESDE; p < META; p++) {
      pasos.push({ progreso: p, zona: 'pasillo', casilla: null });
    }
    pasos.push({ progreso: META, zona: 'meta', casilla: null });
    return pasos;
  }

  window.LogicaParchis = {
    COLUMNAS: COLUMNAS,
    FILAS: FILAS,
    META: META,
    PASILLO_DESDE: PASILLO_DESDE,
    EN_CASA: EN_CASA,
    COLORES: COLORES,
    SEGUROS: SEGUROS,
    PASILLOS: PASILLOS,
    HUECOS_CASA: HUECOS_CASA,
    colorDe: colorDe,
    regla: regla,
    esSeguro: esSeguro,
    casillaComun: casillaComun,
    coordenadaCasilla: coordenadaCasilla,
    coordenadaDe: coordenadaDe,
    tirarDado: tirarDado,
    nuevoEstado: nuevoEstado,
    movimientosPosibles: movimientosPosibles,
    movimientosPremio: movimientosPremio,
    aplicarMovimiento: aplicarMovimiento,
    decidirTurno: decidirTurno,
    registrarTirada: registrarTirada,
    barrerasEn: barrerasEn,
    esBarrera: esBarrera,
    elegirMovimientoMaquina: elegirMovimientoMaquina,
    elegirMovimientoPremio: elegirMovimientoPremio,
    jugarTiradaMaquina: jugarTiradaMaquina,
    simularPartida: simularPartida,
    recorridoCompleto: recorridoCompleto
  };
})();
