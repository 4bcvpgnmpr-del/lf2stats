/* ScoutFlow · ✨ Crear jugadas y ejercicios con IA (solo para quien autorice el Worker)
   El botón solo aparece si WORKER_IA tiene dirección y el Worker dice que tu cuenta está permitida.
   La clave secreta de la IA NUNCA está aquí: vive en el Worker de Cloudflare. */
(function () {
  "use strict";
  var WORKER_IA = "https://scoutflowia.4bcvpgnmpr.workers.dev"; /* ← pega aquí la dirección del Worker, por ejemplo https://scoutflow-ia.TUUSUARIO.workers.dev */
  var CLAVE_GLO = "sf_ia_glosario", FILA_GLO = "_glosario_ia";
  var TIPOS_LINEA = ["corte", "bote", "pase", "pantalla", "tiro", "mueve", "entrega"], MOVEDORAS = ["corte", "bote", "pantalla", "mueve"];

  /* ===================== lo que la IA debe saber ===================== */
  /* jugadas modelo, escritas y revisadas a mano: la IA parte de ellas y el entrenador puede abrirlas directamente */
  var MODELOS = [{"claves": ["flex"], "nombre": "Flex (continuidad)", "tipo": "Ataque", "notas": "Ataque de continuidad. Corte flex: la jugadora del ala débil corre por la pintura pegada al bloqueo de fondo de la interior y busca el pase interior. Después, la que pasó baja a bloquear a la bloqueadora (screen the screener) y ésta sube al codo a recibir. Quien baja a poner el bloqueo sale a la esquina. Al cambiar el balón de lado, se repite la acción por el otro lado. Alternativas: la cortadora puede pasar por encima o por debajo del bloqueo según cómo la defienda; si niegan el pase al ala, se hace con bloqueo doble.", "pasos": [{"texto": "Colocación: base arriba, dos aleros en las alas y dos interiores en los bloqueos", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 9.5}, "o2": {"x": 12.6, "y": 6.6}, "o3": {"x": 2.4, "y": 6.6}, "o4": {"x": 9.95, "y": 3.0}, "o5": {"x": 5.05, "y": 3.0}}, "lineas": []}, {"texto": "o1 pasa al ala; o5 hace el bloqueo de fondo y o3 corre el corte flex por la pintura", "balon": "o1", "lineas": [{"t": "pase", "de": "o1", "e": 1, "a": "o2"}, {"t": "pantalla", "de": "o5", "e": 1, "pts": [[5.9, 3.6]]}, {"t": "corte", "de": "o4", "e": 1, "pts": [[13.6, 2.0]]}, {"t": "corte", "de": "o3", "e": 2, "pts": [[4.4, 4.6], [6.3, 3.1], [8.6, 2.3], [9.9, 2.9]]}]}, {"texto": "Segunda opción: o1 baja a bloquear a o5, que sube al codo; o2 le pasa", "balon": "o2", "lineas": [{"t": "corte", "de": "o1", "e": 1, "pts": [[5.3, 4.6]]}, {"t": "corte", "de": "o5", "e": 2, "pts": [[5.4, 4.9], [5.05, 5.8]]}, {"t": "pase", "de": "o2", "e": 3, "a": "o5"}]}, {"texto": "o5 recibe en el codo, de cara al aro, y tira; o1 sale a la esquina", "balon": "o5", "lineas": [{"t": "corte", "de": "o1", "e": 1, "pts": [[1.2, 2.0]]}, {"t": "tiro", "de": "o5", "e": 1}]}]}, {"claves": ["ucla"], "nombre": "UCLA cut (corte UCLA)", "tipo": "Ataque", "notas": "Entrada clásica del ataque UCLA. El base pasa al ala y corta al aro pegado al hombro del poste alto; el ala busca el pase de vuelta para la bandeja. Si no llega, el poste alto cruza a bloquear a la espalda de la escolta del lado contrario, que sube a recibir y tirar (o se repite por el otro lado). Alternativas: si niegan el pase al ala, el base cae al poste bajo y la escolta sube al ala.", "pasos": [{"texto": "Colocación: base arriba, poste alto en el codo derecho, aleros en las alas y una interior en el bloqueo", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 9.5}, "o2": {"x": 12.6, "y": 6.6}, "o3": {"x": 2.4, "y": 6.6}, "o4": {"x": 5.05, "y": 3.0}, "o5": {"x": 9.6, "y": 6.0}}, "lineas": []}, {"texto": "o1 pasa al ala y corta al aro pegado al poste alto; o2 busca el pase de vuelta", "balon": "o1", "lineas": [{"t": "pase", "de": "o1", "e": 1, "a": "o2"}, {"t": "corte", "de": "o1", "e": 2, "pts": [[9.2, 7.3], [9.0, 5.2], [8.3, 2.6]]}, {"t": "pase", "de": "o2", "e": 3, "a": "o1"}, {"t": "tiro", "de": "o1", "e": 4}]}]}, {"claves": ["horns", "cuernos"], "nombre": "Horns: bloqueo directo con continuación", "tipo": "Ataque", "notas": "Cuernos: dos interiores en los codos, base arriba y las dos alas abiertas. o5 sale a bloquear directo para o1, que bota hacia la derecha usando el bloqueo. o5 continúa al aro (corte «roll») y recibe. Alternativas: si la defensa cambia, o5 abre a recibir y tirar (pick and pop); si ayuda la defensa del codo contrario, o4 baja al aro; si cierran la zona, o1 pasa a la esquina.", "pasos": [{"texto": "Colocación en cuernos: o4 y o5 en los codos, o1 arriba, aleros abiertos", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 9.6}, "o2": {"x": 13.0, "y": 4.2}, "o3": {"x": 2.0, "y": 4.2}, "o4": {"x": 5.05, "y": 5.8}, "o5": {"x": 9.95, "y": 5.8}}, "lineas": []}, {"texto": "o5 sale a poner el bloqueo directo y o1 bota hacia la derecha usando el bloqueo", "balon": "o1", "lineas": [{"t": "pantalla", "de": "o5", "e": 1, "pts": [[8.4, 8.6]]}, {"t": "bote", "de": "o1", "e": 2, "pts": [[9.2, 8.9], [10.4, 7.2]]}]}, {"texto": "o5 continúa al aro, o1 le pasa y o5 finaliza", "balon": "o1", "lineas": [{"t": "corte", "de": "o5", "e": 1, "pts": [[8.6, 6.0], [7.6, 3.2]]}, {"t": "pase", "de": "o1", "e": 2, "a": "o5"}, {"t": "tiro", "de": "o5", "e": 3}]}]}, {"claves": ["zipper"], "nombre": "Zipper al ala para tirador", "tipo": "Ataque", "notas": "Zipper: la tiradora sube desde el bloqueo por la línea de la zona usando un bloqueo vertical (down screen) de la poste alta, y sale al ala a recibir de cara al aro. Opciones: tiro si no la siguen; si la defensa la sigue pegada, se abre y entra en bote; si cambian, la poste hace continuación al aro. Alternativa: si niegan el pase al ala, la tiradora corta a la espalda al aro.", "pasos": [{"texto": "Colocación: la tiradora (o2) en el bloqueo derecho; la poste alta (o5) preparada para bloquear", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 9.5}, "o2": {"x": 9.95, "y": 2.4}, "o3": {"x": 2.4, "y": 6.6}, "o4": {"x": 5.05, "y": 3.0}, "o5": {"x": 9.9, "y": 6.3}}, "lineas": []}, {"texto": "o5 baja a poner el bloqueo vertical y o2 sube por la zona al ala derecha; o1 le pasa y o2 tira", "balon": "o1", "lineas": [{"t": "pantalla", "de": "o5", "e": 1, "pts": [[9.9, 4.9]]}, {"t": "corte", "de": "o2", "e": 2, "pts": [[9.0, 4.9], [11.0, 6.4], [12.7, 7.4]]}, {"t": "pase", "de": "o1", "e": 3, "a": "o2"}, {"t": "tiro", "de": "o2", "e": 4}]}]}, {"claves": ["slob", "saque de banda", "banda"], "nombre": "SLOB tirador con escalera (últimos segundos)", "tipo": "Saque de banda", "notas": "Objetivo: tiro de 3 de o3 en el ala derecha. Primera opción: o3 sale por la escalera de o5 y o4 y recibe de cara al aro. Si la defensa pasa por debajo del primer bloqueo, o3 sale rápido por el segundo. Alternativa: si niegan el pase a o3, o1 saca a o2 en la esquina y tira.", "pasos": [{"texto": "Colocación: o1 saca desde la banda derecha; los dos interiores preparan la escalera", "balon": "o1", "pos": {"o1": {"x": 15.6, "y": 8.0}, "o2": {"x": 14.0, "y": 2.0}, "o3": {"x": 5.05, "y": 3.0}, "o4": {"x": 9.95, "y": 5.8}, "o5": {"x": 7.2, "y": 3.0}}, "lineas": []}, {"texto": "o5 y o4 montan la escalera y o3 corre sobre los dos bloqueos para recibir y tirar", "balon": "o1", "lineas": [{"t": "pantalla", "de": "o5", "e": 1, "pts": [[6.9, 4.6]]}, {"t": "pantalla", "de": "o4", "e": 1, "pts": [[9.3, 5.9]]}, {"t": "corte", "de": "o3", "e": 2, "pts": [[6.9, 4.2], [9.0, 5.4], [12.3, 7.2]]}, {"t": "pase", "de": "o1", "e": 3, "a": "o3"}, {"t": "tiro", "de": "o3", "e": 4}]}]}, {"claves": ["shuffle"], "nombre": "Shuffle (corte shuffle)", "tipo": "Ataque", "notas": "Corte shuffle: tras pasar el balón al lado contrario, la alera del lado fuerte corta hacia la zona usando un bloqueo a la espalda (back screen) de la interior. Primera opción: pase del ala a la cortadora para bandeja. Alternativas: si la defienden pegada, la interior abre tras bloquear y recibe; si la defensa pasa por debajo, la cortadora sale al ala opuesta a tirar.", "pasos": [{"texto": "Colocación: base arriba, aleros en las alas, poste alto en el codo izquierdo e interior cerca del bloqueo derecho", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 9.5}, "o2": {"x": 12.6, "y": 6.6}, "o3": {"x": 2.4, "y": 6.6}, "o4": {"x": 5.05, "y": 5.8}, "o5": {"x": 9.6, "y": 2.4}}, "lineas": []}, {"texto": "o1 pasa al ala izquierda; o5 pone el bloqueo a la espalda y o2 corta por la zona", "balon": "o1", "lineas": [{"t": "pase", "de": "o1", "e": 1, "a": "o3"}, {"t": "pantalla", "de": "o5", "e": 1, "pts": [[8.6, 3.4]]}, {"t": "corte", "de": "o2", "e": 2, "pts": [[10.4, 4.8], [8.5, 3.2], [6.4, 2.4]]}, {"t": "pase", "de": "o3", "e": 3, "a": "o2"}, {"t": "tiro", "de": "o2", "e": 4}]}]}, {"claves": ["blob", "saque de fondo", "fondo"], "nombre": "BLOB en caja (saque de fondo)", "tipo": "Saque de fondo", "notas": "Cuatro jugadoras en caja (dos bajas y dos en los codos) y o1 saca desde el fondo. Primera opción: o4 (codo) baja a bloquear a la espalda a o3 y o3 sube al codo a tirar; si no, o2 sale por el bloqueo de o5 hacia la esquina. Alternativa: pase de seguridad a o4 en el codo y juego de 4 contra 3.", "pasos": [{"texto": "Caja: o2 y o3 en los bloqueos bajos, o4 y o5 en los codos; o1 saca desde el fondo", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": -0.6}, "o2": {"x": 5.05, "y": 3.0}, "o3": {"x": 9.95, "y": 3.0}, "o4": {"x": 5.05, "y": 5.8}, "o5": {"x": 9.95, "y": 5.8}}, "lineas": []}, {"texto": "o5 baja a bloquear y o3 sale al ala; o1 le pasa y o3 tira", "balon": "o1", "lineas": [{"t": "pantalla", "de": "o5", "e": 1, "pts": [[9.9, 4.4]]}, {"t": "corte", "de": "o3", "e": 2, "pts": [[10.5, 4.3], [11.8, 6.3]]}, {"t": "pase", "de": "o1", "e": 3, "a": "o3"}, {"t": "tiro", "de": "o3", "e": 4}]}]}, {"claves": ["pick and roll", "bloqueo directo", "pick & roll", "pnr"], "nombre": "Bloqueo directo lateral (pick and roll)", "tipo": "Ataque", "notas": "Bloqueo directo en el lado derecho. La base bota usando el bloqueo, la interior continúa al aro y las dos aleras abren en esquina y ala contraria para dar espacio. Opciones: bandeja de la base, pase a la interior que continúa, o pase de salida a la alera de la esquina si ayuda la defensa.", "pasos": [{"texto": "Colocación: base con balón en el ala derecha, interior que sube a bloquear, aleras abiertas", "balon": "o1", "pos": {"o1": {"x": 10.5, "y": 8.0}, "o2": {"x": 13.8, "y": 3.0}, "o3": {"x": 1.8, "y": 5.0}, "o4": {"x": 4.8, "y": 5.6}, "o5": {"x": 8.2, "y": 3.6}}, "lineas": []}, {"texto": "o5 sube a poner el bloqueo directo y o1 bota por encima del bloqueo hacia el centro", "balon": "o1", "lineas": [{"t": "pantalla", "de": "o5", "e": 1, "pts": [[9.6, 7.1]]}, {"t": "bote", "de": "o1", "e": 2, "pts": [[9.2, 7.2], [8.3, 5.0]]}]}, {"texto": "o5 continúa al aro, recibe de o1 y finaliza", "balon": "o1", "lineas": [{"t": "corte", "de": "o5", "e": 1, "pts": [[8.4, 5.0], [7.7, 2.8]]}, {"t": "pase", "de": "o1", "e": 2, "a": "o5"}, {"t": "tiro", "de": "o5", "e": 3}]}]}, {"claves": ["elevator", "ascensor"], "nombre": "Elevator (puertas de ascensor)", "tipo": "Ataque", "notas": "Elevator screen: la tiradora sube desde el fondo pasando entre dos interiores separados; en cuanto cruza, las interiores cierran la «puerta» detrás de ella y su defensora se queda atrapada. Primera opción: pase del base a la tiradora en el centro para tirar. Alternativa: si la defensa cambia, la interior abre a recibir; si no hay tiro, pase de vuelta al base.", "pasos": [{"texto": "Colocación: la tiradora (o2) en la línea de fondo bajo el aro y dos interiores separados en la zona", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 9.6}, "o2": {"x": 7.5, "y": 0.9}, "o3": {"x": 1.8, "y": 6.0}, "o4": {"x": 6.0, "y": 4.8}, "o5": {"x": 9.0, "y": 4.8}}, "lineas": []}, {"texto": "o2 sube entre las dos interiores y éstas cierran la puerta tras ella; o1 le pasa y tira", "balon": "o1", "lineas": [{"t": "corte", "de": "o2", "e": 1, "pts": [[7.5, 3.2], [7.5, 5.8], [7.5, 6.8]]}, {"t": "pantalla", "de": "o4", "e": 2, "pts": [[7.1, 5.4]]}, {"t": "pantalla", "de": "o5", "e": 2, "pts": [[7.9, 5.4]]}, {"t": "pase", "de": "o1", "e": 3, "a": "o2"}, {"t": "tiro", "de": "o2", "e": 4}]}]}, {"claves": ["5 segundos", "5 seg", "ultimos segundos", "ultimo segundo", "ultima posesion", "final de partido", "bloqueo directo central", "directo central", "bloqueo central"], "nombre": "Bloqueo directo central (últimos segundos)", "tipo": "Últimos segundos", "notas": "Situación: 5 segundos, balón en campo contrario. Primera opción: o5 sube a bloquear a la base en el centro; o1 bota pegada al hombro del bloqueo, atacando hacia el lado derecho; o5 continúa al aro (roll) y recibe para finalizar. Segunda opción: si la ayuda cierra al rol, o1 pasa a o2 en la esquina para el triple. Tercera: si cambian, o1 ataca al cambio en 1c1. Aleras abiertas para dar espacio y sin cruzarse en la línea de bote.", "pasos": [{"texto": "Colocación: o1 con balón arriba, o5 sube a bloquear; aleras abiertas en esquina y ala contraria", "balon": "o1", "pos": {"o1": {"x": 7.5, "y": 10.0}, "o2": {"x": 13.6, "y": 2.6}, "o3": {"x": 2.4, "y": 6.8}, "o4": {"x": 1.4, "y": 2.6}, "o5": {"x": 7.5, "y": 6.6}}, "lineas": []}, {"texto": "o5 pone el bloqueo directo y o1 bota pegada al hombro del bloqueador hacia la derecha", "balon": "o1", "lineas": [{"t": "pantalla", "de": "o5", "e": 1, "pts": [[7.9, 8.6]]}, {"t": "bote", "de": "o1", "e": 2, "pts": [[8.8, 8.7], [9.4, 7.0]]}]}, {"texto": "o5 continúa al aro (roll) y o1 sigue botando hacia la zona", "balon": "o1", "lineas": [{"t": "corte", "de": "o5", "e": 1, "pts": [[8.0, 6.0], [7.7, 3.4]]}, {"t": "bote", "de": "o1", "e": 1, "pts": [[9.3, 6.0]]}]}, {"texto": "o1 pasa a o5 que finaliza; si cierran, pase a la esquina", "balon": "o1", "lineas": [{"t": "pase", "de": "o1", "e": 1, "a": "o5"}, {"t": "tiro", "de": "o5", "e": 2}]}]}];
  var EJEMPLO_ORO = "{\"plan\": \"Saque de banda a la derecha a 5 segundos. La tiradora es o3: sale de la zona izquierda y corre sobre un bloqueo en escalera (o5 y o4) hasta el ala derecha, cerca de quien saca. o2 espera en la esquina derecha para atraer a la defensa. o1 saca y busca a o3.\", \"nombre\": \"SLOB tirador con escalera (últimos segundos)\", \"tipo\": \"Saque de banda\", \"notas\": \"Objetivo: tiro de 3 de o3 en el ala derecha. Primera opción: o3 sale por la escalera de o5 y o4 y recibe de cara al aro. Si la defensa pasa por debajo del primer bloqueo, o3 sale rápido por el segundo. Alternativa: si niegan el pase a o3, o1 saca a o2 en la esquina y tira.\", \"pasos\": [{\"texto\": \"Colocación: o1 saca desde la banda derecha; los dos interiores preparan la escalera\", \"balon\": \"o1\", \"pos\": {\"o1\": {\"x\": 15.6, \"y\": 8.0}, \"o2\": {\"x\": 14.0, \"y\": 2.0}, \"o3\": {\"x\": 5.05, \"y\": 3.0}, \"o4\": {\"x\": 9.95, \"y\": 5.8}, \"o5\": {\"x\": 7.2, \"y\": 3.0}}, \"lineas\": []}, {\"texto\": \"o5 y o4 montan la escalera y o3 corre sobre los dos bloqueos para recibir y tirar\", \"balon\": \"o1\", \"lineas\": [{\"t\": \"pantalla\", \"de\": \"o5\", \"pts\": [[6.9, 4.6]], \"e\": 1}, {\"t\": \"pantalla\", \"de\": \"o4\", \"pts\": [[9.3, 5.9]], \"e\": 1}, {\"t\": \"corte\", \"de\": \"o3\", \"pts\": [[6.9, 4.2], [9.0, 5.4], [12.3, 7.2]], \"e\": 2}, {\"t\": \"pase\", \"de\": \"o1\", \"a\": \"o3\", \"e\": 3}, {\"t\": \"tiro\", \"de\": \"o3\", \"e\": 4}]}]}";
  var REGLAS =
    "Eres el ayudante de un entrenador de baloncesto español (liga femenina). Diseñas jugadas y ejercicios para su pizarra táctica.\n" +
    "Responde SOLO con un objeto JSON válido, sin texto antes ni después, sin ``` ni comentarios.\n\n" +
    "# BLOQUEO DIRECTO (pick and roll) — REGLAS OBLIGATORIAS\n" +
    "- Pasos: (1) el bloqueador sube y pone la pantalla pegada a la defensora del balón; (2) la jugadora con balón bota PEGADA al hombro del bloqueador, en su lado, sin pasar por detrás ni cruzarse con otra; (3) el bloqueador CONTINÚA siempre: roll al aro por la zona o pop al triple (nunca se queda parado); (4) la del balón le pasa o ataca el aro, y hay pase + tiro al final.\n" +
    "- La pantalla va en e:1 y el bote en e:2 del MISMO paso; la continuación del bloqueador en el paso siguiente. Las demás jugadoras abren a esquina y ala contraria y NO cruzan la línea de bote.\n" +
    "- Jugada de últimos segundos: pocas acciones, una sola opción principal clara y una alternativa en las notas.\n\n" +
    "# PISTA (media pista, en metros)\n" +
    "- x va de 0 (banda izquierda) a 15 (banda derecha); el centro es x=7.5.\n" +
    "- y va de 0 (línea de fondo, donde está el aro) a 14 (línea de medio campo). y GRANDE = lejos del aro.\n" +
    "- Aro en (7.5, 1.6). Zona (pintura): x de 5.05 a 9.95, y de 0 a 5.8. Línea de tiro libre y=5.8.\n" +
    "- Codos: (5.05, 5.8) y (9.95, 5.8). Bloqueos (blocks): (5.05, 3.0) y (9.95, 3.0).\n" +
    "- Línea de 3 puntos: a 6.75 m del aro; en las esquinas está en x=0.9 y x=14.1 hasta y≈3.0. Una jugadora está detrás de la línea de 3 si su distancia al aro es > 6.9.\n" +
    "- Posiciones típicas: base arriba (7.5, 9.5); aleros en las alas (2.4, 6.6) y (12.6, 6.6); esquinas (1.0, 2.0) y (14.0, 2.0); poste alto (7.5, 6.5); poste bajo en los bloqueos.\n" +
    "- Para un saque de fondo, la jugadora que saca está fuera, detrás de la línea de fondo: y entre -0.6 y -0.3. Para un saque de banda, fuera de la banda: x=-0.6 o x=15.6.\n\n" +
    "# JUGADORAS\n" +
    "Las atacantes son o1, o2, o3, o4, o5 (1=base, 2=escolta, 3=alero, 4=ala-pívot, 5=pívot). El balón lo tiene al empezar la que pongas en \"balon\".\n" +
    "No escribas defensas (la aplicación las coloca sola si el entrenador las quiere).\n\n" +
    "# FORMATO DE SALIDA\n" +
    "{\n \"nombre\": \"nombre corto de la jugada\",\n \"tipo\": \"Ataque|Saque de fondo|Saque de banda|Contra zona|Presion|Ultimos segundos|Otra\",\n \"notas\": \"explicación para las jugadoras en 2-4 frases: objetivo, primera opción y alternativa\",\n" +
    " \"pasos\": [\n  { \"texto\": \"una frase corta: qué ocurre en este paso\",\n    \"balon\": \"o1\",\n    \"pos\": { \"o1\": {\"x\":7.5,\"y\":9.5}, \"o2\": {...}, ... },   ← OBLIGATORIO y completo (las 5) solo en el paso 1; en los siguientes omítelo (las jugadoras siguen donde acabaron sus flechas)\n" +
    "    \"lineas\": [ {\"t\":\"corte\",\"de\":\"o3\",\"pts\":[[x,y],[x,y]],\"e\":1}, {\"t\":\"pase\",\"de\":\"o1\",\"a\":\"o2\",\"e\":1}, ... ]\n  }\n ]\n}\n\n" +
    "# LÍNEAS (acciones dentro de un paso)\n" +
    "- t=\"corte\": la jugadora \"de\" corre. pts = por dónde va, SIN repetir su posición de salida (solo los puntos siguientes; el último es dónde acaba).\n" +
    "- t=\"bote\": igual que corte pero botando el balón (solo la que lleva el balón).\n" +
    "- t=\"mueve\": desplazamiento sin balón de poca importancia (reajuste, abrir al lado contrario).\n" +
    "- t=\"pantalla\": bloqueo. \"de\" = la que bloquea; pts = hasta dónde va a poner el bloqueo (el último punto es donde se queda bloqueando).\n" +
    "- t=\"pase\": \"de\" pasa a \"a\" (jugadora atacante). NO pongas pts. El balón pasa a ser de \"a\".\n" +
    "- t=\"entrega\": mano a mano de \"de\" a \"a\" (la que recibe pasa cerca de la que entrega). Sin pts.\n" +
    "- t=\"tiro\": \"de\" tira a canasta. Sin pts. Va siempre al final de la jugada.\n" +
    "- \"e\" = número de momento dentro del paso (1, 2, 3…). Todo lo que tiene la misma \"e\" ocurre a la vez; \"e\":2 ocurre cuando ha terminado lo de \"e\":1. Un pase y una carrera de otra jugadora para recibirlo van con la misma \"e\"; lo que pasa después de recibir va en la \"e\" siguiente.\n" +
    "- Una jugadora que corre acaba donde acaba su última flecha; en el paso siguiente empieza ahí.\n\n" +
    "# REGLAS DE CALIDAD\n" +
    "- Entre 3 y 7 pasos; entre 1 y 6 líneas por paso. Cada paso es una idea táctica clara.\n" +
    "- Que sea realista: distancias y tiempos creíbles, nadie atraviesa a otra jugadora, el pase llega a quien está libre, y el tiro lo hace quien debe.\n" +
    "- Si el entrenador describe movimientos concretos, sigue SU descripción por encima del glosario. Si pide «a la izquierda» o «a la derecha», cuenta desde la grada mirando hacia el aro (izquierda = x pequeña).\n" +
    "- Si el entrenador da ejemplos suyos más abajo, copia su estilo, nombres y forma de dibujar.\n" +
    "- Cuando hay una alternativa (si la defensa niega el pase, si cambia el bloqueo…), ponla en las notas, no en líneas extra.\n" +
    "\n# CÓMO PENSAR ANTES DE DIBUJAR\n" +
    "- Empieza el JSON con un campo \"plan\": 3-5 frases cortas donde decides: quién tira, por dónde llega, qué bloqueos usa, qué hace cada una de las otras 4 y qué pasa si la defensa lo niega. Solo después escribe \"pasos\".\n" +
    "- UN BLOQUEO SOLO VALE SI LA CORREDORA PASA PEGADA A ÉL: la flecha de la bloqueadora termina justo al lado del camino de la tiradora (a menos de 1 m), y esa tiradora tiene un corte, EN EL MISMO PASO, cuyos puntos pasan por ahí. Pon el bloqueo en \"e\":1 y el corte de la tiradora en \"e\":2. Si hay dos bloqueos seguidos (stagger), los dos están en fila sobre el camino de la tiradora.\n" +
    "- La bloqueadora llega al sitio del bloqueo ANTES de que pase la tiradora: su pantalla va en un \"e\" menor o igual que el corte de la tiradora.\n" +
    "- Las 5 deben hacer algo con sentido (bloquear, cortar, abrir espacio, ser la opción de seguridad). Nadie se queda quieta sin motivo, pero tampoco todas se mueven a la vez.\n" +
    "- Jugada para tirador: la tirada sale tras recibir en movimiento y de cara al aro, desde una zona de 3 puntos (distancia al aro > 6.9). Si es de últimos segundos, es UNA acción decisiva y rápida con la segunda opción en las notas.\n" +
    "- Nunca repitas los mismos movimientos de una jugada básica (pase, corte y tiro): usa bloqueos, señuelos y lectura de la defensa propios del nombre de la jugada que pide el entrenador.\n" +
    "\n# EJEMPLO DE JUGADA BIEN HECHA (copia su nivel de detalle, no su contenido)\n" + EJEMPLO_ORO + "\n";

  var REGLAS_EJ =
    "\n# CUANDO ES UN EJERCICIO DE ENTRENAMIENTO\n" +
    "Añade al JSON: \"minutos\": número, \"tags\": [\"palabra\", ...], y en cada paso opcionalmente \"objs\": [ {\"t\":\"triangulo\",\"x\":..,\"y\":..} ] para conos (t puede ser \"triangulo\" = cono, \"circulo\", o \"texto\" con \"txt\").\n" +
    "\"tipo\" debe ser una de: Calentamiento, Técnica individual, Tiro, Defensa, Ataque, Juego reducido, Físico, Estrategia, Otro.\n" +
    "Puedes usar menos de 5 jugadoras (por ejemplo 3 contra 2): pon solo las que participan. Explica en \"notas\" la organización, las normas y la progresión.\n";

  var GLOSARIO =
    "\n# GLOSARIO DE BALONCESTO (nombres que usa el entrenador)\n" +
    "- Flex: ataque de continuidad. Dos interiores en los bloqueos; el interior de un lado pone un bloqueo de fondo (baseline screen) para que el otro corte por debajo del aro hacia el lado del balón (corte flex); a la vez el exterior que pasa baja a poner un bloqueo vertical (down screen) al interior que subió, y la acción se repite hacia el otro lado. Formación inicial: base arriba, aleros en las alas, interiores en los bloqueos.\n" +
    "- UCLA (corte UCLA): el base pasa al ala y corta hacia el aro pasando pegado al hombro del poste alto (que está en el codo/tiro libre), buscando el pase de vuelta. Si no recibe, sigue hasta el bloqueo contrario y el poste alto baja a bloquear a la espalda o hay un bloqueo vertical para el tirador del lado débil. Variante: «screen the screener».\n" +
    "- Stagger (bloqueo en escalera, «staggered screen»): dos bloqueadores colocados uno tras otro, escalonados, en la misma línea (normalmente cerca de la línea de fondo o en la zona). La tiradora corre sobre ellos pasando por los dos bloqueos seguidos y sale a recibir en el ala o en la línea de 3. «Doble stagger» = dos bloqueos escalonados.\n" +
    "- Elevator (puertas o «elevator screen»): dos bloqueadores abiertos como puertas por las que pasa la tiradora y que se cierran detrás de ella, para que el defensor no pueda seguirla; sale a recibir al tiro.\n" +
    "- Pin down / bloqueo vertical (down screen): el bloqueador se coloca de espaldas a la línea de fondo y la tiradora sube pegada a él hacia el ala o el codo.\n" +
    "- Back screen / bloqueo ciego (a la espalda del defensor): el bloqueo se pone por detrás del defensor, normalmente para un corte al aro (backdoor).\n" +
    "- Cross screen: bloqueo cruzado en la zona; una interior cruza para bloquear al otro lado y se posiciona en el bloqueo contrario.\n" +
    "- Pick and roll (bloqueo directo): la exterior con balón y una interior bloquea al defensor del balón; la bloqueadora sigue al aro (continuación, «roll») y la exterior puede tirar, penetrar o pasar.\n" +
    "- Pick and pop: igual pero la bloqueadora, en vez de ir al aro, se abre a recibir para tirar de 3 o de media distancia.\n" +
    "- Mano a mano (DHO, dribble hand-off): una jugadora entrega el balón en la mano a otra que pasa a su lado, en movimiento, y funciona también como bloqueo.\n" +
    "- Spain pick and roll: bloqueo directo en el que un tercer jugador pone un bloqueo ciego al defensor de la que bloquea cuando ésta continúa al aro.\n" +
    "- Horns / Cuernos: dos interiores en los codos y base arriba (alas abiertas en esquinas o alas). Acciones típicas: pase a un codo y corte, bloqueo para el base, doble bloqueo directo.\n" +
    "- Caja (box): cuatro jugadoras formando un cuadrado en los codos y bloqueos y la quinta con balón arriba; muy usada en saques de fondo.\n" +
    "- 1-4 alto: base con balón y cuatro jugadoras en línea alta, para jugar bloqueos y pases de bote.\n" +
    "- Zipper: una jugadora sube por la zona pasando por un bloqueo vertical hasta el codo o el ala para recibir (pase al ala o al poste alto).\n" +
    "- Floppy: la tiradora corre desde el centro de la zona por un lado o por el otro, usando dos bloqueos de fondo, y elige la lectura de la defensa.\n" +
    "- Screen the screener: la bloqueadora recibe a continuación un bloqueo de otra compañera para salir a tirar.\n" +
    "- Backdoor cut: corte por la espalda del defensor cuando la defensa niega el pase; la pasadora la busca al aro.\n" +
    "- Pasar y cortar (give and go): se pasa y se corta al aro buscando la devolución.\n" +
    "- Skip pass: pase largo de un lado al otro, saltando a la jugadora intermedia.\n" +
    "- Hammer (martillo): el balón se mueve al lado fuerte para fijar la defensa y la jugadora de la esquina del lado débil recibe un skip pass tras un bloqueo ciego.\n" +
    "- Aclarado (iso): una jugadora juega 1 contra 1 con el resto despejado (jugadoras abiertas lejos).\n" +
    "- Motion (ataque de movimientos libres): pase y corte, bloqueos away y continuidad sin sets fijos.\n" +
    "- Princeton: ataque con muchos pases y cortes por la espalda (backdoor) y pivote en el codo.\n" +
    "- Triángulo: ataque con tres jugadoras en triángulo de un lado y dos del otro, lecturas según la defensa.\n" +
    "- Saque de fondo (BLOB): se saca desde detrás de la línea de fondo (o por debajo del aro). Sets típicos: caja, stack (dos jugadoras una detrás de otra que se separan), línea de tiro libre, «cuernos».\n" +
    "- Saque de banda (SLOB): se saca desde fuera de la banda; muy habitual la jugada para tirador con bloqueo ciego o corte al aro.\n" +
    "- Ala (wing): jugadora en el lado entre el codo y la esquina, fuera de la línea de 3.\n" +
    "- Lado fuerte / lado débil (ball side / weak side): lado del balón / lado contrario.\n";

  /* ===================== utilidades ===================== */
  function e(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function fijar(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function aviso2(t) { try { aviso(t); } catch (x) { alert(t); } }

  /* ---- mis jugadas → formato corto para enseñárselas a la IA ---- */
  function aFormatoIA(j) {
    var jj = JSON.parse(JSON.stringify(j)), pasos = (jj.pasos || []).slice(0, 8);
    return {
      nombre: jj.nombre || "", tipo: jj.tipo || "", notas: String(jj.notas || "").slice(0, 400),
      pasos: pasos.map(function (p, i) {
        var o = { texto: String(p.texto || "").slice(0, 160), balon: p.balon || "" };
        if (i === 0) { o.pos = {}; Object.keys(p.pos || {}).forEach(function (k) { if (k[0] === "o") o.pos[k] = { x: r1(p.pos[k].x), y: r1(p.pos[k].y) }; }); }
        var e0 = 1; o.lineas = (p.lineas || []).map(function (l, n) {
          if (n && l.despues) e0++;
          var z = { t: l.t, de: l.de || "", e: e0 };
          if (l.a) z.a = l.a;
          if (MOVEDORAS.indexOf(l.t) >= 0 && l.pts) z.pts = l.pts.slice(1).map(function (q) { return [r1(q[0]), r1(q[1])]; });
          return z;
        });
        return o;
      })
    };
  }
  function ejemplosPara(pedido) {
    var lista = []; try { lista = (typeof BIB !== "undefined" && BIB) || []; } catch (x) { lista = []; }
    var pal = String(pedido || "").toLowerCase().replace(/[^a-záéíóúñü0-9 ]/g, " ").split(/\s+/).filter(function (w) { return w.length > 3; });
    var pts = lista.map(function (j) {
      var txt = ((j.nombre || "") + " " + (j.notas || "") + " " + (j.tipo || "")).toLowerCase(), s = 0;
      pal.forEach(function (w) { if (txt.indexOf(w) >= 0) s += txt.indexOf(w) < (j.nombre || "").length ? 3 : 1; });
      return { j: j, s: s };
    }).filter(function (x) { return x.s > 0 && x.j.pasos && x.j.pasos.length; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
    return pts.map(function (x) { return aFormatoIA(x.j); });
  }

  function nnn(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function modelosPara(texto) {
    var t = nnn(texto), out = [];
    MODELOS.forEach(function (m) { if (m.claves.some(function (c) { return t.indexOf(nnn(c)) >= 0; })) out.push(m); });
    return out.slice(0, 2);
  }
  function modeloLimpio(m) { var c = JSON.parse(JSON.stringify(m)); delete c.claves; return c; }

  /* ===================== construir la jugada de la pizarra ===================== */
  var BASE5 = { o1: [7.5, 9.4], o2: [12.6, 6.6], o3: [2.4, 6.6], o4: [13.4, 2.6], o5: [1.6, 2.6] };
  function sanear(raw, op) {
    if (!raw || !Array.isArray(raw.pasos) || !raw.pasos.length) throw new Error("La IA no devolvió pasos");
    var EJ_ = !!op.ejercicio, ARO_ = { x: 7.5, y: 1.575 }, pos = {}, balon = "", pasos = [], idN = 0;
    var primera = (raw.pasos[0] && raw.pasos[0].pos) || {};
    Object.keys(primera).forEach(function (k) { if (/^o[1-5]$/.test(k) && primera[k]) pos[k] = [fijar(num(primera[k].x, 7.5), -0.8, 15.8), fijar(num(primera[k].y, 9), -0.8, 14)]; });
    if (!Object.keys(pos).length) Object.keys(BASE5).forEach(function (k) { pos[k] = BASE5[k].slice(); });
    else if (!EJ_) Object.keys(BASE5).forEach(function (k) { if (!pos[k]) pos[k] = BASE5[k].slice(); });
    balon = /^o[1-5]$/.test(raw.pasos[0].balon) && pos[raw.pasos[0].balon] ? raw.pasos[0].balon : Object.keys(pos)[0];
    raw.pasos.slice(0, 10).forEach(function (rp, i) {
      if (i > 0 && rp.pos) Object.keys(rp.pos).forEach(function (k) { if (/^o[1-5]$/.test(k) && rp.pos[k]) pos[k] = [fijar(num(rp.pos[k].x, pos[k] ? pos[k][0] : 7.5), -0.8, 15.8), fijar(num(rp.pos[k].y, pos[k] ? pos[k][1] : 9), -0.8, 14)]; });
      if (i > 0 && /^o[1-5]$/.test(rp.balon) && pos[rp.balon]) balon = rp.balon;
      var P = {}; Object.keys(pos).forEach(function (k) { P[k] = { x: r1(pos[k][0]), y: r1(pos[k][1]) }; });
      var ls = (Array.isArray(rp.lineas) ? rp.lineas : []).filter(function (l) { return l && TIPOS_LINEA.indexOf(l.t) >= 0 && pos[l.de]; }).slice(0, 8);
      ls = ls.map(function (l, n) { return { l: l, e: Math.max(1, Math.round(num(l.e, 1))), n: n }; }).sort(function (a, b) { return a.e - b.e || a.n - b.n; });
      var fin = {}; /* dónde acaba cada una en este paso */
      Object.keys(pos).forEach(function (k) { fin[k] = pos[k].slice(); });
      var out = [], movers = {};
      /* 1.º las flechas de movimiento */
      ls.forEach(function (x) {
        var l = x.l; if (MOVEDORAS.indexOf(l.t) < 0) return;
        var pts = [pos[l.de].slice()].concat((Array.isArray(l.pts) ? l.pts : []).map(function (q) { return [fijar(num(q[0], 7.5), -0.8, 15.8), fijar(num(q[1], 9), -0.8, 14)]; }));
        if (pts.length < 2 || dist(pts[0], pts[pts.length - 1]) < 0.3) return;
        var o = { t: l.t, de: l.de, pts: pts.map(function (q) { return [r1(q[0]), r1(q[1])]; }), id: "l" + Date.now().toString(36) + (idN++), _e: x.e };
        out.push(o); movers[l.de] = o; fin[l.de] = pts[pts.length - 1].slice();
      });
      /* 1.b los bloqueos deben quedar pegados al camino de la corredora */
      (function () {
        out.forEach(function (o) {
          if (o.t !== "pantalla") return;
          var E = o.pts[o.pts.length - 1], mejor = null;
          out.forEach(function (m) {
            if (m === o || m.de === o.de || ["corte", "bote", "mueve"].indexOf(m.t) < 0 || Math.abs(m._e - o._e) > 1) return;
            for (var q = 0; q + 1 < m.pts.length; q++) {
              var A = m.pts[q], B = m.pts[q + 1], vx = B[0] - A[0], vy = B[1] - A[1], L2 = vx * vx + vy * vy || 1e-9, u = fijar(((E[0] - A[0]) * vx + (E[1] - A[1]) * vy) / L2, 0, 1), P = [A[0] + u * vx, A[1] + u * vy], dd = dist(E, P);
              if (!mejor || dd < mejor.d) mejor = { d: dd, P: P };
            }
          });
          if (mejor && mejor.d > 0.9) {
            var dx = E[0] - mejor.P[0], dy = E[1] - mejor.P[1], n = Math.hypot(dx, dy) || 1, N = [mejor.P[0] + dx / n * 0.7, mejor.P[1] + dy / n * 0.7];
            N = [fijar(N[0], -0.8, 15.8), fijar(N[1], -0.8, 14)];
            if (dist(o.pts[0], N) >= 0.3) { o.pts[o.pts.length - 1] = [r1(N[0]), r1(N[1])]; fin[o.de] = N.slice(); }
          }
        });
      })();
      /* 2.º las acciones de balón */
      var balonSig = balon;
      ls.forEach(function (x) {
        var l = x.l; if (MOVEDORAS.indexOf(l.t) >= 0) return;
        var A = (movers[l.de] && (x.e > movers[l.de]._e) ? fin[l.de] : pos[l.de]).slice();
        if (l.t === "tiro") { out.push({ t: "tiro", de: l.de, pts: [A.map(r1), [ARO_.x, ARO_.y]], _e: x.e, id: "l" + Date.now().toString(36) + (idN++) }); return; }
        var rec = /^o[1-5]$/.test(l.a) && pos[l.a] && l.a !== l.de ? l.a : null; if (!rec) return;
        var tl = movers[rec], T, o2 = { t: l.t, de: l.de, a: rec, _e: x.e, id: "l" + Date.now().toString(36) + (idN++) };
        if (tl) { T = tl.pts[tl.pts.length - 1]; o2.aL = tl.id; var d1 = dist(A, T); if (d1 > 0.9) T = [A[0] + (T[0] - A[0]) * (d1 - 0.34) / d1, A[1] + (T[1] - A[1]) * (d1 - 0.34) / d1]; }
        else { T = pos[rec]; var d2 = dist(A, T); if (d2 > 1.1) T = [A[0] + (T[0] - A[0]) * (d2 - 0.62) / d2, A[1] + (T[1] - A[1]) * (d2 - 0.62) / d2]; }
        o2.pts = [A.map(r1), [r1(T[0]), r1(T[1])]]; out.push(o2); balonSig = rec;
      });
      /* orden y momentos */
      out.sort(function (a, b) { return a._e - b._e; });
      var es = out.map(function (o) { return o._e; }); out.forEach(function (o, n) { if (n && es[n] > es[n - 1]) o.despues = true; delete o._e; });
      var paso = { pos: P, balon: balon, lineas: out, texto: String(rp.texto || "").slice(0, 200), objs: [] };
      if (EJ_ && Array.isArray(rp.objs)) rp.objs.slice(0, 12).forEach(function (o) { if (!o || ["triangulo", "circulo", "texto", "rombo", "rect"].indexOf(o.t) < 0) return; var x = fijar(num(o.x, 7.5), 0, 15), y = fijar(num(o.y, 7), 0, 14), no = { t: o.t, x: x, y: y }; if (o.t === "texto") no.txt = String(o.txt || "").slice(0, 30); paso.objs.push(typeof objDef === "function" ? objDef(no) || no : no); });
      pasos.push(paso);
      Object.keys(fin).forEach(function (k) { pos[k] = fin[k]; }); balon = balonSig;
    });
    /* defensa automática */
    if (op.defensa && typeof posicionDefensa === "function") pasos.forEach(function (p) { Object.keys(p.pos).forEach(function (k) { if (k[0] === "o") { var d = posicionDefensa(p.pos[k].x, p.pos[k].y); p.pos["d" + k.slice(1)] = { x: r1(d.x), y: r1(d.y) }; } }); });
    var CAT = (typeof CATEG !== "undefined" && CATEG) || [], TP = (typeof TIPOS !== "undefined" && TIPOS) || [];
    var tipo = String(raw.tipo || ""), validos = EJ_ ? CAT : TP;
    if (validos.indexOf(tipo) < 0) { var m = validos.filter(function (x) { return x.toLowerCase() === tipo.toLowerCase(); })[0]; tipo = m || (EJ_ ? "Otro" : "Ataque"); }
    var j = { v: 3, id: typeof idNuevo === "function" ? idNuevo() : "j" + Date.now().toString(36), nombre: String(raw.nombre || "Jugada con IA").slice(0, 80), tipo: tipo, notas: String(raw.notas || "").slice(0, 1200), formacion: "cinco", favorita: false, compartida: false, videos: [], pasos: pasos };
    if (EJ_) { j.minutos = Math.round(num(raw.minutos, 10)); j.tags = Array.isArray(raw.tags) ? raw.tags.slice(0, 6).map(String) : []; }
    return j;
  }
  function leerJSON(tx) {
    tx = String(tx || ""); var a = tx.indexOf("{"), b = tx.lastIndexOf("}"); if (a < 0 || b <= a) throw new Error("La IA no devolvió una jugada");
    return JSON.parse(tx.slice(a, b + 1));
  }
  function cargarEnPizarra(j) {
    try { var mp = document.getElementById("modalPlant"); if (mp) mp.classList.remove("ver"); } catch (x) { /* nada */ } jugada = normalizar(JSON.parse(JSON.stringify(j))); paso = 0; hist = []; rehacer = []; cargarCampos(); mostrarVista("ed"); irPestana("Draw");
  }

  /* ===================== llamada al Worker ===================== */
  async function token() { try { var s = (await nube.auth.getSession()).data.session; return s ? s.access_token : ""; } catch (x) { return ""; } }
  function segs(t) { t = String(t || "").trim(); if (!t) return 0; var p = t.split(":").map(Number); if (p.some(isNaN)) return 0; return p.length === 1 ? p[0] * 60 : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 3600 + p[1] * 60 + p[2]; }
  var EJEMPLO_VIDEO = "{\"nombre\":\"\",\"tipo\":\"Ataque\",\"notas\":\"\",\"pasos\":[{\"titulo\":\"Inicio\",\"texto\":\"El 1 pasa al 5 (cuerno).\",\"balon\":\"o1\",\"pos\":{\"o1\":{\"x\":11.5,\"y\":8.5},\"o2\":{\"x\":13.7,\"y\":2.2},\"o3\":{\"x\":2.4,\"y\":7},\"o4\":{\"x\":5.5,\"y\":6.7},\"o5\":{\"x\":9.4,\"y\":7.2}},\"lineas\":[{\"t\":\"pase\",\"de\":\"o1\",\"pts\":[[11.5,8.5],[9.9,7.3]],\"despues\":false,\"a\":\"o5\"}]},{\"titulo\":\"Bloqueo\",\"texto\":\"El 1 baja a bloquear al 2.\",\"balon\":\"o5\",\"pos\":{\"o1\":{\"x\":11.5,\"y\":8.5},\"o2\":{\"x\":13.7,\"y\":2.2},\"o3\":{\"x\":2.4,\"y\":7},\"o4\":{\"x\":5.5,\"y\":6.7},\"o5\":{\"x\":9.4,\"y\":7.2}},\"lineas\":[{\"t\":\"pantalla\",\"de\":\"o1\",\"pts\":[[11.5,8.5],[11.9,4.2]],\"despues\":false}]},{\"titulo\":\"Zoom\",\"texto\":\"El 2 sale del bloqueo del 1 y va hacia el 5.\",\"balon\":\"o5\",\"pos\":{\"o1\":{\"x\":11.9,\"y\":4.2},\"o2\":{\"x\":13.7,\"y\":2.2},\"o3\":{\"x\":2.4,\"y\":7},\"o4\":{\"x\":5.5,\"y\":6.7},\"o5\":{\"x\":9.4,\"y\":7.2}},\"lineas\":[{\"t\":\"corte\",\"de\":\"o2\",\"pts\":[[13.7,2.2],[11.1,4.9],[10.2,7.6]],\"despues\":false}]},{\"titulo\":\"Mano a mano\",\"texto\":\"El 5 entrega el balón al 2 (mano a mano).\",\"balon\":\"o5\",\"pos\":{\"o1\":{\"x\":11.9,\"y\":4.2},\"o2\":{\"x\":10.2,\"y\":7.6},\"o3\":{\"x\":2.4,\"y\":7},\"o4\":{\"x\":5.5,\"y\":6.7},\"o5\":{\"x\":9.4,\"y\":7.2}},\"lineas\":[{\"t\":\"entrega\",\"de\":\"o5\",\"pts\":[[9.4,7.2],[9.9,7.5]],\"despues\":false,\"a\":\"o2\"}]},{\"titulo\":\"Corte del 5\",\"texto\":\"El 5 corta a canasta y el 2 le pasa.\",\"balon\":\"o2\",\"pos\":{\"o1\":{\"x\":11.9,\"y\":4.2},\"o2\":{\"x\":10.2,\"y\":7.6},\"o3\":{\"x\":2.4,\"y\":7},\"o4\":{\"x\":5.5,\"y\":6.7},\"o5\":{\"x\":9.4,\"y\":7.2}},\"lineas\":[{\"t\":\"corte\",\"de\":\"o5\",\"pts\":[[9.4,7.2],[7.7,4]],\"despues\":false},{\"t\":\"pase\",\"de\":\"o2\",\"pts\":[[10.2,7.6],[7.7,4.1]],\"despues\":true,\"a\":\"o5\"}]},{\"titulo\":\"Tiro\",\"texto\":\"El 5 recibe cerca del aro y tira.\",\"balon\":\"o5\",\"pos\":{\"o1\":{\"x\":11.9,\"y\":4.2},\"o2\":{\"x\":10.2,\"y\":7.6},\"o3\":{\"x\":2.4,\"y\":7},\"o4\":{\"x\":5.5,\"y\":6.7},\"o5\":{\"x\":7.7,\"y\":4}},\"lineas\":[{\"t\":\"tiro\",\"de\":\"o5\",\"pts\":[[7.7,4],[7.5,1.6]],\"despues\":false}]}]}";
  async function llamarVideo(sistema, usuario, url, desde, hasta) {
    var t = await token(); if (!t) throw new Error("Entra con tu cuenta");
    var r = await fetch(WORKER_IA.replace(/\/+$/, "") + "/jugada-video", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ sistema: sistema, usuario: usuario, url: url, desde: desde, hasta: hasta }) });
    var d = await r.json().catch(function () { return {}; });
    if (r.status === 404) throw new Error("Falta actualizar el Worker de Cloudflare (ia-worker.js nuevo)");
    if (!r.ok) throw new Error(d.error || ("Error " + r.status));
    return d.texto || "";
  }
  async function llamar(sistema, usuario) {
    var t = await token(); if (!t) throw new Error("Entra con tu cuenta");
    var r = await fetch(WORKER_IA.replace(/\/+$/, "") + "/jugada", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ sistema: sistema, usuario: usuario }) });
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(d.error || ("Error " + r.status));
    return d.texto || "";
  }
  var CLAVE_VOT = "sf_videos_votos";
  function votos() { try { var v = JSON.parse(localStorage.getItem(CLAVE_VOT) || "{}") || {}; return { buenos: v.buenos || [], malos: v.malos || [] }; } catch (x) { return { buenos: [], malos: [] }; } }
  function votar(x, bueno) { var v = votos(); if (bueno) { if (x.fuente && v.buenos.indexOf(x.fuente) < 0) v.buenos.unshift(x.fuente); v.buenos = v.buenos.slice(0, 12); } else { if (v.malos.indexOf(x.url) < 0) v.malos.unshift(x.url); v.malos = v.malos.slice(0, 200); } try { localStorage.setItem(CLAVE_VOT, JSON.stringify(v)); } catch (z) { /* nada */ } }
  /* memoria de búsquedas: la misma búsqueda no se vuelve a pagar durante 30 días */
  function cacheVid(c, v) {
    var k = "sf_vid_cache2", o = {}; try { o = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (z) { o = {}; }
    var id = String(c).toLowerCase().trim();
    if (v === undefined) { var h = o[id]; return h && Date.now() - h.t < 30 * 864e5 ? h.v : null; }
    o[id] = { t: Date.now(), v: v }; var ks = Object.keys(o); if (ks.length > 60) { ks.sort(function (x, y) { return o[x].t - o[y].t; }).slice(0, ks.length - 60).forEach(function (q) { delete o[q]; }); }
    try { localStorage.setItem(k, JSON.stringify(o)); } catch (z) { /* nada */ }
  }
  async function buscarVideos(consulta) {
    var gu = cacheVid(consulta); if (gu && gu.length) { var mm = votos().malos; var f = gu.filter(function (x) { return mm.indexOf(x.url) < 0; }); if (f.length) return f; }
    var t = await token(); if (!t) throw new Error("Entra con tu cuenta");
    var r = await fetch(WORKER_IA.replace(/\/+$/, "") + "/videos", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ consulta: consulta, malos: votos().malos, buenos: votos().buenos }) });
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(d.error || ("Error " + r.status));
    var res = d.resultados || []; if (res.some(function (x) { return idYT(x.url); })) cacheVid(consulta, res.filter(function (x) { return idYT(x.url); }));
    var conV = res.filter(function (x) { return idYT(x.url); }); return conV.length ? conV : res;
  }
  /* búsqueda GRATIS en YouTube (sin IA): tú eliges el vídeo */
  async function buscarYT(q) {
    var gu = cacheVid("yt:" + q); if (gu && gu.length) return gu;
    var t = await token(); if (!t) throw new Error("Entra con tu cuenta");
    var r = await fetch(WORKER_IA.replace(/\/+$/, "") + "/ytbuscar", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ q: q }) });
    var d = await r.json().catch(function () { return {}; });
    if (r.status === 404) throw new Error("Falta actualizar el Worker de Cloudflare (pega el ia-worker.js nuevo)");
    if (!r.ok) throw new Error(d.error || ("Error " + r.status));
    var res = d.resultados || []; if (res.length) cacheVid("yt:" + q, res); return res;
  }
  var FILA_VID = "_videos_jugadas", CLAVE_VID = "sf_videos_jugadas";
  async function guardarVideo(x, jugada) {
    var lista = [];
    try { lista = JSON.parse(localStorage.getItem(CLAVE_VID) || "[]") || []; } catch (z) { lista = []; }
    var nube_ = typeof modoNube !== "undefined" && modoNube;
    if (nube_) { try { var r = await nube.from("archivos").select("nombre").eq("id", FILA_VID).limit(1); if (r.data && r.data[0]) lista = (JSON.parse(r.data[0].nombre) || {}).l || lista; } catch (z) { /* nada */ } }
    if (lista.some(function (y) { return y.url === x.url; })) return "ya";
    lista.unshift({ id: "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), url: x.url, titulo: x.titulo || x.url, fuente: x.fuente || "", porque: x.porque || "", jugada: String(jugada || "").split(/\.\s|\s[—–-]\s|:\s|\sObjetivo/i)[0].trim().slice(0, 48), fecha: new Date().toISOString().slice(0, 10) });
    if (lista.length > 500) lista.length = 500;
    try { localStorage.setItem(CLAVE_VID, JSON.stringify(lista)); } catch (z) { /* nada */ }
    if (!nube_) return "local";
    var w = await nube.from("archivos").upsert({ id: FILA_VID, nombre: JSON.stringify({ l: lista }), tipo: "ajustes", ruta: "", mime: "", tamano: 0 });
    if (w && w.error) throw new Error(w.error.message || "no se pudo guardar en tu cuenta");
    var c = await nube.from("archivos").select("nombre").eq("id", FILA_VID).limit(1);
    if (!c.data || !c.data[0] || c.data[0].nombre.indexOf(x.url) < 0) throw new Error("la nube no lo ha guardado (revisa permisos)");
    return "ok";
  }
  function idYT(u) { var y = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(String(u || "")); return y ? y[1] : ""; }
  var CATALOGO = [["Ataques y sistemas", [["Flex", "flex offense"], ["UCLA", "UCLA cut offense"], ["Motion (movimientos libres)", "motion offense"], ["Princeton", "Princeton offense"], ["Triángulo", "triangle offense"], ["Shuffle", "shuffle offense"], ["Dribble drive (DDM)", "dribble drive motion offense"], ["5 abierto (5-out)", "5 out motion offense"], ["4 abierto 1 dentro", "4 out 1 in motion offense"], ["1-4 alto", "1-4 high offense"], ["1-4 bajo", "1-4 low offense"], ["Horns (cuernos)", "horns offense"], ["Caja (box)", "box set offense"], ["Spain pick and roll", "Spain pick and roll"], ["Chicago", "Chicago action offense"], ["Hawk", "Hawk offense"], ["Pistol", "pistol action"], ["Zoom", "zoom action"], ["Carolina", "Carolina offense"], ["Ataque de continuidad", "continuity offense"], ["Quick hitters (jugadas rápidas)", "quick hitters"]]], ["Bloqueos y cortes", [["Bloqueo directo (pick and roll)", "pick and roll"], ["Pick and pop", "pick and pop"], ["Mano a mano (DHO)", "dribble handoff DHO"], ["Stagger (escalera)", "stagger screen"], ["Elevator (puertas)", "elevator screen"], ["Pin down", "pin down screen"], ["Flare screen", "flare screen"], ["Bloqueo ciego (back screen)", "back screen"], ["Cross screen", "cross screen"], ["Screen the screener", "screen the screener"], ["Ram screen", "ram screen"], ["Zipper", "zipper cut"], ["Floppy", "floppy offense"], ["Corte backdoor", "backdoor cut"], ["Corte UCLA", "UCLA cut"], ["Wedge screen", "wedge screen"], ["Veer", "veer screen"], ["Slip the screen", "slip the screen"], ["Drag screen", "drag screen"], ["Ghost screen", "ghost screen"], ["Rip screen", "rip screen"], ["Hammer", "hammer action"], ["Alley-oop (lob)", "alley oop lob play"], ["Pasar y cortar (give and go)", "give and go"], ["Skip pass", "skip pass"]]], ["Saque de fondo", [["Saque de fondo (en general)", "baseline out of bounds plays BLOB"], ["BLOB en caja", "BLOB box set"], ["BLOB stack", "BLOB stack"], ["BLOB línea", "BLOB line set"], ["BLOB 1-4", "BLOB 1-4 flat"], ["BLOB diamante", "BLOB diamond"], ["BLOB para tirador", "BLOB three point shooter"], ["BLOB alley-oop", "BLOB lob"], ["BLOB contra zona", "BLOB against zone"]]], ["Saque de banda", [["Saque de banda (en general)", "sideline out of bounds plays SLOB"], ["SLOB para tirador de 3", "SLOB three point shooter"], ["SLOB stack", "SLOB stack"], ["SLOB elevator", "SLOB elevator screen"], ["SLOB alley-oop", "SLOB lob"], ["SLOB contra zona", "SLOB against zone"], ["SLOB con bloqueo ciego", "SLOB back screen"]]], ["Últimos segundos", [["Último segundo: tiro de 3", "last second three pointer play"], ["Jugada con 5 segundos", "5 seconds left play"], ["Saque de banda para ganar", "last second sideline out of bounds play"], ["Saque de fondo para ganar", "last second baseline out of bounds play"], ["Tiro de la victoria", "game winning play basketball"], ["Dos por uno (2 for 1)", "2 for 1 basketball"], ["Saque de pista entera", "full court inbound play"]]], ["Contra zona", [["Ataque a zona 2-3", "zone offense against 2-3 zone"], ["Ataque a zona 3-2", "zone offense against 3-2 zone"], ["Ataque a zona 1-3-1", "zone offense against 1-3-1 zone"], ["Ataque a zona 1-2-2", "zone offense against 1-2-2 zone"], ["Ataque a zona match-up", "offense against match-up zone"], ["Poste alto contra zona", "high post flash zone offense"], ["Overload contra zona", "zone offense overload"]]], ["Defensas", [["Defensa individual (principios)", "man to man defense principles"], ["Zona 2-3", "2-3 zone defense"], ["Zona 3-2", "3-2 zone defense"], ["Zona 1-3-1", "1-3-1 zone defense"], ["Zona 1-2-2", "1-2-2 zone defense"], ["Zona match-up", "match-up zone defense"], ["Box and one", "box and one defense"], ["Triángulo y dos", "triangle and two defense"], ["Ayudas y rotaciones", "help defense rotations"], ["Defensa del bloqueo directo", "pick and roll defense"], ["Defensa del pin down", "pin down defense"], ["Defensa del mano a mano", "dribble handoff defense"]]], ["Presión", [["Presión toda la pista 1-2-1-1", "1-2-1-1 full court press"], ["Presión 2-2-1", "2-2-1 press"], ["Presión 1-3-1", "1-3-1 press"], ["Presión al hombre", "full court man to man press"], ["Presión tras canasta", "press after made basket"], ["Trap (doblaje)", "trap press basketball"], ["Ataque a la presión", "press break"]]], ["Transición", [["Contraataque", "fast break basketball"], ["Transición 3 carriles", "3 lane fast break"], ["Contraataque 3 contra 2", "3 on 2 fast break"], ["Ataque temprano (early offense)", "early offense"], ["Defensa de la transición", "transition defense"]]], ["Ejercicios", [["Calentamiento", "basketball warm up drills"], ["Tiro", "shooting drills"], ["Pase y bote", "ball handling passing drills"], ["Finalizaciones", "finishing drills"], ["Juego reducido 3x3 / 4x4", "small sided games basketball drills"], ["5 contra 0 (jugadas)", "5 on 0 offense drills"], ["Shell drill (defensa)", "shell drill defense"], ["Cierres de línea (closeouts)", "closeout drills"], ["Rebote", "rebounding drills"], ["Transición", "transition drills"]]]];
  /* menú de nombres reutilizable: se usa para buscar vídeos y para crear jugadas */
  function montarCat(host, alElegir, solo) {
    var cat = "", nn = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
    var DATOS = CATALOGO.filter(function (c) { return !solo || solo(c[0]); });
    host.innerHTML = "<input class='cq' type='search' placeholder='Filtrar o escribir otro nombre (flex, stagger, BLOB, zona 2-3…)' style='width:100%;padding:10px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;font:inherit'><div class='cc' style='display:flex;gap:6px;flex-wrap:wrap;margin:10px 0'></div><div class='cn' style='display:flex;gap:6px;flex-wrap:wrap;max-height:190px;overflow:auto;padding:2px'></div>";
    var q = host.querySelector(".cq"), cc = host.querySelector(".cc"), cn = host.querySelector(".cn");
    function pinta() {
      var f = nn(q.value); cc.innerHTML = "";
      [["", "Todas"]].concat(DATOS.map(function (c) { return [c[0], c[0]]; })).forEach(function (c) { var b = document.createElement("button"); b.className = cat === c[0] ? "naranja" : "gris"; b.textContent = c[1]; b.onclick = function () { cat = c[0]; pinta(); }; cc.appendChild(b); });
      cn.innerHTML = ""; var n = 0;
      DATOS.forEach(function (c) { if (cat && c[0] !== cat) return; c[1].forEach(function (it) { if (f && nn(it[0] + " " + it[1]).indexOf(f) < 0) return; n++; var b = document.createElement("button"); b.className = "gris"; b.style.fontSize = "13px"; b.textContent = it[0]; b.onclick = function () { alElegir(it[0], it[1]); }; cn.appendChild(b); }); });
      if (q.value.trim().length > 2) { var o = document.createElement("button"); o.className = "naranja"; o.textContent = "➜ Usar «" + q.value.trim() + "»"; o.onclick = function () { alElegir(q.value.trim(), q.value.trim()); }; cn.insertBefore(o, cn.firstChild); }
      else if (!n) cn.textContent = "Nada con ese nombre.";
    }
    q.oninput = pinta; q.onkeydown = function (ev) { if (ev.key === "Enter" && q.value.trim().length > 2) alElegir(q.value.trim(), q.value.trim()); };
    pinta();
  }
  function catalogo() {
    var v = document.createElement("div"); v.id = "iaCat"; v.style.cssText = "position:fixed;inset:0;z-index:9100;background:rgba(15,23,35,.85);display:flex;align-items:center;justify-content:center;padding:12px";
    v.innerHTML = "<div class='caja' style='background:var(--white,#fff);color:var(--ink,#1b2430);border-radius:16px;width:100%;max-width:1000px;max-height:96vh;overflow:auto;padding:16px'><h3 style='font-family:Archivo Black,sans-serif;font-weight:400;font-size:18px;margin:0 0 4px'>🎥 Vídeos de jugadas</h3><div style='opacity:.7;font-size:13px;margin-bottom:8px'>Escribe lo que quieras ver y pulsa Buscar: salen los vídeos de YouTube y eliges tú (gratis, sin IA). Debajo, nombres de jugadas para buscar con un toque.</div><div style='display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap'><input id='iaYq' type='search' placeholder='Ej.: flex offense, saque de fondo, defensa zona 2-3…' style='flex:1;min-width:200px;padding:11px 12px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;font:inherit;font-size:15px'><button class='naranja' id='iaYb'>🔎 Buscar</button></div><div id='iaPl'></div><div id='iaCr' style='margin:4px 0 14px'></div><div style='margin-bottom:8px'><button class='naranja' id='iaGd'>⭐ Mis vídeos guardados</button> <span style='opacity:.7;font-size:13px'>o elige una jugada:</span></div><div id='iaCh'></div><div style='margin-top:12px'><button class='gris' id='iaCx'>Cerrar</button></div></div>";
    document.body.appendChild(v); v.querySelector("#iaCx").onclick = function () { v.remove(); };
    function buscar(nombre, en, ia) {
      var r = v.querySelector("#iaCr"), q = v.querySelector("#iaYq"); if (q && !ia) q.value = en;
      r.innerHTML = "<div id='iaCt' style='opacity:.8'>" + (ia ? "La IA está buscando «" + e(nombre) + "»… (20-40 segundos, gasta crédito)" : "Buscando «" + e(nombre) + "» en YouTube…") + "</div><div id='iaCg' style='display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;margin-top:10px'></div>"; r.scrollIntoView({ behavior: "smooth", block: "nearest" });
      var ct = function () { return r.querySelector("#iaCt"); };
      var p = ia ? buscarVideos(en + " basketball play breakdown explained coach whiteboard") : buscarYT(en);
      p.then(function (L) {
        ct().innerHTML = (L.length ? "<b>" + L.length + " vídeos para «" + e(nombre) + "»</b> · toca la imagen para verlo aquí" : "") + (ia ? "" : " <button class='gris' id='iaIA' style='margin-left:8px;font-size:12px' title='Gasta crédito de la API'>🤖 Probar con IA (gasta)</button>");
        var bi = ct().querySelector("#iaIA"); if (bi) bi.onclick = function () { buscar(nombre, en, true); };
        pintaVideos(r.querySelector("#iaCg"), L, nombre);
      }).catch(function (x) { ct().textContent = "No salió: " + (x && x.message || x); });
    }
    var lanzar = function () { var q = v.querySelector("#iaYq").value.trim(); if (q.length > 1) buscar(q, q); };
    v.querySelector("#iaYb").onclick = lanzar; v.querySelector("#iaYq").onkeydown = function (ev) { if (ev.key === "Enter") lanzar(); };
    montarCat(v.querySelector("#iaCh"), function (n, en) { buscar(n, en + " basketball play"); });
    v.querySelector("#iaGd").onclick = async function () {
      var r = v.querySelector("#iaCr"), lista = [], aviso_ = "";
      try { lista = JSON.parse(localStorage.getItem(CLAVE_VID) || "[]") || []; } catch (z) { lista = []; }
      var nl = lista.length;
      if (typeof modoNube !== "undefined" && modoNube) {
        try { var q = await nube.from("archivos").select("nombre").eq("id", FILA_VID).limit(1); if (q.error) aviso_ = "No pude leer tu cuenta: " + q.error.message; else if (q.data && q.data[0]) { ((JSON.parse(q.data[0].nombre) || {}).l || []).forEach(function (y) { if (!lista.some(function (z) { return z.url === y.url; })) lista.push(y); }); } else aviso_ = "En tu cuenta todavía no hay ninguno guardado."; } catch (z) { aviso_ = "No pude leer tu cuenta: " + (z && z.message || z); }
      }
      r.innerHTML = "<div style='font-weight:700;margin-bottom:6px'>⭐ Guardados: " + lista.length + " <span style='font-weight:400;opacity:.7'>(en este aparato: " + nl + ")</span></div>" + (aviso_ ? "<div style='color:#b3261e;margin-bottom:6px'>" + e(aviso_) + "</div>" : "") +
        "<input id='iaGq' type='search' placeholder='Buscar por nombre: flex, BLOB…' style='width:100%;padding:10px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;margin-bottom:10px'><div id='iaGg' style='display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px'></div>";
      var nn2 = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
      var pinta2 = function () { var f = nn2(r.querySelector("#iaGq").value); pintaVideos(r.querySelector("#iaGg"), lista.filter(function (x) { return !f || nn2(x.titulo + " " + x.jugada + " " + x.fuente).indexOf(f) >= 0; }), ""); };
      r.querySelector("#iaGq").oninput = pinta2; pinta2();
    };
  }
  function verVideos(consulta, jugada) {
    var v = document.createElement("div"); v.id = "iaVideos"; v.style.cssText = "position:fixed;inset:0;z-index:270;background:rgba(15,23,35,.85);display:flex;align-items:center;justify-content:center;padding:14px";
    v.innerHTML = "<div class='caja' style='background:var(--white,#fff);color:var(--ink,#1b2430);border-radius:16px;width:100%;max-width:900px;max-height:94vh;overflow:auto;padding:16px'><h3 style='font-family:Archivo Black,sans-serif;font-weight:400;font-size:18px;margin:0 0 4px'>🎥 Cómo se juega en partidos reales</h3><div style='opacity:.7;font-size:13px;margin-bottom:10px'>Búsqueda: " + e(consulta) + "</div><div id='iaPl'></div><div id='iaVL'><div style='opacity:.8'>Buscando…</div></div><div style='margin-top:12px'><button class='gris' id='iaVX'>Cerrar</button></div></div>";
    document.body.appendChild(v); v.querySelector("#iaVX").onclick = function () { v.remove(); };
    var lista = v.querySelector("#iaVL");
    function ir(ia) {
      lista.innerHTML = "<div style='opacity:.8'>" + (ia ? "La IA está buscando… (20-40 s, gasta crédito)" : "Buscando en YouTube…") + "</div>";
      (ia ? buscarVideos(consulta) : buscarYT(consulta)).then(function (L) {
        var g = document.createElement("div"); g.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px";
        lista.innerHTML = ia ? "" : "<div style='margin-bottom:8px'><button class='gris' id='iaIA2' style='font-size:12px'>🤖 Probar con IA (gasta)</button></div>"; lista.appendChild(g);
        var bi = lista.querySelector("#iaIA2"); if (bi) bi.onclick = function () { ir(true); };
        pintaVideos(g, L, jugada || consulta);
      }).catch(function (x) { lista.innerHTML = "<div>No salió: " + e(x && x.message || x) + "</div>"; });
    }
    ir(false);
  }
  function pintaVideos(box, L, jugada) {
    if (!L.length) { box.innerHTML = "<div>No he encontrado vídeos. Prueba con otro nombre de la jugada.</div>"; return; }
    box.innerHTML = ""; L.forEach(function (x) {
      var id = idYT(x.url), seguro = /^https:\/\//.test(String(x.url || "")), d = document.createElement("div");
      d.style.cssText = "border:1px solid var(--wood-line,#ccc);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;background:rgba(127,127,127,.04)";
      d.innerHTML = (id ? "<div class='mv' style='position:relative;aspect-ratio:16/9;background:#000 url(https://i.ytimg.com/vi/" + id + "/hqdefault.jpg) center/cover;border-radius:8px;cursor:pointer'><span style='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:42px;color:#fff;text-shadow:0 2px 8px #000'>▶</span>" + (x.dur ? "<span style='position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.82);color:#fff;font-size:12px;font-weight:700;padding:1px 6px;border-radius:5px'>" + e(x.dur) + "</span>" : "") + "</div>" : "") +
        "<b style='font-size:14px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden'>" + e(x.titulo || x.url) + "</b><div style='font-size:12px;opacity:.7'>" + e([x.fuente, x.vistas, x.fecha].filter(Boolean).join(" · ")) + "</div>" + (x.porque ? "<div style='font-size:13px;opacity:.85'>" + e(x.porque) + "</div>" : "") + (x.explicacion ? "<details style='font-size:12.5px;opacity:.85'><summary>Cómo se juega según esta página</summary>" + e(x.explicacion) + "</details>" : "") +
        "<div style='display:flex;gap:6px;flex-wrap:wrap'><button class='gris' data-g>⭐ Guardar en Centro de vídeo</button>" + (id ? "<button class='gris' data-cp title='La IA de Google ve el vídeo y dibuja la jugada en la pizarra (gratis)'>🧩 Copiar esta jugada</button>" : "") + "" + (x.porque ? "<button class='gris' data-ok title='Me sirve: buscaré más de este canal'>👍 Me sirve</button>" : "") + "<button class='gris' data-no title='No sirve: no te lo volveré a enseñar'>👎 No sirve</button></div>" + (seguro ? "<a href='" + e(x.url) + "' target='_blank' rel='noopener noreferrer' style='font-weight:700;color:#d9531e'>Abrir en una pestaña nueva ↗</a>" : "");
      box.appendChild(d);
      var bcp = d.querySelector("[data-cp]"); if (bcp) bcp.onclick = function () { ["iaCat", "iaVideos"].forEach(function (k) { var z = document.getElementById(k); if (z) z.remove(); }); abrir(); var yi = document.getElementById("iaYT"); if (yi) { yi.value = x.url; yi.scrollIntoView({ block: "center" }); } };
      var bok = d.querySelector("[data-ok]"); if (bok) bok.onclick = function (ev) { votar(x, true); ev.target.textContent = "✓ Anotado"; ev.target.disabled = true; };
      d.querySelector("[data-no]").onclick = function () { votar(x, false); d.style.display = "none"; };
      var gb = d.querySelector("[data-g]"); gb.onclick = function () { gb.disabled = true; gb.textContent = "Guardando…"; guardarVideo(x, jugada).then(function (r) { gb.textContent = r === "ya" ? "✓ Ya estaba guardado" : r === "local" ? "⚠ Guardado solo en este navegador (no estás con tu cuenta)" : "✓ Guardado en tu cuenta"; }).catch(function (z) { gb.disabled = false; gb.textContent = "No se guardó: " + (z && z.message || z); }); };
      var mv = d.querySelector(".mv"); if (mv) mv.onclick = function () {
        var cj = box.closest(".caja"), pl = cj && cj.querySelector("#iaPl");
        if (!pl && cj) { pl = document.createElement("div"); pl.id = "iaPl"; var h3 = cj.querySelector("h3"); h3.parentNode.insertBefore(pl, h3.nextSibling); }
        if (pl) { pl.innerHTML = "<div style='position:sticky;top:0;z-index:2;background:var(--white,#fff);padding:6px 0 10px'><iframe style='display:block;margin:0 auto;width:min(100%,calc(40vh * 16 / 9));aspect-ratio:16/9;border:0;border-radius:10px;background:#000' src='https://www.youtube.com/embed/" + id + "?autoplay=1' allow='autoplay; encrypted-media; picture-in-picture' allowfullscreen></iframe><div style='display:flex;gap:8px;align-items:center;margin-top:6px'><b style='font-size:14px;flex:1'>" + e(x.titulo || "") + "</b><button class='gris' data-cp>✕ Cerrar vídeo</button></div></div>"; pl.querySelector("[data-cp]").onclick = function () { pl.innerHTML = ""; }; pl.scrollIntoView({ behavior: "smooth", block: "nearest" }); return; }
        mv.outerHTML = "<iframe style='width:100%;aspect-ratio:16/9;border:0;border-radius:8px' src='https://www.youtube.com/embed/" + id + "?autoplay=1' allow='autoplay; encrypted-media; picture-in-picture' allowfullscreen></iframe>"; };
    });
  }
  async function glosarioUsuario() {
    var g = ""; try { g = localStorage.getItem(CLAVE_GLO) || ""; } catch (x) { /* nada */ }
    try { if (typeof modoNube !== "undefined" && modoNube && !g) { var r = await nube.from("archivos").select("nombre").eq("id", FILA_GLO).limit(1); if (r.data && r.data[0]) g = (JSON.parse(r.data[0].nombre) || {}).txt || ""; } } catch (x) { /* nada */ }
    return g;
  }
  async function guardarGlosario(txt) {
    try { localStorage.setItem(CLAVE_GLO, txt); } catch (x) { /* nada */ }
    try { if (typeof modoNube !== "undefined" && modoNube) await nube.from("archivos").upsert({ id: FILA_GLO, nombre: JSON.stringify({ txt: txt }), tipo: "ajustes", ruta: "", mime: "", tamano: 0 }); } catch (x) { /* nada */ }
  }

  /* ===================== pantalla ===================== */
  var CSS = "#iaMod{position:fixed;inset:0;z-index:9000;background:#0f1723;display:flex;align-items:center;justify-content:center;padding:14px}#iaMod .caja{background:var(--white,#fff);color:var(--ink,#1b2430);border-radius:16px;width:100%;max-width:640px;max-height:94vh;overflow:auto;padding:16px}" +
    "#iaMod h3{font-family:'Archivo Black',sans-serif;font-weight:400;font-size:18px;margin:0 0 6px}#iaMod textarea{width:100%;min-height:96px;font:inherit;padding:10px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;resize:vertical}" +
    "#iaMod .fi{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}#iaMod .eg{display:flex;gap:6px;flex-wrap:wrap}#iaMod .eg button{font-size:12px}#iaMod .estado{min-height:20px;font-size:13px;opacity:.8}";
  function abrir() {
    if (document.getElementById("iaMod")) return;
    var esEJ = typeof EJ !== "undefined" && EJ, m = document.createElement("div"); m.id = "iaMod";
    var ejemplos = esEJ ? ["Calentamiento 3 contra 2 en transición, 10 min", "Ejercicio de tiro tras bloqueo para 8 jugadoras", "Juego reducido 4 contra 4 con ventaja de pase"] :
      ["Flex clásico para tiro del alero en el ala", "Saque de fondo en caja con opción de tirador y de pívot", "UCLA y stagger para la escolta a tiro de 3", "Contra zona 2-3: pase al poste alto y skip al lado débil"];
    m.innerHTML = "<style>" + CSS + "</style><div class='caja'><h3>✨ " + (esEJ ? "Crear ejercicio con IA" : "Crear jugada con IA") + "</h3><div class='hint' style='opacity:.7;font-size:13px'>Cuéntalo como se lo dirías a tu ayudante. Usa los nombres de siempre: flex, UCLA, stagger, caja, horns…</div>" +
      "<textarea id='iaTxt' placeholder='" + e(ejemplos[0]) + "'></textarea>" +
      (esEJ ? "" : "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px'><input id='iaYT' type='url' placeholder='🎬 Opcional: enlace de YouTube para copiar la jugada de un vídeo (IA gratis de Google)' style='width:100%;margin-top:8px;padding:10px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;font:inherit;font-size:13.5px;flex:1;min-width:240px'><span style='font-size:12.5px;opacity:.8'>Solo el trozo:</span><input id='iaYD' placeholder='desde 0:00' style='width:84px;padding:9px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;font:inherit;font-size:13px'><input id='iaYH' placeholder='hasta 4:00' style='width:84px;padding:9px;border-radius:10px;border:1px solid var(--wood-line,#ccc);background:transparent;color:inherit;font:inherit;font-size:13px'></div>") +
      "<div class='fi'><button class='naranja' id='iaGo'>✨ Crear</button><button class='gris' id='iaTgCat'>📚 Elegir de la lista</button><button class='gris' id='iaTgMod'>⚡ Jugadas ya hechas</button><button class='gris' id='iaTgEj'>💡 Ejemplos</button></div>" +
      "<div id='iaBxCat' style='display:none'><div id='iaCatHost'></div></div>" +
      "<div id='iaBxMod' style='display:none'><div class='hint' style='font-size:13px;opacity:.75;margin:4px 0'>Ya dibujadas y revisadas, se abren al instante (sin IA):</div><div class='eg' id='iaMods'></div></div>" +
      "<div id='iaBxEj' style='display:none'><div class='eg'>" + ejemplos.map(function (x, i) { return "<button class='gris' data-ej='" + i + "'>" + e(x) + "</button>"; }).join("") + "</div></div>" +
      "<div class='fi' style='font-size:13px'><label><input type='checkbox' id='iaDef'> Con defensa dibujada</label><label>Propuestas: <select id='iaN'><option value='1'>1 (la mejor)</option><option value='3' selected>3 para elegir</option></select></label></div><div class='estado' id='iaEst'></div>" +
      "<div class='fi' style='margin-top:14px;border-top:1px solid rgba(128,128,128,.25);padding-top:10px'><button class='gris' id='iaVid'>🎥 Vídeos de jugadas</button><button class='gris' id='iaGlo'>📖 Mi glosario</button><button class='gris' id='iaNo'>Cerrar</button></div>" +
      "<div id='iaGloBox' style='display:none'><div class='hint' style='font-size:13px;opacity:.75;margin:6px 0'>Enséñale tus nombres. Una por línea: «Nombre: cómo se juega». Tiene prioridad sobre lo que ya sabe.</div><textarea id='iaGloTxt' style='min-height:140px' placeholder='Ej.: Pistola: el base pasa al ala y corta al aro; el pívot sube a bloquearle al alero…'></textarea><div class='fi'><button class='naranja' id='iaGloOk'>Guardar glosario</button></div></div></div>";
    document.body.appendChild(m);
    var $q = function (s) { return m.querySelector(s); };
    m.querySelectorAll("[data-ej]").forEach(function (b) { b.onclick = function () { $q("#iaTxt").value = ejemplos[+b.dataset.ej]; }; });
    montarCat($q("#iaCatHost"), function (nombre) { var t = $q("#iaTxt"); t.value = nombre + (esEJ ? ": " : " — "); $q("#iaBxCat").style.display = "none"; t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (x) { /* nada */ } }, function (c) { return esEJ ? c === "Ejercicios" : c !== "Ejercicios"; });
    $q("#iaNo").onclick = function () { m.remove(); };
    [["iaTgCat", "iaBxCat"], ["iaTgMod", "iaBxMod"], ["iaTgEj", "iaBxEj"]].forEach(function (p) {
      $q("#" + p[0]).onclick = function () { var abierto = $q("#" + p[1]).style.display !== "none"; ["iaBxCat", "iaBxMod", "iaBxEj"].forEach(function (k) { $q("#" + k).style.display = "none"; }); $q("#" + p[1]).style.display = abierto ? "none" : "block"; };
    });
    MODELOS.forEach(function (mo) {
      var b = document.createElement("button"); b.className = "gris"; b.textContent = mo.nombre;
      b.onclick = function () { try { elegir(m, [sanear(modeloLimpio(mo), { ejercicio: false, defensa: $q("#iaDef") ? $q("#iaDef").checked : false })]); } catch (x) { $q("#iaEst").textContent = "No se pudo abrir el modelo: " + (x && x.message || x); } };
      $q("#iaMods").appendChild(b);
    });
    $q("#iaVid").onclick = function () { catalogo(); };
    $q("#iaGlo").onclick = async function () { var bx = $q("#iaGloBox"); bx.style.display = bx.style.display === "none" ? "block" : "none"; if (bx.style.display === "block") $q("#iaGloTxt").value = await glosarioUsuario(); };
    $q("#iaGloOk").onclick = async function () { await guardarGlosario($q("#iaGloTxt").value); aviso2("Glosario guardado"); };
    $q("#iaGo").onclick = async function () {
      var yt = $q("#iaYT") ? $q("#iaYT").value.trim() : "", ped = $q("#iaTxt").value.trim();
      if (yt && !ped) ped = "la jugada que se ve en el vídeo";
      if (ped.length < 6) { $q("#iaEst").textContent = "Escribe qué quieres."; return; }
      var b = this, n = yt ? 1 : +$q("#iaN").value; b.disabled = true; $q("#iaEst").textContent = n > 1 ? "Preparando " + n + " propuestas distintas… (30-60 segundos)" : (yt ? "La IA de Google está viendo el vídeo… (puede tardar hasta 1-2 minutos)" : "Pensando la jugada… (puede tardar medio minuto)");
      try {
        var glo = await glosarioUsuario(), ejs = ejemplosPara(ped), op = { ejercicio: esEJ, defensa: $q("#iaDef").checked };
        var sis = REGLAS + (esEJ ? REGLAS_EJ : "") + GLOSARIO + (glo ? "\n# GLOSARIO DEL ENTRENADOR (manda sobre lo anterior)\n" + glo + "\n" : "") +
          (ejs.length ? "\n# JUGADAS SUYAS PARECIDAS (imítalas en estilo y nombres; mismo formato que tu salida)\n" + JSON.stringify(ejs) + "\n" : "") +
          (function () { var ms = modelosPara(ped); return ms.length ? "\n# MODELOS PROFESIONALES DE ESTA JUGADA (revisados por un entrenador: respeta su lógica de bloqueos y cortes y adáptala a lo que pide)\n" + JSON.stringify(ms.map(modeloLimpio)) + "\n" : ""; })();
        var base = (esEJ ? "Diseña este ejercicio: " : "Diseña esta jugada: ") + ped;
        var ENF = ["", "\n\nEnfoque de esta propuesta: la versión más clásica y segura, la que cualquier equipo sabría ejecutar.", "\n\nEnfoque de esta propuesta: una variante más agresiva o creativa, con otra primera opción o una lectura distinta de la defensa."];
        if (yt) { var jv = sanear(leerJSON(await llamarVideo(sis + "\n# MODO VÍDEO: te paso un vídeo de baloncesto. Método: (1) mira el vídeo entero y localiza la pista; (2) pasa la posición de cada jugador/a a metros: x = (distancia desde el lado izquierdo de la pista ÷ ancho de la pista) × 15 e y = (distancia desde la línea de fondo del aro ÷ largo de la media pista) × 14, con el aro arriba en x=7.5, y=1.6; (3) crea UNA fase por cada movimiento o acción que se vea (pase, bloqueo, corte, mano a mano, tiro), en el mismo orden del vídeo; (4) en cada fase pon en pos dónde está cada jugador/a AL EMPEZAR esa fase y en lineas la acción que ocurre en ella; los números del vídeo son los o1..o5. Ejemplo de resultado correcto para un vídeo de la jugada «Horns Down Zoom»: " + EJEMPLO_VIDEO + "\n Ahora lo mismo con el vídeo que te paso.  Reproduce SOLO la jugada principal que se explica o se juega en él (la que pide el entrenador), con las posiciones de cada jugador/a en cada fase, y respeta el formato JSON de arriba. Si el vídeo muestra varias jugadas, elige la primera completa. Si hay rótulos o la explicación del entrenador, úsalos para los textos de cada fase.\n", base + " (Mira el vídeo y copia sus movimientos.)", yt, segs($q("#iaYD") && $q("#iaYD").value), segs($q("#iaYH") && $q("#iaYH").value))), op); cargarEnPizarra(jv); m.remove(); aviso2("✓ Copiada del vídeo. Compárala con el vídeo y corrige lo que haga falta."); return; }
        if (n === 1) { var j = sanear(leerJSON(await llamar(sis, base)), op); cargarEnPizarra(j); m.remove(); aviso2("✓ Listo. Revísala y ajusta lo que quieras antes de guardar."); return; }
        var res = await Promise.allSettled([0, 1, 2].map(function (i) { return llamar(sis, base + (i ? ENF[i] : "\n\nEnfoque de esta propuesta: la versión más clásica y segura.")).then(function (t) { return sanear(leerJSON(t), op); }); }));
        var ok = res.filter(function (r) { return r.status === "fulfilled"; }).map(function (r) { return r.value; });
        var mod0 = esEJ ? [] : modelosPara(ped).slice(0, 1);
        if (mod0.length) { try { var jm = sanear(modeloLimpio(mod0[0]), op); jm.nombre = "⚡ Modelo: " + jm.nombre; ok.unshift(jm); } catch (z) { /* nada */ } ok = ok.slice(0, 3); }
        if (!ok.length) throw (res[0].reason || new Error("no salió ninguna"));
        elegir(m, ok);
      } catch (x) { $q("#iaEst").textContent = "No salió: " + (x && x.message || x); b.disabled = false; }
    };
  }
  /* ---- vista previa: varias propuestas para elegir ---- */
  var ULTIMAS = null;
  function boton_volver() {
    if (document.getElementById("iaVolverProp") || !ULTIMAS) return;
    var b = document.createElement("button"); b.id = "iaVolverProp"; b.className = "naranja";
    b.style.cssText = "position:fixed;left:12px;bottom:14px;z-index:8000;box-shadow:0 4px 14px rgba(0,0,0,.35);border-radius:999px;padding:10px 16px";
    b.innerHTML = "↩ Ver las otras propuestas <span id='iaVolverX' style='margin-left:10px;opacity:.8'>✕</span>";
    b.onclick = function (ev) { if (ev.target && ev.target.id === "iaVolverX") { b.remove(); return; } b.remove(); reabrirPropuestas(); };
    document.body.appendChild(b);
  }
  function reabrirPropuestas() {
    if (!ULTIMAS || document.getElementById("iaMod")) return;
    var m = document.createElement("div"); m.id = "iaMod"; m.innerHTML = "<style>" + CSS + "</style><div class='caja'></div>"; document.body.appendChild(m); elegir(m, ULTIMAS);
  }
  function elegir(m, lista) {
    ULTIMAS = lista;
    var caja = m.querySelector(".caja"); caja.style.maxWidth = "1040px"; var paradas = [];
    caja.innerHTML = "<h3>Elige la que más te guste</h3><div class='hint' style='opacity:.7;font-size:13px;margin-bottom:8px'>Pulsa «Ver animada» para verla moverse. «Usar esta» la abre en la pizarra para retocarla.</div><div id='iaOps' style='display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px'></div><div class='fi'><button class='gris' id='iaVolver'>Cerrar</button></div>";
    var cont = caja.querySelector("#iaOps");
    lista.forEach(function (j, i) {
      var d = document.createElement("div"); d.style.cssText = "border:1px solid var(--wood-line,#ccc);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;background:rgba(127,127,127,.04)";
      var mini = ""; try { mini = svgPaso(normalizar(JSON.parse(JSON.stringify(j))), 0, {}); } catch (x) { mini = ""; }
      d.innerHTML = "<b>" + e(String.fromCharCode(65 + i)) + " · " + e(j.nombre) + "</b><div class='pv' style='background:#d9b98a;border-radius:8px;overflow:hidden;line-height:0'>" + mini + "</div><div style='font-size:13px;opacity:.85'>" + e(j.notas) + "</div><div style='font-size:12px;opacity:.6'>" + j.pasos.length + " pasos</div><div class='fi' style='margin:0'><button class='gris' data-v>▶ Ver animada</button><button class='gris' data-w>🎥 Vídeos</button><button class='gris' data-s>💾 Guardar</button><button class='naranja' data-u>Usar esta</button></div>";
      cont.appendChild(d);
      var pv = d.querySelector(".pv"), sp = null;
      d.querySelector("[data-v]").onclick = function () {
        paradas.forEach(function (f) { try { f(); } catch (x) { /* nada */ } }); paradas.length = 0;
        try { var jj = normalizar(JSON.parse(JSON.stringify(j))); fijarCampo(jj); sp = animarJugada(jj, pv, 1300, { alAcabar: function () { try { pv.innerHTML = svgPaso(jj, 0, {}); } catch (x) { /* nada */ } } }); paradas.push(sp); } catch (x) { aviso2("No se pudo animar"); }
      };
      d.querySelector("[data-w]").onclick = function () { verVideos(j.nombre + " baloncesto jugada " + j.tipo, j.nombre + ". " + String(j.notas || "").slice(0, 300)); };
      d.querySelector("[data-s]").onclick = async function () {
        var bt = this; bt.disabled = true; bt.textContent = "Guardando…";
        try {
          var jj = JSON.parse(JSON.stringify(j)); if (typeof EDITOR !== "undefined" && EDITOR && typeof CARPETA_ED !== "undefined") jj.carpeta = CARPETA_ED;
          var ok = await guardarJugada(jj);
          if (ok) { bt.textContent = "✓ Guardada en tus jugadas"; try { if (typeof EDITOR !== "undefined" && EDITOR) parent.postMessage({ scoutflowEntrenador: "guardado", id: jj.id }, "*"); else if (typeof recargarBib === "function") await recargarBib(); } catch (x) { /* nada */ } }
          else { bt.disabled = false; bt.textContent = "💾 Guardar"; }
        } catch (x) { bt.disabled = false; bt.textContent = "No se guardó: " + (x && x.message || x); }
      };
      d.querySelector("[data-u]").onclick = function () { paradas.forEach(function (f) { try { f(); } catch (x) { /* nada */ } }); cargarEnPizarra(j); m.remove(); boton_volver(); aviso2("✓ Abierta. Si quieres ver las otras propuestas, pulsa «Ver las otras propuestas» (abajo a la izquierda)."); };
    });
    caja.querySelector("#iaVolver").onclick = function () { paradas.forEach(function (f) { try { f(); } catch (x) { /* nada */ } }); m.remove(); };
  }

  var ocupado = false;
  async function ponerBoton() {
    if (!WORKER_IA || ocupado) return; ocupado = true; try { await ponerBoton0(); } finally { ocupado = false; }
  }
  function motivo(t) {
    if (!/[?&]ia=1/.test(location.search)) return;
    var bar = document.querySelector(".barra-bib"); if (!bar) return;
    var d = document.getElementById("iaMotivo"); if (!d) { d = document.createElement("div"); d.id = "iaMotivo"; d.style.cssText = "flex-basis:100%;font-size:13px;padding:8px 10px;border-radius:8px;background:#fff3cd;color:#5b4300"; bar.appendChild(d); }
    d.textContent = "✨ IA: " + t;
  }
  var okIA = null;
  async function permiso() {
    if (okIA !== null) return okIA;
    var t = ""; try { t = await token(); } catch (x) { t = ""; } if (!t) return false;
    try { var r = await fetch(WORKER_IA.replace(/\/+$/, "") + "/ok", { headers: { Authorization: "Bearer " + t } }); var d = await r.json(); okIA = !!(d && d.ok); } catch (x) { return false; }
    try { localStorage.setItem("sf_ia_ok", okIA ? "1" : "0"); } catch (x) { /* nada */ }
    return okIA;
  }
  async function autoAbrir() {
    if (!/[?&]ia=1/.test(location.search) || !/[?&]editor=1/.test(location.search) || window.__iaAuto) return;
    if (await permiso()) { window.__iaAuto = true; setTimeout(function () { abrir(); }, 400); }
  }
  async function ponerBoton0() {
    var bar = document.querySelector(".barra-bib"), nueva = document.getElementById("btnNuevaBib");
    if (!bar || !nueva) { motivo("no encuentro la barra de la biblioteca (abre la pestaña de biblioteca)"); return; }
    if (document.getElementById("btnIA")) return;
    var t = ""; try { t = await token(); } catch (x) { t = ""; }
    if (!t) { motivo("no hay sesión iniciada: entra con tu cuenta (no en modo local)"); return; }
    var d;
    try { var r = await fetch(WORKER_IA.replace(/\/+$/, "") + "/ok", { headers: { Authorization: "Bearer " + t } }); d = await r.json(); }
    catch (x) { motivo("no consigo hablar con el Worker (" + (x && x.message || x) + "). Suele ser el origen no permitido o la dirección mal puesta"); return; }
    try { localStorage.setItem("sf_ia_ok", d && d.ok ? "1" : "0"); } catch (x) { /* nada */ }
    if (!d || !d.ok) { motivo("el Worker responde, pero dice que esta cuenta no está permitida. Revisa PERMITIDOS: debe ser exactamente el email con el que has entrado"); return; }
    var b = document.createElement("button"); b.id = "btnIA"; b.className = "naranja"; b.textContent = "✨ Crear con IA"; b.onclick = abrir; nueva.parentNode.insertBefore(b, nueva.nextSibling);
    var m0 = document.getElementById("iaMotivo"); if (m0) m0.remove();
  }
  window.IAPizarra = { prueba: function (l) { abrir(); elegir(document.getElementById('iaMod'), l); }, abrir: abrir, MODELOS: MODELOS, modeloLimpio: modeloLimpio, pintaVideos: pintaVideos, sanear: sanear, leerJSON: leerJSON, cargar: cargarEnPizarra, ponerBoton: ponerBoton, REGLAS: REGLAS, GLOSARIO: GLOSARIO };
  if (WORKER_IA) { var intentos = 0, iv = setInterval(function () { intentos++; try { autoAbrir(); } catch (x) { /* nada */ } if ((document.getElementById("btnIA") && (window.__iaAuto || !/[?&]ia=1/.test(location.search))) || intentos > 400) { clearInterval(iv); return; } try { ponerBoton(); } catch (x) { /* nada */ } }, 3000); }
})();
