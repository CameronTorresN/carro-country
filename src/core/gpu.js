// Adivina la potencia de la GPU a partir del equipo. Se puede forzar con ?gpu=0, 1 o 2.
// Es solo una aproximación: no mide la GPU de verdad. Para estar seguro, mira los fps con ?gpu=N.

//(CLAUDE ME AYUDO) para rendmiento
export function detectarTier() {
  const params = new URLSearchParams(location.search);
  if (params.has('gpu')) {
    const forzado = parseInt(params.get('gpu'), 10);
    if ([0, 1, 2].includes(forzado)) return forzado;
  }

  const movil = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  if (movil) return 1;

  const nucleos = navigator.hardwareConcurrency || 4;
  if (nucleos <= 2) return 0;
  if (nucleos <= 4) return 1;
  return 2;
}
