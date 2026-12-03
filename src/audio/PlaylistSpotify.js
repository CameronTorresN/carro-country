// Reproduce la playlist de Spotify con su propio reproductor.
// El sonido lo saca Spotify, así que los controles de volumen del juego no lo afectan.(Claude me ayudó a poder settear esto bien)

const PLAYLIST = 'spotify:playlist:2NdHecpzTjJE1OW0b3tawL';
const SCRIPT_URL = 'https://open.spotify.com/embed/iframe-api/v1';

export class PlaylistSpotify {
  constructor(host) {
    this.host = host; // el div donde va el reproductor de Spotify
    this.controller = null; // el reproductor de Spotify, cuando ya existe
    this.promesa = null; // evita crear el reproductor dos veces
    this.muted = false;
  }

  // Carga el script de Spotify y crea el reproductor
  _crear() {
    if (!this.promesa) {
      this.promesa = new Promise((resolve) => {
        window.onSpotifyIframeApiReady = (api) => {
          api.createController(this.host, { uri: PLAYLIST, width: '100%', height: 152 }, (c) => {
            this.controller = c;
            resolve(c);
          });
        };
        const script = document.createElement('script');
        script.src = SCRIPT_URL;
        document.head.appendChild(script);
      });
    }
    return this.promesa;
  }

  // Se llama al hacer doble clic en la carta: muestra el reproductor y empieza la música
  async iniciar() {
    this.host.hidden = false;
    const c = await this._crear();
    if (!this.muted) c.play();
  }

  // Se llama al volver a la carta: para la música
  pausar() {
    this.controller?.pause();
  }

  // Lo usa el botón de silencio (la tecla M o el botón de la pantalla)
  setSilencio(mute) {
    this.muted = mute;
    if (!this.controller) return;
    if (mute) this.controller.pause();
    else this.controller.play();
  }
}
