import * as THREE from 'three';
import { preparar } from '../core/Modelos.js';

// La bandera: un asta con la bandera de EE. UU. ondeando en el jardín.
export class Bandera {
  constructor(gltf) {
    this.gltf = gltf;
    this.grupo = null;
    this.mixer = null;
  }

  cargar({ scene }) {
    this.grupo = preparar(this.gltf, { largo: 4.5 });
    this.grupo.position.set(-5.4, 0, -1.8);
    scene.add(this.grupo);

    // El ondeo lo mueve el 'mixer' del modelo. Se actualiza desde actualizar() y no tiene su propio bucle. (Claude me ayudó a poder arreglar esto)
    this.mixer = new THREE.AnimationMixer(this.gltf.scene);
    const clip = this.gltf.animations[0];
    if (clip) this.mixer.clipAction(clip).play();
  }

  actualizar(dt) {
    this.mixer?.update(dt);
  }

  liberar() {
    this.mixer?.stopAllAction();
    this.grupo?.removeFromParent();
  }
}
