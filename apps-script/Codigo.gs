/**
 * Amigo secreto Familia Vargas 2026 — servidor (Google Apps Script)
 *
 * Guarda quién juega, sus deseos, gustos y tallas en una hoja de Google
 * y solo le entrega esos datos a quien le tocó esa persona, y solo
 * cuando el organizador abre el raspado.
 *
 * Funciones para el organizador (se ejecutan desde el editor, botón ▶ Ejecutar):
 *   configurar()      → crea la hoja la primera vez y muestra su enlace.
 *   hacerSorteo()     → sortea entre los que dijeron que sí. Nadie ve el resultado.
 *   abrirRaspado()    → deja que cada uno vea a quién le regala.
 *   cerrarRaspado()   → vuelve a cerrar.
 */

const NOMBRES = ['Alejo','Andrea','Angie','Checho','Farys','Katy','Luz','Maru','Nelsy','Roger','Samu',
  'Tía Amparo','Tía Martha','Jimmy','Alexander','Tomás','Dareen','Isabella'];

const ENCABEZADO = ['Nombre','Juega','Clave','Deseo 1','Deseo 2','Deseo 3','Le gusta','Tallas','Actualizado'];

function props_() { return PropertiesService.getScriptProperties(); }

function hoja_() {
  const p = props_();
  let id = p.getProperty('SHEET_ID'), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else { ss = SpreadsheetApp.create('Amigo secreto Vargas 2026'); p.setProperty('SHEET_ID', ss.getId()); }
  let sh = ss.getSheetByName('Participantes');
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName('Participantes');
    sh.getRange(1, 1, 1, ENCABEZADO.length).setValues([ENCABEZADO]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function filas_(sh) {
  const v = sh.getDataRange().getValues(), m = {};
  for (let i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    m[v[i][0]] = { row: i + 1, juega: v[i][1], pin: String(v[i][2]),
      d: [v[i][3], v[i][4], v[i][5]].map(String), g: String(v[i][6]), t: String(v[i][7]) };
  }
  return m;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function estado_() {
  const m = filas_(hoja_()), est = {}, car = {};
  Object.keys(m).forEach(n => { est[n] = m[n].juega; car[n] = m[n].d.some(x => String(x || '').trim() !== ''); });
  return { ok: true, estado: est, cartas: car, sorteo: !!props_().getProperty('SORTEO'), revelado: props_().getProperty('REVELADO') === 'si' };
}

function doGet() { return out_(estado_()); }

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Datos inválidos' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (b.accion === 'estado') return out_(estado_());
    const sh = hoja_(), m = filas_(sh);
    const n = String(b.nombre || '').trim(), pin = String(b.pin || '').trim();
    if (NOMBRES.indexOf(n) < 0) return out_({ ok: false, error: 'Ese nombre no está en la lista.' });
    if (!/^\d{4}$/.test(pin)) return out_({ ok: false, error: 'La clave debe tener 4 números.' });
    const f = m[n];
    if (f && f.pin && f.pin !== pin) return out_({ ok: false, error: 'Esa no es tu clave.', clave: true });

    if (b.accion === 'mio') {
      if (!f) return out_({ ok: true, nuevo: true });
      return out_({ ok: true, juega: f.juega, deseos: f.d, gustos: f.g, tallas: f.t });
    }

    if (b.accion === 'guardar') {
      const juega = b.juega === 'si' ? 'si' : 'no';
      const sorteoFijo = JSON.parse(props_().getProperty('SORTEO') || '{}');
      if (props_().getProperty('YA_ABIERTO') === 'si' && sorteoFijo[n] && juega !== 'si') return out_({ ok: false, error: 'El sorteo ya se hizo y estás adentro: ya no te puedes salir. Habla con Sergio.' });
      const d = (b.deseos || []).slice(0, 3).map(x => String(x || '').slice(0, 80));
      while (d.length < 3) d.push('');
      const fila = [n, juega, "'" + pin, d[0], d[1], d[2],
        String(b.gustos || '').slice(0, 300), String(b.tallas || '').slice(0, 80), new Date()];
      if (f) sh.getRange(f.row, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
      return out_({ ok: true });
    }

    if (b.accion === 'amigo') {
      if (props_().getProperty('REVELADO') !== 'si') return out_({ ok: false, cerrado: true });
      if (!f || !f.d.some(x => String(x || '').trim() !== '')) return out_({ ok: false, faltaCarta: true });
      const s = JSON.parse(props_().getProperty('SORTEO') || '{}'), r = s[n];
      if (!r) return out_({ ok: false, error: 'No estás en el sorteo.' });
      const fr = m[r] || { d: [], g: '', t: '' };
      return out_({ ok: true, amigo: r, deseos: fr.d.filter(String), gustos: fr.g, tallas: fr.t, yaRaspo: props_().getProperty('RASPO_' + n) === 'si' });
    }

    if (b.accion === 'raspe') {
      if (props_().getProperty('REVELADO') !== 'si') return out_({ ok: false, cerrado: true });
      const s2 = JSON.parse(props_().getProperty('SORTEO') || '{}');
      if (!s2[n]) return out_({ ok: false, error: 'No estás en el sorteo.' });
      props_().setProperty('RASPO_' + n, 'si');
      return out_({ ok: true });
    }

    return out_({ ok: false, error: 'Acción desconocida.' });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Para el organizador ---------- */

function configurar() {
  const sh = hoja_();
  Logger.log('Listo. La hoja está aquí: ' + sh.getParent().getUrl());
}

function hacerSorteo() {
  if (props_().getProperty('YA_ABIERTO') === 'si') throw new Error('El raspado ya se abrió: el sorteo quedó fijo para siempre y no se puede repetir.');
  const m = filas_(hoja_());
  const ids = Object.keys(m).filter(n => m[n].juega === 'si');
  if (ids.length < 3) throw new Error('Se necesitan al menos 3 personas que jueguen.');
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const s = {};
  ids.forEach((n, i) => s[n] = ids[(i + 1) % ids.length]);
  props_().setProperties({ SORTEO: JSON.stringify(s), REVELADO: 'no' });
  Logger.log('Sorteo hecho entre ' + ids.length + ' personas. Nadie lo ve hasta que ejecutes abrirRaspado().');
}

function abrirRaspado() {
  if (!props_().getProperty('SORTEO')) throw new Error('Primero ejecuta hacerSorteo().');
  props_().setProperties({ REVELADO: 'si', YA_ABIERTO: 'si' });
  Logger.log('Raspado abierto: cada uno ya puede ver a quién le regala.');
}

function cerrarRaspado() {
  props_().setProperty('REVELADO', 'no');
  Logger.log('Raspado cerrado.');
}

/* ---------- Cartas que llegaron por WhatsApp ---------- */
// [nombre, 'si' o 'no', [deseo1, deseo2, deseo3], gustos, tallas]
const PRECARGA = [
  // se llena solo en la copia privada de Google Apps Script
];

function precargar() {
  const sh = hoja_(), m = filas_(sh);
  PRECARGA.forEach(([n, j, d, g, t]) => {
    const f = m[n];
    const fila = [n, j, f && f.pin ? "'" + f.pin : '', d[0] || '', d[1] || '', d[2] || '', g || '', t || '', new Date()];
    if (f) sh.getRange(f.row, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
  });
  Logger.log('Cartas cargadas: ' + PRECARGA.length);
}
