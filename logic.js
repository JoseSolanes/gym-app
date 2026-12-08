// Motor de progresión. Sin dependencias: se usa en el navegador y en los tests.

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

export function clean(v) {
  return typeof v === 'string' ? v.replace(/^'/, '') : v;
}

export function weekOf(startIso, todayIso) {
  const a = Date.parse(clean(startIso) + 'T00:00:00');
  const b = Date.parse(todayIso + 'T00:00:00');
  if (isNaN(a) || isNaN(b)) return 1;
  return Math.max(1, Math.floor((b - a) / (7 * 864e5)) + 1);
}

// Semana del ciclo de 12 (la 13 vuelve a ser la 1 de un nuevo ciclo).
export function cycleWeek(week) {
  return ((week - 1) % 12) + 1;
}

export function phaseOf(week) {
  const w = cycleWeek(week);
  if (w === 1) return { id: 'calibracion', nombre: 'Calibración' };
  if (w <= 4) return { id: 'acumulacion', nombre: 'Bloque 1 · Acumulación' };
  if (w === 5 || w === 10) return { id: 'descarga', nombre: 'Descarga' };
  if (w <= 9) return { id: 'fuerza', nombre: 'Bloque 2 · Hipertrofia y fuerza' };
  return { id: 'intensificacion', nombre: 'Bloque 3 · Intensificación' };
}

export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + r / 30) : 0);
const weightFor = (e, reps) => e / (1 + reps / 30);

function roundTo(x, inc) {
  const step = inc > 0 ? Math.min(inc, 2.5) : 0.5;
  return Math.max(0, Math.round(x / step) * step);
}

export const keyOf = (dia, ej) => `${dia}|${ej}`;

// Agrupa el historial por ejercicio y sesión, de la más nueva a la más vieja.
export function sessionsFor(history, dia, ejercicio) {
  const map = new Map();
  history
    .filter(h => h.Dia === dia && h.Ejercicio === ejercicio)
    .forEach(h => {
      const id = String(h.SesionId);
      if (!map.has(id)) map.set(id, { id, fecha: clean(String(h.Fecha)), semana: Number(h.Semana), sets: [] });
      map.get(id).sets.push({
        serie: Number(h.Serie),
        tipo: h.Tipo_serie || 'normal',
        peso: Number(h.Peso_kg) || 0,
        reps: Number(h.Reps) || 0,
        rir: h.RIR === '' || h.RIR == null ? null : Number(h.RIR),
      });
    });
  return [...map.values()]
    .map(s => ({ ...s, sets: s.sets.sort((a, b) => a.serie - b.serie) }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : Number(b.id) - Number(a.id)));
}

// Series que cuentan para decidir la progresión: la serie top si la hubo, si no las normales.
function evalSets(session) {
  const top = session.sets.filter(s => s.tipo === 'top');
  if (top.length) return top;
  return session.sets.filter(s => s.tipo === 'normal');
}

export const bestE1rm = s => Math.max(0, ...s.sets.map(x => e1rm(x.peso, x.reps)));

function targets(item, week) {
  const ph = phaseOf(week).id;
  const w = cycleWeek(week);
  const comp = item.Tipo === 'compuesto';
  const baseRir = item.RIR === '' || item.RIR == null ? null : Number(item.RIR);
  let series = Number(item.Series);
  let min = Number(item.RepsMin);
  let max = Number(item.RepsMax);
  let rir = baseRir;

  if (ph === 'calibracion') { series = Math.max(1, series - 1); rir = baseRir == null ? null : baseRir + 1.5; }
  if (ph === 'acumulacion') {
    if (w === 2 && rir != null) rir += 0.5;
    if (w === 4) { if (item.Prioridad === 'si') series += 1; if (rir != null) rir = Math.max(0, rir - 0.5); }
  }
  if (ph === 'descarga') { series = Math.ceil(series / 2); rir = baseRir == null ? null : 4; }
  if (ph === 'fuerza') {
    if (comp) { min = 6; max = 8; }
    if (w >= 8 && rir != null) rir = Math.max(0, rir - 0.5);
    if (w === 9 && item.Prioridad === 'si') series += 1;
  }
  if (ph === 'intensificacion' && rir != null) rir = comp ? Math.max(1, rir - 0.5) : 0;
  return { series, min, max, rir, ph, comp };
}

/**
 * Devuelve la recomendación para hoy: series con peso y reps, técnica y mensaje.
 */
export function recommend(item, sessions, week) {
  const t = targets(item, week);
  const inc = Number(item.Incremento_kg) || 0;
  const real = sessions.filter(s => phaseOf(s.semana).id !== 'descarga');
  const last = real[0];
  const lastAny = sessions[0];
  const out = { ...t, sets: [], mensaje: '', tecnica: null, estado: 'mantener', ultima: lastAny || null };

  const plain = (peso, n = t.series) =>
    Array.from({ length: n }, () => ({ tipo: 'normal', peso, reps: `${t.min}–${t.max}`, rir: t.rir }));

  if (item.Tipo === 'core' || inc === 0) {
    out.sets = plain(last ? Math.max(...evalSets(last).map(s => s.peso), 0) : null);
    out.mensaje = 'Control y calidad. Sumá dificultad cuando sea fácil.';
    return out;
  }

  if (!last) {
    out.sets = plain(null);
    out.estado = 'calibrar';
    out.mensaje = `Sin historial: elegí un peso con el que hagas ${t.max} reps con RIR 3–4 y anotalo.`;
    return out;
  }

  const ev = evalSets(last);
  const lastW = Math.max(...ev.map(s => s.peso));
  const lastAvgReps = ev.reduce((a, s) => a + s.reps, 0) / ev.length;
  let peso = lastW;

  if (t.ph === 'descarga') {
    out.sets = plain(roundTo(lastW, inc));
    out.estado = 'descarga';
    out.mensaje = 'Semana de descarga: mismo peso, la mitad de las series y lejos del fallo.';
    return out;
  }

  // Si cambió el rango de reps (p. ej. 8–12 → 6–8), convertimos con el 1RM estimado.
  const rangoCambio = lastAvgReps > t.max + 1 || lastAvgReps < t.min - 2;
  if (rangoCambio) {
    const e = Math.max(...ev.map(s => e1rm(s.peso, s.reps)));
    peso = roundTo(weightFor(e, t.max + (t.rir ?? 2)), inc);
    out.estado = 'ajuste';
    out.mensaje = `Cambió el rango a ${t.min}–${t.max}: peso estimado a partir de tu última sesión.`;
  } else {
    const rirOk = s => s.rir == null || t.rir == null || s.rir >= t.rir - 0.5;
    const todasArriba = ev.every(s => s.reps >= t.max && rirOk(s));
    const falla = ev.some(s => s.reps < t.min);
    const prev = real[1];
    const fallaPrev = prev ? evalSets(prev).some(s => s.reps < t.min) : false;

    if (todasArriba) {
      peso = roundTo(lastW + inc, inc);
      out.estado = 'subir';
      out.mensaje = `Completaste ${t.max} reps en todas las series: subí a ${peso} kg y volvé a ${t.min}–${t.min + 2} reps.`;
    } else if (falla && fallaPrev) {
      peso = roundTo(lastW * 0.9, inc);
      out.estado = 'bajar';
      out.mensaje = 'Dos sesiones sin llegar al mínimo: bajá ~10% y reconstruí.';
    } else if (falla) {
      out.estado = 'mantener';
      out.mensaje = `Mismo peso. El objetivo es que todas las series lleguen a ${t.min} reps.`;
    } else {
      out.estado = 'mantener';
      out.mensaje = 'Mismo peso: intentá sumar 1 rep en cada serie.';
    }
  }

  // Estancamiento: 3 sesiones con el mismo peso sin mejorar el total de reps.
  const ult3 = real.slice(0, 3);
  const estancado =
    ult3.length === 3 &&
    ult3.every(s => Math.max(...evalSets(s).map(x => x.peso)) === lastW) &&
    evalSets(ult3[0]).reduce((a, s) => a + s.reps, 0) <= evalSets(ult3[2]).reduce((a, s) => a + s.reps, 0);

  const usarPiramide = t.comp && (t.ph === 'fuerza' || estancado);
  const usarDrop = !t.comp && (t.ph === 'intensificacion' || estancado);

  if (usarPiramide && t.series >= 2) {
    out.tecnica = 'Pirámide inversa';
    out.sets = [{ tipo: 'top', peso, reps: `${t.min}–${t.max}`, rir: t.rir }];
    for (let i = 1; i < t.series; i++) {
      const f = i === t.series - 1 && t.series > 2 ? 0.8 : 0.9;
      const extra = f === 0.8 ? 4 : 2;
      out.sets.push({ tipo: 'backoff', peso: roundTo(peso * f, inc), reps: `${t.min + extra}–${t.max + extra}`, rir: t.rir });
    }
    out.mensaje += ' Serie top pesada y después bajás el peso con más reps.';
    if (estancado && t.ph !== 'fuerza') out.mensaje = 'Estancado 3 sesiones: hoy pirámide inversa para romper la meseta. ' + out.mensaje;
  } else if (usarDrop) {
    out.tecnica = 'Drop set en la última';
    out.sets = plain(peso);
    out.sets.push({ tipo: 'drop', peso: roundTo(peso * 0.75, inc), reps: 'al fallo', rir: 0 });
    out.mensaje += ' En la última serie, sin descanso, bajá 25% y seguí hasta el fallo.';
    if (estancado && t.ph !== 'intensificacion') out.mensaje = 'Estancado 3 sesiones: hoy drop set. ' + out.mensaje;
  } else {
    out.sets = plain(peso);
  }
  return out;
}
