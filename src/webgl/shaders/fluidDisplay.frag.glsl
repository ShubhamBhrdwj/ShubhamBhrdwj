precision highp float;

uniform sampler2D uHeightTex;
uniform vec2 uTexel;
uniform float uTime;
uniform float uAspect;
uniform float uZoomPulse;
uniform float uScrollVelocity;
uniform float uCompact;
uniform float uSliceImpulse;
uniform float uAnalyticalOnly;
uniform vec2 uFallbackRippleUv;
uniform float uFallbackRippleAge;
uniform vec3 uBgTint;
uniform vec3 uAccentColor;

varying vec2 vUv;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float silkDrift(vec2 p) {
  float speed = 1.0 + uCompact * 0.45;
  float amp = 1.0 + uCompact * 0.48;
  float a = snoise(p * 1.45 + vec2(uTime * 0.032 * speed, -uTime * 0.024 * speed));
  float b = snoise(p * 2.85 - vec2(uTime * 0.021 * speed, uTime * 0.035 * speed));
  return (a * 0.07 + b * 0.032) * amp;
}

float analyticalRipple(vec2 uv) {
  if (uFallbackRippleAge > 1.8) return 0.0;
  vec2 d = (uv - uFallbackRippleUv) * vec2(uAspect, 1.0);
  float dist = length(d);
  float waveFront = uFallbackRippleAge * 0.65;
  float ring = exp(-pow(dist - waveFront, 2.0) / 0.0045) * sin((dist - waveFront) * 32.0);
  float fade = max(0.0, 1.0 - uFallbackRippleAge / 1.8);
  return ring * fade * fade * 0.28;
}

float sampleHeight(vec2 uv) {
  float fboH = 0.0;
  if (uAnalyticalOnly < 0.5) {
    fboH = texture2D(uHeightTex, clamp(uv, 0.002, 0.998)).r;
    if (!(fboH >= -1.2 && fboH <= 1.2)) fboH = 0.0;
  } else {
    fboH = analyticalRipple(uv);
  }
  vec2 aspectScale = uCompact > 0.5
    ? vec2(1.0, 1.0 / max(uAspect, 0.42))
    : vec2(uAspect, 1.0);
  vec2 silkCoord = (uv - 0.5) * aspectScale;
  return fboH * (0.45 + uCompact * 0.14) + silkDrift(silkCoord);
}

void main() {
  // Radial optical zoom-warp during section transitions
  vec2 center = vec2(0.5);
  vec2 dir = vUv - center;
  float r = length(dir);
  float warp = clamp(uZoomPulse, 0.0, 1.0) * 0.14;
  vec2 baseUv = clamp(center + dir * (1.0 - warp * r), 0.003, 0.997);

  // Watch Dogs 2 Event-Driven Graphic Slice-Shear Bands (calm 0.0 at rest)
  float sliceImp = clamp(uSliceImpulse, 0.0, 1.0);
  float vermilionSliceEdge = 0.0;
  if (sliceImp > 0.005) {
    float band1 = step(0.28, vUv.y) * (1.0 - step(0.304, vUv.y));
    float band2 = step(0.54, vUv.y) * (1.0 - step(0.562, vUv.y));
    float band3 = step(0.76, vUv.y) * (1.0 - step(0.782, vUv.y));
    float shear = (band1 * 1.0 - band2 * 0.85 + band3 * 0.7) * 0.016 * sliceImp;
    baseUv.x = clamp(baseUv.x + shear, 0.003, 0.997);

    float glintLine = step(0.560, vUv.y) * (1.0 - step(0.564, vUv.y));
    vermilionSliceEdge = glintLine * sliceImp * 0.36;
  }

  float chromaShift = warp * 0.012 * r;
  vec2 chromaDir = r > 0.0001 ? dir / r : vec2(0.0);

  // Analytical per-pixel normal from heightfield central differences
  float eps = uTexel.x * 1.6;
  float hL = sampleHeight(baseUv - vec2(eps, 0.0));
  float hR = sampleHeight(baseUv + vec2(eps, 0.0));
  float hD = sampleHeight(baseUv - vec2(0.0, eps));
  float hU = sampleHeight(baseUv + vec2(0.0, eps));

  float normalGain = 2.4 + uCompact * 0.65;
  vec3 N = normalize(vec3((hL - hR) * normalGain, (hD - hU) * normalGain, 0.14));
  vec3 V = normalize(vec3((baseUv - 0.5) * -0.45, 1.0));

  vec3 keyDir = normalize(vec3(0.32, 0.58, 0.75));
  vec3 rimDir = normalize(vec3(-0.55, -0.35, 0.76));

  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 4.0);

  vec3 halfKey = normalize(keyDir + V);
  float specKey = pow(max(dot(N, halfKey), 0.0), mix(72.0, 48.0, uCompact));

  vec3 halfRim = normalize(rimDir + V);
  float specRim = pow(max(dot(N, halfRim), 0.0), mix(48.0, 34.0, uCompact));

  float hChroma = sampleHeight(baseUv + chromaDir * chromaShift);
  float causticSlope = clamp(abs(hR - hL) * 4.2 + abs(hChroma - hL) * 2.0, 0.0, 1.0);

  // Procedural Ordered Micro-Halftone ONLY on bright Fresnel specular crests
  float scrollBoost = clamp(abs(uScrollVelocity) * 0.65, 0.0, 0.65);
  float peakEnergy = specKey * (1.0 + scrollBoost) + fresnel * 0.24;
  float halftoneMask = smoothstep(0.16, 0.52, peakEnergy);
  vec2 htCell = fract(gl_FragCoord.xy / 4.0) - 0.5;
  float htDot = 1.0 - smoothstep(0.16, 0.36, length(htCell));
  float halftoneGain = mix(1.0, 0.66 + 0.54 * htDot, halftoneMask * 0.68);

  // Deep obsidian silk base + halftone-screened bright highlights
  vec3 troughColor = uBgTint * 0.85;
  vec3 crestColor = mix(uBgTint * 2.4, uAccentColor, 0.65);

  vec3 color = mix(troughColor, crestColor, fresnel * (0.28 + uCompact * 0.20) * halftoneGain);
  color += mix(vec3(0.94, 0.93, 0.90), uAccentColor, 0.42) * specKey * (0.34 + uCompact * 0.24) * halftoneGain;
  color += uAccentColor * (specRim * (0.22 + uCompact * 0.16) + causticSlope * (0.14 + uCompact * 0.08));

  color += vec3(1.0, 0.18, 0.0) * vermilionSliceEdge;

  float vig = smoothstep(0.2, 1.05, r * 1.15);
  color = mix(color, uBgTint * 0.54, vig * (0.72 - uCompact * 0.24));

  gl_FragColor = vec4(color, 1.0);
}
