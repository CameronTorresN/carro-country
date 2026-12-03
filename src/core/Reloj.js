// Cuenta el tiempo entre cuadros. Si la pestaña estuvo parada, no deja pasar más de 100 ms de golpe, así las animaciones no saltan.
export class Reloj {
  constructor() {
    this.t = 0;
    this.dt = 0;
    this.ultimo = performance.now();
  }

  tick() {
    const ahora = performance.now();
    this.dt = Math.min((ahora - this.ultimo) / 1000, 0.1);
    this.ultimo = ahora;
    this.t += this.dt;
    return this.dt;
  }
}


//(CLAUDE ME AYUDO)