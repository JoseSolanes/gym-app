// Entrada en calor por día (12–18 min). rehab: true = solo para el perfil con rehabilitación (hombro / isquio).
const general = { n: 'Bici, remo o cinta suave', d: '3 min' };

export const WARMUP = {
  Lunes: [
    { t: 'General', items: [general] },
    { t: 'Movilidad', items: [
      { n: 'Cadera 90/90 (rotaciones en el piso)', d: '1 × 6 por lado' },
      { n: 'Gato-camello', d: '1 × 8' },
      { n: 'Rotación externa 90/90 con bastón (hombro izq.)', d: '2 × 30 s', rehab: true },
    ] },
    { t: 'Activación', items: [
      { n: 'Band pull-apart', d: '2 × 15' },
      { n: 'Rotación externa con banda, codo pegado', d: '2 × 15', rehab: true },
      { n: 'Puente de glúteo', d: '1 × 12' },
    ] },
    { t: 'Abdominales', items: [
      { n: 'Dead bug', d: '2 × 8 por lado' },
      { n: 'Plancha', d: '2 × 30 s' },
    ] },
  ],
  Martes: [
    { t: 'General', items: [{ n: 'Remo o bici', d: '3 min' }] },
    { t: 'Movilidad', items: [
      { n: 'Apertura torácica en el piso (libro abierto)', d: '1 × 8 por lado' },
      { n: 'Rotación externa 90/90 con bastón', d: '3 × 30–45 s', rehab: true },
    ] },
    { t: 'Bloque de hombro', items: [
      { n: 'Rotación externa con banda, codo pegado', d: '3 × 15', rehab: true },
      { n: 'Rotación externa 90/90 con banda (rango sin aprensión)', d: '2 × 12', rehab: true },
      { n: 'Y-T boca abajo en banco inclinado', d: '2 × 10' },
      { n: 'Wall slide con rodillo (serrato)', d: '2 × 10' },
      { n: 'Rotación interna con banda', d: '2 × 15', rehab: true },
    ] },
    { t: 'Abdominales', items: [
      { n: 'Rueda abdominal (o plancha con alcance)', d: '2 × 8' },
      { n: 'Plancha lateral', d: '2 × 25 s por lado' },
    ] },
  ],
  Miércoles: [
    { t: 'General', items: [general] },
    { t: 'Movilidad', items: [
      { n: 'Flexor de cadera en zancada', d: '1 × 30 s por lado' },
      { n: 'Rotación torácica en cuadrupedia', d: '1 × 8 por lado' },
      { n: 'Rotación externa 90/90 con bastón', d: '2 × 30 s', rehab: true },
    ] },
    { t: 'Activación', items: [
      { n: 'Band pull-apart', d: '2 × 15' },
      { n: 'Rotación externa con banda, codo pegado', d: '2 × 15', rehab: true },
      { n: 'Sentadilla goblet liviana a cajón', d: '1 × 10' },
    ] },
    { t: 'Abdominales', items: [
      { n: 'Elevación de piernas colgado (o en banco)', d: '2 × 10' },
      { n: 'Hollow hold', d: '2 × 20 s' },
    ] },
  ],
  Jueves: [
    { t: 'General', items: [{ n: 'Bici', d: '4 min' }] },
    { t: 'Movilidad', items: [
      { n: 'Cadera 90/90', d: '1 × 6 por lado' },
      { n: 'Bisagra de cadera con bastón', d: '1 × 10' },
    ] },
    { t: 'Bloque de isquio', items: [
      { n: 'Puente isométrico 1 pierna, talón en banco', d: '4 × 30–45 s por pierna', rehab: true },
      { n: 'Curl femoral isométrico en ángulos (30°-60°-90°), puntas adentro', d: '3 × 20–30 s por ángulo', rehab: true },
      { n: 'Glider (Askling)', d: '2 × 8 por lado', rehab: true },
      { n: 'Diver (Askling)', d: '2 × 6 por lado', rehab: true },
      { n: 'Goblet squat a cajón, bajando según dolor', d: '2 × 8', rehab: true },
      { n: 'Puente de glúteo', d: '2 × 12' },
    ] },
    { t: 'Abdominales', items: [
      { n: 'Plancha lateral', d: '2 × 25 s por lado' },
      { n: 'Dead bug', d: '2 × 8 por lado' },
    ] },
  ],
  Viernes: [
    { t: 'General', items: [general] },
    { t: 'Movilidad', items: [
      { n: 'Apertura torácica (libro abierto)', d: '1 × 8 por lado' },
      { n: 'Rotación externa 90/90 con bastón', d: '2 × 30 s', rehab: true },
    ] },
    { t: 'Activación', items: [
      { n: 'Band pull-apart', d: '2 × 15' },
      { n: 'Puente isométrico 1 pierna (isquio)', d: '3 × 30 s por pierna', rehab: true },
      { n: 'Step-up liviano', d: '1 × 8 por pierna' },
    ] },
    { t: 'Abdominales', items: [
      { n: 'Elevación de piernas colgado', d: '2 × 10' },
      { n: 'Plancha', d: '2 × 40 s' },
    ] },
  ],
};
