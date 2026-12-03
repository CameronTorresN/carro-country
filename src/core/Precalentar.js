import * as THREE from 'three';

// Prepara la escena en la GPU antes de mostrarla: compila los shaders, sube las texturas y dibuja un cuadro de verdad.
export async function precalentar(renderer, scene, camera) {
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  else renderer.compile(scene, camera);

  const texturas = new Set();
  scene.traverse((obj) => {
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m) continue;
      for (const key in m) {
        const v = m[key];
        if (v && v.isTexture) texturas.add(v);
      }
    }
  });
  texturas.forEach((t) => renderer.initTexture?.(t));

  renderer.render(scene, camera);

  // Leer 1 píxel obliga a la GPU a terminar lo que tenía pendiente
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return THREE.REVISION;
}


//(CLAUDE ME AYUDO)