/* ============================================================
   es.js — LOS TEXTOS EN ESPAÑOL DEL PARCHÍS
   ------------------------------------------------------------
   Aquí viven TODOS los textos que ve (o escucha con lector
   de pantalla) el jugador: menú, ajustes, cómo se juega,
   tablero, marcador, mensajes de la partida y carteles.

   Cada texto tiene una clave (p. ej. 'menu.ajustes') y el
   resto del juego pide el texto por su clave, nunca lo
   escribe suelto. Así, para traducir el juego basta con
   rellenar el archivo de ese idioma con las mismas claves.

   El español es el idioma de respaldo: si a otro idioma le
   falta un texto, ese texto sale en español mientras tanto.
   De momento los otros cinco idiomas están preparados pero
   sin rellenar, sin traducciones inventadas.

   Algunos textos llevan huecos entre llaves, como
   {premioCaptura}: el juego rellena el hueco con el número
   de las reglas de config.js, para que el texto y la regla
   digan siempre lo mismo.
   ============================================================ */

window.IDIOMAS_JUEGO = window.IDIOMAS_JUEGO || {};

window.IDIOMAS_JUEGO.es = {
  codigo: 'es',
  nombre: 'Español',
  textos: {
    // Nombre e identidad del juego
    'juego.titulo': 'El parchís',
    'version.etiqueta': 'Versión {numero}',
    'juego.subtitulo': 'El tablero clásico de 68 casillas y cuatro colores, con sus reglas completas: premio de {premioCaptura} al comer, barreras y tres seises. Tú eres el amarillo contra la máquina, o jugad en el mismo teléfono a 4 o 1 contra 1. Saca un {salirCon} para salir de casa y mete tus 4 fichas en la meta.',
    'juego.descripcion': 'El parchís clásico de 68 casillas y cuatro colores, con premio de {premioCaptura}, barreras y tres seises, contra la máquina o en local, gratis y sin conexión',

    // Menú de inicio
    'menu.continuar': 'Continuar partida',
    'menu.continuarDetalle': '{tiradas} tiradas',
    'menu.continuarAria': 'Continuar la partida guardada: {modo}, turno de {turno}, {tiradas} tiradas. La partida se guarda sola después de cada jugada',
    'menu.modoMaquinaCorto': 'contra la máquina',
    'menu.modoLocalCorto': '4 jugadores local',
    'menu.modoLocal2Corto': '1 contra 1 local',
    'menu.jugarMaquina': 'Tú (amarillo) contra la máquina',
    'menu.jugarLocal': '4 jugadores local',
    'menu.jugarLocal2': '1 contra 1 local (amarillo contra rojo)',
    'menu.online': 'Online',
    'menu.proximamente': 'Próximamente',
    'menu.ajustes': 'Ajustes',
    'menu.comoSeJuega': 'Cómo se juega',

    // Pantalla de ajustes
    'ajustes.titulo': 'Ajustes',
    'ajustes.idioma': 'Idioma',
    'ajustes.tema': 'Tema visual',
    'ajustes.velocidad': 'Velocidad de las fichas',
    'ajustes.daltonismo': 'Ayuda para daltonismo',
    'ajustes.sonidos': 'Sonidos',
    'ajustes.volumen': 'Volumen',

    // Temas visuales
    'tema.clasico': 'Clásico',
    'tema.oscuro': 'Oscuro',
    'tema.claro': 'Claro',
    'tema.tablero': 'Tablero de cartón',
    'tema.madera': 'Mesa de madera',

    // Velocidad de las fichas
    'velocidad.lenta': 'Lenta',
    'velocidad.normal': 'Normal',
    'velocidad.rapida': 'Rápida',

    // Botones que se repiten
    'comun.volver': 'Volver',
    'comun.salir': 'Salir',
    'comun.vale': 'Vale',

    // Colores (con mayúscula para nombres y en minúscula
    // para frases como «ficha del amarillo»)
    'color.amarillo': 'Amarillo',
    'color.azul': 'Azul',
    'color.rojo': 'Rojo',
    'color.verde': 'Verde',
    'colorMinus.amarillo': 'amarillo',
    'colorMinus.azul': 'azul',
    'colorMinus.rojo': 'rojo',
    'colorMinus.verde': 'verde',

    // Quién es quién en el marcador y en los mensajes
    'jugador.tuAmarillo': 'Tú (amarillo)',
    'jugador.maquina': 'Máquina {color}',
    'jugador.noJuega': '{color} (no juega)',

    // Cómo se juega (una frase por línea; los números de
    // las reglas salen de config.js)
    'comoSeJuega.titulo': 'Cómo se juega',
    'comoSeJuega.linea1': 'Cada jugador tiene su casa de color y 4 fichas. Contra la máquina tú eres el amarillo y ella lleva el azul, el rojo y el verde; en local, cada color lo mueve una persona por turnos en el mismo teléfono; en el 1 contra 1 local jugáis amarillo contra rojo y los otros dos colores no juegan.',
    'comoSeJuega.linea2': 'En tu turno, toca «Tirar el dado» (o el dado mismo, que se enciende con un anillo dorado cuando te toca). Si varias fichas pueden moverse, las que valen se iluminan y crecen un poco, y la casilla a la que iría cada una se marca en el tablero (en rojo si al caer comería a alguien): toca la ficha que quieras mover. Si solo vale una, se mueve sola. La última ficha movida lleva un punto blanco, para seguir la partida cuando tiran las máquinas.',
    'comoSeJuega.linea3': 'Para salir de casa hace falta un {salirCon} exacto: la ficha sale a tu casilla de salida (amarillo 5, azul 22, rojo 39, verde 56), salvo que tu salida esté bloqueada por una barrera. Si no sacas el {salirCon} y no tienes fichas fuera, pasas el turno.',
    'comoSeJuega.linea4': 'Con un {repetirCon} tiras otra vez. Pero ojo: si sacas tres seises seguidos en el mismo turno, con el tercero no mueves, tu ficha más adelantada vuelve a casa y pierdes el turno.',
    'comoSeJuega.linea5': 'Si caes en una casilla donde hay fichas rivales, las comes y vuelven a su casa, y cuentas un premio de {premioCaptura} con la ficha tuya que quieras de las que están fuera (también la que ha comido). El premio puede comer a su vez y dar otro premio.',
    'comoSeJuega.linea6': 'En los seguros (las 12 casillas con ★: 5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63 y 68, que son las salidas, las entradas a los pasillos y una más en cada brazo) nadie come a nadie: ahí se convive. Al caer en uno, el juego lo cuenta y suena suave.',
    'comoSeJuega.linea7': 'Dos fichas del mismo color juntas en una casilla del recorrido forman una barrera (se marcan con un anillo): nadie puede saltarla ni caer en ella, ni siquiera tus propias fichas. Con un {repetirCon} estás obligado a abrir tu barrera si se puede, moviendo una de sus dos fichas. En el pasillo de meta no hay barreras.',
    'comoSeJuega.linea8': 'Al dar la vuelta entera entras en tu pasillo de color (las 7 casillas de tu color que van al centro); ahí ya nadie puede comerte.',
    'comoSeJuega.linea9': 'A la meta del centro se llega con el número exacto: si te pasas, esa ficha no puede moverse con esa tirada. Al meter una ficha en la meta cuentas un premio de {premioMeta} con otra ficha tuya que esté fuera; si ninguna puede contarlo entero, el premio se pierde. Gana quien mete primero sus 4 fichas en la meta.',
    'comoSeJuega.linea10': 'El marcador dice de cada color cuántas fichas tiene en casa (🏠) y en la meta (🏁), y suma las partidas ganadas. Quien abre rota en cada partida.',
    'comoSeJuega.linea11': 'En Ajustes, la «Ayuda para daltonismo» pone un símbolo a cada color (amarillo ●, azul ▲, rojo ■ y verde ◆) en las fichas, las casas, las salidas, los pasillos y el marcador, marca el destino de cada ficha con ◎ (✕ si comería), señala la última ficha movida con un rombo y el turno con ▶, para no depender solo del color. Se puede cambiar en mitad de partida desde el botón de Ajustes de la partida, igual que el idioma. Si tu teléfono tiene activado «menos movimiento», el dado no rueda y las fichas saltan a su casilla sin andar paso a paso.',
    'comoSeJuega.linea12': 'En Ajustes puedes cambiar el idioma, el tema (clásico, oscuro, claro, tablero de cartón o mesa de madera), los sonidos y su volumen, y la velocidad de las fichas (lenta, normal o rápida): una partida a 4 es larga, y en rápida las máquinas tardan menos en tirar. Cada momento suena distinto: comer, el premio, formar barrera, caer en seguro, llegar a meta y los tres seises.',
    'comoSeJuega.linea13': 'La partida se guarda sola en tu teléfono después de cada jugada, también justo al tirar el dado: si sales o cierras el juego, al volver el menú te ofrece «Continuar partida» y sigues tal como estaba, con el mismo turno, el mismo dado ya tirado y el mismo marcador. Empezar una partida nueva sustituye la guardada, y al terminar una partida el guardado se borra solo.',

    // Pantalla de partida
    'partida.titulo': 'Partida',
    'partida.modoMaquina': 'Parchís · Tú (amarillo) contra la máquina',
    'partida.modoLocal': 'Parchís · 4 jugadores local',
    'partida.modoLocal2': 'Parchís · 1 contra 1 local (amarillo contra rojo)',
    'partida.otraPartida': 'Jugar otra partida',
    'partida.leyenda': 'Salir de casa: un {salirCon} · Con un {repetirCon} tiras otra vez (tres seises seguidos mandan tu ficha más adelantada a casa) · Comer cuenta {premioCaptura} y llegar a meta cuenta {premioMeta} · Dos fichas juntas son barrera: nadie pasa · ★ seguro: ahí no te comen. Al elegir ficha, su destino se marca en el tablero (en rojo si come; con la ayuda para daltonismo, ◎ destino y ✕ si comería). El detalle, en «Cómo se juega».',
    'partida.marcador': 'Marcador',
    'partida.tableroAria': 'Tablero de parchís: 68 casillas, cuatro casas de colores, pasillos de meta y la meta en el centro',
    'partida.tirarDado': '🎲 Tirar el dado',
    'partida.tiraJugador': '🎲 Tira {jugador}',
    'partida.dado': 'Dado: {cara}',
    'partida.dadoTocar': 'Dado: {cara}. Tócalo para tirar',
    'partida.turnoDe': 'Turno de {jugador}',
    'partida.detalle': '🏠 {casa} · 🏁 {meta}',

    // Tablero y fichas (lector de pantalla)
    'tablero.meta': 'META',
    'tablero.casilla': 'Casilla {casilla}',
    'tablero.casillaSeguro': 'Casilla {casilla} (seguro)',
    'tablero.pasillo': 'Pasillo de meta del {color}',
    'ficha.nombre': 'Ficha {numero} del {color}',
    'ficha.etiqueta': 'Ficha {numero} del {color} {simbolo}, {donde}{destino}',
    'ficha.enCasa': 'en casa',
    'ficha.enMeta': 'en la meta',
    'ficha.enPasillo': 'en su pasillo de meta',
    'ficha.enCasilla': 'en la casilla {casilla}',
    'ficha.enCasillaSeguro': 'en la casilla {casilla} (seguro)',
    'ficha.puedeMoverse': '. Se puede mover ahora: tócala. Iría {destino}',
    'destino.salida': 'a su casilla de salida, la {casilla} (seguro)',
    'destino.meta': 'a la meta',
    'destino.pasillo': 'a su pasillo de meta',
    'destino.casilla': 'a la casilla {casilla}',
    'destino.casillaSeguro': 'a la casilla {casilla} (seguro)',
    'destino.come': ' y comería a {jugadores}',
    'destino.premio': ' contando el premio de {premio}',
    'destino.union': ' y ',

    // Marcador (lector de pantalla)
    'marcador.etiqueta': '{jugador} {simbolo}{turno}: {casa} fichas en casa, {meta} en la meta, {victorias} partidas ganadas',
    'marcador.esSuTurno': ', es su turno',

    // Mensajes de la partida
    'mensaje.tresSeises': '{jugador} saca un {dado}. ¡Tres seises seguidos! {jugador}{castigo} y pierde el turno.',
    'mensaje.castigoSinFichas': ' no tiene fichas fuera que mandar a casa',
    'mensaje.castigoFicha': ': su ficha más adelantada vuelve a casa',
    'mensaje.sinMovimiento': '{jugador} saca un {dado} y no puede mover ninguna ficha.{extra}',
    'mensaje.repitePorDado': ' ¡Tira otra vez por el {dado}!',
    'mensaje.eligeFicha': 'Sacas un {dado}: toca la ficha que quieres mover.',
    'mensaje.cuentaPremio': '{jugador} cuenta el premio de {premio}.',
    'mensaje.saca': '{jugador} saca un {dado}.',
    'mensaje.saleCasa': '¡{jugador} sale de casa!',
    'mensaje.meteMeta': '¡{jugador} mete una ficha en la meta!',
    'mensaje.entraPasillo': '{jugador} entra en su pasillo de meta.',
    'mensaje.come': '¡{jugador} come a {comidos} y vuelve a casa!',
    'mensaje.barrera': '¡Barrera de {jugador}: nadie puede pasar!',
    'mensaje.seguro': 'Cae en seguro ★: ahí no le pueden comer.',
    'mensaje.premioPerdido': 'El premio de {premio} se pierde: ninguna ficha puede contarlo entero.',
    'mensaje.premioPara': 'Premio de {premio} para {jugador}.',
    'mensaje.premioSoloUna': 'Premio de {premio}: solo vale una ficha y se mueve sola.',
    'mensaje.premioElige': '¡Premio de {premio}! Toca la ficha que lo cuenta.',
    'mensaje.repite': 'Con el {dado}, tira otra vez.',
    'mensaje.leToca': 'Le toca a {jugador}.',
    'mensaje.teToca': 'Te toca: tira el dado.',
    'mensaje.tiraJugador': 'Tira el dado, {jugador}.',
    'mensaje.gana': '🏁 ¡{jugador} gana la partida!',
    'mensaje.ganaTitulo': '🏁 ¡{jugador} gana!',
    'mensaje.ganaTexto': 'Ha metido sus {fichas} fichas en la meta en {tiradas} tiradas entre todos. El marcador de victorias sigue sumando si jugáis otra.',
    'mensaje.empieza': 'Empieza {jugador}. Para salir de casa hace falta un {salirCon}.',
    'mensaje.continuada': 'Partida continuada.',
    'mensaje.continuadaDado': 'Partida continuada: ya se había sacado un {dado}, no hay que tirar otra vez.',

    // «Pasa el teléfono» (de la base común; en el parchís
    // no se usa, pero queda listo por si un día hace falta)
    'pasarTelefono.titulo': 'Pasa el teléfono',
    'pasarTelefono.texto': 'Pasa el teléfono a {jugador}',
    'pasarTelefono.listo': 'Ya estoy, ¡a jugar!'
  }
};
