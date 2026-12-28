/* ============================================================
   juego.js — EL PARCHÍS (pantalla, dado y turnos)
   ------------------------------------------------------------
   Las reglas puras están en logica.js. Aquí está lo que se
   ve y se toca: el tablero clásico de 68 casillas con sus
   cuatro casas y pasillos, las 16 fichas, el dado y el
   marcador.

   Contrato con la base (igual que en la plantilla):
     Juego.iniciar(modo, ajustes, avisos)
     Juego.continuar(avisos)  — la partida guardada, si la hay
     Juego.resumenGuardada()  — para el botón del menú
     Juego.detener()

   Guardado (guardado.js, mismo patrón que el dominó): la
   partida se guarda sola tras cada acción —también justo
   al tirar el dado, antes de mover— con su fase, para que
   al cerrar y volver se continúe idéntica desde el menú.
   Empezar una partida nueva sustituye la guardada y al
   terminar se borra sola. Salir al menú no la borra.

   Modos:
     - 'maquina': tú eres el amarillo y la máquina lleva el
       azul, el rojo y el verde, con la máquina sencilla de
       logica.js (come, sale, forma barreras, entra en el
       pasillo, busca seguro y avanza).
     - 'local': los cuatro colores los mueven personas en el
       mismo teléfono, por turnos. Sin pantalla de «pasa el
       teléfono» en cada turno: en el parchís no hay nada
       oculto que tapar y sería un incordio constante.
     - 'local2': 1 contra 1 local, amarillo contra rojo (los
       opuestos del tablero); azul y verde no juegan y sus
       fichas se quedan en casa, apagadas.

   Premios (20 al comer, 10 al llegar a meta): tras el
   movimiento principal, quien ha ganado el premio elige
   qué ficha lo cuenta tocándola, igual que elige ficha al
   tirar; si solo vale una, se mueve sola, y la máquina lo
   cuenta con su criterio básico. Los premios se encadenan
   si el premio come o llega a meta.

   Los textos salen de src/idiomas/ por su clave (t(...)):
   aquí no se escribe ningún texto suelto para el jugador.
   Cambiar de idioma en mitad de partida repinta la pantalla
   (repintar) sin tocar el estado ni la elección pendiente.

   OJO, dos estados y cada uno manda en lo suyo:
     - `estado` es el motor de logica.js: la verdad de la
       partida (progreso final de cada ficha y turno).
     - `visual` es dónde se pinta cada ficha mientras anda
       casilla a casilla. Al terminar cada tirada coinciden.
   ============================================================ */

(function () {
  'use strict';

  var Logica = window.LogicaParchis;

  function t(clave, parametros) {
    return window.Idiomas.t(clave, parametros);
  }
  // Número de una regla, de config.js vía logica.js.
  function regla(clave, reserva) { return Logica.regla(clave, reserva); }

  // Tiempos de la animación, en milisegundos.
  var MS_DADO = 600;         // lo que dura rodando el dado
  var MS_CARA_DADO = 90;     // cada cara que se ve al rodar
  var MS_PASO = 200;         // cada casilla que pisa la ficha
  var MS_PAUSA = 850;        // pausa para leer qué ha pasado
  var MS_ESPERA_MAQUINA = 650; // respiro antes de que tire la máquina

  // Velocidad de la animación (ajuste guardado, tanda 14):
  // una partida a 4 dura cientos de tiradas, así que quien
  // quiera puede acelerar dado, pasos y pausas. Se lee en
  // cada uso: cambiarla en Ajustes vale desde la siguiente
  // tirada, sin reiniciar la partida. No es una regla.
  function factorVelocidad() {
    var v = window.Ajustes ? window.Ajustes.obtener().velocidad
                            : 'normal';
    return v === 'rapida' ? 0.45 : (v === 'lenta' ? 1.7 : 1);
  }
  function ms(base) { return Math.round(base * factorVelocidad()); }

  // «Menos movimiento» del teléfono (prefers-reduced-motion):
  // el dado no rueda y la ficha salta a su casilla sin andar
  // paso a paso. Se lee en cada uso, por si se cambia en el
  // teléfono con el juego abierto. Las pausas para leer qué
  // ha pasado se quedan (no son movimiento) y siguen
  // respetando la velocidad elegida en Ajustes.
  function menosMovimiento() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Símbolo de cada color para la ayuda para daltonismo:
  // amarillo ●, azul ▲, rojo ■, verde ◆. Van en las fichas,
  // las casas y el marcador (juego.css los enseña solo con
  // la ayuda activada), para no distinguir solo por color.
  var SIMBOLOS = ['●', '▲', '■', '◆'];

  // --- Estado: todo en un solo sitio, como manda la base ---
  var modo = 'maquina';       // 'maquina' | 'local' | 'local2'
  var avisos = null;
  var estado = Logica.nuevoEstado(0); // el motor (logica.js)
  var visual = copiarFichas(estado.fichas);
  var abrePartida = 0;        // color que abre; rota cada partida
  var partidaEnCurso = false;
  var ocupado = false;        // dado rodando o ficha andando
  var esperandoEleccion = null; // movimientos entre los que elegir
  var dadoActual = 6;
  var victorias = [0, 0, 0, 0];
  var temporizadores = [];
  // Número de partida: una tirada programada de una partida
  // vieja no debe colarse en la nueva (p. ej. si sales al
  // menú y entras otra vez muy rápido).
  var numeroPartida = 0;
  var tableroDibujado = false;
  var elementosFicha = [];    // [color][ficha] -> botón en pantalla
  var elementosCasilla = {};  // 'fila,columna' -> casilla dibujada
  var ultimaMovida = null;    // {color, ficha} de la última jugada
  var faseActual = { tipo: 'tirar' }; // fase guardada (guardado.js)
  // Reglas de fábrica (config.js al cargar): una partida
  // continuada manda con las reglas con las que empezó, y
  // una partida nueva vuelve a las de la configuración.
  var reglasDeFabrica = (function () {
    var reglas = window.CONFIG_JUEGO && window.CONFIG_JUEGO.reglas;
    var parchis = reglas && reglas.parchis;
    return parchis ? JSON.parse(JSON.stringify(parchis)) : null;
  })();
  var marcasDestino = {};     // símbolo ◎/✕ puesto en cada destino
  var nombresCasa = [];       // rótulo de cada casa (idioma)
  var rotuloMeta = null;      // rótulo «META» del centro
  var casillasConTexto = [];  // {elemento, clave, parametros}

  function $(id) { return document.getElementById(id); }

  function copiarFichas(fichas) {
    return fichas.map(function (deUnColor) { return deUnColor.slice(); });
  }

  function jugadoresDelModo() {
    return modo === 'local2' ? [0, 2] : [0, 1, 2, 3];
  }

  function juega(indiceColor) {
    return jugadoresDelModo().indexOf(indiceColor) !== -1;
  }

  // --- Guardado automático tras cada acción ---
  function reglasActuales() {
    var reglas = window.CONFIG_JUEGO && window.CONFIG_JUEGO.reglas;
    var parchis = reglas && reglas.parchis;
    return parchis ? JSON.parse(JSON.stringify(parchis))
                   : JSON.parse(JSON.stringify(reglasDeFabrica));
  }

  function aplicarReglas(reglas) {
    if (window.CONFIG_JUEGO && window.CONFIG_JUEGO.reglas &&
        reglas) {
      window.CONFIG_JUEGO.reglas.parchis =
        JSON.parse(JSON.stringify(reglas));
    }
  }

  function guardarPartida() {
    if (!partidaEnCurso || !window.GuardadoParchis) return;
    window.GuardadoParchis.guardar(window.localStorage, {
      modo: modo,
      dificultad: modo === 'maquina' ? 'sencilla' : null,
      reglas: reglasActuales(),
      estado: {
        fichas: copiarFichas(estado.fichas),
        jugadores: estado.jugadores.slice(),
        turno: estado.turno,
        ganador: estado.ganador,
        tiradas: estado.tiradas,
        seisesSeguidos: estado.seisesSeguidos
      },
      victorias: victorias.slice(),
      abrePartida: abrePartida,
      // Si el dado ya se tiró, el que manda es ese, aunque
      // en pantalla aún estuviera rodando.
      dadoActual: faseActual.dado || dadoActual,
      ultimaMovida: ultimaMovida
        ? { color: ultimaMovida.color, ficha: ultimaMovida.ficha }
        : null,
      fase: JSON.parse(JSON.stringify(faseActual))
    });
  }

  // Cambiar de fase y guardar van siempre juntos: lo que se
  // ve en pantalla y lo guardado nunca se desajustan.
  function establecerFase(fase) {
    faseActual = fase;
    guardarPartida();
  }

  function borrarGuardada() {
    faseActual = { tipo: 'tirar' };
    if (window.GuardadoParchis) {
      window.GuardadoParchis.borrar(window.localStorage);
    }
  }

  // Comprobación con el motor, además de la estructural de
  // guardado.js: la fase guardada tiene que seguir teniendo
  // sentido con las reglas de esa partida (p. ej. al elegir
  // ficha con el dado guardado tiene que haber fichas que
  // mover, recalculadas igual que al volver). Se llama con
  // las reglas guardadas ya aplicadas.
  function faseTieneSentido(datos) {
    var fase = datos.fase;
    var estadoGuardado = datos.estado;
    if (fase.tipo === 'elegir-ficha') {
      return Logica.movimientosPosibles(
        estadoGuardado, estadoGuardado.turno, fase.dado).length >= 2;
    }
    if (fase.tipo === 'elegir-premio') {
      return Logica.movimientosPremio(
        estadoGuardado, estadoGuardado.turno,
        fase.premio).length >= 2;
    }
    if (fase.tipo === 'premio-automatico') {
      return Logica.movimientosPremio(
        estadoGuardado, estadoGuardado.turno, fase.premio)
        .some(function (mov) { return mov.ficha === fase.ficha; });
    }
    if (fase.tipo === 'sin-movimiento') {
      return Logica.movimientosPosibles(
        estadoGuardado, estadoGuardado.turno, fase.dado).length === 0;
    }
    return true;
  }

  // Lee la partida guardada y la valida entera. Si está
  // dañada o ya no cuadra, se descarta (guardado.js la
  // borra) y no se ofrece continuar. No deja las reglas
  // cambiadas: restaura las que hubiera al entrar.
  function leerGuardadaValida() {
    if (!window.GuardadoParchis) return null;
    var datos = window.GuardadoParchis.cargar(window.localStorage);
    if (!datos) return null;
    var reglasPrevias = reglasActuales();
    aplicarReglas(datos.reglas);
    var vale = faseTieneSentido(datos);
    aplicarReglas(reglasPrevias);
    if (!vale) {
      window.GuardadoParchis.borrar(window.localStorage);
      return null;
    }
    return datos;
  }

  function nombreColor(indiceColor) {
    return t('color.' + Logica.COLORES[indiceColor].id);
  }
  function nombreColorMinus(indiceColor) {
    return t('colorMinus.' + Logica.COLORES[indiceColor].id);
  }
  function nombreDe(indiceColor) {
    if (modo === 'local' || modo === 'local2') {
      return nombreColor(indiceColor);
    }
    return indiceColor === 0
      ? t('jugador.tuAmarillo')
      : t('jugador.maquina', { color: nombreColorMinus(indiceColor) });
  }

  function esTurnoMaquina() {
    return modo === 'maquina' && estado.turno !== 0;
  }

  function programar(fn, ms) {
    var partida = numeroPartida;
    var id = setTimeout(function () {
      if (partida !== numeroPartida) return; // partida vieja: se descarta
      fn();
    }, ms);
    temporizadores.push(id);
    return id;
  }

  function cancelarTemporizadores() {
    temporizadores.forEach(function (id) { clearTimeout(id); });
    temporizadores = [];
  }

  // --- Dibujar el tablero una sola vez ---
  // Las casillas salen de logica.js: la pantalla no decide
  // dónde va cada una, solo la pinta donde la lógica dice.
  function dibujarTablero() {
    if (tableroDibujado) return;
    tableroDibujado = true;
    var rejilla = $('rejillaParchis');

    // Las cuatro casas, en las esquinas (8 x 8 cada una).
    var esquinas = [
      { fila: 1, columna: 12 },  // amarillo, arriba a la derecha
      { fila: 1, columna: 1 },   // azul, arriba a la izquierda
      { fila: 12, columna: 1 },  // rojo, abajo a la izquierda
      { fila: 12, columna: 12 }  // verde, abajo a la derecha
    ];
    Logica.COLORES.forEach(function (color, indice) {
      var casa = document.createElement('div');
      casa.className = 'casa casa-' + color.id;
      casa.style.gridRow = esquinas[indice].fila + ' / span 8';
      casa.style.gridColumn = esquinas[indice].columna + ' / span 8';
      var rotulo = document.createElement('span');
      rotulo.className = 'rotulo-casa';
      var simboloCasa = document.createElement('span');
      simboloCasa.className = 'simbolo-casa';
      simboloCasa.textContent = SIMBOLOS[indice] + ' ';
      rotulo.appendChild(simboloCasa);
      var nombreCasa = document.createElement('span');
      nombreCasa.textContent = nombreColor(indice);
      nombresCasa[indice] = nombreCasa;
      rotulo.appendChild(nombreCasa);
      casa.appendChild(rotulo);
      rejilla.appendChild(casa);
    });

    // La meta, en el centro (3 x 3), con los cuatro colores.
    var meta = document.createElement('div');
    meta.className = 'meta-centro';
    meta.style.gridRow = '9 / span 3';
    meta.style.gridColumn = '9 / span 3';
    rotuloMeta = document.createElement('span');
    rotuloMeta.textContent = t('tablero.meta');
    meta.appendChild(rotuloMeta);
    rejilla.appendChild(meta);
    elementosCasilla['9,9'] = meta; // destino al llegar a meta

    // El recorrido común: 68 casillas numeradas. Las salidas
    // van del color de su jugador y los seguros llevan ★.
    for (var casilla = 1; casilla <= 68; casilla++) {
      var coord = Logica.coordenadaCasilla(casilla);
      var elemento = document.createElement('div');
      var clase = 'casilla-parchis';
      Logica.COLORES.forEach(function (color) {
        if (color.salida === casilla) clase += ' salida-' + color.id;
      });
      if (Logica.esSeguro(casilla)) clase += ' seguro';
      elemento.className = clase;
      elemento.style.gridRow = String(coord.fila + 1);
      elemento.style.gridColumn = String(coord.columna + 1);
      elementosCasilla[coord.fila + ',' + coord.columna] = elemento;
      elemento.setAttribute('aria-label', t(
        Logica.esSeguro(casilla)
          ? 'tablero.casillaSeguro' : 'tablero.casilla',
        { casilla: casilla }));
      casillasConTexto.push({ elemento: elemento, casilla: casilla });
      var numero = document.createElement('span');
      numero.className = 'numero-casilla';
      numero.textContent = String(casilla);
      elemento.appendChild(numero);
      if (Logica.esSeguro(casilla)) {
        var estrella = document.createElement('span');
        estrella.className = 'estrella-seguro';
        estrella.textContent = '★';
        elemento.appendChild(estrella);
      }
      rejilla.appendChild(elemento);
    }

    // Los pasillos de meta: 7 casillas de cada color.
    Logica.COLORES.forEach(function (color, indiceColor) {
      Logica.PASILLOS[color.id].forEach(function (coord) {
        var elemento = document.createElement('div');
        elemento.className = 'casilla-parchis pasillo-' + color.id;
        elemento.style.gridRow = String(coord.fila + 1);
        elemento.style.gridColumn = String(coord.columna + 1);
        elementosCasilla[coord.fila + ',' + coord.columna] = elemento;
        elemento.setAttribute('aria-label', t('tablero.pasillo',
          { color: nombreColorMinus(indiceColor) }));
        casillasConTexto.push(
          { elemento: elemento, pasilloDe: indiceColor });
        rejilla.appendChild(elemento);
      });
    });

    // Las 16 fichas, como botones sobre el tablero: en tu
    // turno tocas la ficha que quieres mover.
    var marco = $('marcoParchis');
    Logica.COLORES.forEach(function (color, indiceColor) {
      elementosFicha[indiceColor] = [];
      for (var ficha = 0; ficha < 4; ficha++) {
        (function (indiceColor, ficha) {
          var boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'ficha-parchis ficha-' + color.id;
          var simbolo = document.createElement('span');
          simbolo.className = 'simbolo-ficha';
          simbolo.textContent = SIMBOLOS[indiceColor];
          boton.appendChild(simbolo);
          var numeroFicha = document.createElement('span');
          numeroFicha.className = 'numero-ficha';
          numeroFicha.textContent = String(ficha + 1);
          boton.appendChild(numeroFicha);
          boton.setAttribute('aria-label', t('ficha.nombre', {
            numero: ficha + 1, color: nombreColorMinus(indiceColor)
          }));
          boton.onclick = function () { tocarFicha(indiceColor, ficha); };
          marco.appendChild(boton);
          elementosFicha[indiceColor][ficha] = boton;
        })(indiceColor, ficha);
      }
    });
  }

  // Dónde iría una ficha, en palabras, para el lector de
  // pantalla: casilla, seguro, pasillo, meta y si comería.
  function descripcionDestino(color, mov) {
    var donde;
    if (mov.tipo === 'salir') {
      donde = t('destino.salida',
                { casilla: Logica.COLORES[color].salida });
    } else if (mov.hasta === Logica.META) {
      donde = t('destino.meta');
    } else if (mov.hasta >= Logica.PASILLO_DESDE) {
      donde = t('destino.pasillo');
    } else {
      var casilla = Logica.casillaComun(color, mov.hasta);
      donde = t(Logica.esSeguro(casilla)
                  ? 'destino.casillaSeguro' : 'destino.casilla',
                { casilla: casilla });
    }
    if (mov.captura && mov.captura.length > 0) {
      donde += t('destino.come', {
        jugadores: mov.captura.map(function (comida) {
          return nombreDe(comida.color);
        }).join(t('destino.union'))
      });
    }
    if (mov.tipo === 'premio') {
      donde += t('destino.premio', { premio: mov.cantidad });
    }
    return donde;
  }

  // Textos fijos del tablero (casas, meta, casillas y
  // pasillos): se repintan al cambiar de idioma, también en
  // mitad de partida, sin tocar el estado.
  function actualizarTextosTablero() {
    nombresCasa.forEach(function (elemento, indice) {
      if (elemento) elemento.textContent = nombreColor(indice);
    });
    if (rotuloMeta) rotuloMeta.textContent = t('tablero.meta');
    casillasConTexto.forEach(function (item) {
      if (item.pasilloDe !== undefined) {
        item.elemento.setAttribute('aria-label', t('tablero.pasillo',
          { color: nombreColorMinus(item.pasilloDe) }));
      } else {
        item.elemento.setAttribute('aria-label', t(
          Logica.esSeguro(item.casilla)
            ? 'tablero.casillaSeguro' : 'tablero.casilla',
          { casilla: item.casilla }));
      }
    });
  }

  // --- Pintar: la pantalla refleja el estado, nunca al revés ---
  function pintarFichas() {
    // Destinos marcados (tanda 14): mientras eliges ficha,
    // la casilla a la que iría cada una se marca en el
    // tablero; en rojo si al caer comería a alguien. Así
    // se decide viendo el resultado, no contando casillas.
    Object.keys(elementosCasilla).forEach(function (clave) {
      elementosCasilla[clave].classList.remove('destino-posible');
      elementosCasilla[clave].classList.remove('destino-captura');
      // Quitar la marca de símbolo del destino anterior.
      var marcaVieja = marcasDestino[clave];
      if (marcaVieja && marcaVieja.parentNode) {
        marcaVieja.parentNode.removeChild(marcaVieja);
      }
      delete marcasDestino[clave];
    });
    if (esperandoEleccion) {
      esperandoEleccion.forEach(function (mov) {
        var coordDestino = Logica.coordenadaDe(
          estado.turno, mov.hasta, mov.ficha);
        var casillaDestino = elementosCasilla[
          coordDestino.fila + ',' + coordDestino.columna];
        if (casillaDestino) {
          casillaDestino.classList.add('destino-posible');
          var come = mov.captura && mov.captura.length > 0;
          if (come) casillaDestino.classList.add('destino-captura');
          // Símbolo del destino para la ayuda para daltonismo:
          // ◎ si solo llega, ✕ si además comería. Así no se
          // distingue solo por el anillo dorado o rojo.
          // Una sola marca por casilla aunque varias fichas
          // vayan al mismo sitio (p. ej. salir de casa): si
          // alguna comería, manda la ✕.
          var claveDestino = coordDestino.fila + ',' +
            coordDestino.columna;
          var marca = marcasDestino[claveDestino];
          if (!marca) {
            marca = document.createElement('span');
            marca.className = 'marca-destino';
            marca.textContent = '◎';
            casillaDestino.appendChild(marca);
            marcasDestino[claveDestino] = marca;
          }
          if (come) {
            marca.classList.add('marca-captura');
            marca.textContent = '✕';
          }
        }
      });
    }

    // Si varias fichas comparten casilla se apartan en un
    // mini-cuadrado de 2 x 2 para que se vean todas.
    var grupos = {};
    Logica.COLORES.forEach(function (color, indiceColor) {
      visual[indiceColor].forEach(function (progreso, ficha) {
        var coord = Logica.coordenadaDe(indiceColor, progreso, ficha);
        var clave = coord.fila + ',' + coord.columna;
        if (!grupos[clave]) grupos[clave] = [];
        grupos[clave].push({ color: indiceColor, ficha: ficha, coord: coord });
      });
    });

    Object.keys(grupos).forEach(function (clave) {
      var grupo = grupos[clave];
      grupo.forEach(function (item, posicion) {
        var elemento = elementosFicha[item.color][item.ficha];
        var desplazamientoX = 0;
        var desplazamientoY = 0;
        if (grupo.length > 1) {
          desplazamientoX = (posicion % 2 === 0 ? -22 : 22);
          desplazamientoY = (posicion < 2 ? -22 : 22);
        }
        elemento.style.left =
          ((item.coord.columna + 0.5) / Logica.COLUMNAS * 100) + '%';
        elemento.style.top =
          ((item.coord.fila + 0.5) / Logica.FILAS * 100) + '%';
        elemento.style.transform = 'translate(calc(-50% + ' +
          desplazamientoX + '%), calc(-50% + ' + desplazamientoY + '%))';
        var puedeMoverse = !!esperandoEleccion &&
          esperandoEleccion.some(function (mov) {
            return estado.turno === item.color && mov.ficha === item.ficha;
          });
        // Barrera: dos fichas del mismo color en la misma
        // casilla del recorrido se marcan con un anillo.
        var progresoVisual = visual[item.color][item.ficha];
        var enBarrera = progresoVisual >= 0 &&
          progresoVisual < Logica.PASILLO_DESDE &&
          grupo.filter(function (otro) {
            return otro.color === item.color;
          }).length >= 2;
        elemento.classList.toggle('en-barrera', enBarrera);
        elemento.classList.toggle('inactiva', !juega(item.color));
        elemento.classList.toggle('puede-moverse', puedeMoverse);
        elemento.classList.toggle('de-turno',
          partidaEnCurso && estado.turno === item.color);
        // La última ficha movida lleva un punto blanco: con
        // tres máquinas tirando seguidas se ve quién se ha
        // movido sin leer todos los mensajes.
        elemento.classList.toggle('recien-movida', !!ultimaMovida &&
          ultimaMovida.color === item.color &&
          ultimaMovida.ficha === item.ficha);
        elemento.disabled = !puedeMoverse;
        // Etiqueta para lector de pantalla: dónde está.
        var casillaVisual = (progresoVisual >= 0 &&
            progresoVisual < Logica.PASILLO_DESDE)
          ? Logica.casillaComun(item.color, progresoVisual) : null;
        var donde = progresoVisual === Logica.EN_CASA
          ? t('ficha.enCasa')
          : progresoVisual === Logica.META ? t('ficha.enMeta')
          : progresoVisual >= Logica.PASILLO_DESDE
            ? t('ficha.enPasillo')
            : t(Logica.esSeguro(casillaVisual)
                  ? 'ficha.enCasillaSeguro' : 'ficha.enCasilla',
                { casilla: casillaVisual });
        var destinoTexto = '';
        if (puedeMoverse) {
          var movElegible = esperandoEleccion.filter(function (mov) {
            return mov.ficha === item.ficha;
          })[0];
          if (movElegible) {
            destinoTexto = t('ficha.puedeMoverse', {
              destino: descripcionDestino(item.color, movElegible)
            });
          }
        }
        elemento.setAttribute('aria-label', t('ficha.etiqueta', {
          numero: item.ficha + 1,
          color: nombreColorMinus(item.color),
          simbolo: SIMBOLOS[item.color],
          donde: donde,
          destino: destinoTexto
        }));
      });
    });
  }

  function textoDetalle(indiceColor) {
    var enCasa = 0;
    var enMeta = 0;
    estado.fichas[indiceColor].forEach(function (progreso) {
      if (progreso === Logica.EN_CASA) enCasa++;
      if (progreso === Logica.META) enMeta++;
    });
    return t('partida.detalle', { casa: enCasa, meta: enMeta });
  }

  // Caras del dado: qué puntos se encienden en la rejilla 3x3.
  var CARAS = {
    1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };

  function pintarDado(cara) {
    dadoActual = cara;
    var dado = $('dado');
    var puntos = dado.children;
    for (var i = 0; i < puntos.length; i++) {
      puntos[i].classList.toggle('encendido',
        CARAS[cara].indexOf(i) !== -1);
    }
    dado.setAttribute('aria-label',
      t('partida.dadoTocar', { cara: cara }));
  }

  function pintar() {
    pintarFichas();
    Logica.COLORES.forEach(function (color, indice) {
      $('nombre' + indice).textContent = nombreDe(indice);
      $('detalle' + indice).textContent = textoDetalle(indice);
      $('victorias' + indice).textContent = String(victorias[indice]);
      $('caja' + indice).classList.toggle('de-turno',
        partidaEnCurso && estado.turno === indice);
      $('caja' + indice).classList.toggle('inactiva', !juega(indice));
      var enCasa = 0, enMeta = 0;
      estado.fichas[indice].forEach(function (progreso) {
        if (progreso === Logica.EN_CASA) enCasa++;
        if (progreso === Logica.META) enMeta++;
      });
      $('caja' + indice).setAttribute('aria-label',
        t('marcador.etiqueta', {
          jugador: nombreDe(indice),
          simbolo: SIMBOLOS[indice],
          turno: (partidaEnCurso && estado.turno === indice)
            ? t('marcador.esSuTurno') : '',
          casa: enCasa,
          meta: enMeta,
          victorias: victorias[indice]
        }));
      if (!juega(indice)) {
        $('nombre' + indice).textContent = t('jugador.noJuega',
          { color: nombreColor(indice) });
        $('detalle' + indice).textContent = '—';
      }
    });
    $('btnOtraPartida').classList.toggle('oculta', partidaEnCurso);
    pintarBotonDado();
  }

  function pintarBotonDado() {
    var puedeTirar = partidaEnCurso && !ocupado &&
      !esperandoEleccion && !esTurnoMaquina() &&
      estado.ganador === null;
    $('btnTirar').disabled = !puedeTirar;
    $('dado').disabled = !puedeTirar;
    $('btnTirar').textContent = esTurnoMaquina()
      ? t('partida.tiraJugador', { jugador: nombreDe(estado.turno) })
      : t('partida.tirarDado');
    // El dado se anuncia con su valor; «tócalo para tirar»
    // solo cuando de verdad se puede tocar.
    $('dado').setAttribute('aria-label', puedeTirar
      ? t('partida.dadoTocar', { cara: dadoActual })
      : t('partida.dado', { cara: dadoActual }));
  }

  function decirTurno(mensaje) {
    $('turnoTexto').textContent = partidaEnCurso
      ? t('partida.turnoDe', { jugador: nombreDe(estado.turno) })
      : '';
    if (mensaje !== undefined) $('mensajeTexto').textContent = mensaje;
  }

  // --- El flujo de una tirada ---
  function tirar() {
    if (!partidaEnCurso || ocupado || esperandoEleccion ||
        estado.ganador !== null) return;
    ocupado = true;
    pintarBotonDado();
    window.Sonidos.dado();

    // Primero se decide el resultado y luego rueda enseñando
    // caras, como en la oca: lo que sale es lo que se juega.
    var resultado = Logica.tirarDado(Math.random);
    // Y se guarda ya, antes de mover: si se cierra justo
    // ahora, al volver sigue el turno de quien tiró con ese
    // dado ya tirado, sin volver a tirar.
    establecerFase({ tipo: 'dado-pendiente', dado: resultado });
    if (menosMovimiento()) {
      // Sin rodar: se enseña el resultado y se juega ya.
      pintarDado(resultado);
      resolverTirada(resultado);
      return;
    }
    var carasVistas = 0;
    var totalCaras = Math.max(1, Math.round(MS_DADO / MS_CARA_DADO));
    function rodar() {
      carasVistas++;
      if (carasVistas < totalCaras) {
        pintarDado(Logica.tirarDado(Math.random));
        programar(rodar, ms(MS_CARA_DADO));
      } else {
        pintarDado(resultado);
        resolverTirada(resultado);
      }
    }
    rodar();
  }

  function castigadaTexto(castigo) {
    return t(castigo.ficha === null
      ? 'mensaje.castigoSinFichas' : 'mensaje.castigoFicha');
  }

  function resolverTirada(dado) {
    estado.tiradas++;
    var color = estado.turno;

    // Tres seises seguidos: con el tercero no se mueve, la
    // ficha más adelantada vuelve a casa y el turno pasa
    // (registrarTirada ya ha pasado el turno).
    var castigo = Logica.registrarTirada(estado, dado);
    if (castigo) {
      establecerFase({ tipo: 'castigo', dado: dado, color: color,
                       ficha: castigo.ficha });
      visual = copiarFichas(estado.fichas);
      pintar();
      decirTurno(t('mensaje.tresSeises', {
        jugador: nombreDe(color), dado: dado,
        castigo: castigadaTexto(castigo)
      }));
      window.Sonidos.castigo();
      programarTrasCastigo();
      return;
    }

    var movimientos = Logica.movimientosPosibles(estado, color, dado);

    if (movimientos.length === 0) {
      // Nadie puede moverse: se cuenta y pasa el turno
      // (con un 6 se repite igualmente, como manda la regla).
      establecerFase({ tipo: 'sin-movimiento', dado: dado });
      decirTurno(t('mensaje.sinMovimiento', {
        jugador: nombreDe(color), dado: dado,
        extra: dado === regla('repetirCon', 6)
          ? t('mensaje.repitePorDado', { dado: dado }) : ''
      }));
      window.Sonidos.error();
      programarTrasSinMovimiento(dado);
      return;
    }

    if (esTurnoMaquina()) {
      var elegido = Logica.elegirMovimientoMaquina(estado, color, dado);
      moverFicha(color, elegido, dado);
      return;
    }

    // Turno de persona: a elegir ficha tocándola. Si solo
    // hay una que pueda moverse, se mueve sola.
    if (movimientos.length === 1) {
      moverFicha(color, movimientos[0], dado);
      return;
    }
    ocupado = false;
    esperandoEleccion = movimientos;
    establecerFase({ tipo: 'elegir-ficha', dado: dado });
    decirTurno(t('mensaje.eligeFicha', { dado: dado }));
    pintar();
  }

  // Pausas tras el castigo y tras una tirada sin movimiento:
  // las mismas al jugar y al continuar una guardada en esa
  // fase, para que el turno pase una sola vez.
  function programarTrasCastigo() {
    programar(function () {
      ocupado = false;
      establecerFase({ tipo: 'tirar' });
      siguienteTurno();
    }, ms(MS_PAUSA));
  }

  function programarTrasSinMovimiento(dado) {
    programar(function () {
      ocupado = false;
      Logica.decidirTurno(estado, dado);
      establecerFase({ tipo: 'tirar' });
      siguienteTurno();
    }, ms(MS_PAUSA));
  }

  function tocarFicha(indiceColor, ficha) {
    if (!esperandoEleccion || indiceColor !== estado.turno) return;
    var elegido = null;
    esperandoEleccion.forEach(function (mov) {
      if (mov.ficha === ficha) elegido = mov;
    });
    if (!elegido) return;
    var dado = dadoActual;
    esperandoEleccion = null;
    ocupado = true;
    moverFicha(indiceColor, elegido, dado);
  }

  // Mueve la ficha andando casilla a casilla (salir de casa
  // es un salto directo a la salida) y al llegar aplica el
  // resultado entero: capturas, meta y fin de partida.
  function moverFicha(color, movimiento, dado) {
    ultimaMovida = { color: color, ficha: movimiento.ficha };
    var resultado = Logica.aplicarMovimiento(estado, color, movimiento);
    // Guardar con el movimiento ya aplicado y su resultado:
    // si se cierra mientras la ficha anda, al volver se
    // termina este mismo movimiento (premio incluido).
    establecerFase({
      tipo: 'movimiento', dado: dado,
      resultado: {
        color: resultado.color, ficha: resultado.ficha,
        desde: resultado.desde, hasta: resultado.hasta,
        tipo: resultado.tipo, cantidad: resultado.cantidad,
        captura: resultado.captura.map(function (comida) {
          return { color: comida.color, ficha: comida.ficha };
        }),
        formaBarrera: resultado.formaBarrera,
        abreBarrera: resultado.abreBarrera,
        premio: resultado.premio, gana: resultado.gana
      }
    });
    decirTurno(movimiento.tipo === 'premio'
      ? t('mensaje.cuentaPremio', {
          jugador: nombreDe(color), premio: movimiento.cantidad })
      : t('mensaje.saca', { jugador: nombreDe(color), dado: dado }));

    if (movimiento.tipo === 'salir') {
      visual[color][movimiento.ficha] = movimiento.hasta;
      window.Sonidos.salir();
      pintarFichas();
      programar(function () { terminarMovimiento(resultado, dado); },
                ms(MS_PAUSA));
      return;
    }

    if (menosMovimiento()) {
      // Sin andar paso a paso: la ficha aparece en su destino
      // y se deja la pausa de leer, según la velocidad.
      visual[color][movimiento.ficha] = movimiento.hasta;
      pintarFichas();
      programar(function () { terminarMovimiento(resultado, dado); },
                ms(MS_PAUSA));
      return;
    }

    var progresoVisual = movimiento.desde;
    // Un premio de 20 andando a paso normal tardaría 4
    // segundos: el paso se acelera según la distancia para
    // que ningún movimiento pase de ~1,2 segundos andando.
    var distancia = movimiento.hasta - movimiento.desde;
    var msPaso = Math.max(25, ms(Math.min(MS_PASO,
      Math.max(55, 1200 / distancia))));
    function paso() {
      progresoVisual++;
      visual[color][movimiento.ficha] = progresoVisual;
      window.Sonidos.paso();
      pintarFichas();
      if (progresoVisual < movimiento.hasta) {
        programar(paso, msPaso);
      } else {
        terminarMovimiento(resultado, dado);
      }
    }
    paso();
  }

  function terminarMovimiento(resultado, dado) {
    // La pantalla se pone al día con la verdad del motor:
    // las fichas comidas vuelven a su casa ahora.
    visual = copiarFichas(estado.fichas);

    var mensaje = '';
    if (resultado.tipo === 'salir') {
      mensaje = t('mensaje.saleCasa',
        { jugador: nombreDe(resultado.color) });
    } else if (resultado.hasta === Logica.META) {
      mensaje = t('mensaje.meteMeta',
        { jugador: nombreDe(resultado.color) });
      window.Sonidos.meta();
    } else if (resultado.tipo === 'pasillo' ||
               (resultado.tipo === 'premio' &&
                resultado.hasta >= Logica.PASILLO_DESDE)) {
      mensaje = t('mensaje.entraPasillo',
        { jugador: nombreDe(resultado.color) });
      window.Sonidos.acierto();
    }
    if (resultado.captura.length > 0) {
      var comidos = resultado.captura.map(function (comida) {
        return nombreDe(comida.color);
      }).join(t('destino.union'));
      mensaje = t('mensaje.come', {
        jugador: nombreDe(resultado.color), comidos: comidos });
      window.Sonidos.captura();
    }
    if (resultado.formaBarrera) {
      mensaje += (mensaje ? ' ' : '') + t('mensaje.barrera',
        { jugador: nombreDe(resultado.color) });
      if (resultado.captura.length === 0 &&
          resultado.hasta !== Logica.META) {
        window.Sonidos.barrera();
      }
    }
    // Caer en seguro se cuenta y suena suave: es la casilla
    // donde nadie te puede comer, y conviene reconocerla.
    if (resultado.captura.length === 0 && !resultado.formaBarrera &&
        resultado.tipo !== 'salir' &&
        resultado.hasta >= 0 &&
        resultado.hasta < Logica.PASILLO_DESDE &&
        Logica.esSeguro(Logica.casillaComun(
          resultado.color, resultado.hasta))) {
      mensaje += (mensaje ? ' ' : '') + t('mensaje.seguro');
      window.Sonidos.seguro();
    }

    ocupado = false;
    pintar();

    if (resultado.gana) {
      decirTurno(mensaje);
      terminarPartida(resultado.color);
      return;
    }

    // Premio de 20 al comer o de 10 al llegar a meta: se
    // cuenta antes de decidir el turno, y puede encadenar
    // otro premio si ese movimiento come o llega a meta.
    if (resultado.premio !== null && resultado.premio !== undefined) {
      var premio = resultado.premio;
      var movimientos = Logica.movimientosPremio(
        estado, resultado.color, premio);
      if (movimientos.length === 0) {
        mensaje += (mensaje ? ' ' : '') +
          t('mensaje.premioPerdido', { premio: premio });
      } else if (esTurnoMaquina()) {
        window.Sonidos.premio();
        decirTurno(mensaje + ' ' + t('mensaje.premioPara', {
          premio: premio, jugador: nombreDe(resultado.color) }));
        ocupado = true;
        pintarBotonDado();
        var elegido = Logica.elegirMovimientoPremio(
          estado, resultado.color, premio);
        establecerFase({ tipo: 'premio-automatico', dado: dado,
                         premio: premio, ficha: elegido.ficha });
        programar(function () {
          moverFicha(resultado.color, elegido, dado);
        }, ms(MS_PAUSA));
        return;
      } else if (movimientos.length === 1) {
        window.Sonidos.premio();
        decirTurno(mensaje + ' ' +
          t('mensaje.premioSoloUna', { premio: premio }));
        ocupado = true;
        pintarBotonDado();
        establecerFase({ tipo: 'premio-automatico', dado: dado,
                         premio: premio,
                         ficha: movimientos[0].ficha });
        programar(function () {
          moverFicha(resultado.color, movimientos[0], dado);
        }, ms(MS_PAUSA));
        return;
      } else {
        window.Sonidos.premio();
        esperandoEleccion = movimientos;
        establecerFase({ tipo: 'elegir-premio', dado: dado,
                         premio: premio });
        decirTurno(mensaje + ' ' +
          t('mensaje.premioElige', { premio: premio }));
        pintar();
        return;
      }
    }

    if (dado === regla('repetirCon', 6)) {
      mensaje += (mensaje ? ' ' : '') +
        t('mensaje.repite', { dado: dado });
    }
    decirTurno(mensaje);
    Logica.decidirTurno(estado, dado);
    establecerFase({ tipo: 'tirar' });
    programar(siguienteTurno, ms(MS_PAUSA));
  }

  function siguienteTurno(prefijo) {
    if (!partidaEnCurso || estado.ganador !== null) return;
    pintar();
    decirTurno((prefijo ? prefijo + ' ' : '') + (esTurnoMaquina()
      ? t('mensaje.leToca', { jugador: nombreDe(estado.turno) })
      : (modo === 'maquina'
          ? t('mensaje.teToca')
          : t('mensaje.tiraJugador',
              { jugador: nombreDe(estado.turno) }))));
    if (esTurnoMaquina()) {
      programar(tirar, ms(MS_ESPERA_MAQUINA));
    }
  }

  function terminarPartida(colorGanador) {
    partidaEnCurso = false;
    // Al terminar, el guardado se borra solo: ya no hay
    // partida a medias que continuar.
    borrarGuardada();
    victorias[colorGanador]++;
    pintar();
    decirTurno(t('mensaje.gana',
      { jugador: nombreDe(colorGanador) }));
    window.Sonidos.fin();
    if (avisos && avisos.fin) {
      avisos.fin(
        t('mensaje.ganaTitulo', { jugador: nombreDe(colorGanador) }),
        t('mensaje.ganaTexto', {
          fichas: regla('fichasPorColor', 4),
          tiradas: estado.tiradas
        }));
    }
  }

  function nuevaPartida() {
    numeroPartida++;
    cancelarTemporizadores();
    // Partida nueva: mandan las reglas de la configuración,
    // no las de una partida continuada anterior. Y la
    // guardada que hubiera queda sustituida por esta.
    aplicarReglas(reglasDeFabrica);
    estado = Logica.nuevoEstado(abrePartida, jugadoresDelModo());
    visual = copiarFichas(estado.fichas);
    partidaEnCurso = true;
    ocupado = false;
    esperandoEleccion = null;
    ultimaMovida = null;
    pintarDado(6);
    establecerFase({ tipo: 'tirar' });
    pintar();
    decirTurno(t('mensaje.empieza', {
      jugador: nombreDe(estado.turno),
      salirCon: regla('salirCon', 5)
    }));
    if (esTurnoMaquina()) programar(tirar, ms(MS_ESPERA_MAQUINA));
  }

  // --- Continuar la partida guardada ---
  // Se entra en la fase guardada tal cual: el dado ya tirado
  // no se vuelve a tirar, la elección de ficha o de premio
  // se recalcula con ese dado (fichas movibles y destinos
  // incluidos) y un movimiento a medias se termina. El
  // mensaje anuncia que se continúa, para el lector de
  // pantalla igual que en pantalla.
  function reanudarFase(fase) {
    visual = copiarFichas(estado.fichas);
    esperandoEleccion = null;
    pintarDado(fase.dado || dadoActual);
    guardarPartida(); // la misma fase, ya normalizada
    var continuada = t('mensaje.continuada');

    if (fase.tipo === 'tirar') {
      ocupado = false;
      siguienteTurno(continuada);
      return;
    }
    if (fase.tipo === 'dado-pendiente') {
      ocupado = true;
      pintar();
      decirTurno(t('mensaje.continuadaDado', { dado: fase.dado }));
      programar(function () { resolverTirada(fase.dado); },
                ms(MS_PAUSA));
      return;
    }
    if (fase.tipo === 'elegir-ficha') {
      ocupado = false;
      esperandoEleccion = Logica.movimientosPosibles(
        estado, estado.turno, fase.dado);
      pintar();
      decirTurno(continuada + ' ' +
                 t('mensaje.eligeFicha', { dado: fase.dado }));
      return;
    }
    if (fase.tipo === 'elegir-premio') {
      ocupado = false;
      esperandoEleccion = Logica.movimientosPremio(
        estado, estado.turno, fase.premio);
      pintar();
      decirTurno(continuada + ' ' +
                 t('mensaje.premioElige', { premio: fase.premio }));
      return;
    }
    if (fase.tipo === 'premio-automatico') {
      ocupado = true;
      pintar();
      decirTurno(continuada + ' ' + t('mensaje.premioPara', {
        premio: fase.premio, jugador: nombreDe(estado.turno)
      }));
      var movimientos = Logica.movimientosPremio(
        estado, estado.turno, fase.premio);
      var elegido = movimientos.filter(function (mov) {
        return mov.ficha === fase.ficha;
      })[0];
      programar(function () {
        moverFicha(estado.turno, elegido, fase.dado);
      }, ms(MS_PAUSA));
      return;
    }
    if (fase.tipo === 'movimiento') {
      ocupado = true;
      pintar();
      decirTurno(continuada);
      var resultado = fase.resultado;
      programar(function () {
        terminarMovimiento(resultado, fase.dado);
      }, ms(MS_PAUSA));
      return;
    }
    if (fase.tipo === 'sin-movimiento') {
      ocupado = true;
      pintar();
      decirTurno(continuada + ' ' + t('mensaje.sinMovimiento', {
        jugador: nombreDe(estado.turno), dado: fase.dado,
        extra: fase.dado === regla('repetirCon', 6)
          ? t('mensaje.repitePorDado', { dado: fase.dado }) : ''
      }));
      programarTrasSinMovimiento(fase.dado);
      return;
    }
    if (fase.tipo === 'castigo') {
      ocupado = true;
      pintar();
      decirTurno(continuada + ' ' + t('mensaje.tresSeises', {
        jugador: nombreDe(fase.color), dado: fase.dado,
        castigo: castigadaTexto(fase)
      }));
      window.Sonidos.castigo();
      programarTrasCastigo();
    }
  }

  function enlazarBotonesPartida() {
    $('btnTirar').onclick = tirar;
    $('dado').onclick = tirar;
    $('btnOtraPartida').onclick = function () {
      // Quien abre rota en cada partida, porque abrir da
      // ventaja (sales antes si te toca el 5).
      var activos = jugadoresDelModo();
      abrePartida = activos[
        (activos.indexOf(abrePartida) + 1) % activos.length];
      if (avisos && avisos.nuevaRonda) avisos.nuevaRonda();
      nuevaPartida();
    };
  }

  function pintarModo() {
    $('modoTexto').textContent = t(modo === 'local'
      ? 'partida.modoLocal'
      : (modo === 'local2'
          ? 'partida.modoLocal2' : 'partida.modoMaquina'));
  }

  // --- Contrato con la base ---
  window.Juego = {
    iniciar: function (modoElegido, ajustes, avisosDeLaBase) {
      modo = modoElegido;
      avisos = avisosDeLaBase;
      victorias = [0, 0, 0, 0];
      abrePartida = jugadoresDelModo()[0];
      dibujarTablero();
      pintarModo();
      enlazarBotonesPartida();
      // Empezar una partida nueva sustituye la guardada.
      nuevaPartida();
    },
    // Para el menú: si hay partida guardada válida, su
    // resumen (modo, turno y tiradas); si no, null y el
    // botón «Continuar partida» no se ofrece. Una guardada
    // dañada se descarta aquí sin bloquear el juego.
    resumenGuardada: function () {
      var datos = leerGuardadaValida();
      if (!datos) return null;
      return {
        modo: datos.modo,
        turno: datos.estado.turno,
        tiradas: datos.estado.tiradas,
        fase: datos.fase.tipo,
        dado: datos.fase.dado || null
      };
    },
    // Continuar la partida guardada con su modo, su
    // marcador y las reglas con las que empezó. Devuelve el
    // modo, o null si no había nada válido que continuar.
    continuar: function (avisosDeLaBase) {
      var datos = leerGuardadaValida();
      if (!datos) return null;
      numeroPartida++;
      cancelarTemporizadores();
      modo = datos.modo;
      avisos = avisosDeLaBase;
      aplicarReglas(datos.reglas);
      estado = {
        fichas: copiarFichas(datos.estado.fichas),
        jugadores: datos.estado.jugadores.slice(),
        turno: datos.estado.turno,
        ganador: datos.estado.ganador,
        tiradas: datos.estado.tiradas,
        seisesSeguidos: datos.estado.seisesSeguidos
      };
      victorias = datos.victorias.slice();
      abrePartida = datos.abrePartida;
      dadoActual = datos.dadoActual;
      ultimaMovida = datos.ultimaMovida;
      faseActual = datos.fase;
      partidaEnCurso = true;
      ocupado = false;
      esperandoEleccion = null;
      dibujarTablero();
      pintarModo();
      enlazarBotonesPartida();
      reanudarFase(datos.fase);
      return modo;
    },
    // Repintar sin tocar la partida: al volver de Ajustes en
    // mitad de juego (p. ej. tras activar la ayuda para
    // daltonismo), la pantalla se pone al día al momento.
    repintar: function () {
      dibujarTablero();
      actualizarTextosTablero();
      pintarModo();
      pintar();
      decirTurno();
    },
    // Salir al menú NO borra la guardada: desde ahí se
    // puede continuar. Solo se borra al terminar la partida
    // o al empezar otra nueva.
    detener: function () {
      numeroPartida++;
      cancelarTemporizadores();
      partidaEnCurso = false;
      ocupado = false;
      esperandoEleccion = null;
    },
    // Copia del estado para las pruebas y para depurar: la
    // verdad sigue viviendo en `estado`, esto solo la enseña.
    estadoActual: function () {
      return {
        fichas: copiarFichas(estado.fichas),
        jugadores: estado.jugadores.slice(),
        seisesSeguidos: estado.seisesSeguidos,
        turno: estado.turno,
        ganador: estado.ganador,
        tiradas: estado.tiradas,
        partidaEnCurso: partidaEnCurso,
        modo: modo,
        fase: faseActual.tipo,
        dadoActual: dadoActual,
        victorias: victorias.slice(),
        abrePartida: abrePartida,
        reglas: reglasActuales(),
        esperandoEleccion: esperandoEleccion
          ? esperandoEleccion.map(function (m) { return m.ficha; })
          : null
      };
    }
  };
})();
