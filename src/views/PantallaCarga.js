import { gsap } from 'gsap';

// La pantalla de carga: un texto fijo y una barra que avanza despacio. Dura al menos MINIMO_MS (5 segundos).
const MINIMO_MS = 5000;
const TEXTO = 'Get your boots on for this one';

//(CLAUDE ME AYUDO) con la traduccion de tiempo a números

export class PantallaCarga {
  constructor() {
    this.el = document.getElementById('pantalla-carga');
    this.barra = this.el.querySelector('.carga-barra span');
    this.texto = this.el.querySelector('.carga-texto');
    this.inicio = 0;
  }

  mostrar() {
    this.inicio = performance.now();
    this.el.hidden = false;
    this.texto.textContent = TEXTO;
    gsap.set(this.el, { yPercent: 0, opacity: 1 });
  }

  progreso({ ratio }) {
    gsap.to(this.barra, { scaleX: ratio, duration: 1.6, ease: 'power1.out', overwrite: true });
  }

  ocultar() {
    const espera = Math.max(0, MINIMO_MS - (performance.now() - this.inicio));
    return new Promise((resolver) => {
      gsap.delayedCall(espera / 1000, () => {
        gsap.to(this.el, {
          yPercent: -100,
          duration: 1.4,
          ease: 'power3.inOut',
          onComplete: () => {
            this.el.hidden = true;
            resolver();
          },
        });
      });
    });
  }

  error(mensaje = 'No se pudo preparar la escena. Recarga la página.') {
    this.texto.textContent = mensaje;
  }
}
