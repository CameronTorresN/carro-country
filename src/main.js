import './styles.css';
import * as THREE from 'three';
import { detectarTier } from './core/gpu.js';
import { TIERS } from './config/calidad.js';
import { Cargador } from './core/Cargador.js';
import { Mundo } from './core/Mundo.js';
import { precalentar } from './core/Precalentar.js';
import { cargarModelo } from './core/Modelos.js';
import { PantallaCarga } from './views/PantallaCarga.js';
import { VistaCarta } from './views/VistaCarta.js';
import { Interaccion } from './views/Interaccion.js';
import { Camara } from './views/Camara.js';
import { Escenario } from './escena/Escenario.js';
import { Camioneta } from './components/Camioneta.js';
import { Casa } from './components/Casa.js';
import { Guitarra } from './components/Guitarra.js';
import { Bandera } from './components/Bandera.js';
import { Paisaje } from './components/Paisaje.js';
import { Post } from './components/Post.js';
import { PlaylistSpotify } from './audio/PlaylistSpotify.js';

async function main() {
  const pantalla = new PantallaCarga();

  try {
    // Elige la calidad gráfica según el equipo
    const tier = TIERS[detectarTier()];

    // Muestra la pantalla de carga
    pantalla.mostrar();
    const cargador = new Cargador({ onProgreso: (p) => pantalla.progreso(p) });

    // Crea la escena 3D y arranca el bucle de animación
    const mundo = new Mundo({ contenedor: document.getElementById('escena'), tier });
    const escenario = new Escenario(mundo.scene);
    mundo.registrarControlador(escenario);
    const camara = new Camara(mundo.camera);
    mundo.registrarControlador(camara);
    mundo.iniciar();

    // Carga los modelos 3D y luego crea los objetos que los usan
    const nombres = ['casa', 'guitarra', 'camioneta', 'bandera'];
    const [gCasa, gGuitarra, gCamioneta, gBandera] = await cargador.cargarLista(
      nombres.map((nombre) => ({ nombre, fn: () => cargarModelo(nombre) }))
    );
    const casa = mundo.registrar(new Casa(gCasa));
    const guitarra = mundo.registrar(new Guitarra(gGuitarra));
    const camioneta = mundo.registrar(new Camioneta(gCamioneta));
    mundo.registrar(new Bandera(gBandera));
    mundo.registrar(new Paisaje());

    // Cajas invisibles que la camioneta no puede atravesar: la casa y el asta
    camioneta.obstaculos = [
      new THREE.Box3().setFromObject(casa.grupo).expandByScalar(0.2),
      new THREE.Box3(new THREE.Vector3(-5.8, 0, -2.2), new THREE.Vector3(-5.0, 6, -1.4)),
    ];

    // Dibuja un cuadro para que haya algo que mostrar
    camara.actualizar(0);
    mundo.renderUnaVez();

    // Prepara la GPU para que la carta aparezca sin tirones
    await cargador.cargarLista([
      { nombre: 'postal en GPU', fn: () => precalentar(mundo.renderer, mundo.scene, mundo.camera) },
    ]);

    // Oculta la pantalla de carga
    await pantalla.ocultar();

    // Efectos finales (brillo, esquinas oscuras, color)
    const post = new Post({ tier });
    post.cargar({ renderer: mundo.renderer, scene: mundo.scene, camera: mundo.camera });
    mundo.setPost(post);

    // La playlist de Spotify
    const musica = new PlaylistSpotify(document.getElementById('spotify'));

    const vista = new VistaCarta({ camara, escenario, camioneta, casa, post, musica });
    vista.mostrarPostal();

    // Sacude la cámara cuando la camioneta choca
    camioneta.onGolpe = (v) => camara.sacudir(Math.min(1, v / 12));

    const interaccion = new Interaccion({
      mundo,
      camara,
      camioneta,
      casa,
      guitarra,
      vista,
      musica,
      post,
      hint: document.getElementById('hint'),
      btnMute: document.getElementById('btn-mute'),
    });
    interaccion.iniciar();

    // Se ejecuta una vez cuando la camioneta aparca en la entrada
    camioneta.onAparcada = () => {
      interaccion.mostrarHint('¡Aparcada!');
      casa.encender();
      guitarra.rasgueo();
    };
  } catch (err) {
    console.error(err);
    pantalla.error();
  }
}

main();
