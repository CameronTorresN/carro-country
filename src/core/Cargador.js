// LOADER
export class Cargador {
  constructor({ onProgreso } = {}) {
    this.onProgreso = onProgreso;
    this.total = 0;
    this.hechos = 0;
    this.lento = new URLSearchParams(location.search).has('lento');
  }

  async cargarLista(lista) {
    this.total += lista.length;
    this._emitir(null);
//Hace que vaya más lentico porque no se veia el loader 
    return Promise.all(
      lista.map(async (item) => {
        if (this.lento) await new Promise((r) => setTimeout(r, 900));
        const valor = await item.fn();
        this.hechos += 1;
        this._emitir(item.nombre);
        return valor;
      })
    );
  }

  _emitir(nombre) {
    this.onProgreso?.({ ratio: this.total ? this.hechos / this.total : 0, nombre });
  }
}
