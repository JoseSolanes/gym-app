/**
 * API de la app de gimnasio (Google Apps Script).
 * 1) Cambiá TOKEN por una clave tuya.
 * 2) Ejecutá setup() una vez (crea las hojas y carga el plan).
 * 3) Implementar > Nueva implementación > Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario.
 */
const TOKEN = 'cambia-este-token';

const SH_PLAN = 'Plan';
const SH_HIST = 'Historial';
const SH_CFG = 'Config';

const PLAN_HEADERS = ['Dia', 'Orden', 'Ejercicio', 'Series', 'RepsMin', 'RepsMax', 'RIR', 'Incremento_kg', 'Tipo', 'Prioridad'];
const HIST_HEADERS = ['Fecha', 'Semana', 'Dia', 'Ejercicio', 'Serie', 'Tipo_serie', 'Peso_kg', 'Reps', 'RIR', 'Nota', 'SesionId'];

// Dia, Orden, Ejercicio, Series, RepsMin, RepsMax, RIR, Incremento, Tipo, Prioridad
const PLAN_INICIAL = [
  ['Lunes', 1, 'Prensa 45°', 3, 8, 12, 2, 10, 'compuesto', 'si'],
  ['Lunes', 2, 'Press de pecho en máquina', 3, 8, 12, 2, 2.5, 'compuesto', 'no'],
  ['Lunes', 3, 'Jalón al pecho agarre neutro', 3, 10, 12, 2, 2.5, 'compuesto', 'si'],
  ['Lunes', 4, 'Peso muerto rumano con mancuernas', 3, 8, 10, 2, 2, 'compuesto', 'no'],
  ['Lunes', 5, 'Elevación lateral en polea', 3, 12, 15, 1.5, 1, 'aislamiento', 'si'],
  ['Lunes', 6, 'Curl femoral sentado', 2, 10, 12, 2, 2.5, 'aislamiento', 'no'],
  ['Lunes', 7, 'Pallof press', 2, 10, 10, '', 0, 'core', 'no'],
  ['Martes', 1, 'Dominadas', 4, 6, 10, 1.5, 2.5, 'compuesto', 'si'],
  ['Martes', 2, 'Remo con pecho apoyado', 3, 8, 10, 1.5, 2.5, 'compuesto', 'si'],
  ['Martes', 3, 'Press inclinado mancuernas 30°', 3, 8, 10, 2, 2, 'compuesto', 'no'],
  ['Martes', 4, 'Elevación lateral con mancuernas', 4, 12, 20, 1, 1, 'aislamiento', 'si'],
  ['Martes', 5, 'Pájaros en máquina', 3, 15, 20, 1, 2.5, 'aislamiento', 'no'],
  ['Martes', 6, 'Pulldown brazos rectos', 2, 12, 15, 1.5, 2.5, 'aislamiento', 'no'],
  ['Martes', 7, 'Curl inclinado con mancuernas', 3, 10, 12, 1, 1, 'aislamiento', 'no'],
  ['Martes', 8, 'Tríceps en polea con cuerda', 3, 10, 12, 1, 2.5, 'aislamiento', 'no'],
  ['Miércoles', 1, 'Hip thrust con barra', 3, 8, 12, 2, 5, 'compuesto', 'no'],
  ['Miércoles', 2, 'Remo sentado en polea', 3, 10, 12, 2, 2.5, 'compuesto', 'si'],
  ['Miércoles', 3, 'Press inclinado mancuernas 30°', 3, 8, 12, 2, 2, 'compuesto', 'no'],
  ['Miércoles', 4, 'Hack squat o goblet a cajón', 3, 8, 12, 2.5, 5, 'compuesto', 'si'],
  ['Miércoles', 5, 'Face pull', 3, 12, 15, 1.5, 2.5, 'aislamiento', 'no'],
  ['Miércoles', 6, 'Extensión de cuádriceps', 2, 12, 15, 1, 2.5, 'aislamiento', 'no'],
  ['Miércoles', 7, 'Curl + tríceps en polea (superserie)', 2, 12, 15, 1, 2.5, 'aislamiento', 'no'],
  ['Jueves', 1, 'Peso muerto rumano con barra', 4, 6, 8, 2, 5, 'compuesto', 'no'],
  ['Jueves', 2, 'Hack squat o prensa', 3, 8, 10, 2, 5, 'compuesto', 'si'],
  ['Jueves', 3, 'Curl femoral sentado', 3, 8, 12, 1.5, 2.5, 'aislamiento', 'no'],
  ['Jueves', 4, 'Hip thrust unilateral o abducción', 3, 10, 12, 1.5, 2.5, 'aislamiento', 'no'],
  ['Jueves', 5, 'Extensión de cuádriceps', 3, 12, 15, 0.5, 2.5, 'aislamiento', 'si'],
  ['Jueves', 6, 'Pantorrilla sentado', 3, 12, 20, 1, 2.5, 'aislamiento', 'no'],
  ['Jueves', 7, 'Curl martillo + press francés', 2, 10, 12, 1, 1, 'aislamiento', 'no'],
  ['Viernes', 1, 'Step-up a banco (por pierna)', 3, 8, 10, 2, 2, 'compuesto', 'si'],
  ['Viernes', 2, 'Press militar mancuernas agarre neutro', 3, 8, 12, 2, 2, 'compuesto', 'no'],
  ['Viernes', 3, 'Dominadas o jalón', 3, 8, 10, 2, 2.5, 'compuesto', 'si'],
  ['Viernes', 4, 'Hiperextensión 45°', 3, 10, 12, 2, 2.5, 'aislamiento', 'no'],
  ['Viernes', 5, 'Remo con mancuerna a una mano', 3, 10, 12, 1.5, 2, 'compuesto', 'si'],
  ['Viernes', 6, 'Elevación lateral máquina o polea', 3, 12, 15, 1, 1, 'aislamiento', 'si'],
  ['Viernes', 7, 'Curl femoral tumbado', 2, 10, 12, 2, 2.5, 'aislamiento', 'no'],
  ['Viernes', 8, 'Pantorrilla de pie', 3, 10, 15, 1, 2.5, 'aislamiento', 'no'],
];

function setup() {
  const ss = SpreadsheetApp.getActive();
  const plan = getOrCreate_(ss, SH_PLAN, PLAN_HEADERS);
  if (plan.getLastRow() < 2) {
    plan.getRange(2, 1, PLAN_INICIAL.length, PLAN_HEADERS.length).setValues(PLAN_INICIAL);
  }
  const hist = getOrCreate_(ss, SH_HIST, HIST_HEADERS);
  hist.getRange('A:A').setNumberFormat('@'); // fechas como texto AAAA-MM-DD
  const cfg = getOrCreate_(ss, SH_CFG, ['Clave', 'Valor']);
  if (cfg.getLastRow() < 2) {
    cfg.appendRow(['fechaInicio', "'" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd')]);
  }
}

function getOrCreate_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sh;
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== TOKEN) return json_({ ok: false, error: 'Token inválido' });
  if (p.action === 'bootstrap') {
    return json_({ ok: true, plan: readTable_(SH_PLAN), history: readTable_(SH_HIST), config: readConfig_() });
  }
  return json_({ ok: false, error: 'Acción desconocida' });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'JSON inválido' }); }
  if (body.token !== TOKEN) return json_({ ok: false, error: 'Token inválido' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActive();
    if (body.action === 'log') {
      const rows = (body.entries || []).map(r => [
        "'" + r.fecha, r.semana, r.dia, r.ejercicio, r.serie, r.tipo || 'normal',
        Number(r.peso) || 0, Number(r.reps) || 0, r.rir === '' || r.rir == null ? '' : Number(r.rir),
        r.nota || '', r.sesionId,
      ]);
      // Evita duplicados si la app reintenta un envío pendiente.
      const hist = ss.getSheetByName(SH_HIST);
      const ids = hist.getLastRow() > 1 ? hist.getRange(2, 11, hist.getLastRow() - 1, 1).getValues().flat().map(String) : [];
      const nuevos = rows.filter(r => ids.indexOf(String(r[10])) === -1);
      if (nuevos.length) hist.getRange(hist.getLastRow() + 1, 1, nuevos.length, HIST_HEADERS.length).setValues(nuevos);
      return json_({ ok: true, added: nuevos.length });
    }
    if (body.action === 'config') {
      const cfg = ss.getSheetByName(SH_CFG);
      const data = cfg.getDataRange().getValues();
      const i = data.findIndex(r => r[0] === body.key);
      if (i > 0) cfg.getRange(i + 1, 2).setValue("'" + body.value);
      else cfg.appendRow([body.key, "'" + body.value]);
      return json_({ ok: true });
    }
    if (body.action === 'deleteSession') {
      const hist = ss.getSheetByName(SH_HIST);
      const data = hist.getDataRange().getValues();
      for (let i = data.length - 1; i >= 1; i--) {
        if (String(data[i][10]) === String(body.sesionId)) hist.deleteRow(i + 1);
      }
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'Acción desconocida' });
  } finally {
    lock.releaseLock();
  }
}

function readTable_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getDataRange().getValues();
  const headers = values.shift();
  return values.map(row => {
    const o = {};
    headers.forEach((h, i) => {
      let v = row[i];
      if (v instanceof Date) v = Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      o[h] = v;
    });
    return o;
  });
}

function readConfig_() {
  const o = {};
  readTable_(SH_CFG).forEach(r => { o[r.Clave] = String(r.Valor); });
  return o;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
