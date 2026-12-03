import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import filtroFrag from '../shaders/filtro.frag?raw';

// Efectos de postproceso: brillo (solo en GPUs potentes), viñeta (oscurecer las esquinas) y ajuste final de color.
// La tecla P enciende o apaga todo el postproceso. Mundo llama a render(); este archivo no tiene su propio bucle.

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export class Post {
  constructor({ tier }) {
    this.tier = tier;
    this.activo = true;
    // Tamaño de la viñeta: 0 = todo negro, 1 = sin viñeta. En la carta vale 0.5; al entrar sube a 1.
    this.uVineta = { value: 0.5 };
    this.composer = null;
    this.bloom = null;
    this.viñeta = null;
  }

  cargar({ renderer, scene, camera }) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));

    if (this.tier.bloom) {
      this.bloom = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        this.tier.bloomFuerza,
        0.5,
        0.92 // solo lo muy brillante brilla: el sol, los faros y las bombillas
      );
      this.composer.addPass(this.bloom);
    }

    this.viñeta = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        uVineta: this.uVineta,
        uAspecto: { value: window.innerWidth / window.innerHeight },
      },
      vertexShader: VERT,
      fragmentShader: filtroFrag,
    });
    this.composer.addPass(this.viñeta);
    this.composer.addPass(new OutputPass());
  }

  redimensionar(w, h) {
    if (!this.composer) return;
    this.composer.setSize(w, h);
    this.viñeta.uniforms.uAspecto.value = w / h;
  }

  render() {
    if (!this.composer) return;
    if (this.activo) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  alternar() {
    this.activo = !this.activo;
    return this.activo;
  }

  actualizar() {}

  liberar() {
    this.composer?.dispose();
  }
}

//(CLAUDE ME AYUDO) Andrew esta parte de los post me confunden medio gacho - no somos amigos pero nada nada nada siempre me quedan cutre. 