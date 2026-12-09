precision highp float;

uniform sampler2D uPrevTex;
uniform vec2 uTexel;
uniform vec2 uMouseUv;
uniform float uAspect;
uniform float uImpulseStrength;
uniform float uImpulseRadius;
uniform float uScrollVelocity;
uniform float uScrollDir;
uniform float uSectionPulse;
uniform float uTime;

varying vec2 vUv;

float softLimit(float x) {
  return x / (1.0 + abs(x));
}

void main() {
  // Subtle directional current advection from smoothed normalized velocity
  float normVel = clamp(uScrollVelocity, -1.0, 1.0);
  float advect = clamp(abs(normVel) * 0.35, 0.0, 0.45) * uScrollDir;
  vec2 advectedUv = clamp(vUv - vec2(0.0, advect * uTexel.y), 0.002, 0.998);

  // .r = currH, .g = prevH
  vec2 state = texture2D(uPrevTex, advectedUv).rg;
  float curr = state.r;
  float prev = state.g;

  if (!(curr >= -2.0 && curr <= 2.0)) curr = 0.0;
  if (!(prev >= -2.0 && prev <= 2.0)) prev = 0.0;

  // Sample 4 cardinal neighbors strictly inside [0.002, 0.998]
  float n = texture2D(uPrevTex, clamp(advectedUv + vec2(0.0, uTexel.y), 0.002, 0.998)).r;
  float s = texture2D(uPrevTex, clamp(advectedUv - vec2(0.0, uTexel.y), 0.002, 0.998)).r;
  float e = texture2D(uPrevTex, clamp(advectedUv + vec2(uTexel.x, 0.0), 0.002, 0.998)).r;
  float w = texture2D(uPrevTex, clamp(advectedUv - vec2(uTexel.x, 0.0), 0.002, 0.998)).r;

  if (!(n >= -2.0 && n <= 2.0)) n = 0.0;
  if (!(s >= -2.0 && s <= 2.0)) s = 0.0;
  if (!(e >= -2.0 && e <= 2.0)) e = 0.0;
  if (!(w >= -2.0 && w <= 2.0)) w = 0.0;

  // Mathematically CFL-stable 2D discrete wave equation:
  // avg4 coefficient 0.42 <= 0.45 (effective c^2 = 0.105 << 0.5 limit) -> zero Nyquist strobing
  float avg4 = 0.25 * (n + s + e + w);
  float velocity = (curr - prev) * 0.964;
  float next = (curr + velocity + (avg4 - curr) * 0.42) * 0.968;

  // 1. Pointer / Touch localized Gaussian splash (strictly capped <= 0.18)
  float pointerImp = clamp(uImpulseStrength, 0.0, 0.18);
  if (pointerImp > 0.001) {
    vec2 diff = (vUv - uMouseUv) * vec2(uAspect, 1.0);
    float distSq = dot(diff, diff);
    float rSq = max(uImpulseRadius * uImpulseRadius, 0.0004);
    float drop = exp(-distSq / rSq);
    next += drop * pointerImp;
  }

  // 2. Smoothed scroll-driven organic wake band
  float absVel = abs(normVel);
  if (absVel > 0.02) {
    float wakeY = uScrollDir > 0.0 ? 0.22 : 0.78;
    float band = exp(-pow(vUv.y - wakeY, 2.0) / 0.022);
    float curve = 0.55 + 0.45 * cos((vUv.x - 0.5) * 4.2 + sin(uTime * 1.4));
    next += band * curve * absVel * 0.085 * uScrollDir;
  }

  // 3. Single controlled concentric transition pulse (strictly capped <= 0.16)
  float sectionImp = clamp(uSectionPulse, 0.0, 0.16);
  if (sectionImp > 0.001) {
    vec2 centerDiff = (vUv - vec2(0.5, 0.5)) * vec2(uAspect, 1.0);
    float centerDistSq = dot(centerDiff, centerDiff);
    float pulseDrop = exp(-centerDistSq / 0.011);
    next += pulseDrop * sectionImp;
  }

  // Smooth absorbing boundary layer prevents infinite edge reflections
  float borderX = smoothstep(0.0, 0.015, vUv.x) * smoothstep(1.0, 0.985, vUv.x);
  float borderY = smoothstep(0.0, 0.015, vUv.y) * smoothstep(1.0, 0.985, vUv.y);
  next *= mix(0.85, 1.0, borderX * borderY);

  // Soft algebraic saturation prevents square-wave hard-clamp strobing
  next = softLimit(next);
  curr = clamp(softLimit(curr), -0.95, 0.95);

  if (!(next >= -1.0 && next <= 1.0)) next = 0.0;
  if (!(curr >= -1.0 && curr <= 1.0)) curr = 0.0;

  gl_FragColor = vec4(next, curr, 0.0, 1.0);
}
