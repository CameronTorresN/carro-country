import * as THREE from 'three';
import { gsap } from 'gsap';
import { preparar, descendeDe } from '../core/Modelos.js';
import { ENTRADA, INICIO_CAMIONETA } from '../config/escena.js';

// Física sencilla de coche arcade: acelerar, frenar o ir marcha atrás, girar (a más velocidad, más giro) y derrapar. (Claude me ayudó con todos los settings de física porque no entendía bien como hacer esto)
const FISICA = {
  acel: 14,            // aceleración al pisar el acelerador (m/s²)
  freno: 26,           // frenado al pisar el freno (m/s²)
  reversa: 7,          // aceleración marcha atrás (m/s²)
  vMax: 27,            // velocidad máxima hacia delante (unos 97 km/h)
  vMaxReversa: 8,
  rozamiento: 2.2,     // lo que frena sola al soltar el acelerador
  giro: 2.1,           // qué tan rápido gira el volante (rad/s) a la velocidad de referencia
  agarre: 9,           // cuánto frena el deslizamiento lateral normal
  agarreDerrape: 1.1,  // con Shift, el agarre baja y la camioneta resbala
  rebote: 0.35,        // cuánto rebota al chocar (0 = no rebota)
  radio: 2.0,          // tamaño del círculo de choque alrededor de la camioneta (m)
};

// La camioneta: un Chevrolet Blazer K5 de 1978 que se conduce con el teclado.
// Rumbo (heading): 0 significa mirando hacia +Z. El frente del modelo apunta a +Z.
//GTL para abrir mis archivos de 3d (descargados de sketchfab) 
export class Camioneta {

  constructor(gltf) {
    this.gltf = gltf;
    this.grupo = null;
    this.faros = null;
    this.posicion = new THREE.Vector3();
    this.heading = 0;
    this.vel = new THREE.Vector3();
    this.entrada = { acel: false, freno: false, izq: false, der: false, derrape: false };
    this.obstaculos = [];      // cajas invisibles con las que choca (la casa y el asta)
    this.onGolpe = null;       // función que se llama al chocar, con la fuerza del golpe
    this.onAparcada = null;    // función que se llama una sola vez al aparcar bien
    this._tAparcada = 0;
    this._aparcadaDisparada = false;
  }

  cargar({ scene }) {
    this.grupo = preparar(this.gltf, { largo: 4.6 });

    // El cristal transparente hace que la GPU dibuje la escena dos veces. Lo hacemos opaco para ir más rápido.
    this.grupo.traverse((obj) => {
      if (!obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.transmission > 0) {
          m.transmission = 0;
          m.transparent = false;
          m.opacity = 1;
          m.needsUpdate = true;
        }
      }
    });

    this.faros = new THREE.PointLight(0xe9b44c, 0, 7, 1.6);
    this.faros.position.set(0, 0.9, 2.6);
    this.grupo.add(this.faros);

    scene.add(this.grupo);
    this.reiniciar();
  }

  reiniciar() {
    this.posicion.set(INICIO_CAMIONETA.x, 0, INICIO_CAMIONETA.z);
    this.heading = INICIO_CAMIONETA.h;
    this.vel.set(0, 0, 0);
    this._tAparcada = 0;
    this._aparcadaDisparada = false;
    this._sincronizar();
  }

  _sincronizar() {
    this.grupo.position.copy(this.posicion);
    this.grupo.rotation.y = this.heading;
  }

  actualizar(dt) {
    if (!this.grupo) return;
    const e = this.entrada;

    // Separar la velocidad en dos partes: la que va hacia delante y la que va hacia un lado (el derrape).
    const f0x = Math.sin(this.heading);
    const f0z = Math.cos(this.heading);
    let vf = this.vel.x * f0x + this.vel.z * f0z;
    const latX = this.vel.x - vf * f0x;
    const latZ = this.vel.z - vf * f0z;

    // Acelerador y freno
    if (e.acel) vf = Math.min(vf + FISICA.acel * dt, FISICA.vMax);
    if (e.freno) {
      vf = vf > 0.5
        ? Math.max(vf - FISICA.freno * dt, 0)
        : Math.max(vf - FISICA.reversa * dt, -FISICA.vMaxReversa);
    }
    if (!e.acel && !e.freno && vf !== 0) {
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), FISICA.rozamiento * dt);
    }

    // Girar: a más velocidad, más giro. Marcha atrás invierte el volante.
    const dir = (e.izq ? 1 : 0) - (e.der ? 1 : 0);
    const factorVel = Math.min(Math.abs(vf) / 5, 1) * Math.sign(vf);
    this.heading += dir * FISICA.giro * (e.derrape ? 1.35 : 1) * factorVel * dt;

    // Volver a juntar las dos partes con el nuevo rumbo. Con derrape se conserva más deslizamiento.
    const f1x = Math.sin(this.heading);
    const f1z = Math.cos(this.heading);
    const k = Math.exp(-(e.derrape ? FISICA.agarreDerrape : FISICA.agarre) * dt);
    this.vel.set(f1x * vf + latX * k, 0, f1z * vf + latZ * k);

    this.posicion.x += this.vel.x * dt;
    this.posicion.z += this.vel.z * dt;
    this._colisionar();

    this.posicion.x = THREE.MathUtils.clamp(this.posicion.x, -300, 300);
    this.posicion.z = THREE.MathUtils.clamp(this.posicion.z, -300, 300);
    this._comprobarAparcada(dt);
    this._sincronizar();
  }

  _colisionar() {
    for (const box of this.obstaculos) {
      const cx = THREE.MathUtils.clamp(this.posicion.x, box.min.x, box.max.x);
      const cz = THREE.MathUtils.clamp(this.posicion.z, box.min.z, box.max.z);
      let dx = this.posicion.x - cx;
      let dz = this.posicion.z - cz;
      let dist = Math.hypot(dx, dz);
      if (dist >= FISICA.radio) continue;

      if (dist < 1e-4) {
        // Si el centro del círculo quedó dentro de la caja, empujar desde el centro de la caja hacia fuera. (CLAUDE ME AYUDO)
        dx = this.posicion.x - (box.min.x + box.max.x) / 2;
        dz = this.posicion.z - (box.min.z + box.max.z) / 2;
        dist = Math.hypot(dx, dz) || 1;
      }

      const nx = dx / dist;
      const nz = dz / dist;
      const solape = FISICA.radio - dist;
      this.posicion.x += nx * solape;
      this.posicion.z += nz * solape;

      const vn = this.vel.x * nx + this.vel.z * nz;
      if (vn < 0) {
        this.vel.x -= (1 + FISICA.rebote) * vn * nx;
        this.vel.z -= (1 + FISICA.rebote) * vn * nz;
        if (-vn > 4) this.onGolpe?.(-vn);
      }
    }
  }

  // Parking = dentro del camino de entrada, alineada con él (en X) y casi parada un momento. (CLAUDE ME AYUDO PORQUE NO LOGRABA DAR UNA CON ESTO)
  _comprobarAparcada(dt) {
    const dentro =
      Math.abs(this.posicion.x - ENTRADA.x) < ENTRADA.largo / 2 - 2.3 &&
      Math.abs(this.posicion.z - ENTRADA.z) < ENTRADA.ancho / 2 - 0.9;
    const alineada = Math.abs(Math.sin(this.heading)) > 0.92;
    const quieta = this.vel.length() < 1.0;

    if (dentro && alineada && quieta) {
      this._tAparcada += dt;
      if (!this._aparcadaDisparada && this._tAparcada > 0.6) {
        this._aparcadaDisparada = true;
        this.onAparcada?.();
      }
    } else {
      this._tAparcada = 0;
    }
  }

  hover(on) {
    gsap.to(this.faros, { intensity: on ? 6 : 0, duration: 0.3, overwrite: true });
  }

  // Espacio: los faros parpadean como si fuera una bocina de luz
  bocina() {
    gsap.timeline().to(this.faros, { intensity: 10, duration: 0.08, yoyo: true, repeat: 5 });
  }

  esCamioneta(obj) {
    return descendeDe(obj, this.grupo);
  }

  liberar() {
    this.grupo?.removeFromParent();
  }
}
