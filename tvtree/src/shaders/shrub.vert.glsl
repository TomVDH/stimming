attribute float aTone;
varying vec3 vW;
varying float vTone;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vTone = aTone;
  gl_Position = projectionMatrix * viewMatrix * w;
}
