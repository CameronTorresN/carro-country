import * as THREE from 'three';
import { gsap } from 'gsap';
import { preparar, descendeDe } from '../core/Modelos.js';

const POSICION = new THREE.Vector3(-9.6, 0, -6.6);
const INCLINACION = 0.08;

export class Guitarra {
  constructor(gltf) {
    this.gltf = gltf;
    this.wrap = null;
  }

  cargar({ scene }) {
    this.wrap = new THREE.Group();
    this.wrap.add(preparar(this.gltf, { largo: 1.0 }));
    this.wrap.position.copy(POSICION);
    this.wrap.rotation.z = INCLINACION;
    scene.add(this.wrap);
  }

  // Al hacer clic, las cuerdas suenan (rasgueo) OFF
  rasgueo() {
    gsap.fromTo(
      this.wrap.rotation,
      { z: INCLINACION },
      {
        z: INCLINACION + 0.05,
        duration: 0.06,
        yoyo: true,
        repeat: 5,
        ease: 'sine.inOut',
        onComplete: () => {
          this.wrap.rotation.z = INCLINACION;
        },
      }
    );
  }

  esGuitarra(obj) {
    return descendeDe(obj, this.wrap);
  }

  actualizar() {}

  liberar() {
    this.wrap?.removeFromParent();
  }
}
