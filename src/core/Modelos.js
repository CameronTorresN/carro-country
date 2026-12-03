import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// Carga los modelos 3D de public/models/. Los autores y las licencias están en CREDITOS.md.
export const RUTAS = {
  casa: '/models/casa.glb',           
  guitarra: '/models/guitarra.glb',  
  camioneta: '/models/camioneta.glb', 
  bandera: '/models/bandera.glb',     
};

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

export function cargarModelo(nombre) {
  return loader.loadAsync(RUTAS[nombre]);
}

// Mete el modelo en un grupo con su tamaño real y el centro en el suelo.
// Opciones: { escala } para un factor fijo, o { largo } para decir cuántos metros mide su lado más largo.
export function preparar(gltf, { escala, largo } = {}) {
  const raiz = gltf.scene;
  const grupo = new THREE.Group();
  grupo.add(raiz);

  if (escala) {
    raiz.scale.setScalar(escala);
  } else if (largo) {
    const s = new THREE.Box3().setFromObject(raiz).getSize(new THREE.Vector3());
    raiz.scale.setScalar(largo / Math.max(s.x, s.y, s.z));
  }

  grupo.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(grupo);
  const centro = caja.getCenter(new THREE.Vector3());
  raiz.position.x -= centro.x;
  raiz.position.z -= centro.z;
  raiz.position.y -= caja.min.y;
  return grupo;
}

// Devuelve true si obj es el padre o está dentro de él
export function descendeDe(obj, padre) {
  let o = obj;
  while (o) {
    if (o === padre) return true;
    o = o.parent;
  }
  return false;
}
