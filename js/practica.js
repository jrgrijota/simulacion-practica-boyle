'use strict';
// ============================================================
//  Ley de Boyle-Mariotte · práctica de laboratorio
//  Aire encerrado en una jeringa, unida por una llave de tres
//  vías a un manómetro de aguja con banda de espejo. Estado,
//  física y manejo del banco. El material se dibuja con el kit del almacén común (laboratorio/kit.js)
//  (2 px = 1 mm) y el guion y el cuaderno están en cuaderno.js.
//
//  Criterio: nada de ruido oculto. Cada error tiene una causa que
//  se ve (el paralaje de la aguja contra su reflejo, el labio de
//  la goma que no toca el aire, la aguja que aún se mueve, el
//  émbolo que retrocede) y a eso se suma la incertidumbre propia
//  de cada instrumento.
// ============================================================

const REDUCIDO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CLAVE_TEMA = 'sim-practica-boyle-tema';
const K = window.KIT;

// ── Geometría del banco (px; 2 px = 1 mm) ──────────────────
const W = 946, H = 692, APOYO = 552;
const YJ = 446;                         // eje de la jeringa
const X0 = 360;                         // raya del 0 de la jeringa
const MAN = { x: 132, y: 330, r: 100 }; // manómetro de esfera de 100 mm
const R_PUNTA = 79;                     // de la aguja, desde el eje (px)
const R_LUPA_MAN = 57;                  // radio de la esfera que queda en el centro de la lupa
const LLAVE = { x: 300, y: YJ };
const LUPA = { x: 566, y: 208, r: 118, z: 5 };
const OJO_Y = 200, OJO_MIN = 40, OJO_MAX = 224;
const GOMA = 19;                        // ancho de la goma del émbolo (px)

// ── Física ─────────────────────────────────────────────────
// Al mover el émbolo deprisa, el aire se calienta (al empujar) o se enfría (al tirar)
// y vuelve a la temperatura de la sala en unos segundos: la aguja se pasa y vuelve.
const CALENTAMIENTO = 0.09;             // fracción del calentamiento adiabático que se nota
const TAU_TERMICO = 1.4;                // s
const TAU_AGUJA = 0.12;                 // s: inercia de la aguja
const VEL_BOTONES = 0.12;               // capacidades por segundo al mover con botones o teclado
const VEL_RETROCESO = 0.5;              // capacidades por segundo al retroceder o encajar
// Al soltar el émbolo con la llave cerrada, la diferencia de presión lo empuja hasta que lo frena
// el rozamiento de la goma: retrocede unas décimas de mililitro por cada 10 kPa de diferencia.
const RETROCESO = 0.006;                // mL por kPa (jeringa de 60 mL)
// La aguja está unos milímetros por delante de la esfera: si el ojo no está enfrente de la punta,
// se ve desplazada sobre la escala, y su reflejo en el espejo se va hacia el otro lado.
const PARALAJE = 0.045;                 // px de desplazamiento aparente por px que se aparta el ojo
const OJO_BIEN = 0.3;                   // kPa de paralaje que ya no se distinguen

// ── Estado ─────────────────────────────────────────────────
const E = {
    nivel: 'guiada',            // 'guiada' | 'libre'
    curso: 'eso',               // 'eso' | 'bach'
    tema: 'claro',
    montaje: null,
    cap: 60,                    // jeringa (solo se cambia en el nivel libre)
    man: 'absoluto',            // manómetro (solo se cambia en el nivel libre)
    fijo: false,                // enlace del docente: nivel, curso y montaje fijados
    V: 25,                      // mL: dónde está el labio de la goma que toca el aire
    vObj: null, vVel: 0,        // a dónde va el émbolo cuando se mueve solo
    vAnt: 25,
    aire: 0,                    // P·V del aire encerrado a la temperatura de la sala (kPa·mL)
    theta: 0,                   // K por encima de la temperatura de la sala
    pAguja: 0,                  // lo que marca la aguja vista de frente (kPa de su escala)
    abierta: true,              // llave abierta: jeringa y manómetro unidos al aire de la sala
    angLlave: 270,              // giro de la maneta (se anima)
    lupa: 'jeringa',            // qué enseña la vista ampliada
    ojoX: 196,                  // posición del ojo frente al manómetro
    aviso: null,                // { txt, t }
    error: null,                // error pendiente de mostrar { tipo, t }
    bloqueado: false,
    retrocesoVisto: false, sobrepasoVisto: false,
    estacion: 'manometro',      // en el móvil, parte del banco que se ve
};
let ahora = 0;
let arrastre = null;            // { que: 'embolo' | 'ojo', ... }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const jer = () => JERINGAS[E.cap];
const escalaMan = () => MANOMETROS[E.man];
const tSalaK = () => E.montaje.tSala + 273.15;
const fmtKpa = x => String(x).replace('-', '−');

// ── Parámetros del enlace ──────────────────────────────────
function leerParametros() {
    const p = new URLSearchParams(location.search);
    if (p.get('nivel') === 'libre') E.nivel = 'libre';
    if (/^bach/i.test(p.get('curso') || '')) E.curso = 'bach';
    const pedido = MONTAJES.find(m => String(m.n) === p.get('montaje'));
    E.montaje = pedido || alAzar();
    E.fijo = p.get('fijo') === '1' && !!pedido;   // sin montaje válido no se fija nada
    if (E.nivel === 'libre') {
        if (p.get('jeringa') === '20') E.cap = 20;
        if (p.get('manometro') === 'relativo') E.man = 'relativo';
    }
    let tema = p.get('tema');
    const valido = t => ['claro', 'oscuro', 'contraste'].includes(t);
    if (!valido(tema)) { try { tema = localStorage.getItem(CLAVE_TEMA); } catch (e) { tema = null; } }
    if (valido(tema)) E.tema = tema;
}
function alAzar() {
    const l = MONTAJES.filter(m => m !== E.montaje);
    return l[Math.floor(Math.random() * l.length)];
}
function rellenarMontajes() {
    const sel = document.getElementById('select-montaje');
    sel.innerHTML = '';
    MONTAJES.forEach(m => { const o = document.createElement('option'); o.value = m.n; o.textContent = i18n.t('Montaje {n}', { n: m.n }); sel.appendChild(o); });
    sel.value = String(E.montaje.n);
}
function enlaceClase() {
    const u = new URL(location.href);
    const p = new URLSearchParams();
    if (i18n.lang !== 'es') p.set('lang', i18n.lang);
    p.set('nivel', E.nivel); p.set('curso', E.curso); p.set('montaje', E.montaje.n);
    if (E.nivel === 'libre' && E.cap !== 60) p.set('jeringa', E.cap);
    if (E.nivel === 'libre' && E.man !== 'absoluto') p.set('manometro', E.man);
    p.set('fijo', 1);
    u.search = p.toString(); u.hash = '';
    return u.toString();
}

// ── Empezar ────────────────────────────────────────────────
function reiniciar() {
    ocultarError();
    soltarArrastre();
    const j = jer();
    E.V = E.nivel === 'guiada' ? 25 : j.inicio;
    E.vAnt = E.V; E.vObj = null;
    E.aire = E.montaje.patm * E.V;
    E.theta = 0;
    E.abierta = true; E.angLlave = 270;
    E.pAguja = lectura();
    E.lupa = 'jeringa';
    E.ojoX = 196;
    E.aviso = null; E.error = null;
    E.retrocesoVisto = false; E.sobrepasoVisto = false;
    ['nota-escalas', 'nota-escalas-menu'].forEach(id => { document.getElementById(id).hidden = true; });
    cuadernoNuevo();
    dibujarBanco();
    actualizarMandos();
    pasoAnterior = -1;
    actualizarInterfaz();
}
function elegirMontaje(n) {
    E.montaje = MONTAJES.find(m => String(m.n) === String(n)) || E.montaje;
    document.getElementById('select-montaje').value = String(E.montaje.n);
    reiniciar();
}

function aviso(texto) {
    E.aviso = { txt: texto, t: ahora };
    anunciar(texto);
}
let ultimoAnuncio = '';
function anunciar(texto) {
    const a = document.getElementById('anuncio');
    a.textContent = texto === ultimoAnuncio ? texto + ' ' : texto;
    ultimoAnuncio = a.textContent;
}

// ── Física del aire encerrado ──────────────────────────────
function presionReal() { return E.aire / E.V * (tSalaK() + E.theta) / tSalaK(); }
function presionEquilibrio() { return E.aire / E.V; }       // ya a la temperatura de la sala
function lectura() { const p = presionReal(); return escalaMan().absoluto ? p : p - E.montaje.patm; }

function avanzarEmbolo(dt) {
    if (E.vObj === null || arrastre) return;
    const paso = E.vVel * E.cap * dt;
    if (Math.abs(E.vObj - E.V) <= paso) { E.V = E.vObj; E.vObj = null; pasoAnterior = -1; }
    else E.V += Math.sign(E.vObj - E.V) * paso;
}
function avanzarAire(dt) {
    const dV = E.V - E.vAnt;
    E.vAnt = E.V;
    if (E.abierta) {
        // Con la llave abierta el aire entra y sale: la presión es la de la sala
        E.aire = E.montaje.patm * E.V;
        E.theta *= Math.exp(-dt / 0.3);
    } else if (dV !== 0) {
        E.theta += -CALENTAMIENTO * (tSalaK() + E.theta) * dV / E.V;
    }
    E.theta *= Math.exp(-dt / TAU_TERMICO);
    E.pAguja += (lectura() - E.pAguja) * Math.min(1, dt / TAU_AGUJA);
    if (!E.sobrepasoVisto && !E.abierta && Math.abs(presionReal() - presionEquilibrio()) > 2.5) {
        E.sobrepasoVisto = true;
        aviso(i18n.t('La aguja se pasa y vuelve: espera a que se pare'));
    }
}
// La aguja está parada y el aire, a la temperatura de la sala
function agujaQuieta() {
    return Math.abs(presionReal() - presionEquilibrio()) < 0.25 && Math.abs(E.pAguja - lectura()) < 0.2 && E.vObj === null && !arrastre;
}
function enVolumen(v) { return Math.abs(E.V - v) < 0.01 && E.vObj === null && !arrastre; }

// Fuera de los límites del montaje: el tubo se suelta de su espiga o el émbolo se sale del cuerpo
function vigilarLimites() {
    if (E.bloqueado || E.error) return;
    const m = escalaMan(), tope = m.absoluto ? m.max : m.max + E.montaje.patm;
    if (!E.abierta && (presionEquilibrio() > tope + 1 || presionReal() > tope + 12)) { E.error = { tipo: 'tubo', t: ahora + 250 }; soltarArrastre(); E.vObj = null; }
    else if (E.V > E.cap + 1.5) { E.error = { tipo: 'embolo', t: ahora + 150 }; soltarArrastre(); E.vObj = null; }
}

// ── Paralaje de la aguja ───────────────────────────────────
const radAguja = v => K.anguloManometro(escalaMan(), v) * Math.PI / 180;
function puntaAguja(v) { const a = radAguja(v); return { x: MAN.x + R_PUNTA * Math.cos(a), y: MAN.y + R_PUNTA * Math.sin(a), a }; }
// kPa que se desplaza la aguja sobre la escala, vista desde donde está el ojo (el reflejo se va lo mismo al otro lado)
function paralaje() {
    const q = puntaAguja(E.pAguja), m = escalaMan();
    const giro = PARALAJE * (E.ojoX - q.x) * Math.sin(q.a) / R_PUNTA;           // rad
    return giro * 180 / Math.PI / 270 * (m.max - m.min);
}
function ojoBien() { return Math.abs(paralaje()) <= OJO_BIEN; }
function moverOjo(x, iman) {
    let v = clamp(x, OJO_MIN, OJO_MAX);
    const px = puntaAguja(E.pAguja).x;
    if (iman && Math.abs(v - px) < 3) v = px;
    E.ojoX = v;
}

// ── Llave y émbolo ─────────────────────────────────────────
function ponerLlave(abierta) {
    if (E.bloqueado || abierta === E.abierta) return;
    if (E.nivel === 'guiada') {
        const paso = pasoActual();
        if (!abierta && paso < 3) { aviso(i18n.t('Aún no cierres: primero apunta la medida 1')); return; }
        if (!abierta && !enVolumen(40)) { aviso(i18n.t('Antes de cerrar, pon el émbolo en 40 mL')); return; }
        if (abierta && (hayMedidasCerradas() || !enVolumen(40))) {
            E.abierta = true;
            E.error = { tipo: 'llave', t: ahora + 450 };
            actualizarMandos();
            return;
        }
    }
    E.abierta = abierta;
    E.aviso = null;
    anunciar(abierta ? i18n.t('Llave abierta: la jeringa y el manómetro comunican con el aire de la sala.') : i18n.t('Llave cerrada: el aire de la jeringa queda encerrado. Ahora siempre es el mismo aire.'));
    actualizarMandos();
    pasoAnterior = -1;
}
function moverEmbolo(sentido) {
    if (E.bloqueado) return;
    const d = jer().div;
    const base = E.vObj !== null ? E.vObj : Math.round(E.V / d) * d;
    E.vObj = clamp(base + sentido * d, d, E.cap + 2);
    E.vVel = VEL_BOTONES;
    if (E.lupa !== 'jeringa' && E.nivel === 'guiada' && pasoActual() === 1) ponerLupa('jeringa');
}
// Al soltar: el aire encerrado empuja el émbolo hasta que lo frena la goma; en el nivel guiado, además, encaja en la raya
function soltarEmbolo() {
    const j = jer();
    let v = E.V, r = 0;
    if (!E.abierta) r = RETROCESO * (presionEquilibrio() - E.montaje.patm) * E.cap / 60;
    v += r;
    if (E.nivel === 'guiada') v = Math.round(v / j.div) * j.div;
    v = clamp(v, j.div, E.cap + (E.V > E.cap ? 2 : 0));
    if (Math.abs(v - E.V) > 1e-6) { E.vObj = v; E.vVel = VEL_RETROCESO; }
    if (!E.retrocesoVisto && Math.abs(r) >= 0.2 * j.div + 0.08 && Math.abs(v - E.V) > 0.1) {
        E.retrocesoVisto = true;
        aviso(i18n.t(r > 0 ? 'El aire comprimido empuja el émbolo: retrocede un poco' : 'El aire de la sala empuja el émbolo: vuelve un poco'));
    }
}
function ponerLupa(que) {
    if (E.lupa === que) return;
    E.lupa = que;
    dibujarLupa();
    actualizarMandos();
    anunciar(i18n.t(que === 'jeringa' ? 'Vista ampliada de la goma del émbolo sobre la escala de la jeringa.' : 'Vista ampliada de la aguja del manómetro. Mueve el ojo hasta que la aguja tape su reflejo en el espejo.'));
}

// ── Errores que obligan a empezar de nuevo ─────────────────
const ERRORES = {
    tubo: { titulo: 'Se ha soltado el tubo', texto: 'Has empujado el émbolo hasta que la presión ha pasado del límite del manómetro. El tubo se ha soltado de su espiga y se ha escapado aire, así que ya no tienes la misma cantidad de gas y las medidas no valen. Vuelve a empezar y no empujes tanto: la aguja no debe pasar del final de la escala.' },
    embolo: { titulo: 'Se ha salido el émbolo', texto: 'Has tirado del émbolo más allá de la última raya y se ha salido de la jeringa. Ha entrado aire de la sala, así que ya no es el mismo aire y las medidas no valen. Vuelve a empezar y no pases de la última raya.' },
    llave: { titulo: 'Has abierto la llave', texto: 'Al abrir la llave, el aire de la jeringa se ha puesto en contacto con el de la sala: ha entrado o salido aire. Ya no tienes la misma cantidad de gas, así que las medidas anteriores no se pueden comparar con las nuevas. Vuelve a empezar y deja la llave cerrada durante todas las medidas.' },
};
const V_LINEA = 'fill="none" stroke="#3a4855" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const V_AIRE = 'fill="none" stroke="#b25a00" stroke-width="2.2" stroke-linecap="round"';
const V_MESA = '<rect x="8" y="108" width="284" height="6" rx="2" fill="#56636e"/>';
const VINETAS = {
    tubo: `<svg viewBox="0 0 300 120" width="300" height="120">${V_MESA}<rect x="120" y="58" width="130" height="26" rx="3" fill="#fff" ${V_LINEA.replace('fill="none"', '')}/><rect x="140" y="59.5" width="10" height="23" rx="2" fill="#434b52"/><path d="M150 71H262M262 54V88" ${V_LINEA}/><path d="M120 71H104" ${V_LINEA} stroke-width="5"/><path d="M48 50Q74 44 84 64" ${V_LINEA} stroke-width="5"/><path d="M98 62l-9-8M100 72H88M98 82l-9 8" ${V_AIRE}/><circle cx="40" cy="32" r="20" fill="#fff" ${V_LINEA.replace('fill="none"', '')}/><path d="M40 32 54 22" stroke="#14202b" stroke-width="2.6" stroke-linecap="round"/><path d="M40 52V108" ${V_LINEA} stroke-width="4"/></svg>`,
    embolo: `<svg viewBox="0 0 300 120" width="300" height="120">${V_MESA}<rect x="40" y="58" width="150" height="26" rx="3" fill="#fff" ${V_LINEA.replace('fill="none"', '')}/><path d="M40 71H22" ${V_LINEA} stroke-width="5"/><rect x="208" y="59.5" width="10" height="23" rx="2" fill="#434b52" transform="rotate(12 213 71)"/><path d="M218 73H284M284 56V90" ${V_LINEA}/><path d="M196 52l6-8M200 71h8M196 90l6 8" ${V_AIRE}/></svg>`,
    llave: `<svg viewBox="0 0 300 120" width="300" height="120">${V_MESA}<circle cx="50" cy="40" r="22" fill="#fff" ${V_LINEA.replace('fill="none"', '')}/><path d="M50 40 64 30" stroke="#14202b" stroke-width="2.6" stroke-linecap="round"/><path d="M50 62V76H132M168 76H200" ${V_LINEA} stroke-width="5"/><circle cx="150" cy="76" r="14" fill="#eef3f6" ${V_LINEA.replace('fill="none"', '')}/><path d="M150 90V100" ${V_LINEA} stroke-width="5"/><path d="M150 76V46" stroke="#155a94" stroke-width="7" stroke-linecap="round"/><rect x="200" y="62" width="84" height="28" rx="3" fill="#fff" ${V_LINEA.replace('fill="none"', '')}/><rect x="228" y="63.5" width="10" height="25" rx="2" fill="#434b52"/><path d="M140 104l-6 7M150 106v8M160 104l6 7" ${V_AIRE}/></svg>`,
};
function mostrarError(tipo) {
    const e = ERRORES[tipo];
    document.getElementById('error-vineta').innerHTML = VINETAS[tipo];
    if (tipo === 'tubo') pintarTubo(true);
    document.getElementById('error-titulo').textContent = i18n.t(e.titulo);
    document.getElementById('error-texto').textContent = i18n.t(e.texto);
    const dlg = document.getElementById('dlg-grafica');
    if (dlg.open) dlg.close();
    document.getElementById('error-lab').hidden = false;
    E.bloqueado = true;
    soltarArrastre();
    document.getElementById('app').inert = true;
    document.getElementById('error-reiniciar').focus();
}
function ocultarError() {
    const caja = document.getElementById('error-lab');
    if (caja.hidden) return;
    caja.hidden = true;
    E.bloqueado = false;
    document.getElementById('app').inert = false;
}

// ── Escalas: lo que diría quien mira por la lupa ───────────
function describirEscalas() {
    const m = escalaMan(), p = E.pAguja;
    const abajo = Math.floor((p - m.min) / m.div + 1e-6) * m.div + m.min, resto = (p - abajo) / m.div;
    let tA;
    if (resto < 0.15) tA = i18n.t('La aguja está justo en la raya de {a} kPa.', { a: fmtKpa(abajo) });
    else if (resto > 0.85) tA = i18n.t('La aguja está justo en la raya de {a} kPa.', { a: fmtKpa(abajo + m.div) });
    else tA = i18n.t('La aguja está entre las rayas de {a} y {b} kPa.', { a: fmtKpa(abajo), b: fmtKpa(abajo + m.div) });
    if (!agujaQuieta()) tA += ' ' + i18n.t('Todavía se mueve.');
    else if (!ojoBien()) tA += ' ' + i18n.t('Eso es visto de frente: desde donde está el ojo, la aguja no tapa su reflejo.');
    const d = jer().div, vAbajo = Math.floor(E.V / d + 1e-6) * d, vResto = (E.V - vAbajo) / d;
    let tG;
    if (vResto < 0.15) tG = i18n.t('El borde de la goma que toca el aire está en la raya de {a} mL.', { a: i18n.num(vAbajo) });
    else if (vResto > 0.85) tG = i18n.t('El borde de la goma que toca el aire está en la raya de {a} mL.', { a: i18n.num(vAbajo + d) });
    else tG = i18n.t('El borde de la goma que toca el aire está entre las rayas de {a} y {b} mL.', { a: i18n.num(vAbajo), b: i18n.num(vAbajo + d) });
    const texto = tA + ' ' + tG + ' ' + i18n.t('Cada raya del manómetro vale {m} kPa y cada raya de la jeringa, {j} mL.', { m: m.div, j: i18n.num(d) });
    anunciar(texto);
    ['nota-escalas', 'nota-escalas-menu'].forEach(id => { const nota = document.getElementById(id); nota.textContent = texto; nota.hidden = false; });
}

// ── Estado del banco (aviso de arriba a la derecha) ────────
function estadoChip() {
    if (E.aviso && ahora - E.aviso.t < 6500) return { txt: E.aviso.txt, tipo: 'aviso' };
    if (arrastre && arrastre.que === 'embolo') return null;
    if (!agujaQuieta()) return { txt: i18n.t('La aguja aún se mueve'), tipo: 'info' };
    if (E.lupa === 'manometro') {
        if (!ojoBien()) return { txt: '! ' + i18n.t('La aguja no tapa su reflejo'), tipo: 'aviso' };
        return { txt: '✓ ' + i18n.t('Aguja parada · ojo de frente'), tipo: 'ok' };
    }
    if (E.abierta) return { txt: i18n.t('Llave abierta: aire unido al de la sala'), tipo: 'info' };
    return { txt: '✓ ' + i18n.t('Aguja parada · llave cerrada'), tipo: 'ok' };
}
let chipAnterior = '';
function renderChip() {
    const c = estadoChip(), chip = document.getElementById('chip');
    const clave = c ? c.tipo + c.txt : '';
    if (clave === chipAnterior) return;
    chipAnterior = clave;
    chip.hidden = !c;
    if (c) { chip.textContent = c.txt; chip.className = 'estado' + (c.tipo === 'ok' ? '' : ' ' + c.tipo); }
}

// ============================================================
//  Dibujo del banco
// ============================================================
let svg = null;
const capa = {};
const visto = {};               // lo último que se pintó, para no repintar sin motivo

function crearLienzo() {
    svg = K.el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': i18n.t('Banco de laboratorio con un manómetro de aguja, una llave de tres vías y una jeringa con aire, unidos por un tubo, un barómetro en la pared y una vista ampliada. El émbolo y el ojo se arrastran y la llave se gira al pulsarla. Con el teclado: tabulador para llegar a cada pieza, flechas para mover el émbolo o el ojo, e Intro para girar la llave.') });
    document.getElementById('lienzo').appendChild(svg);
}
function zona(padre, attrs, rotulo) {
    const g = K.g(padre, Object.assign({ tabindex: 0 }, attrs));
    if (rotulo) g.setAttribute('aria-label', rotulo);
    return g;
}
function dibujarBanco() {
    const j = jer(), m = escalaMan(), mt = E.montaje;
    svg.innerHTML = '';
    K.defs(svg);
    LAB.fondoDisolucion(svg, { placas: [
        { x: 118, texto: i18n.t('Manómetro') + ' · ' + m.div + ' kPa' }, { x: 300, texto: i18n.t('Llave') },
        { x: 500, texto: i18n.t('Jeringa') + ' ' + j.cap + ' mL · ' + i18n.num(j.div) + ' mL' }, { x: 790, texto: i18n.t('Vista ampliada') + ' 5x' }] });
    K.barometro(svg, { x: 762, y: 84, lectura: mt.patm.toFixed(1).replace('.', ',') /* la pantalla dibuja la coma como punto decimal */, temp: i18n.num(mt.tSala, 1) + ' °C', rotulo: i18n.t('BARÓMETRO'), nota: i18n.t('presión de la sala') + ' · d = ' + i18n.num(0.1, 1) + ' kPa' });

    // manómetro en su pie, tubo de silicona que cuelga hasta la llave
    const man = K.manometro(svg, Object.assign({ x: MAN.x, y: MAN.y, r: MAN.r, valor: E.pAguja }, m, { sub: i18n.t(m.sub) }));
    capa.esfera = man.kEsfera;
    capa.tubo = K.g(svg);
    pintarTubo(false);

    // carril con su abrazadera y el tope ranurado donde apoyan las aletas (por detrás de la jeringa)
    const xf = X0 + j.cap * j.pxml + 16, d = j.diam;
    K.carril(svg, { x: 344, w: xf - 344 + 34, y: YJ, yb: YJ + d / 2, clips: [X0 + 13] });
    K.el('rect', { x: xf - 4, y: YJ + d * .7, width: 14, height: APOYO - 16 - YJ - d * .7, fill: 'url(#kCromo)', stroke: '#4d5963', 'stroke-width': .7 }, svg);
    K.el('rect', { x: xf - 9, y: YJ + d * .82 + 1, width: 24, height: 14, rx: 3, fill: 'url(#kNegroH)', stroke: '#07090b', 'stroke-width': .7 }, svg);
    K.el('rect', { x: xf - 9, y: APOYO - 24, width: 24, height: 8, rx: 2, fill: 'url(#kNegro)' }, svg);
    capa.jer = K.g(svg);
    // la abrazadera pasa por delante del cuerpo
    const cx = X0 + 13, yb = YJ + d / 2, c = K.g(svg);
    K.el('path', { d: `M${cx - 14} ${YJ - d / 2 - 4} L${cx - 14} ${yb + 2} Q${cx - 14} ${yb + 10} ${cx - 6} ${yb + 10} L${cx + 6} ${yb + 10} Q${cx + 14} ${yb + 10} ${cx + 14} ${yb + 2} L${cx + 14} ${YJ - d / 2 - 4} Z`, fill: 'url(#kNegroH)', stroke: '#07090b', 'stroke-width': .7 }, c);
    K.el('rect', { x: cx - 11.5, y: YJ - d / 2 - 2, width: 3, height: d + 6, rx: 1.5, fill: '#fff', opacity: .22 }, c);
    capa.llave = K.g(svg);
    capa.flechas = K.g(svg);
    capa.guia = K.g(svg);
    capa.lupa = K.g(svg);

    // zonas que se tocan: esfera y cuerpo de la jeringa (llevan la lupa), llave, émbolo y ojo
    const z = K.g(svg);
    K.el('circle', { cx: MAN.x, cy: MAN.y, r: MAN.r, fill: 'transparent', class: 'mirar', 'data-que': 'lupa-manometro' }, z);
    K.el('rect', { x: X0 - 7, y: YJ - d / 2, width: xf - X0 + 7, height: d, fill: 'transparent', class: 'mirar', 'data-que': 'lupa-jeringa' }, z);
    capa.zLlave = zona(z, { role: 'switch', class: 'tecla', 'data-que': 'llave' });
    K.el('rect', { class: 'foco', x: LLAVE.x - 36, y: LLAVE.y - 42, width: 72, height: 84, rx: 14, fill: 'none', stroke: '#005a80', 'stroke-width': 3 }, capa.zLlave);
    K.el('rect', { x: LLAVE.x - 22, y: LLAVE.y - 40, width: 44, height: 80, fill: 'transparent' }, capa.zLlave);
    capa.zEmbolo = zona(z, { role: 'slider', class: 'coger', 'data-que': 'embolo', 'aria-orientation': 'horizontal' }, i18n.t('Émbolo de la jeringa. Flecha izquierda: empujar; flecha derecha: tirar.'));
    capa.zEmboloFoco = K.el('rect', { class: 'foco', y: YJ - 48, height: 96, rx: 14, fill: 'none', stroke: '#005a80', 'stroke-width': 3 }, capa.zEmbolo);
    capa.zEmboloRect = K.el('rect', { y: YJ - 46, height: 92, fill: 'transparent' }, capa.zEmbolo);
    capa.ojo = zona(svg, { role: 'slider', class: 'coger', 'data-que': 'ojo', 'aria-orientation': 'horizontal' }, i18n.t('Ojo frente al manómetro. Flechas izquierda y derecha: moverlo hasta que la aguja tape su reflejo.'));

    Object.keys(visto).forEach(k => delete visto[k]);
    dibujarLupa();
    pintar();
}

// Vista ampliada ×5, siempre en el mismo sitio: la goma sobre la escala o la punta de la aguja sobre el espejo
function dibujarLupa() {
    const m = escalaMan();
    capa.lupa.innerHTML = '';
    K.lupa(capa.lupa, {
        x: LUPA.x, y: LUPA.y, r: LUPA.r, reticula: E.lupa === 'jeringa' ? 'v' : null, fondo: E.lupa === 'jeringa' ? '#eef2f5' : '#f6f8f9',
        titulo: i18n.t('VISTA AMPLIADA') + ' 5x',
        contenido: c => {
            capa.lupaCont = K.g(c);
            if (E.lupa === 'manometro') capa.esferaZ = K.esferaManometro(capa.lupaCont, 0, 0, Object.assign({ r: 88 / .86, z: LUPA.z, valor: E.pAguja }, m, { sub: i18n.t(m.sub) }));
        },
    });
    delete visto.V; delete visto.p;
    capa.lupa.querySelector('text:last-of-type').setAttribute('class', 'titulo-lupa');
    capa.ojo.style.display = E.lupa === 'manometro' ? '' : 'none';
}

function pintarJeringa() {
    const j = jer(), d = j.diam;
    capa.jer.innerHTML = '';
    const J = K.jeringa(capa.jer, { x0: X0, y: YJ, V: E.V, cap: j.cap, pxml: j.pxml, div: j.div, num: j.num, diam: d });
    J.g.setAttribute('filter', 'url(#kMuroC)');
    // flechas de arrastre junto al pulsador
    capa.flechas.innerHTML = '';
    K.el('path', { d: `M${J.xp + 12} ${YJ - 7} l-8 7 l8 7 M${J.xp + 22} ${YJ - 7} l8 7 l-8 7`, fill: 'none', stroke: '#005a80', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, capa.flechas);
    // zona de agarre: el vástago que asoma, el pulsador y las flechas
    const x1 = Math.max(J.xg + GOMA, J.xf + 8), x2 = J.xp + 36;
    capa.zEmboloRect.setAttribute('x', x1); capa.zEmboloRect.setAttribute('width', x2 - x1);
    capa.zEmboloFoco.setAttribute('x', J.xp - 16); capa.zEmboloFoco.setAttribute('width', 56);
    capa.zEmbolo.setAttribute('aria-valuemin', 0); capa.zEmbolo.setAttribute('aria-valuemax', j.cap);
    capa.zEmbolo.setAttribute('aria-valuenow', Math.round(E.V * 10) / 10);
    capa.zEmbolo.setAttribute('aria-valuetext', i18n.t('Émbolo en {v} mL', { v: i18n.num(Math.round(E.V * 10) / 10) }));
    if (E.lupa === 'jeringa') {
        capa.guia.innerHTML = '';
        K.guia(capa.guia, J.xg - 24, YJ - d / 2 - 3, 48, d + 6, LUPA.x, LUPA.y, LUPA.r);
        capa.lupaCont.innerHTML = '';
        K.jeringa(capa.lupaCont, { x0: -E.V * j.pxml * LUPA.z, y: 24 + (j.cap === 20 ? -8 : 0), V: E.V, cap: j.cap, pxml: j.pxml, div: j.div, num: j.num, diam: d, z: LUPA.z, clipx0: -LUPA.r - 20, clipx1: LUPA.r + 20, sinMl: true });
    }
}
function pintarAguja() {
    const par = paralaje(), ap = E.pAguja + par, re = E.pAguja - par;
    K.ponAguja(capa.esfera, ap, re);
    if (E.lupa !== 'manometro') return;
    const q = puntaAguja(ap), a = q.a, z = LUPA.z;
    K.ponAguja(capa.esferaZ, ap, re);
    capa.esferaZ.setAttribute('transform', `translate(${-R_LUPA_MAN * z * Math.cos(a)},${-R_LUPA_MAN * z * Math.sin(a)})`);
    const px = MAN.x + R_LUPA_MAN * Math.cos(a), py = MAN.y + R_LUPA_MAN * Math.sin(a);
    capa.guia.innerHTML = '';
    K.guia(capa.guia, px - 23, py - 23, 46, 46, LUPA.x, LUPA.y, LUPA.r);
    // ojo: asa que se desliza por encima de la esfera y línea de mirada hasta la punta de la aguja
    const o = capa.ojo;
    o.innerHTML = '';
    K.el('line', { x1: OJO_MIN - 26, y1: OJO_Y, x2: OJO_MAX + 26, y2: OJO_Y, stroke: '#14202b', 'stroke-width': 1, opacity: .28, 'stroke-dasharray': '2 5' }, o);
    K.el('rect', { class: 'foco', x: E.ojoX - 44, y: OJO_Y - 26, width: 88, height: 52, rx: 14, fill: 'none', stroke: '#005a80', 'stroke-width': 3 }, o);
    K.ojo(o, E.ojoX, OJO_Y, { eje: 'x', linea: [q.x - E.ojoX, q.y - OJO_Y] });
    K.el('rect', { x: E.ojoX - 44, y: OJO_Y - 30, width: 88, height: 60, fill: 'transparent' }, o);
    o.setAttribute('aria-valuemin', OJO_MIN); o.setAttribute('aria-valuemax', OJO_MAX); o.setAttribute('aria-valuenow', Math.round(E.ojoX));
    o.setAttribute('aria-valuetext', i18n.t(ojoBien() ? 'Ojo de frente: la aguja tapa su reflejo' : par > 0 === Math.sin(a) < 0 ? 'Ojo a la izquierda de la punta: la aguja no tapa su reflejo' : 'Ojo a la derecha de la punta: la aguja no tapa su reflejo'));
}
// El tubo de silicona cuelga entre la espiga del manómetro y la llave; si la presión pasa del límite, se suelta de la llave y cae
function pintarTubo(suelto) {
    capa.tubo.innerHTML = '';
    K.tubo(capa.tubo, suelto ? 'M171 445.5 C200 445.5 218 462 228 490 S236 532 262 541' : 'M171 445.5 C196 445.5 206 466 228 466 S252 446 270 446', { w: 10 });
}
function pintarLlave() {
    capa.llave.innerHTML = '';
    K.llave(capa.llave, { x: LLAVE.x, y: LLAVE.y, pos: E.abierta ? 'abierta' : 'cerrada', ang: E.angLlave });
    capa.zLlave.setAttribute('aria-checked', String(!E.abierta));
    capa.zLlave.setAttribute('aria-label', i18n.t(E.abierta ? 'Llave de tres vías, abierta. Intro: cerrarla.' : 'Llave de tres vías, cerrada. Intro: abrirla.'));
}
function pintar() {
    if (visto.V !== E.V) { pintarJeringa(); visto.V = E.V; }
    if (visto.p !== E.pAguja || visto.ojo !== E.ojoX) { pintarAguja(); visto.p = E.pAguja; visto.ojo = E.ojoX; }
    if (visto.ang !== E.angLlave) { pintarLlave(); visto.ang = E.angLlave; }
}

// ── Bucle ──────────────────────────────────────────────────
let previo = 0, pasoAnterior = -1;
function tic(t) {
    ahora = t;
    const dt = Math.min(0.05, (t - previo) / 1000 || 0);
    previo = t;
    if (!E.bloqueado) {
        avanzarEmbolo(dt);
        avanzarAire(dt);
        vigilarLimites();
        const obj = E.abierta ? 270 : 90;
        if (E.angLlave !== obj) E.angLlave = REDUCIDO ? obj : E.angLlave + Math.sign(obj - E.angLlave) * Math.min(Math.abs(obj - E.angLlave), 720 * dt);
        if (E.error && t >= E.error.t) { const tipo = E.error.tipo; E.error = null; mostrarError(tipo); }
        if (E.nivel === 'guiada') cuadernoVigilar();
    }
    pintar();
    renderChip();
    if (E.nivel === 'guiada') {
        const p = pasoActual();
        if (p !== pasoAnterior) { pasoAnterior = p; actualizarInterfaz(); }
    }
    requestAnimationFrame(tic);
}

// ── Gestos: arrastrar el émbolo y el ojo, pulsar la llave, tocar un aparato para ampliarlo ──
function soltarArrastre() {
    const a = arrastre; arrastre = null;
    if (svg) svg.querySelectorAll('.cogido').forEach(n => n.classList.remove('cogido'));
    if (a && a.que === 'embolo' && !E.error && !E.bloqueado) soltarEmbolo();
}
function puntoBanco(e) {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
}
function prepararPuntero() {
    svg.addEventListener('pointerdown', e => {
        if (E.bloqueado || e.button > 0 || arrastre) return;
        const z = e.target.closest('[data-que]');
        if (!z) return;
        const que = z.dataset.que, q = puntoBanco(e);
        if (que === 'lupa-manometro') ponerLupa('manometro');
        else if (que === 'lupa-jeringa') ponerLupa('jeringa');
        else if (que === 'llave') ponerLlave(!E.abierta);
        else if (que === 'embolo') {
            E.vObj = null;
            arrastre = { que, id: e.pointerId, dx: q.x - E.V * jer().pxml };
            if (E.lupa !== 'jeringa' && (E.nivel !== 'guiada' || pasoActual() === 1)) ponerLupa('jeringa');
        } else if (que === 'ojo') arrastre = { que, id: e.pointerId, dx: q.x - E.ojoX };
        if (arrastre) { z.classList.add('cogido'); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ } e.preventDefault(); }
    });
    svg.addEventListener('pointermove', e => {
        if (!arrastre || e.pointerId !== arrastre.id) return;
        const q = puntoBanco(e);
        if (arrastre.que === 'embolo') E.V = clamp((q.x - arrastre.dx) / jer().pxml, 0.4, E.cap + 3);
        else moverOjo(q.x - arrastre.dx, true);
    });
    // En el móvil, el dedo sobre el émbolo o el ojo arrastra la pieza y no desplaza la página (fuera del material, sí)
    const sinDesplazar = e => { if (arrastre || (e.target.closest && e.target.closest('[data-que="embolo"], [data-que="ojo"]'))) e.preventDefault(); };
    svg.addEventListener('touchstart', sinDesplazar, { passive: false });
    svg.addEventListener('touchmove', sinDesplazar, { passive: false });
    const fin = e => { if (arrastre && e.pointerId === arrastre.id) soltarArrastre(); };
    svg.addEventListener('pointerup', fin);
    svg.addEventListener('pointercancel', fin);
    svg.addEventListener('keydown', e => {
        if (E.bloqueado) return;
        const z = e.target.closest('[data-que]');
        if (!z) return;
        const que = z.dataset.que, s = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
        if (que === 'llave' && (e.key === 'Enter' || e.key === ' ')) { ponerLlave(!E.abierta); e.preventDefault(); }
        else if (que === 'embolo' && (s || e.key === 'PageUp' || e.key === 'PageDown')) {
            const n = s ? 1 : 5, sg = s || (e.key === 'PageUp' ? 1 : -1);
            for (let i = 0; i < n; i++) moverEmbolo(sg);
            e.preventDefault();
        } else if (que === 'ojo' && (s || e.key === 'Home')) {
            if (e.key === 'Home') moverOjo(puntaAguja(E.pAguja).x, false);
            else { const antes = E.ojoX; moverOjo(E.ojoX + s * (e.shiftKey ? 10 : 2), false); const px = puntaAguja(E.pAguja).x; if ((antes - px) * (E.ojoX - px) < 0) E.ojoX = px; }
            e.preventDefault();
        }
    });
}

// ── Mandos y controles ─────────────────────────────────────
function actualizarMandos() {
    document.querySelectorAll('[data-accion="abrir"]').forEach(b => b.setAttribute('aria-pressed', E.abierta));
    document.querySelectorAll('[data-accion="cerrar"]').forEach(b => b.setAttribute('aria-pressed', !E.abierta));
    document.querySelectorAll('[data-accion="lupa-jeringa"]').forEach(b => b.setAttribute('aria-pressed', E.lupa === 'jeringa'));
    document.querySelectorAll('[data-accion="lupa-manometro"]').forEach(b => b.setAttribute('aria-pressed', E.lupa === 'manometro'));
    document.getElementById('nota-relativo').hidden = E.man !== 'relativo';
}
function accion(a) {
    if (E.bloqueado) return;
    if (a === 'abrir') ponerLlave(true);
    else if (a === 'cerrar') ponerLlave(false);
    else if (a === 'lupa-jeringa') ponerLupa('jeringa');
    else if (a === 'lupa-manometro') ponerLupa('manometro');
}
function ponerEstacion(e) {
    E.estacion = e;
    document.body.dataset.estacion = e;
    document.querySelectorAll('button[data-estacion]').forEach(b => b.setAttribute('aria-pressed', b.dataset.estacion === e));
    ajustar();
}
function setNivel(n) {
    E.nivel = n;
    document.body.classList.toggle('nivel-guiada', n === 'guiada');
    document.body.classList.toggle('nivel-libre', n === 'libre');
    document.getElementById('nivel-guiada').setAttribute('aria-pressed', n === 'guiada');
    document.getElementById('nivel-libre').setAttribute('aria-pressed', n === 'libre');
    if (n === 'guiada') { E.cap = 60; E.man = 'absoluto'; }
    document.getElementById('select-jeringa').value = String(E.cap);
    document.getElementById('select-manometro').value = E.man;
}
function setCurso(c) {
    E.curso = c;
    document.body.classList.toggle('curso-eso', c === 'eso');
    document.body.classList.toggle('curso-bach', c === 'bach');
    document.getElementById('curso-eso').setAttribute('aria-pressed', c === 'eso');
    document.getElementById('curso-bach').setAttribute('aria-pressed', c === 'bach');
}
function setTema(tema, guardar) {
    E.tema = tema;
    document.body.dataset.tema = tema;
    document.querySelectorAll('.menu-temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === tema));
    if (guardar) { try { localStorage.setItem(CLAVE_TEMA, tema); } catch (e) { /* sin almacenamiento */ } }
}
function actualizarInterfaz() {
    renderGuion();
    renderCuaderno();
}
function prepararControles() {
    const sel = document.getElementById('select-montaje');
    rellenarMontajes();
    sel.addEventListener('change', () => elegirMontaje(sel.value));
    sel.disabled = E.fijo;
    const cambiarNivel = n => { if (E.nivel === n) return; setNivel(n); reiniciar(); };
    document.getElementById('nivel-guiada').addEventListener('click', () => cambiarNivel('guiada'));
    document.getElementById('nivel-libre').addEventListener('click', () => cambiarNivel('libre'));
    document.body.classList.toggle('fijo', E.fijo);
    document.getElementById('curso-eso').addEventListener('click', () => { setCurso('eso'); actualizarInterfaz(); });
    document.getElementById('curso-bach').addEventListener('click', () => { setCurso('bach'); actualizarInterfaz(); });
    document.getElementById('select-jeringa').addEventListener('change', e => { E.cap = +e.target.value; reiniciar(); });
    document.getElementById('select-manometro').addEventListener('change', e => { E.man = e.target.value; reiniciar(); });
    document.getElementById('btn-reiniciar').addEventListener('click', reiniciar);
    document.addEventListener('click', e => { const b = e.target.closest('[data-accion]'); if (b) accion(b.dataset.accion); });
    document.querySelectorAll('button[data-estacion]').forEach(b => b.addEventListener('click', () => ponerEstacion(b.dataset.estacion)));
    document.getElementById('error-reiniciar').addEventListener('click', reiniciar);

    // Empujar y Tirar: un toque mueve una raya; si se mantiene pulsado, sigue
    let repetir = null;
    const parar = () => { clearInterval(repetir); repetir = null; };
    document.querySelectorAll('button[data-mover]').forEach(b => {
        const s = +b.dataset.mover;
        b.addEventListener('pointerdown', e => { if (e.button > 0) return; moverEmbolo(s); parar(); repetir = setInterval(() => moverEmbolo(s), 170); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => b.addEventListener(ev, parar));
        b.addEventListener('click', e => { if (e.detail === 0) moverEmbolo(s); });   // con el teclado
    });

    // menú de ajustes
    const menu = document.getElementById('menu-ajustes'), bAj = document.getElementById('btn-ajustes');
    const cerrar = () => { menu.hidden = true; bAj.setAttribute('aria-expanded', 'false'); };
    bAj.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; bAj.setAttribute('aria-expanded', String(!menu.hidden)); });
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) cerrar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { cerrar(); bAj.focus(); } });
    menu.querySelectorAll('.menu-temas button').forEach(b => b.addEventListener('click', () => setTema(b.dataset.tema, true)));
    const bAzar = document.getElementById('btn-azar');
    bAzar.disabled = E.fijo;
    bAzar.addEventListener('click', () => { elegirMontaje(alAzar().n); cerrar(); });
    document.getElementById('btn-describir').addEventListener('click', describirEscalas);
    document.getElementById('btn-describir-libre').addEventListener('click', describirEscalas);
    document.getElementById('btn-enlace').addEventListener('click', () => {
        const url = enlaceClase(), nota = document.getElementById('nota-enlace');
        const hecho = () => { nota.textContent = i18n.t('Enlace copiado.'); anunciar(i18n.t('Enlace copiado.')); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(hecho, () => { nota.textContent = url; });
        else nota.textContent = url;
    });
    document.getElementById('btn-pantalla').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    });
    const sello = document.getElementById('sello');
    if (['en', 'ca', 'eu', 'gl', 'va', 'pt'].includes(i18n.lang)) sello.href = 'https://simulaciencia.es/' + i18n.lang + '/';

    // pestañas del móvil
    const pest = p => {
        document.body.dataset.pestana = p;
        document.getElementById('tab-guion').setAttribute('aria-selected', p === 'guion');
        document.getElementById('tab-cuaderno').setAttribute('aria-selected', p === 'cuaderno');
    };
    document.getElementById('tab-guion').addEventListener('click', () => pest('guion'));
    document.getElementById('tab-cuaderno').addEventListener('click', () => pest('cuaderno'));
    pest('guion');
    document.body.dataset.estacion = E.estacion;
}

// ── Tamaño: el diseño de 1366 × 768 se escala entero ───────
function ajustar() {
    // En el móvil, innerWidth crece si el contenido desborda: manda el ancho real de la página
    const raiz = document.documentElement;
    const vw = Math.min(window.innerWidth, raiz.clientWidth || window.innerWidth), vh = Math.min(window.innerHeight, raiz.clientHeight || window.innerHeight), b = document.body;
    const app = document.getElementById('app'), banco = document.getElementById('banco'), esc = document.getElementById('escenario');
    // Móvil girado (apaisado y con poco alto): el banco entero a la izquierda, a todo el alto,
    // y el guion y el cuaderno a la derecha con su propio desplazamiento
    const apaisado = vw >= 700 && vh <= 560 && vw > vh;
    const modo = apaisado ? 'apaisado' : vw < 700 ? 'movil' : vw < 1000 ? 'apilado' : 'escritorio';
    b.classList.toggle('escritorio', modo === 'escritorio');
    b.classList.toggle('apilado', modo === 'apilado' || modo === 'movil');
    b.classList.toggle('apaisado', modo === 'apaisado');
    banco.style.width = '';
    b.classList.toggle('movil', modo === 'movil');
    if (modo === 'apaisado') {
        app.style.height = ''; app.style.transform = '';
        const cab = app.querySelector('.cabecera');
        const ew = esc.offsetWidth || 946, eh = esc.offsetHeight || 692;
        const s = Math.max(0.2, Math.min((vh - (cab ? cab.offsetHeight : 44) - 14) / eh, vw * 0.62 / ew));
        esc.style.transform = `scale(${s})`;
        banco.style.width = (ew * s) + 'px';
        banco.style.height = (eh * s) + 'px';
        return;
    }
    if (modo === 'escritorio') {
        const s = Math.min(vw / 1366, vh / 768);
        app.style.height = (vh / s) + 'px';
        app.style.transform = `translate(${Math.max(0, (vw - 1366 * s) / 2)}px, 0) scale(${s})`;
        esc.style.transform = ''; banco.style.height = '';
    } else {
        app.style.height = ''; app.style.transform = '';
        const bw = banco.clientWidth;
        if (modo === 'movil') {
            // El banco se ve por partes (740 de sus 946 unidades de ancho) para que la letra no encoja tanto
            const s = bw / 740, x0 = E.estacion === 'jeringa' ? 206 : 0;
            esc.style.transform = `scale(${s}) translate(${-x0}px, -18px)`;
            banco.style.height = (546 * s) + 'px';
        } else {
            const s = bw / W;
            esc.style.transform = `scale(${s})`;
            banco.style.height = (H * s) + 'px';
        }
    }
}

// ── Arranque ───────────────────────────────────────────────
function arrancar() {
    leerParametros();
    setNivel(E.nivel);
    setCurso(E.curso);
    setTema(E.tema, false);
    crearLienzo();
    prepararControles();
    prepararCuaderno();
    prepararPuntero();
    ajustar();
    reiniciar();
    window.addEventListener('resize', ajustar);
    requestAnimationFrame(tic);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();
