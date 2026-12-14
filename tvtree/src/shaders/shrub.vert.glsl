attribute float aTone, aCav;
varying vec3 vW, vN;
varying float vTone, vCav;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  // The smooth normal turns to world space.
  vN = mat3(modelMatrix) * normal;
  vTone = aTone;
  vCav = aCav;
  gl_Position = projectionMatrix * viewMatrix * w;
}
