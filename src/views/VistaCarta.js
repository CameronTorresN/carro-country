import { gsap } from 'gsap';

// La carta, la conducción y la vuelta pasan todas en la misma escena.

const TILT = -3; // ángulo de carta en grados

export class VistaCarta {
  constructor({ camara, escenario, camioneta, casa, post, musica }) {
    this.camara = camara;
    this.escenario = escenario;
    this.camioneta = camioneta;
    this.casa = casa;
    this.post = post;
    this.musica = musica;
    this.estado = 'postal';

    this.postal = document.getElementById('postal');
    this.marco = document.getElementById('postal-marco');
    this.inclina = this.marco.querySelector('.postal-tilt');
    this.ayuda = document.querySelector('.ayuda');

    // Doble clic en la carta para entrar
    this.marco.addEventListener('dblclick', () => this.entrar());

    // Inclina la carta hacia el mouse
    this.marco.addEventListener('pointermove', (e) => {
      if (this.estado !== 'postal') return;
      const r = this.marco.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5; // de -0.5 (izquierda) a 0.5 (derecha)
      const y = (e.clientY - r.top) / r.height - 0.5; // de -0.5 (arriba) a 0.5 (abajo)
      gsap.to(this.inclina, { rotationY: x * 18, rotationX: -y * 14, duration: 0.4 });
    });
    this.marco.addEventListener('pointerleave', () => this._reposar());

    // Aprieta la carta mientras el botón del ratón está presionado
    this.marco.addEventListener('pointerdown', () => {
      if (this.estado === 'postal') gsap.to(this.inclina, { scale: 0.96, duration: 0.2 });
    });
    this.marco.addEventListener('pointerup', () => gsap.to(this.inclina, { scale: 1, duration: 0.2 }));
  }

  // Devuelve la carta a su posición normal
  _reposar() {
    gsap.to(this.inclina, { rotationX: 0, rotationY: 0, scale: 1, duration: 0.4 });
  }

  // La carta entra girando al abrir la página
  mostrarPostal() {
    gsap.fromTo(
      this.marco,
      { rotationY: -90, rotationZ: TILT, opacity: 0 },
      { rotationY: 0, rotationZ: TILT, opacity: 1, duration: 1.1, ease: 'back.out(1.3)', transformPerspective: 900 }
    );
    gsap.to(this.post.uVineta, { value: 0.5, duration: 1.2, ease: 'power1.out' });
  }

  // Doble clic: la carta gira y se va, la cámara sigue a la camioneta y empieza la música
  entrar() {
    if (this.estado !== 'postal') return;
    this.estado = 'entrando';
    this.musica.iniciar();

    const cam = this.camara;
    const esc = this.escenario;
    const pose = cam.posesSeguimiento(this.camioneta);

    gsap.timeline({
      onComplete: () => {
        cam.seguir = this.camioneta;
        this.estado = 'ruta';
        this.ayuda.style.display = '';
        document.body.classList.add('en-ruta');
      },
    })
      .to(this.marco, { rotationY: 90, opacity: 0, duration: 0.7, ease: 'power2.in', transformPerspective: 900 }, 0)
      .set(this.postal, { hidden: true }, 0.7)
      .to(cam.base.pos, { x: pose.pos.x, y: pose.pos.y, z: pose.pos.z, duration: 3, ease: 'power2.inOut' }, 0.4)
      .to(cam.base.mira, { x: pose.mira.x, y: pose.mira.y, z: pose.mira.z, duration: 3, ease: 'power2.inOut' }, 0.4)
      .to(cam, { desfaseX: this._desfaseEscritorio(), duration: 2.4, ease: 'power2.inOut' }, 0.8)
      .to(esc.sol, { intensity: 1.5, duration: 3.2, ease: 'sine.inOut' }, 0.4)
      .to(esc.sprites.sol.position, { y: 4.5, duration: 3.2, ease: 'sine.in' }, 0.4)
      .to(this.post.uVineta, { value: 1, duration: 2.2, ease: 'power1.inOut' }, 1.2);
  }

  // Esc: vuelve a la carta, reinicia la camioneta, apaga las luces de la casa y para la música
  volver() {
    if (this.estado !== 'ruta') return;
    this.estado = 'volviendo';
    this.musica.pausar();
    document.body.classList.remove('en-ruta');
    this.ayuda.style.display = 'none';
    this.camara.seguir = null;
    for (const k of Object.keys(this.camioneta.entrada)) this.camioneta.entrada[k] = false;
    this.camioneta.reiniciar();
    this.casa.apagar();

    this.postal.hidden = false;
    gsap.fromTo(
      this.marco,
      { rotationY: 90, rotationZ: TILT, opacity: 0 },
      { rotationY: 0, rotationZ: TILT, opacity: 1, duration: 0.9, ease: 'back.out(1.2)', transformPerspective: 900 }
    );

    const cam = this.camara;
    gsap.to(cam, { orbita: 0, desfaseX: 0, duration: 1.0, ease: 'power2.inOut' });
    gsap.timeline({
      onComplete: () => {
        this.estado = 'postal';
      },
    })
      .to(cam.base.pos, { x: 1.5, y: 2.4, z: 14, duration: 2.4, ease: 'power2.inOut' }, 0)
      .to(cam.base.mira, { x: -4.5, y: 1.0, z: -2, duration: 2.4, ease: 'power2.inOut' }, 0)
      .to(this.escenario.sol, { intensity: 2.2, duration: 2.4 }, 0)
      .to(this.escenario.sprites.sol.position, { y: 10, duration: 2.4 }, 0)
      .to(this.post.uVineta, { value: 0.5, duration: 1.5 }, 0.4);
  }

  // En pantallas grandes, mueve la vista a la derecha para que la camioneta quede a la izquierda
  _desfaseEscritorio() {
    return window.innerWidth > 820 ? Math.min(180, window.innerWidth * 0.13) : 0;
  }
}
