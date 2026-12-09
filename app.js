import { WARMUP } from './warmup.js';
import { DIAS, clean, weekOf, cycleWeek, phaseOf, sessionsFor, recommend, bestE1rm, keyOf } from './logic.js';

const LS = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

const state = {
  cfg: LS.get('cfg', { url: '', token: '', start: '' }),
  plan: LS.get('plan', []),
  history: LS.get('history', []),
  pending: LS.get('pending', []),
  day: null,
  user: sessionStorage.getItem('user'),
  users: [{ n: 'Pepe', rehab: true, foto: 'img/pepe.jpg' }, { n: 'Pastelito', rehab: false, foto: 'img/pastelito.jpg' }],
};

// Las filas viejas sin usuario son de Pepe.
const userHist = () => state.history.filter(h => (h.Usuario || 'Pepe') === state.user);
const userInfo = () => state.users.find(u => u.n === state.user) || { n: state.user, rehab: false };

const $ = s => document.querySelector(s);
const todayIso = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const fmt = n => (n == null || n === '' ? '' : String(Math.round(n * 100) / 100).replace('.', ','));
const fmtRir = r => (r == null ? '—' : fmt(r));

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
}

function setSync(txt, cls) {
  const s = $('#sync');
  s.textContent = txt;
  s.className = 'sync ' + (cls || '');
}

/* ---------- API ---------- */
async function apiGet() {
  const u = `${state.cfg.url}?action=bootstrap&token=${encodeURIComponent(state.cfg.token)}`;
  const r = await fetch(u);
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Error de API');
  return j;
}

async function apiPost(body) {
  // Sin headers: evita el preflight CORS de Apps Script.
  const r = await fetch(state.cfg.url, { method: 'POST', body: JSON.stringify({ ...body, token: state.cfg.token }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Error de API');
  return j;
}

async function load() {
  if (!state.cfg.url) { setSync('sin conectar', 'warn'); return; }
  setSync('sincronizando…');
  try {
    await flushPending();
    const j = await apiGet();
    state.plan = j.plan;
    state.history = j.history;
    if (j.config.fechaInicio) state.cfg.start = clean(j.config.fechaInicio);
    LS.set('plan', state.plan);
    LS.set('history', state.history);
    LS.set('cfg', state.cfg);
    setSync(state.pending.length ? `${state.pending.length} pendiente(s)` : 'ok', state.pending.length ? 'warn' : 'ok');
  } catch (e) {
    setSync('sin conexión', 'warn');
  }
  render();
}

async function flushPending() {
  while (state.pending.length) {
    await apiPost({ action: 'log', entries: state.pending[0] });
    state.pending.shift();
    LS.set('pending', state.pending);
  }
}

/* ---------- Render ---------- */
function currentWeek() {
  return state.cfg.start ? weekOf(state.cfg.start, todayIso()) : 1;
}

function render() {
  renderProfile();
  if (!state.user) return;
  const w = currentWeek();
  const ph = phaseOf(w);
  $('#weekInfo').textContent = `Semana ${cycleWeek(w)} · ${ph.nombre}`;
  renderTabs();
  renderWarmup();
  renderExercises();
  renderHistory();
}

function renderTabs() {
  if (!state.day) {
    const d = new Date().getDay(); // 0 dom
    state.day = DIAS[d >= 1 && d <= 5 ? d - 1 : 0];
  }
  $('#dayTabs').innerHTML = DIAS.map(d =>
    `<button class="${d === state.day ? 'active' : ''}" data-day="${d}">${d.slice(0, 3)}</button>`).join('');
}

function draftKey() { return `draft|${state.user}|${todayIso()}|${state.day}`; }

function renderExercises() {
  const w = currentWeek();
  const items = state.plan.filter(p => p.Dia === state.day).sort((a, b) => a.Orden - b.Orden);
  const banner = $('#phaseBanner');
  const ph = phaseOf(w).id;
  const bannerTxt = {
    descarga: 'Descarga: menos rondas, mismo peso, lejos del fallo. Recuperar también es entrenar.',
    fuerza: 'Bloque 2: en los básicos, serie top pesada (6–8) y después series descendentes con más reps.',
    intensificacion: 'Bloque 3: aislamiento al fallo, con drop set en la última ronda.',
  }[ph];
  banner.textContent = bannerTxt || '';
  banner.classList.toggle('hidden', !bannerTxt);

  if (!items.length) {
    $('#exercises').innerHTML = `<p class="muted pad">${state.cfg.url ? 'No hay ejercicios para este día.' : 'Configurá la conexión en Ajustes.'}</p>`;
    return;
  }
  const draft = LS.get(draftKey(), {});

  // Agrupa en biseries / triseries según la columna Grupo (sin Grupo: cada ejercicio solo).
  const groups = [];
  items.forEach(it => {
    const g = String(it.Grupo || `_${it.Orden}`);
    let grp = groups.find(x => x.g === g);
    if (!grp) groups.push((grp = { g, items: [] }));
    grp.items.push(it);
  });

  const nombreGrupo = n => (n === 1 ? 'Ejercicio' : n === 2 ? 'Biserie' : n === 3 ? 'Triserie' : 'Circuito');
  const short = s => s.replace(/\s*\(.*?\)/, '');

  $('#exercises').innerHTML = groups.map((grp, gi) => {
    const recs = grp.items.map(it => {
      const rec = recommend(it, sessionsFor(userHist(), it.Dia, it.Ejercicio), w);
      return { it, rec, k: keyOf(it.Dia, it.Ejercicio) };
    });
    const rondas = Math.max(...recs.map(r => r.rec.sets.length));
    const desc = Number(grp.items[0].Descanso_s) || 90;
    const letra = /^_/.test(grp.g) ? gi + 1 : grp.g;

    const info = recs.map(({ it, rec }, i) => {
      const ult = rec.ultima
        ? `Última: ${rec.ultima.sets.map(s => `${fmt(s.peso)}×${s.reps}`).join(' · ')}`
        : 'Sin registros todavía';
      return `<div class="ex estado-${rec.estado}">
        <div class="chead"><h3>${letra}${i + 1}. ${it.Ejercicio}</h3>${rec.tecnica ? `<span class="pill">${rec.tecnica}</span>` : ''}</div>
        <div class="obj">${rec.min}–${rec.max} reps · RIR ${fmtRir(rec.rir)}</div>
        <div class="msg">${rec.mensaje}</div>
        <div class="last muted">${ult}</div>
      </div>`;
    }).join('');

    let rondasHtml = '';
    for (let j = 0; j < rondas; j++) {
      const filas = recs.map(({ it, rec, k }, i) => {
        const s = rec.sets[j];
        if (!s) return '';
        const d = (draft[k] || [])[j] || {};
        const tag = { top: ' · top', backoff: ' · desc.', drop: ' · drop' }[s.tipo] || '';
        return `<div class="set ${s.tipo}" data-k="${encodeURIComponent(k)}" data-j="${j}" data-tipo="${s.tipo}">
          <span class="slabel">${letra}${i + 1}<small>${short(it.Ejercicio).slice(0, 14)}${tag}</small></span>
          <input inputmode="decimal" class="in peso" placeholder="${s.peso == null ? 'kg' : fmt(s.peso)}" value="${d.peso ?? ''}" />
          <input inputmode="numeric" class="in reps" placeholder="${s.reps}" value="${d.reps ?? ''}" />
          <input inputmode="decimal" class="in rir" placeholder="RIR ${fmtRir(s.rir)}" value="${d.rir ?? ''}" />
        </div>`;
      }).join('');
      rondasHtml += `<div class="ronda"><div class="rtit">Ronda ${j + 1}</div>${filas}</div>`;
    }

    return `<article class="card">
      <div class="gtit">${nombreGrupo(grp.items.length)} ${letra} · ${rondas} rondas · descanso ${desc} s entre rondas</div>
      ${info}
      <div class="sethead"><span></span><span>kg</span><span>reps</span><span>RIR</span></div>
      ${rondasHtml}
    </article>`;
  }).join('');
}

function collectDraft() {
  const draft = {};
  document.querySelectorAll('.set').forEach(el => {
    const k = decodeURIComponent(el.dataset.k);
    const j = Number(el.dataset.j);
    const v = c => el.querySelector(c).value.trim().replace(',', '.');
    (draft[k] ||= [])[j] = { peso: v('.peso'), reps: v('.reps'), rir: v('.rir'), tipo: el.dataset.tipo,
      ph: el.querySelector('.peso').placeholder.replace(',', '.') };
  });
  return draft;
}

async function saveSession() {
  const draft = collectDraft();
  const w = cycleWeek(currentWeek());
  const fecha = todayIso();
  const base = Date.now();
  const entries = [];
  Object.entries(draft).forEach(([k, sets], idx) => {
    const [dia, ejercicio] = k.split('|');
    const sesionId = `${base}${String(idx).padStart(2, '0')}`;
    let n = 0;
    sets.forEach(s => {
      if (!s || !s.reps) return;
      const peso = s.peso !== '' ? Number(s.peso) : Number(s.ph) || 0;
      entries.push({ fecha, semana: w, dia, ejercicio, serie: ++n, tipo: s.tipo, peso, reps: Number(s.reps),
        rir: s.rir === '' ? '' : Number(s.rir), sesionId, usuario: state.user });
    });
  });
  if (!entries.length) { toast('Cargá al menos las reps de una serie.'); return; }

  // Se agrega al historial local de inmediato.
  state.history.push(...entries.map(e => ({ Fecha: e.fecha, Semana: e.semana, Dia: e.dia, Ejercicio: e.ejercicio,
    Serie: e.serie, Tipo_serie: e.tipo, Peso_kg: e.peso, Reps: e.reps, RIR: e.rir, SesionId: e.sesionId, Usuario: e.usuario })));
  LS.set('history', state.history);
  localStorage.removeItem(draftKey());

  try {
    if (!state.cfg.url) throw new Error('sin url');
    await apiPost({ action: 'log', entries });
    setSync('ok', 'ok');
    toast(`Sesión guardada (${entries.length} series).`);
  } catch {
    state.pending.push(entries);
    LS.set('pending', state.pending);
    setSync(`${state.pending.length} pendiente(s)`, 'warn');
    toast('Sin conexión: quedó guardada y se sube cuando vuelva la señal.');
  }
  render();
}

/* ---------- Perfiles ---------- */
function renderProfile() {
  $('#profile').classList.toggle('hidden', !!state.user);
  const u = userInfo();
  $('#userBtn').innerHTML = state.user ? `${u.foto ? `<img src="${u.foto}" alt="">` : ''}<span>${state.user}</span>` : '';
  $('#profileBtns').innerHTML = state.users.map(x =>
    `<button class="pcard" data-user="${x.n}"><img src="${x.foto}" alt="${x.n}"><span>${x.n}</span></button>`).join('');
}

/* ---------- Entrada en calor ---------- */
function wuKey() { return `wu|${state.user}|${todayIso()}|${state.day}`; }

function renderWarmup() {
  const rehab = userInfo().rehab;
  const done = LS.get(wuKey(), {});
  const bloques = (WARMUP[state.day] || [])
    .map(b => ({ ...b, items: b.items.filter(i => rehab || !i.rehab) }))
    .filter(b => b.items.length);
  const total = bloques.reduce((a, b) => a + b.items.length, 0);
  const hechos = Object.values(done).filter(Boolean).length;
  const abierto = LS.get('wuOpen', true);
  $('#warmup').innerHTML = `<details class="card wu" ${abierto ? 'open' : ''}>
    <summary><span class="gtit">Entrada en calor · 12–18 min</span><span class="muted wucount">${hechos}/${total}</span></summary>
    ${bloques.map(b => `<div class="wub"><div class="rtit">${b.t}</div>
      ${b.items.map(i => {
        const id = `${b.t}|${i.n}`;
        return `<label class="wui"><input type="checkbox" data-wu="${encodeURIComponent(id)}" ${done[id] ? 'checked' : ''}/>
          <span>${i.n}${i.rehab ? ' <small class="rehab">rehab</small>' : ''}</span><b>${i.d}</b></label>`;
      }).join('')}</div>`).join('')}
  </details>`;
}

/* ---------- Historial ---------- */
function renderHistory() {
  const sel = $('#histSelect');
  const prev = sel.value;
  const opts = state.plan
    .slice()
    .sort((a, b) => DIAS.indexOf(a.Dia) - DIAS.indexOf(b.Dia) || a.Orden - b.Orden)
    .map(p => `<option value="${encodeURIComponent(keyOf(p.Dia, p.Ejercicio))}">${p.Dia.slice(0, 3)} · ${p.Ejercicio}</option>`);
  sel.innerHTML = opts.join('');
  if (prev) sel.value = prev;
  drawHistory();
}

function drawHistory() {
  const v = $('#histSelect').value;
  if (!v) { $('#histChart').innerHTML = ''; $('#histList').innerHTML = '<p class="muted pad">Sin datos.</p>'; return; }
  const [dia, ej] = decodeURIComponent(v).split('|');
  const ses = sessionsFor(userHist(), dia, ej);
  if (!ses.length) { $('#histChart').innerHTML = ''; $('#histList').innerHTML = '<p class="muted pad">Todavía no registraste este ejercicio.</p>'; return; }

  const pts = ses.slice().reverse().map(s => ({ x: s.fecha, y: bestE1rm(s) }));
  $('#histChart').innerHTML = chart(pts);
  $('#histList').innerHTML = ses.map(s => `
    <div class="hrow">
      <div><b>${s.fecha.split('-').reverse().join('/')}</b> <span class="muted">sem ${s.semana}</span></div>
      <div>${s.sets.map(x => `${fmt(x.peso)}×${x.reps}${x.rir != null ? ` @${fmt(x.rir)}` : ''}${x.tipo !== 'normal' ? ` <small>(${x.tipo})</small>` : ''}`).join(' · ')}</div>
      <button class="link danger" data-del="${s.id}">Borrar</button>
    </div>`).join('');
}

function chart(pts) {
  if (pts.length < 2) return `<p class="muted pad">El gráfico aparece con 2 sesiones o más. 1RM estimado: ${fmt(Math.round(pts[0]?.y || 0))} kg</p>`;
  const W = 340, H = 140, P = 28;
  const ys = pts.map(p => p.y);
  const min = Math.min(...ys) * 0.95, max = Math.max(...ys) * 1.05;
  const X = i => P + (i * (W - P - 10)) / (pts.length - 1);
  const Y = y => H - 20 - ((y - min) / (max - min || 1)) * (H - 40);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="1RM estimado por sesión">
    <text x="${P}" y="12" class="ct">1RM estimado (kg)</text>
    <text x="2" y="${Y(max / 1.05) + 4}" class="ca">${Math.round(max / 1.05)}</text>
    <text x="2" y="${Y(min / 0.95) + 4}" class="ca">${Math.round(min / 0.95)}</text>
    <path d="${d}" class="cl"/>
    ${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.y)}" r="3" class="cp"><title>${p.x}: ${Math.round(p.y)} kg</title></circle>`).join('')}
  </svg>`;
}

/* ---------- Eventos ---------- */
document.querySelector('.bottom').addEventListener('click', e => {
  const b = e.target.closest('button[data-view]');
  if (!b) return;
  document.querySelectorAll('.bottom button').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + b.dataset.view));
  if (b.dataset.view === 'ajustes') {
    $('#cfgUrl').value = state.cfg.url;
    $('#cfgToken').value = state.cfg.token;
    $('#cfgStart').value = state.cfg.start;
  }
  window.scrollTo(0, 0);
});

$('#dayTabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-day]');
  if (!b) return;
  LS.set(draftKey(), collectDraft());
  state.day = b.dataset.day;
  render();
});

$('#exercises').addEventListener('input', () => LS.set(draftKey(), collectDraft()));
$('#saveBtn').addEventListener('click', saveSession);
$('#histSelect').addEventListener('change', drawHistory);

$('#histList').addEventListener('click', async e => {
  const id = e.target.dataset.del;
  if (!id || !confirm('¿Borrar esta sesión del historial?')) return;
  state.history = state.history.filter(h => String(h.SesionId) !== id);
  LS.set('history', state.history);
  drawHistory();
  try { await apiPost({ action: 'deleteSession', sesionId: id }); toast('Sesión borrada.'); }
  catch { toast('No se pudo borrar en la planilla. Probá con conexión.'); }
});

$('#cfgSave').addEventListener('click', async () => {
  const startChanged = $('#cfgStart').value && $('#cfgStart').value !== state.cfg.start;
  state.cfg = { url: $('#cfgUrl').value.trim(), token: $('#cfgToken').value.trim(), start: $('#cfgStart').value };
  LS.set('cfg', state.cfg);
  $('#cfgMsg').textContent = 'Conectando…';
  try {
    if (startChanged) await apiPost({ action: 'config', key: 'fechaInicio', value: state.cfg.start });
    await load();
    $('#cfgMsg').textContent = `Conectado. ${state.plan.length} ejercicios en el plan.`;
  } catch (e) {
    $('#cfgMsg').textContent = 'No se pudo conectar: revisá la URL y el token.';
  }
});

$('#warmup').addEventListener('change', e => {
  const id = e.target.dataset.wu;
  if (!id) return;
  const done = LS.get(wuKey(), {});
  done[decodeURIComponent(id)] = e.target.checked;
  LS.set(wuKey(), done);
  renderWarmup();
});
$('#warmup').addEventListener('toggle', e => LS.set('wuOpen', e.target.open), true);

$('#profileBtns').addEventListener('click', e => {
  const u = e.target.closest('[data-user]')?.dataset.user;
  if (!u) return;
  state.user = u;
  sessionStorage.setItem('user', u);
  render();
});
$('#userBtn').addEventListener('click', () => {
  if (LS.get(draftKey(), null)) LS.set(draftKey(), collectDraft());
  state.user = null;
  sessionStorage.removeItem('user');
  render();
});

window.addEventListener('online', load);
render();
load();
