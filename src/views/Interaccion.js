import * as THREE from 'three';
import { gsap } from 'gsap';

// Lo que hace el usuario
const TECLAS_CONDUCCION = {
  ArrowUp: 'acel',
  ArrowDown: 'freno',
  ArrowLeft: 'izq',
  ArrowRight: 'der',
  Shift: 'derrape',
};

export class Interaccion {
  constructor({ mundo, camara, camioneta, casa, guitarra, vista, musica, post, hint, btnMute }) {
    this.mundo = mundo;
    this.camara = camara;
    this.camioneta = camioneta;
    this.casa = casa;
    this.guitarra = guitarra;
    this.vista = vista;
    this.musica = musica;
    this.post = post;
    this.hint = hint;
    this.btnMute = btnMute;

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.canvas = mundo.renderer.domElement;

    this.arrastrando = false;
    this.movido = false;
    this.ultimoX = 0;
    this.inicioX = 0;
    this.inicioY = 0;
    this.hoverCamioneta = false;
  }

  iniciar() {
    this.canvas.addEventListener('pointerdown', (e) => this._pointerDown(e));
    window.addEventListener('pointermove', (e) => this._pointerMove(e));
    window.addEventListener('pointerup', (e) => this._pointerUp(e));
    window.addEventListener('keydown', (e) => this._tecla(e, true));
    window.addEventListener('keyup', (e) => this._tecla(e, false));
    // Si cambias de ventana con una tecla apretada, soltamos todo para que el coche no siga acelerando
    window.addEventListener('blur', () => this._soltarTodo());
    this.btnMute.addEventListener('click', () => this.alternarMute());
  }

  _soltarTodo() {
    for (const k of Object.keys(this.camioneta.entrada)) this.camioneta.entrada[k] = false;
  }

  _hit(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    this.ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.mundo.camera);
    const hits = this.raycaster.intersectObjects(
      [this.guitarra.wrap, this.camioneta.grupo, this.casa.grupo],
      true
    );
    if (!hits.length) return null;
    const obj = hits[0].object;
    if (this.guitarra.esGuitarra(obj)) return 'guitarra';
    if (this.camioneta.esCamioneta(obj)) return 'camioneta';
    if (this.casa.esCasa(obj)) return 'casa';
    return null;
  }

  _pointerDown(e) {
    if (this.vista.estado !== 'ruta') return;
    this.arrastrando = true;
    this.movido = false;
    this.inicioX = e.clientX;
    this.inicioY = e.clientY;
    this.ultimoX = e.clientX;
  }

  _pointerMove(e) {
    if (this.arrastrando) {
      const dx = e.clientX - this.ultimoX;
      this.ultimoX = e.clientX;
      if (Math.hypot(e.clientX - this.inicioX, e.clientY - this.inicioY) > 6) this.movido = true;
      if (this.movido) {
        this.camara.orbita = THREE.MathUtils.clamp(this.camara.orbita + dx * 0.005, -0.9, 0.9);
      }
      return;
    }

    if (this.vista.estado !== 'ruta') return;
    const h = this._hit(e);
    this.canvas.style.cursor = h === 'guitarra' ? 'pointer' : 'grab';

    if (h === 'camioneta' && !this.hoverCamioneta) {
      this.hoverCamioneta = true;
      this.camioneta.hover(true);
      this.mostrarHint('Espacio: bocina · ↑ acelerar · Shift derrape');
    } else if (h !== 'camioneta' && this.hoverCamioneta) {
      this.hoverCamioneta = false;
      this.camioneta.hover(false);
    }
    if (h === 'guitarra') this.mostrarHint('Click en la guitarra');
  }

  _pointerUp(e) {
    if (!this.arrastrando) return;
    this.arrastrando = false;
    if (this.movido || this.vista.estado !== 'ruta') return;
    if (this._hit(e) === 'guitarra') this.rasgueo();
  }

  rasgueo() {
    this.guitarra.rasgueo();
    if (!this.casa.encendido) {
      this.casa.encender();
      this.mostrarHint('Las luces de la casa se encienden…');
    }
  }

  bocina() {
    this.camioneta.bocina();
    this.mostrarHint('¡Bocina!');
  }

  alternarMute() {
    this.musica.setSilencio(!this.musica.muted);
    this.btnMute.textContent = this.musica.muted ? 'Música: en silencio' : 'Música: activa';
    this.btnMute.setAttribute('aria-pressed', String(this.musica.muted));
  }

  _tecla(e, abajo) {
    const enRuta = this.vista.estado === 'ruta';
    const accion = TECLAS_CONDUCCION[e.key];

    if (accion) {
      // Al soltar siempre se suelta la tecla. Al apretarla, solo cuenta si estamos en la ruta. (CLAUDE ME AYUDO)
      if (enRuta || !abajo) this.camioneta.entrada[accion] = abajo;
      if (enRuta) e.preventDefault();
      return;
    }
    if (!abajo) return;

    const enBoton = document.activeElement?.tagName === 'BUTTON';
    switch (e.key) {
      case ' ':
        if (enRuta && !enBoton) {
          e.preventDefault();
          this.bocina();
        }
        break;
      case 'r':
      case 'R':
        if (enRuta) {
          this._soltarTodo();
          this.camioneta.reiniciar();
          this.casa.apagar();
          this.mostrarHint('De vuelta a la carretera');
        }
        break;
      case 'm':
      case 'M':
        this.alternarMute();
        break;
      case 'p':
      case 'P': {
        const on = this.post.alternar();
        this.mostrarHint(`Post-procesado ${on ? 'encendido' : 'apagado'}`);
        break;
      }
      case 'Escape':
        this.vista.volver();
        break;
    }
  }

  // Mensaje pequeño que aparece y se va
  mostrarHint(texto) {
    if (!texto) return;
    this.hint.textContent = texto;
    gsap.killTweensOf(this.hint);
    gsap.fromTo(this.hint, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25 });
    gsap.to(this.hint, { opacity: 0, delay: 2.4, duration: 0.5 });
  }
}
