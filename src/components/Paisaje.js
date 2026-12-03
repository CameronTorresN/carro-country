import * as THREE from 'three';
import { PALETA } from '../escena/Escenario.js';

// El paisaje del desierto: cactus y postes de cerca al lado de la carretera.
// Cada tipo de objeto es un InstancedMesh: muchas copias que se dibujan en una sola orden,
// así la escena va más rápido. (CLAUDE ME AYUDO A HACER ESTO)
// Número "al azar" que siempre sale igual, para que la escena no cambie en cada carga. (CLAUDE ME AYUDO))
const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export class Paisaje {
  constructor() {
    this.grupo = new THREE.Group();
    this.dummy = new THREE.Object3D(); // objeto auxiliar para calcular la posición de cada copia (CLAUDE ME AYUDO)
    this.materiales = [];
    this.geometrias = [];
  }

  cargar({ scene, tier }) {
    const tierra = new THREE.MeshStandardMaterial({ color: PALETA.tierra, roughness: 1 });
    this.materiales.push(tierra);
    const m = this.dummy;

    // Cactus: un tronco y dos brazos en forma de L
    const n = tier.cactus;
    const troncoGeo = new THREE.CylinderGeometry(0.22, 0.26, 3, 8);
    const brazoGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.9, 6);
    this.geometrias.push(troncoGeo, brazoGeo);
    const troncos = new THREE.InstancedMesh(troncoGeo, tierra, n);
    const brazosH = new THREE.InstancedMesh(brazoGeo, tierra, n * 2);
    const brazosV = new THREE.InstancedMesh(brazoGeo, tierra, n * 2);

    for (let i = 0; i < n; i++) {
      // Cada cactus cae a un lado de la carretera, a una distancia y en una zona al azar
      const lado = rnd(i) < 0.5 ? -1 : 1;
      const x = lado * (9 + rnd(i + 100) * 34);
      const z = -160 + rnd(i + 200) * 200;

      m.position.set(x, 1.5, z);
      m.rotation.set(0, 0, 0);
      m.updateMatrix();
      troncos.setMatrixAt(i, m.matrix);

      for (let s = 0; s < 2; s++) {
        const side = s === 0 ? -1 : 1;
        // Brazo horizontal (acostado)
        m.position.set(x + side * 0.5, 1.0, z);
        m.rotation.set(0, 0, side * (Math.PI / 2));
        m.updateMatrix();
        brazosH.setMatrixAt(i * 2 + s, m.matrix);

        // Brazo vertical (subiendo)
        m.position.set(x + side * 0.95, 1.4, z);
        m.rotation.set(0, 0, 0);
        m.updateMatrix();
        brazosV.setMatrixAt(i * 2 + s, m.matrix);
      }
    }
    troncos.instanceMatrix.needsUpdate = true;
    brazosH.instanceMatrix.needsUpdate = true;
    brazosV.instanceMatrix.needsUpdate = true;
    this.grupo.add(troncos, brazosH, brazosV);

    // Postes de cerca, en fila, al otro lado de la carretera
    const postes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.16, 1.5, 0.16),
      tierra,
      tier.postes
    );
    this.geometrias.push(postes.geometry);
    for (let i = 0; i < tier.postes; i++) {
      m.position.set(3.8, 0.75, -160 + (i * 230) / tier.postes);
      m.rotation.set(0, 0, 0);
      m.updateMatrix();
      postes.setMatrixAt(i, m.matrix);
    }
    postes.instanceMatrix.needsUpdate = true;
    this.grupo.add(postes);

    scene.add(this.grupo);
  }

  // Este paisaje no se mueve, así que no hay nada que actualizar en cada cuadro
  actualizar() {}

  liberar() {
    this.grupo.removeFromParent();
    this.geometrias.forEach((g) => g.dispose());
    this.materiales.forEach((mt) => mt.dispose());
  }
}
