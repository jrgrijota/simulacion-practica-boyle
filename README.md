# Ley de Boyle-Mariotte — Simulación Interactiva

Práctica de laboratorio simulada para **Física y Química de 3.º de ESO**: el alumno encierra aire en
una **jeringa** con una **llave de tres vías**, cambia su volumen con el émbolo, lee la presión en un
**manómetro de aguja** y comprueba que, a temperatura constante, **P · V es constante**.

Es la segunda de la gama **Prácticas de laboratorio** de [simulaciencia.es](https://simulaciencia.es).

## Niveles

- **Guiada (paso a paso):** nueve pasos numerados y un cuaderno de laboratorio en pantalla con siete
  medidas (40, 35, 30, 25, 20, 50 y 60 mL). La simulación comprueba cada lectura y cada cálculo al
  apuntarlos, dibuja la gráfica P–V y P–1/V con los datos del alumno, le pide **predecir** la presión
  con 45 mL y comprobarla, y termina con una pregunta de partículas. Siempre usa la jeringa de 60 mL y
  el manómetro absoluto.
- **Libre (con guión en papel):** la simulación solo pone los instrumentos y el número de montaje. El
  alumno sigue un guión impreso y lo apunta todo en la hoja; no hay cuaderno ni corrección en pantalla.
  Se puede elegir la jeringa (60 mL, división de 1 mL, o 20 mL, división de 0,5 mL) y el manómetro
  (absoluto, de 0 a 200 kPa, o relativo, de −100 a 100 kPa, con un barómetro en la pared para pasar a
  presión absoluta).

## Cómo se maneja

El banco está dibujado como un laboratorio real, a una sola escala (2 px = 1 mm): manómetro de esfera
de 100 mm con banda de espejo, llave de tres vías, jeringa en su carril y barómetro de pared.

- El **émbolo** se arrastra por el pulsador. Con la llave cerrada, al soltarlo **retrocede un poco**:
  el aire encerrado lo empuja hasta que lo frena la goma. En el nivel guiado encaja en la raya más cercana.
- La **maneta de la llave** se pulsa. Apunta a la boca que cierra: **hacia arriba**, todo está abierto
  al aire de la sala; **hacia abajo**, el aire de la jeringa queda encerrado con el manómetro.
- La **vista ampliada ×5** está siempre en el mismo sitio. Al tocar la jeringa enseña la goma sobre la
  escala (el volumen se lee en el labio que toca el aire); al tocar el manómetro, la punta de la aguja
  sobre el espejo.
- El **ojo** se arrastra por encima del manómetro. Si no está enfrente de la punta de la aguja, se ve
  la aguja y, al lado, su reflejo en el espejo: es el **error de paralaje**. Se lee bien cuando la aguja
  tapa su reflejo.
- Al mover el émbolo deprisa, el aire se calienta o se enfría un poco y la aguja **se pasa** y vuelve
  en unos segundos: hay que esperar a que se pare para leer.
- Errores que obligan a empezar de nuevo con el mismo montaje: pasar del final de la escala del
  manómetro (el tubo se suelta), sacar el émbolo de la jeringa y, en el nivel guiado, abrir la llave
  después de empezar a medir (el aire encerrado ya no es el mismo).
- Los botones del mueble (y, en el móvil, los de debajo del banco) hacen lo mismo que los gestos:
  abrir y cerrar la llave, empujar y tirar raya a raya, y elegir qué enseña la vista ampliada.
- **Con el teclado:** el tabulador llega a la llave (Intro la gira), al émbolo (flechas; Av Pág y
  Re Pág, cinco rayas) y al ojo (flechas; Inicio lo pone de frente). «Describir las escalas», en el
  menú de ajustes, dice dónde están la aguja y el émbolo.

## Criterio didáctico

- La simulación **nunca muestra la presión ni el volumen**: hay que leerlos en las escalas, con la vista ampliada.
- Nada de ruido oculto: cada error tiene una causa que se ve (paralaje, labio equivocado de la goma, aguja
  que aún se mueve, émbolo que retrocede). El técnico del cuaderno no da la respuesta: dice qué mirar.
- Hay 12 montajes numerados. Cada número es siempre el mismo día de laboratorio: la presión atmosférica
  (la habitual en Madrid, de 93 a 96 kPa) y la temperatura de la sala. Al abrir la simulación sale uno al
  azar. La clave es P · V = Patm × V₀, con V₀ el volumen en el que se cierra la llave (40 mL en el nivel
  guiado).
- En el nivel guiado se da por bueno el volumen exacto y la presión a menos de media división (1 kPa).
  Con esas lecturas, P · V sale igual en todas las medidas con menos de un 3,5 % de diferencia.
- El alumno escribe V, P y P · V; la gráfica (papel milimetrado, ampliable) se dibuja con sus valores y
  él traza la recta de P frente a 1/V. La incertidumbre es la de lectura en ESO (± 1 kPa); en
  Bachillerato (`?curso=bach`) se suma la clase 0,6 del manómetro.
- El volumen del tubo y del interior del manómetro no se simula: se cuenta en la guía docente.

## Uso

Abre `index.html` en un navegador. No necesita instalación, conexión ni bibliotecas: el banco es SVG.
Incluye temas claro, oscuro y alto contraste (botón del engranaje) y «Copiar enlace para clase».

Parámetros de la dirección, para repartir la práctica:

| Parámetro | Efecto |
|---|---|
| `?nivel=libre` | Abre el nivel libre |
| `?curso=bach` | Bachillerato (por defecto, ESO) |
| `?fijo=1` | Con `montaje`, fija nivel, curso y montaje (enlace del docente) |
| `?montaje=7` | Empieza con el montaje 7 (de 1 a 12); sin él, sale uno al azar |
| `?jeringa=20` | En el nivel libre, empieza con la jeringa de 20 mL |
| `?manometro=relativo` | En el nivel libre, empieza con el manómetro relativo y el barómetro |

La interfaz está en español y traducida a inglés, catalán, valenciano, euskera, gallego y portugués de Brasil: `?lang=en`, `?lang=ca`, `?lang=va`, `?lang=eu`, `?lang=gl` o `?lang=pt` (diccionarios en `js/i18n-*.js`). Al cambiar un texto de la interfaz hay que traducirlo en los seis.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Cabecera, banco, guion, cuaderno y diálogos |
| `css/practica.css` | Añadidos de esta práctica a la hoja común (ver «Piezas comunes») |
| `js/montajes.js` | Los 12 montajes, las jeringas y los manómetros |
| (almacén) `laboratorio/kit.js` | Material dibujado en SVG: manómetro, jeringa, llave, carril, tubo, barómetro, lupa, gráfica |
| `js/fondo.js` | Pared alicatada, encimera y mueble (biblioteca de materiales) |
| `js/practica.js` | Estado, física del aire, paralaje, gestos, teclado y tamaño |
| `js/cuaderno.js` | Guion, cuaderno, comprobaciones del técnico, gráfica y CSV |
| (almacén) `i18n.js`, `js/i18n-en.js`, `js/i18n-ca.js`, `js/i18n-eu.js`, `js/i18n-gl.js`, `js/i18n-va.js`, `js/i18n-pt.js` | Idioma de la interfaz |

## Piezas comunes (almacén)

Estas piezas no tienen copia en este repo: se cargan del almacén común [simulacion-comun](https://github.com/jrgrijota/simulacion-comun), así un arreglo se hace una sola vez para todas las prácticas.

- `laboratorio/laboratorio.css`: hoja común de las prácticas. Después va `css/practica.css` (los añadidos de esta práctica) y, la última, `laboratorio/laboratorio-horizontal.css` (móvil girado).
- `laboratorio/kit.js`: material común dibujado en SVG (degradados, lupa, manómetros, jeringa, llaves, placa, termómetro, gráfica…), cuando la práctica lo usa.
- `laboratorio/material/*.js`: piezas de la biblioteca de material de laboratorio, cuando la práctica las usa.
- `i18n.js` (motor de idiomas) y `estadisticas.js`.

Todas en `https://simulaciencia.es/simulacion-comun/v1/`.
