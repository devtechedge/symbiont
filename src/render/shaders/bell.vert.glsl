uniform float uTime;
uniform float uBreath;      // breath rate
uniform float uBreathPhase; // 0..1 current breath phase
uniform float uDisp;        // displacement amount
uniform float uNoiseScale;
uniform vec3 uCurrent;

varying vec3 vNormal;
varying vec3 vPos;
varying float vNoise;

void main() {
  vec3 pos = position;
  float n = snoise(pos * uNoiseScale + uTime * 0.15 + uCurrent);
  float n2 = snoise(pos * uNoiseScale * 2.1 - uTime * 0.11 + 11.3) * 0.5;
  float n3 = snoise(pos * uNoiseScale * 4.3 + uTime * 0.07 - 7.1) * 0.25;
  float layered = n + n2 + n3; // layered noise, never loops exactly
  float breathPulse = sin(uBreathPhase * 6.2831853) * 0.5 + 0.5;
  float disp = uDisp * layered * 0.12 + breathPulse * 0.07 * uDisp;
  pos += normalize(normal) * disp;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vPos = world.xyz;
  vNoise = layered;
  gl_Position = projectionMatrix * viewMatrix * world;
}
