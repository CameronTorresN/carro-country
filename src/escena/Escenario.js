import * as THREE from 'three';
import { ENTRADA } from '../config/escena.js';

// Colores de la escena
export const PALETA = {
  atardecer: 0xe86a2c,
  arena: 0xf2e8d5,
  paja: 0xe9b44c,
  denim: 0x33566e,
  tierra: 0x2b1d16,
};

const DURACION_ATARDECER = 5 * 60;

const SKY_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

//(CLAUDE ME AYUDO)

const SKY_FRAG = `
  uniform vec3 uArriba;
  uniform vec3 uHorizonte;
  uniform vec3 uSolDir;
  uniform float uSolFuerza;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonte, uArriba, smoothstep(0.0, 0.5, h));
    float s = max(dot(normalize(vDir), normalize(uSolDir)), 0.0);
    col += uHorizonte * pow(s, 24.0) * uSolFuerza * 0.8;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// Dibujo de la línea central de la carretera
function texturaCarretera() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2B1D16';
  ctx.fillRect(0, 0, 64, 256);
  ctx.fillStyle = '#F2E8D5';
  ctx.fillRect(30, 0, 4, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 60);
  return tex;
}

// cielo, arena, carretera, sol y luces. 
export class Escenario {
  constructor(scene) {
    this.scene = scene;
    this.tiempoJugado = 0;
    this.atardecerActivo = false;
    this.colores = {
      cieloDia: new THREE.Color(0x6daee0),
      horizonteDia: new THREE.Color(0xc5e4f2),
      nieblaDia: new THREE.Color(0xb9d9e8),
      solDia: new THREE.Color(0xffedb5),
      luzDia: new THREE.Color(0xfff0d1),
      rellenoDia: new THREE.Color(PALETA.arena),
      hemisferioDia: new THREE.Color(0x9ac8e8),
      cieloAtardecer: new THREE.Color(PALETA.denim),
      horizonteAtardecer: new THREE.Color(PALETA.atardecer),
      nieblaAtardecer: new THREE.Color(PALETA.atardecer),
      solAtardecer: new THREE.Color(PALETA.atardecer),
      luzAtardecer: new THREE.Color(PALETA.paja),
      rellenoAtardecer: new THREE.Color(PALETA.atardecer),
      hemisferioAtardecer: new THREE.Color(PALETA.denim),
    };
    scene.fog = new THREE.Fog(this.colores.nieblaDia, 70, 280);

    this.cieloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uArriba: { value: this.colores.cieloDia.clone() },
        uHorizonte: { value: this.colores.horizonteDia.clone() },
        uSolDir: { value: new THREE.Vector3(0, 0.06, -1).normalize() },
        uSolFuerza: { value: 1.0 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), this.cieloMat));

    const arena = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.MeshStandardMaterial({ color: PALETA.arena, roughness: 1 })
    );
    arena.rotation.x = -Math.PI / 2;
    scene.add(arena);

    const carretera = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 500),
      new THREE.MeshStandardMaterial({ map: texturaCarretera(), roughness: 0.9 })
    );
    carretera.rotation.x = -Math.PI / 2;
    carretera.position.set(0, 0.01, -120);
    scene.add(carretera);

    // El camino 
    const entrada = new THREE.Mesh(
      new THREE.PlaneGeometry(ENTRADA.largo, ENTRADA.ancho),
      new THREE.MeshStandardMaterial({ color: PALETA.tierra, roughness: 0.95 })
    );
    entrada.rotation.x = -Math.PI / 2;
    entrada.position.set(ENTRADA.x, 0.02, ENTRADA.z);
    scene.add(entrada);

    // El sol
    const solMesh = new THREE.Mesh(
      new THREE.SphereGeometry(9, 24, 16),
      new THREE.MeshBasicMaterial({ color: this.colores.solDia.clone().multiplyScalar(2.6) })
    );
    solMesh.position.set(0, 38, -170);
    scene.add(solMesh);

    this.sprites = { sol: solMesh };
    this.sol = new THREE.DirectionalLight(this.colores.luzDia, 2.2);
    this.sol.position.set(4, 28, -60);
    this.sol.target.position.set(-4, 0, 0);
    scene.add(this.sol, this.sol.target);

    // Luz de relleno porque si no el sol me apaga todote
    this.relleno = new THREE.DirectionalLight(this.colores.rellenoDia, 1.1);
    this.relleno.position.set(8, 6, 12);
    this.relleno.target.position.set(-4, 0, 0);
    scene.add(this.relleno, this.relleno.target);

    this.hemi = new THREE.HemisphereLight(this.colores.hemisferioDia, PALETA.tierra, 0.9);
    scene.add(this.hemi);
    this._actualizarAtardecer(0);

    // CAMBIO DE ATARDECER EN CLASE!!
  }

  iniciarAtardecer() {
    this.tiempoJugado = 0;
    this.atardecerActivo = true;
    this._actualizarAtardecer(0);
  }

  reiniciarAtardecer() {
    this.tiempoJugado = 0;
    this.atardecerActivo = false;
    this._actualizarAtardecer(0);
  }

  actualizar(dt) {
    if (!this.atardecerActivo) return;
    this.tiempoJugado = Math.min(this.tiempoJugado + dt, DURACION_ATARDECER);
    this._actualizarAtardecer(this.tiempoJugado / DURACION_ATARDECER);
  }

  _actualizarAtardecer(progreso) {
    const c = this.colores;
    const u = this.cieloMat.uniforms;
    const solY = THREE.MathUtils.lerp(38, 4.5, progreso);

    u.uArriba.value.lerpColors(c.cieloDia, c.cieloAtardecer, progreso);
    u.uHorizonte.value.lerpColors(c.horizonteDia, c.horizonteAtardecer, progreso);
    u.uSolFuerza.value = THREE.MathUtils.lerp(1, 1.1, progreso);
    u.uSolDir.value.set(0, solY, -170).normalize();
    this.scene.fog.color.lerpColors(c.nieblaDia, c.nieblaAtardecer, progreso);
    this.sprites.sol.position.y = solY;
    this.sprites.sol.material.color
    
      .copy(c.solDia)
      .lerp(c.solAtardecer, progreso)
      .multiplyScalar(2.6);
    this.sol.position.y = THREE.MathUtils.lerp(28, 4, progreso);
    this.sol.intensity = THREE.MathUtils.lerp(2.2, 1.5, progreso);
    this.sol.color.lerpColors(c.luzDia, c.luzAtardecer, progreso);
    this.relleno.intensity = THREE.MathUtils.lerp(1.1, 0.7, progreso);
    this.relleno.color.lerpColors(c.rellenoDia, c.rellenoAtardecer, progreso);
    this.hemi.intensity = THREE.MathUtils.lerp(0.9, 0.55, progreso);
    this.hemi.color.lerpColors(c.hemisferioDia, c.hemisferioAtardecer, progreso);
  }
}
