import * as THREE from 'three';
import { Reloj } from './Reloj.js';

// renderer, la escena y bucle de animación!!!!
export class Mundo {
  constructor({ contenedor, tier }) {
    this.tier = tier;

    this.renderer = new THREE.WebGLRenderer({
      antialias: tier.antialias,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, tier.pixelRatioMax));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    contenedor.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 400);

    this.reloj = new Reloj();
    this.componentes = [];
    this.controladores = [];
    this.post = null;
    this._rafId = 0;

    this._bucle = this._bucle.bind(this);
    this._onResize = () => this.redimensionar();
    window.addEventListener('resize', this._onResize);
  }

  // Cada parte tiene cuatro funciones: cargar, actualizar, redimensionar y solar.
  registrar(componente) {
    componente.cargar({ scene: this.scene, renderer: this.renderer, camera: this.camera, tier: this.tier });
    this.componentes.push(componente);
    return componente;
  }

  // Un controlador solo necesita actualizar(dt, t). La cámara es uno.
  registrarControlador(controlador) {
    this.controladores.push(controlador);
  }

  setPost(post) {
    this.post = post;
    post.redimensionar(window.innerWidth, window.innerHeight);
  }

  iniciar() {
    this.reloj.tick();
    this._rafId = requestAnimationFrame(this._bucle);
  }

  renderUnaVez() {
    this.renderer.render(this.scene, this.camera);
  }

  _bucle() {
    this._rafId = requestAnimationFrame(this._bucle);
    const dt = this.reloj.tick();
    const t = this.reloj.t;

    for (const c of this.controladores) c.actualizar(dt, t);
    for (const c of this.componentes) c.actualizar?.(dt, t);

    if (this.post) this.post.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }

  redimensionar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    for (const c of this.componentes) c.redimensionar?.(w, h);
    this.post?.redimensionar(w, h);
  }

  liberar() {
    cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    for (const c of this.componentes) c.liberar?.();
    this.post?.liberar();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
