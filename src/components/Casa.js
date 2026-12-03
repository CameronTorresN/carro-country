import * as THREE from 'three';
import { gsap } from 'gsap';
import { preparar, descendeDe } from '../core/Modelos.js';
import { PALETA } from '../escena/Escenario.js';

const POSICION = new THREE.Vector3(-16, 0, -8);
const ESCALA = 0.75;

export class Casa {
  constructor(gltf) {
    this.gltf = gltf;
    this.grupo = null;
    this.encendido = false;
    this.matBombillas = [];
    this.luces = [];
  }

  cargar({ scene }) {
    this.grupo = preparar(this.gltf, { escala: ESCALA });
    this.grupo.position.copy(POSICION);

    // Seis bombillas en fila a lo largo del porche
    const colores = [PALETA.paja, PALETA.atardecer, PALETA.arena, PALETA.paja, PALETA.atardecer, PALETA.arena];
    const bombillaGeo = new THREE.SphereGeometry(0.12, 12, 8);
    colores.forEach((color, i) => {
      const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0 });
      this.matBombillas.push(m);
      const b = new THREE.Mesh(bombillaGeo, m);
      b.position.set(6.2, 2.5, -4 + i * 1.6);
      this.grupo.add(b);
    });

    const luzA = new THREE.PointLight(PALETA.paja, 0, 9, 1.5);
    luzA.position.set(6.6, 2.4, -2.5);
    const luzB = new THREE.PointLight(PALETA.atardecer, 0, 9, 1.5);
    luzB.position.set(6.6, 2.4, 2.5);
    this.luces.push(luzA, luzB);
    this.grupo.add(luzA, luzB);

    scene.add(this.grupo);
  }

  // Encender las bombillas una tras otra, con una pequeña pausa entre cada una
  encender() {
    if (this.encendido) return;
    this.encendido = true;
    gsap.timeline()
      .to(this.matBombillas, { emissiveIntensity: 3.2, duration: 0.35, ease: 'power1.out', stagger: 0.4 })
      .to(this.luces, { intensity: 5, duration: 1.6, ease: 'power2.out', stagger: 0.2 }, 0.2);
  }

  apagar() {
    if (!this.encendido) return;
    this.encendido = false;
    gsap.to(this.matBombillas, { emissiveIntensity: 0, duration: 0.5, overwrite: true });
    gsap.to(this.luces, { intensity: 0, duration: 0.5, overwrite: true });
  }

  esCasa(obj) {
    return descendeDe(obj, this.grupo);
  }

  actualizar() {}

  liberar() {
    this.grupo?.removeFromParent();
  }
}
