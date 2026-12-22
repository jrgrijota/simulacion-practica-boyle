'use strict';
// ============================================================
//  Ley de Boyle-Mariotte · guion y cuaderno del nivel guiado
//  El alumno escribe cada lectura y cada cálculo; «el técnico»
//  revisa el valor y, si no vale, dice qué mirar, no la respuesta.
// ============================================================

const OBJETIVOS = [40, 35, 30, 25, 20, 50, 60];   // volúmenes de las siete medidas
const VOL_PREDICCION = 45;

// Cada paso con su porqué
const PASOS = [
    ['Poner el émbolo en 40 mL con la llave abierta', 'Así el aire de la jeringa empieza a la presión de la sala.'],
    ['Leer la presión de la sala', 'Con la llave abierta, el manómetro marca lo mismo que el barómetro.'],
    ['Cerrar la llave para encerrar el aire', 'La ley vale para una cantidad fija de gas: no puede entrar ni salir aire.'],
    ['Empujar hasta 35, 30, 25 y 20 mL y leer', 'Despacio, y lee con la aguja parada.'],
    ['Tirar hasta 50 y 60 mL y leer', 'Con más volumen la presión baja de la de la sala.'],
    ['Calcular P · V en cada medida', 'Si la ley se cumple, el producto no cambia.'],
    ['Dibujar la gráfica P frente a 1/V', 'Una recta que pasa por el origen dice que P es proporcional a 1/V.'],
    ['Predecir una presión y comprobarla', 'Una ley sirve si acierta lo que aún no has medido.'],
    ['Explicarlo con partículas', 'Las mismas partículas, en menos espacio, chocan más veces con las paredes.'],
];
const N_PASOS = PASOS.length;
const SIGUIENTE = [
    'Con la llave abierta, lleva el émbolo a 40 mL.',
    'Lee la presión en el manómetro y apunta la medida 1.',
    'Ahora cierra la llave para encerrar el aire.',
    'Empuja despacio hasta {v} mL, espera a que la aguja se pare y apunta.',
    'Ahora tira hasta {v} mL, espera a que la aguja se pare y apunta.',
    'Ya tienes las siete medidas. Calcula P · V de cada una, redondeado a unidades.',
    'Abre la gráfica, pasa a «P frente a 1/V» y traza la recta.',
    'Con tu valor de P · V, calcula qué presión habrá con 45 mL y apúntala.',
    'Último paso: responde a la pregunta.',
];
const PREGUNTA = [
    { txt: 'las partículas del aire se hacen más pequeñas.',
      exp: 'No. Las partículas no cambian de tamaño: lo que cambia es el espacio vacío que hay entre ellas.' },
    { txt: 'las partículas, al estar más juntas, se repelen y empujan.',
      exp: 'No. En un gas las partículas están muy separadas y casi no se notan unas a otras. La presión es el efecto de sus choques contra las paredes.' },
    { txt: 'hay las mismas partículas en menos espacio y chocan más veces contra las paredes.', ok: true,
      exp: 'Eso es. Hay las mismas partículas, a la misma temperatura, en menos espacio: cada trozo de pared recibe más choques por segundo. Con la mitad de volumen, el doble de choques y el doble de presión.' },
    { txt: 'las partículas se mueven más despacio porque tienen menos sitio.',
      exp: 'No. Lo deprisa que se mueven las partículas depende de la temperatura, y la temperatura no cambia. Por eso hay que esperar a que la aguja se pare.' },
];

let CU = null;
function cuadernoNuevo() {
    CU = { txt: {}, val: {}, ok: {}, tec: null, guionAbierto: true, inversa: false, recta: false, predComprobada: false, respuesta: null, terminado: false, tablaAbierta: false };
}

const filaHecha = i => !!(CU.ok['v' + i] && CU.ok['p' + i]);
function filaActual() {
    for (let i = 1; i <= OBJETIVOS.length; i++) if (!filaHecha(i)) return i;
    return 0;
}
const hayMedidasCerradas = () => OBJETIVOS.some((_, i) => i > 0 && CU.ok['p' + (i + 1)]);
function pasoActual() {
    if (!filaHecha(1)) return enVolumen(40) && E.abierta ? 2 : 1;
    if (E.abierta) return 3;
    if (![2, 3, 4, 5].every(filaHecha)) return 4;
    if (![6, 7].every(filaHecha)) return 5;
    if (!OBJETIVOS.every((_, i) => CU.ok['pv' + (i + 1)])) return 6;
    if (!CU.recta) return 7;
    if (!(CU.ok.pred && CU.predComprobada)) return 8;
    if (!CU.terminado) return 9;
    return 10;
}
function siguiente(paso) {
    const f = filaActual();
    return i18n.t(SIGUIENTE[paso - 1], { v: f ? OBJETIVOS[f - 1] : '' });
}
// Incertidumbre de la presión: en ESO, la de lectura (media división); en Bachillerato se suma la clase del aparato
function incertidumbreP() { return E.curso === 'bach' ? 1.6 : 1; }

// Lo que hay que vigilar en cada fotograma: la predicción se comprueba sola al llevar el émbolo a 45 mL
function cuadernoVigilar() {
    if (CU.ok.pred && !CU.predComprobada && enVolumen(VOL_PREDICCION) && !E.abierta && agujaQuieta()) {
        CU.predComprobada = true;
        CU.tecPred = { tipo: 'bien', msg: i18n.t('Con 45 mL la aguja marca lo que habías calculado, unos {p} kPa. Una ley sirve para eso: para predecir una medida antes de hacerla.', { p: i18n.num(Math.round(CU.val.pred)) }) };
        ponerLupa('manometro');
        anunciar(CU.tecPred.msg);
    }
}

// ── Guion ──────────────────────────────────────────────────
function renderGuion() {
    if (E.nivel !== 'guiada') return;
    const a = pasoActual() - 1, completo = a >= N_PASOS, abierto = CU.guionAbierto;
    const li = (p, i) => i < a
        ? `<li class="hecho"><i aria-hidden="true">✓</i><span class="sr-only">${i18n.t('Hecho:')} </span>${i18n.t(p[0])}</li>`
        : i === a ? `<li class="ahora" aria-current="step"><i>${i + 1}</i><div><b>${i18n.t(p[0])}</b><span>${i18n.t(p[1])}</span></div></li>`
            : `<li><i>${i + 1}</i>${i18n.t(p[0])}</li>`;
    const lista = document.getElementById('lista-pasos');
    lista.innerHTML = abierto ? PASOS.map(li).join('') : completo ? '' : li(PASOS[a], a);
    lista.classList.toggle('plegada', !abierto);
    document.getElementById('guion-obj').hidden = !abierto;
    const nota = document.getElementById('guion-paso');
    nota.textContent = completo ? '✓ ' + i18n.t('{n} de {n}', { n: N_PASOS }) : i18n.t('Paso {a} de {n}', { a: a + 1, n: N_PASOS });
    nota.classList.toggle('completo', completo);
    document.getElementById('guion-cab').setAttribute('aria-expanded', String(abierto));
    document.getElementById('guion-cuerpo').hidden = !abierto && completo;
}

// ── Leer lo que escribe el alumno ──────────────────────────
// Solo el número (la unidad está en la cabecera). Los miles, con espacio, con punto o sin nada; los decimales, con coma o punto.
function leerNumero(texto) {
    let s = String(texto).trim().replace('−', '-').replace(/\s+/g, '');
    if (i18n.lang === 'en' && /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');   // 4,052 en inglés
    else if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    return /^-?\d*\.?\d+$/.test(s) ? parseFloat(s) : null;
}
const fmtMiles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function kAlumno() {
    const pvs = OBJETIVOS.map((_, i) => CU.val['pv' + (i + 1)]).filter(x => x > 0);
    return pvs.length ? pvs.reduce((a, b) => a + b, 0) / pvs.length : 0;
}
// Pendiente de la recta por el origen que mejor pasa por los puntos (P frente a 1/V)
function pendiente() {
    let sxy = 0, sxx = 0;
    OBJETIVOS.forEach((_, i) => { const v = CU.val['v' + (i + 1)], p = CU.val['p' + (i + 1)]; if (filaHecha(i + 1)) { sxy += p / v; sxx += 1 / (v * v); } });
    return sxx ? sxy / sxx : 0;
}

let pintando = false;   // al rehacer el cuaderno, la casilla que desaparece lanza «change»: no se comprueba dos veces
function comprobar(id) {
    if (pintando || CU.ok[id]) return;
    const texto = (CU.txt[id] || '').trim();
    if (texto === '') return;
    const tec = (msg, tipo) => { CU.tec = { id, msg, tipo: tipo || 'revisa' }; anunciar(msg); };
    const x = leerNumero(texto);
    if (x === null) { tec(i18n.t('Escribe solo el número, sin la unidad.')); renderCuaderno(true); return; }
    const tipo = id.replace(/\d+$/, ''), i = parseInt(id.replace(/^\D+/, ''), 10);
    const j = jer(), m = escalaMan();
    let ok = false, pista = '';

    // Cada medida se toma en orden, con el émbolo en su volumen y la llave como toca
    if (tipo === 'v' || tipo === 'p') {
        const fila = filaActual();
        let falta = '';
        if (i !== fila) falta = i18n.t('Ve en orden: ahora toca la medida {f}.', { f: fila });
        else if (!enVolumen(OBJETIVOS[i - 1])) falta = i18n.t('La medida {i} se toma con el émbolo en {v} mL. Llévalo ahí y espera a que la aguja se pare.', { i, v: OBJETIVOS[i - 1] });
        else if (i > 1 && E.abierta) falta = i18n.t('Antes de medir, cierra la llave para encerrar el aire.');
        if (falta) { tec(falta); renderCuaderno(true); return; }
    }

    if (tipo === 'v') {
        ok = Math.abs(x - E.V) <= j.div / 2 + 0.02;
        pista = Math.abs(x - (E.V + GOMA / j.pxml)) <= 1
            ? i18n.t('Has leído el labio de la goma que no toca el aire. El aire llega hasta el primer labio, el de la izquierda.')
            : i18n.t('Revisa la lectura de la jeringa. En la vista ampliada, busca el labio de la goma que toca el aire y cuenta las rayas desde la que lleva número.');
    } else if (tipo === 'p') {
        if (!agujaQuieta()) pista = i18n.t('La aguja aún se mueve. Espera a que se pare antes de leer: el aire tiene que volver a la temperatura de la sala.');
        else {
            const real = lectura(), par = paralaje();
            ok = Math.abs(x - real) <= m.div / 2 + 0.02;
            if (!ok && !ojoBien() && Math.abs(x - (real + par)) <= m.div / 2 + 0.3) pista = i18n.t('Revisa P: has escrito {x} y, vista de frente, la aguja no está ahí. Mueve el ojo hasta que la aguja tape su reflejo en el espejo.', { x: fmtKpa(i18n.num(x)) });
            else if (Math.abs(x - real) <= 3 * m.div) pista = i18n.t('Casi. Cada raya del manómetro vale 2 kPa: cuenta las rayas desde el número más cercano.');
            else pista = i18n.t('Revisa la lectura. Pon la vista ampliada en el manómetro para ver bien las rayas.');
        }
    } else if (tipo === 'pv') {
        const v = CU.val['v' + i], p = CU.val['p' + i], esperado = v * p;
        ok = Math.abs(x - esperado) <= Math.max(1, esperado * 0.01);
        pista = Math.abs(x - (v + p)) < 1 ? i18n.t('Has sumado. Hay que multiplicar: P · V.')
            : i18n.t('Revisa la multiplicación: P · V, con tu volumen y tu presión de esa medida.');
    } else if (id === 'pred') {
        const k = kAlumno(), esperado = k / VOL_PREDICCION;
        ok = Math.abs(x - esperado) <= esperado * 0.02;
        pista = Math.abs(x - k * VOL_PREDICCION) < 1 || Math.abs(x - VOL_PREDICCION / k) < 0.01
            ? i18n.t('Revisa la cuenta: si P · V = k, entonces P = k / V.')
            : i18n.t('Usa tu valor de P · V (unos {k} kPa · mL) y divide entre 45 mL.', { k: fmtMiles(k) });
    }

    if (!ok) { tec(pista); renderCuaderno(true); return; }
    CU.ok[id] = true; CU.val[id] = x;
    if (id === 'pred') tec(i18n.t('Predicción apuntada. Ahora lleva el émbolo a 45 mL, espera a que la aguja se pare y mira si marca lo que has calculado.'), 'bien');
    else if (tipo === 'pv' && OBJETIVOS.every((_, k) => CU.ok['pv' + (k + 1)])) {
        const pvs = OBJETIVOS.map((_, k) => CU.val['pv' + (k + 1)]), k = kAlumno(), cambio = (Math.max(...pvs) - Math.min(...pvs)) / k * 100;
        tec(cambio < 3.5
            ? i18n.t('P · V vale unos {k} kPa · mL en todas las medidas: entre la mayor y la menor cambia solo un {c} %. A temperatura constante, P · V = constante: es la ley de Boyle-Mariotte. Esa diferencia sale de la incertidumbre de cada lectura.', { k: fmtMiles(k), c: i18n.num(cambio, 1) })
            : i18n.t('P · V cambia un {c} % entre la medida mayor y la menor: es más de lo que explica la incertidumbre de lectura. Mira qué medida se aleja más.', { c: i18n.num(cambio, 1) }), 'bien');
    } else {
        const p = pasoActual();
        tec(i18n.t('Bien apuntado.') + (p <= N_PASOS && (tipo !== 'v' || filaHecha(i)) ? ' ' + siguiente(p) : ''), 'bien');
    }
    if (filaHecha(1)) CU.guionAbierto = false;     // en cuanto se empieza a medir, el guion se pliega al paso actual
    pasoAnterior = pasoActual();
    renderGuion();
    renderCuaderno(true);
    pintarMini();
}

function elegirRespuesta(k) {
    if (CU.terminado) return;
    CU.respuesta = k;
    const op = PREGUNTA[k];
    if (op.ok) CU.terminado = true;
    anunciar(i18n.t(op.exp));
    pasoAnterior = pasoActual();
    renderGuion();
    renderCuaderno(true);
}

// ── Gráfica en papel milimetrado ───────────────────────────
function medidas() {
    return OBJETIVOS.map((_, i) => filaHecha(i + 1) ? { v: CU.val['v' + (i + 1)], p: CU.val['p' + (i + 1)] } : null).filter(Boolean);
}
function pintarGrafica(cont, grande) {
    const inv = grande ? CU.inversa : (CU.inversa || CU.recta);
    const Wg = grande ? 716 : 360, Hg = grande ? 440 : 150;
    cont.innerHTML = '';
    const s = K.el('svg', { viewBox: `0 0 ${Wg} ${Hg}`, role: 'img', 'aria-label': i18n.t(inv ? 'Gráfica de la presión frente a 1/V con tus medidas' : 'Gráfica de la presión frente al volumen con tus medidas') }, cont);
    const com = grande ? { W: Wg, H: Hg, y0: 0, y1: 220, dy: 20, dym: 4, ejeY: 'P (kPa)' }
        : { W: Wg, H: Hg, m: { l: 40, r: 18, t: 8, b: 36 }, y0: 0, y1: 200, dy: 100, dym: 50, ejeY: '', fs: 13 };
    const G = K.grafica(s, Object.assign(com, inv
        ? { x0: 0, x1: .06, dx: grande ? .01 : .02, dxm: grande ? .002 : .01, ejeX: grande ? '1/V (1/mL)' : '', fx: v => i18n.num(v, 2) }
        : { x0: 0, x1: 70, dx: grande ? 10 : 35, dxm: grande ? 2 : 5, ejeX: grande ? 'V (mL)' : '', fx: v => String(Math.round(v)) }));
    const k = pendiente(), X = inv ? v => G.X(1 / v) : v => G.X(v);
    if (CU.recta && k) {
        if (inv) K.el('line', { x1: G.X(0), y1: G.Y(0), x2: G.X(Math.min(.0578, 212 / k)), y2: G.Y(Math.min(.0578 * k, 212)), stroke: '#005a80', 'stroke-width': grande ? 2 : 1.5, class: grande && CU.recienTrazada ? 'traza' : '', pathLength: 1 }, s);
        else { let d = ''; for (let v = Math.max(8, k / 215); v <= 68; v += 1) d += (d ? 'L' : 'M') + G.X(v).toFixed(1) + ' ' + G.Y(k / v).toFixed(1); K.el('path', { d, fill: 'none', stroke: '#005a80', 'stroke-width': grande ? 2 : 1.5, 'stroke-dasharray': '7 5' }, s); }
    }
    const dP = incertidumbreP();
    medidas().forEach(q => {
        const x = X(q.v), y = G.Y(q.p);
        if (grande) K.punto(s, x, y, Math.abs(X(q.v - .5) - x), Math.abs(G.Y(q.p + dP) - y));
        else K.el('circle', { cx: x, cy: y, r: 3.4, fill: '#14305c', stroke: '#fff' }, s);
    });
    CU.recienTrazada = false;
}
function pintarMini() {
    const mini = document.getElementById('mini');
    if (mini) pintarGrafica(mini, false);
}
function pintarSobre() {
    const k = pendiente();
    document.getElementById('graf-pv').setAttribute('aria-pressed', String(!CU.inversa));
    document.getElementById('graf-inv').setAttribute('aria-pressed', String(CU.inversa));
    const b = document.getElementById('graf-recta');
    b.disabled = !CU.inversa || CU.recta || medidas().length < 3;
    b.classList.toggle('bot-lleno', !b.disabled);
    pintarGrafica(document.getElementById('grafica-grande'), true);
    const pie = document.getElementById('graf-pie');
    if (!CU.inversa) pie.innerHTML = CU.recta ? i18n.t('La misma ley, vista como curva: <b>P = {k} / V</b>', { k: fmtMiles(k) }) : i18n.t('Los puntos caen en una curva: con la mitad de volumen, el doble de presión. Pasa a «P frente a 1/V».');
    else pie.innerHTML = CU.recta ? i18n.t('Recta por el origen: <b>P = {k} · (1/V)</b>, con P en kPa y V en mL', { k: fmtMiles(k) }) : i18n.t('Los puntos se alinean. Pulsa «Trazar recta».');
    document.getElementById('graf-barras').textContent = i18n.t('Las barras son la incertidumbre de cada lectura') + (E.curso === 'bach' ? ' ' + i18n.t('y de la clase del aparato') : '');
}
function abrirGrafica() {
    const dlg = document.getElementById('dlg-grafica');
    pintarSobre();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}
function trazarRecta() {
    if (!CU.inversa || CU.recta) return;
    CU.recta = true; CU.recienTrazada = !REDUCIDO;
    CU.tec = { id: 'graf', tipo: 'bien', msg: i18n.t('Recta trazada: pasa por el origen y por tus puntos, así que P es proporcional a 1/V.') + ' ' + i18n.t(SIGUIENTE[7]) };
    anunciar(CU.tec.msg);
    pintarSobre();
    pasoAnterior = pasoActual();
    renderGuion();
    renderCuaderno();
}

// ── Cuaderno ───────────────────────────────────────────────
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function renderCuaderno(mantenerFoco) {
    if (E.nivel !== 'guiada' || pintando) return;
    pintando = true;
    try { pintarCuaderno(mantenerFoco); } finally { pintando = false; }
}
function pintarCuaderno(mantenerFoco) {
    const cuerpo = document.getElementById('cuaderno-cuerpo'), pie = document.getElementById('cuaderno-pie');
    const activo = document.activeElement, idFoco = activo && cuerpo.contains(activo) ? activo.id : null;
    const paso = pasoActual(), fila = filaActual(), dP = incertidumbreP();
    let primera = true;
    const caja = (id, abierto, rotulo) => {
        const ok = !!CU.ok[id];
        const clase = ok ? 'caja hecha' : abierto && primera ? 'caja activa' : 'caja';
        if (abierto && !ok) primera = false;
        return `<input id="dato-${id}" class="${clase}" type="text" inputmode="decimal" autocomplete="off" aria-label="${rotulo}" value="${esc(CU.txt[id] || '')}" ${ok ? 'readonly' : abierto ? '' : 'disabled'} aria-describedby="tecnico">`;
    };
    const filas = OBJETIVOS.map((_, k) => {
        const i = k + 1, toca = i === fila && (i === 1 ? paso >= 2 : paso >= 4);
        return `<tr${i === fila && paso <= 5 ? ' class="act"' : ''}><td>${i}</td>
            <td>${caja('v' + i, toca, i18n.t('Medida {i}: volumen, en mililitros', { i }))}</td>
            <td>${caja('p' + i, toca, i18n.t('Medida {i}: presión, en kilopascales', { i }))}</td>
            <td class="calc">${caja('pv' + i, paso >= 6, i18n.t('Medida {i}: producto de la presión por el volumen', { i }))}</td></tr>`;
    }).join('');
    const tabla = `<table class="t3"><thead><tr><th scope="col">${i18n.t('N.º')}</th><th scope="col">V<small>mL · ± ${i18n.num(jer().div / 2)}</small></th><th scope="col">P<small>kPa · ± ${i18n.num(dP)}</small></th><th scope="col">P · V<small>kPa · mL</small></th></tr></thead><tbody>${filas}</tbody></table>`;
    const t = CU.tec;
    const tecnico = `<p class="tecnico${t && t.tipo === 'revisa' ? ' revisa' : ''}" id="tecnico" ${t ? '' : 'hidden'}>${t ? (t.tipo === 'revisa' ? '<span class="sr-only">' + i18n.t('Revisa:') + ' </span>' : '') + esc(t.msg) : ''}</p>`;
    const bach = E.curso === 'bach' ? `<p class="nota-bach">${i18n.t('Incertidumbre de P: ± 1 kPa de lectura (media división) y ± 1,2 kPa del aparato (clase 0,6 de 200 kPa). Juntas, ± 1,6 kPa.')}</p>` : '';

    let html = '';
    if (paso >= 8) {
        // con las medidas hechas, la tabla se recoge para dejar sitio a la predicción y a la pregunta
        html += `<button type="button" class="plegar" id="btn-tabla" aria-expanded="${CU.tablaAbierta}"><span>${i18n.t('Tabla de las 7 medidas')}</span><b>P · V ≈ ${fmtMiles(kAlumno())} kPa · mL</b></button>`;
        if (CU.tablaAbierta) html += tabla + bach;
    } else html += tabla + bach;
    if (paso < 8 || (t && (t.id === 'pred' || t.id === 'graf') && !CU.predComprobada)) html += tecnico;
    if (paso === 7 || paso === 8) html += `<div class="mini${paso >= 8 ? ' baja' : ''}"><div id="mini"></div><button type="button" class="bot${paso === 7 ? ' bot-lleno' : ''}" id="btn-ampliar">⤢ ${i18n.t(paso === 7 ? 'Abrir la gráfica' : 'Ampliar')}</button></div>`;
    if (paso >= 8) {
        html += `<div class="fila-pred"><label for="dato-pred">${i18n.t('Con {v} mL, la presión será', { v: VOL_PREDICCION })}</label>${caja('pred', true, i18n.t('Presión que predices con {v} mililitros, en kilopascales', { v: VOL_PREDICCION }))}<span>kPa</span></div>`;
        if (CU.tecPred && CU.respuesta === null) html += `<p class="tecnico">${esc(CU.tecPred.msg)}</p>`;
    }
    if (paso >= 9) {
        html += `<div class="pregunta"><p><b>${i18n.t('Al empujar el émbolo, la presión sube porque…')}</b></p>` +
            PREGUNTA.map((op, k) => `<button type="button" class="op${CU.respuesta === k ? (op.ok ? ' bien' : ' mal') : ''}" data-op="${k}" aria-pressed="${CU.respuesta === k}" ${CU.terminado ? 'disabled' : ''}>${i18n.t(op.txt)}</button>`).join('') + '</div>';
        if (CU.respuesta !== null) { const op = PREGUNTA[CU.respuesta]; html += `<p class="tecnico${op.ok ? '' : ' revisa'}" id="tec-pregunta">${esc(i18n.t(op.exp))}</p>`; }
        if (CU.terminado) html += `<div class="res">${i18n.t('<b>Práctica terminada.</b> Con otro montaje cambia el valor de P · V, pero sigue siendo constante.')}</div>`;
    }
    cuerpo.innerHTML = html;
    pie.innerHTML = `${paso >= 9 ? '' : `<span class="nota">${i18n.t('T de la sala: {t} °C', { t: E.montaje.tSala })}</span>`}${paso >= 9 ? `<button type="button" class="bot" id="btn-ampliar">⤢ ${i18n.t('Gráfica')}</button>` : ''}<button type="button" class="bot" id="btn-csv">⤓ ${i18n.t('Exportar CSV')}</button>`;
    document.getElementById('btn-csv').addEventListener('click', exportarCSV);
    pintarMini();

    cuerpo.querySelectorAll('input.caja').forEach(inp => {
        const id = inp.id.slice(5);
        inp.addEventListener('input', () => { CU.txt[id] = inp.value; });
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); CU.txt[id] = inp.value; comprobar(id); } });
        inp.addEventListener('change', () => comprobar(id));
    });
    const amp = document.getElementById('btn-ampliar');
    if (amp) amp.addEventListener('click', abrirGrafica);
    const bt = document.getElementById('btn-tabla');
    if (bt) bt.addEventListener('click', () => { CU.tablaAbierta = !CU.tablaAbierta; renderCuaderno(); document.getElementById('btn-tabla').focus(); });
    cuerpo.querySelectorAll('button.op').forEach(b => b.addEventListener('click', () => elegirRespuesta(+b.dataset.op)));
    const ultimo = cuerpo.querySelector('#tec-pregunta, .res') || cuerpo.querySelector('.tecnico:not([hidden])');
    if (ultimo && ultimo.scrollIntoView && cuerpo.scrollHeight > cuerpo.clientHeight) ultimo.scrollIntoView({ block: 'nearest' });
    // el foco sigue en el cuaderno: en la misma casilla si hay que corregirla, o en la siguiente
    if (idFoco || mantenerFoco) {
        let destino = idFoco && document.getElementById(idFoco);
        if (!destino || destino.readOnly || destino.disabled) destino = cuerpo.querySelector('.caja.activa');
        if (destino && (idFoco || mantenerFoco === true) && activo !== document.body) destino.focus();
    }
}

// ── CSV para corregir ──────────────────────────────────────
function exportarCSV() {
    const sep = i18n.lang === 'en' ? ',' : ';';
    const filas = [[i18n.t('Montaje'), i18n.t('Curso'), i18n.t('N.º'), 'V (mL)', 'P (kPa)', 'P·V (kPa·mL)']];
    const v = k => CU.ok[k] ? i18n.num(CU.val[k]) : '';
    OBJETIVOS.forEach((_, k) => { const i = k + 1; filas.push([E.montaje.n, E.curso === 'bach' ? i18n.t('Bachillerato') : i18n.t('ESO'), i, v('v' + i), v('p' + i), v('pv' + i)]); });
    if (CU.ok.pred) filas.push([E.montaje.n, '', i18n.t('Predicción'), VOL_PREDICCION, v('pred'), '']);
    const texto = '﻿' + filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(sep)).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
    a.download = `boyle-montaje-${E.montaje.n}-${E.curso}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function prepararCuaderno() {
    document.getElementById('guion-cab').addEventListener('click', () => { CU.guionAbierto = !CU.guionAbierto; renderGuion(); });
    const dlg = document.getElementById('dlg-grafica');
    document.getElementById('dlg-cerrar').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    document.getElementById('graf-pv').addEventListener('click', () => { CU.inversa = false; pintarSobre(); });
    document.getElementById('graf-inv').addEventListener('click', () => { CU.inversa = true; pintarSobre(); });
    document.getElementById('graf-recta').addEventListener('click', trazarRecta);
    dlg.addEventListener('close', () => { pintarMini(); const a = document.getElementById('btn-ampliar'); if (a) a.focus(); });
}
