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
    scene.fog = new THREE.Fog(PALETA.atardecer, 70, 280);

    this.cieloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uArriba: { value: new THREE.Color(PALETA.denim) },
        uHorizonte: { value: new THREE.Color(PALETA.atardecer) },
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
      new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETA.atardecer).multiplyScalar(2.6) })
    );
    solMesh.position.set(0, 10, -170);
    scene.add(solMesh);

    this.sprites = { sol: solMesh };
    this.sol = new THREE.DirectionalLight(PALETA.paja, 2.2);
    this.sol.position.set(4, 8, -60);
    this.sol.target.position.set(-4, 0, 0);
    scene.add(this.sol, this.sol.target);

    // Luz de relleno porque si no el sol me apaga todote
    this.relleno = new THREE.DirectionalLight(PALETA.arena, 1.1);
    this.relleno.position.set(8, 6, 12);
    this.relleno.target.position.set(-4, 0, 0);
    scene.add(this.relleno, this.relleno.target);

    this.hemi = new THREE.HemisphereLight(PALETA.denim, PALETA.tierra, 0.9);
    scene.add(this.hemi);
  }
}
