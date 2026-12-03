import * as THREE from 'three';

const EJE_Y = new THREE.Vector3(0, 1, 0);

// La cámara tiene dos modos:
// - base: la carta y la animación de entrada. GSAP mueve base.pos y base.mira. Arrastrar gira la vista.
// - seguir: va detrás de la camioneta (se activa cuando termina la entrada).

//(CLAUDE ME AYUDO) con poder seguir a la camioneta, me perdí muy feo con esto

export class Camara {
  constructor(camera) {
    this.camera = camera;
    this.centro = new THREE.Vector3(-9, 1, -8); // punto alrededor del que gira la vista (la casa)
    this.base = {
      pos: new THREE.Vector3(1.5, 2.4, 14),
      mira: new THREE.Vector3(-4.5, 1.0, -2),
    };
    this.orbita = 0;
    this.desfaseX = 0;   // píxeles que corre la vista a la derecha, para dejar espacio a la izquierda
    this.seguir = null;  // la camioneta que hay que seguir, o null si no sigue a nadie
    this.shake = 0;      // cuánta sacudida queda tras un choque
    this._pos = this.base.pos.clone();
    this._mira = this.base.mira.clone();
  }

  _objetivoBase() {
    const pos = this.base.pos.clone().sub(this.centro).applyAxisAngle(EJE_Y, this.orbita).add(this.centro);
    const mira = this.base.mira.clone().sub(this.centro).applyAxisAngle(EJE_Y, this.orbita).add(this.centro);
    return { pos, mira };
  }

  // Dónde debe estar la cámara para ir detrás de la camioneta, según su posición y rumbo.
  posesSeguimiento(camioneta) {
    const p = camioneta.posicion;
    const fx = Math.sin(camioneta.heading);
    const fz = Math.cos(camioneta.heading);
    const pos = new THREE.Vector3(-fx * 9, 4.2, -fz * 9).applyAxisAngle(EJE_Y, this.orbita).add(p);
    const mira = new THREE.Vector3(fx * 3, 1.2, fz * 3).add(p);
    return { pos, mira };
  }

  sacudir(fuerza) {
    this.shake = Math.max(this.shake, fuerza);
  }

  actualizar(dt) {
    const obj = this.seguir ? this.posesSeguimiento(this.seguir) : this._objetivoBase();
    const k = 1 - Math.exp(-dt * (this.seguir ? 6 : 3));
    this._pos.lerp(obj.pos, k);
    this._mira.lerp(obj.mira, k);

    this.shake *= Math.exp(-dt * 6);
    const s = this.shake * 0.35;
    this.camera.position.copy(this._pos);
    this.camera.position.x += (Math.random() - 0.5) * s;
    this.camera.position.y += (Math.random() - 0.5) * s;
    this.camera.lookAt(this._mira);

    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.desfaseX !== 0) this.camera.setViewOffset(w, h, this.desfaseX, 0, w, h);
    else this.camera.clearViewOffset();
  }
}
