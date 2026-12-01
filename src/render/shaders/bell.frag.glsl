uniform vec3 uColor;
uniform vec3 uRim;
uniform vec3 uEmissive;
uniform float uPulse;      // emissive pulse map 0..1
uniform float uGlow;
uniform float uRoomLight;  // adapts to room light from webcam
uniform float uTime;

varying vec3 vNormal;
varying vec3 vPos;
varying float vNoise;

void main() {
  vec3 viewDir = normalize(cameraPosition - vPos);
  float ndl = max(dot(vNormal, viewDir), 0.0);
  float fres = pow(1.0 - ndl, 3.0); // fresnel rim

  vec3 base = uColor * (0.22 + 0.12 * vNoise);
  // faked subsurface scattering: light bleeds through thin parts
  vec3 sss = uEmissive * 0.45 * (1.0 - ndl) * (0.6 + 0.4 * sin(uTime * 0.8));
  float pulse = sin(uPulse * 6.2831853) * 0.5 + 0.5;
  vec3 emissive = uEmissive * (0.45 + 0.55 * pulse) * uGlow;
  // emissive pulse map varies across surface
  emissive *= 0.7 + 0.3 * (vNoise * 0.5 + 0.5);

  vec3 color = base + sss + uRim * fres * 1.5 + emissive;
  color *= 0.55 + 0.45 * clamp(uRoomLight, 0.0, 1.0);
  // soft tone map
  color = color / (color + vec3(1.0));
  gl_FragColor = vec4(color, 1.0);
}
