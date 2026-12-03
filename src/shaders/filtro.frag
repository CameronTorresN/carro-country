uniform sampler2D tDiffuse;
uniform float uVineta;   // 0 = cerrada (negro), 1 = abierta
uniform float uAspecto;  // ancho / alto, para que la viñeta sea redonda
varying vec2 vUv;

void main() {
  vec4 color = texture2D(tDiffuse, vUv);
  vec2 p = (vUv - 0.5) * vec2(uAspecto, 1.0);
  float d = length(p);
  float radio = mix(0.12, 1.25, clamp(uVineta, 0.0, 1.0));
  float mascara = 1.0 - smoothstep(radio - 0.5, radio, d);
  gl_FragColor = vec4(color.rgb * mascara, color.a);
}
