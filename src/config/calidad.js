// Ajustes según la potencia de la GPU. Se eligen solos o con ?gpu=0, 1 o 2 (ver core/gpu.js).
// Para probar, usa ?gpu=0: si va bien ahí, va bien en casi cualquier equipo.
export const TIERS = {
  0: {
    nombre: 'bajo',
    pixelRatioMax: 1,
    antialias: false,
    bloom: false,        // sin brillo (bloom) en la GPU más lenta (CLAUDE ME AYUDO)
    cactus: 14,
    postes: 24,
  },
  1: {
    nombre: 'medio',
    pixelRatioMax: 1.5,
    antialias: true,
    bloom: true,
    bloomFuerza: 0.45,
    cactus: 36,
    postes: 48,
  },
  2: {
    nombre: 'alto',
    pixelRatioMax: 2,
    antialias: true,
    bloom: true,
    bloomFuerza: 0.7,
    cactus: 70,
    postes: 80,
  },
};
