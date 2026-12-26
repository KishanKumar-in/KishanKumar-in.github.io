/**
 * Zero-dependency WebGL2 (#version 300 es) real-time Gerstner water shader module.
 * Exports createWaterShader(gl) returning { program, locs }.
 */

const UNIFORM_NAMES = [
  "uViewProj",
  "uModel",
  "uLightViewProj",
  "uShadowMap",
  "uCameraPos",
  "uLightDir",
  "uLightColor",
  "uTime",
  "uWaveHeight",
  "uRipplePos",
  "uRippleAge",
  "uShadowsEnabled",
  "uDark",
  "uFogColor",
  "uFogDensity",
];

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;
precision highp int;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform mat4 uLightViewProj;
uniform float uTime;
uniform float uWaveHeight;
uniform vec2 uRipplePos;
uniform float uRippleAge;

out vec3 vWorldPos;
out vec3 vNormal;
out float vWaveH;
out vec4 vShadowCoord;
out vec2 vUv;

float safeSqrt(float x) {
  return sqrt(max(x, 0.0));
}

vec2 safeNormalize2(vec2 v) {
  float lenSq = dot(v, v);
  return lenSq > 1e-8 ? v * inversesqrt(lenSq) : vec2(1.0, 0.0);
}

vec3 safeNormalize3(vec3 v) {
  float lenSq = dot(v, v);
  return lenSq > 1e-8 ? v * inversesqrt(lenSq) : vec3(0.0, 1.0, 0.0);
}

void addGerstnerWave(
  vec2 xz,
  vec2 rawDir,
  float wavelength,
  float baseAmp,
  float steepness,
  float speed,
  float phaseOffset,
  float waveScale,
  float time,
  inout vec3 disp,
  inout vec3 tangentX,
  inout vec3 tangentZ
) {
  vec2 dir = safeNormalize2(rawDir);
  float k = 6.28318530718 / max(wavelength, 0.1);
  float amp = baseAmp * waveScale;
  // Clamp Jacobian contribution per wave so crests stay sharp and never self-intersect.
  float qka = min(steepness * k * amp, 0.19);
  float qa = qka / k;
  float omega = speed * safeSqrt(9.81 * k * 0.28);

  float theta = k * dot(dir, xz) - omega * time + phaseOffset;
  float s = sin(theta);
  float c = cos(theta);

  disp.x += qa * dir.x * c;
  disp.y += amp * s;
  disp.z += qa * dir.y * c;

  float dxdx = -qka * dir.x * dir.x * s;
  float dydx = amp * k * dir.x * c;
  float dzdx = -qka * dir.x * dir.y * s;

  float dxdz = dzdx;
  float dydz = amp * k * dir.y * c;
  float dzdz = -qka * dir.y * dir.y * s;

  tangentX += vec3(dxdx, dydx, dzdx);
  tangentZ += vec3(dxdz, dydz, dzdz);
}

void main() {
  vec4 baseWorld = uModel * vec4(aPos, 1.0);
  vec2 xz = baseWorld.xz;

  float waveScale = clamp(uWaveHeight, 0.0, 2.5);
  float t = uTime;

  vec3 disp = vec3(0.0);
  vec3 tangentX = vec3(1.0, 0.0, 0.0);
  vec3 tangentZ = vec3(0.0, 0.0, 1.0);

  // 4 directional Gerstner waves sized cleanly above the 96x96 Nyquist limit.
  addGerstnerWave(xz, vec2( 0.86,  0.51), 11.5, 0.260, 0.58, 1.02, 0.00, waveScale, t, disp, tangentX, tangentZ);
  addGerstnerWave(xz, vec2(-0.44,  0.90),  7.3, 0.170, 0.54, 1.18, 1.70, waveScale, t, disp, tangentX, tangentZ);
  addGerstnerWave(xz, vec2( 0.32, -0.95),  4.2, 0.095, 0.48, 1.32, 3.10, waveScale, t, disp, tangentX, tangentZ);
  addGerstnerWave(xz, vec2(-0.92, -0.39),  2.7, 0.050, 0.38, 1.48, 4.60, waveScale, t, disp, tangentX, tangentZ);

  // Interactive radial pointer ripple with exact analytical slope derivatives.
  if (uRippleAge >= 0.0 && uRippleAge < 6.5) {
    vec2 rDelta = xz - uRipplePos;
    float rDistSq = dot(rDelta, rDelta);
    float rDist = safeSqrt(rDistSq + 1e-6);
    vec2 rDir = rDelta / max(rDist, 1e-3);

    float front = uRippleAge * 4.6;
    float dr = rDist - front;
    float sigma = 1.65 + uRippleAge * 0.45;
    float inv2Sig2 = 1.0 / max(2.0 * sigma * sigma, 1e-4);

    float envSpace = exp(-clamp(dr * dr * inv2Sig2, 0.0, 40.0));
    float envFade = exp(-uRippleAge * 0.68) * smoothstep(0.0, 0.08, uRippleAge) * exp(-rDist * 0.085);
    float centerFade = smoothstep(0.0, 0.45, rDist);

    float kR = 2.6;
    float phaseR = kR * dr;
    float sinR = sin(phaseR);
    float cosR = cos(phaseR);

    float ampR = 0.24 * envFade * envSpace * centerFade;
    float hRipple = ampR * sinR;
    float dhdr = ampR * (kR * cosR + (-2.0 * dr * inv2Sig2 - 0.085) * sinR);

    disp.y += hRipple;
    tangentX.y += dhdr * rDir.x;
    tangentZ.y += dhdr * rDir.y;
  }

  vec3 worldPos = baseWorld.xyz + disp;
  vec3 waveNormal = safeNormalize3(cross(tangentZ, tangentX));

  vWorldPos = worldPos;
  vNormal = waveNormal;
  vWaveH = disp.y;
  vShadowCoord = uLightViewProj * vec4(worldPos, 1.0);
  vUv = aUv;

  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D uShadowMap;
uniform vec3 uCameraPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uTime;
uniform float uWaveHeight;
uniform vec2 uRipplePos;
uniform float uRippleAge;
uniform float uShadowsEnabled;
uniform float uDark;
uniform vec3 uFogColor;
uniform float uFogDensity;

in vec3 vWorldPos;
in vec3 vNormal;
in float vWaveH;
in vec4 vShadowCoord;
in vec2 vUv;

out vec4 fragColor;

float safeSqrt(float x) {
  return sqrt(max(x, 0.0));
}

float safePow(float x, float y) {
  return pow(max(x, 1e-4), y);
}

vec2 safeNormalize2(vec2 v) {
  float lenSq = dot(v, v);
  return lenSq > 1e-8 ? v * inversesqrt(lenSq) : vec2(1.0, 0.0);
}

vec3 safeNormalize3(vec3 v) {
  float lenSq = dot(v, v);
  return lenSq > 1e-8 ? v * inversesqrt(lenSq) : vec3(0.0, 1.0, 0.0);
}

float computeMicroSlope(vec2 p, float t, float camDist, out vec2 grad) {
  // Subtle rotated capillary micro-ripples attenuated with distance to prevent aliasing.
  float atten = exp(-camDist * 0.052) * clamp(0.35 + uWaveHeight * 0.65, 0.25, 1.25);

  mat2 rot1 = mat2(0.848, -0.530, 0.530, 0.848);
  mat2 rot2 = mat2(-0.616, -0.788, 0.788, -0.616);

  vec2 p1 = rot1 * p * 1.65 + vec2(t * 0.62, -t * 0.44);
  vec2 p2 = rot2 * p * 2.55 + vec2(-t * 0.88, t * 0.71);
  vec2 p3 = p * 3.80 + vec2(t * 1.15, t * 0.83);

  vec2 g1 = vec2(cos(p1.x + sin(p1.y * 0.7)), cos(p1.y + sin(p1.x * 0.6))) * 0.022;
  vec2 g2 = vec2(cos(p2.x - sin(p2.y * 0.8)), cos(p2.y + sin(p2.x * 0.7))) * 0.014;
  vec2 g3 = vec2(cos(p3.x), sin(p3.y)) * 0.008;

  grad = (transpose(rot1) * g1 + transpose(rot2) * g2 + g3) * atten;
  return atten;
}

float computeCaustics(vec2 xz, vec2 nXZ, float t) {
  vec2 pA = xz * 0.56 + nXZ * 0.90;
  float warpA1 = sin(pA.y * 1.18 + t * 0.56) * 0.65 + cos(pA.x * 0.84 - t * 0.44) * 0.45;
  float warpA2 = cos(pA.x * 1.26 - t * 0.50) * 0.65 + sin(pA.y * 0.96 + t * 0.39) * 0.45;
  float webA = 1.0 - 0.5 * abs(sin(pA.x + warpA1 + t * 0.30) + sin(pA.y + warpA2 - t * 0.26));
  float cA = safePow(clamp(webA, 0.0, 1.0), 4.0);

  mat2 rot = mat2(0.766, -0.643, 0.643, 0.766);
  vec2 pB = rot * (xz * 1.24 - nXZ * 0.74);
  float warpB1 = sin(pB.y * 1.42 - t * 0.76) * 0.58;
  float warpB2 = cos(pB.x * 1.36 + t * 0.70) * 0.58;
  float webB = 1.0 - 0.5 * abs(sin(pB.x + warpB1 - t * 0.42) + cos(pB.y + warpB2 + t * 0.46));
  float cB = safePow(clamp(webB, 0.0, 1.0), 5.2);

  return clamp(cA * 0.74 + cB * 0.60, 0.0, 1.35);
}

float sampleShadowPCF(vec4 shadowCoord, vec3 N, vec3 L) {
  if (uShadowsEnabled < 0.5 || shadowCoord.w <= 1e-5) {
    return 1.0;
  }

  vec3 proj = shadowCoord.xyz / max(shadowCoord.w, 1e-5);
  proj = proj * 0.5 + 0.5;

  if (
    proj.x <= 0.0 || proj.x >= 1.0 ||
    proj.y <= 0.0 || proj.y >= 1.0 ||
    proj.z <= 0.0 || proj.z >= 1.0
  ) {
    return 1.0;
  }

  float ndl = max(dot(N, L), 0.0);
  float bias = 0.0012 + 0.0026 * (1.0 - ndl);

  vec2 texSize = vec2(max(textureSize(uShadowMap, 0), ivec2(1)));
  vec2 texel = (1.35 / texSize);

  float sum = 0.0;
  float weightSum = 0.0;

  // Tent-weighted 3x3 PCF kernel for silky shadow penumbras on moving waves.
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      float wx = (x == 0) ? 2.0 : 1.0;
      float wy = (y == 0) ? 2.0 : 1.0;
      float w = wx * wy;
      vec2 uv = clamp(proj.xy + vec2(float(x), float(y)) * texel, vec2(0.001), vec2(0.999));
      float d = textureLod(uShadowMap, uv, 0.0).r;
      sum += ((proj.z - bias <= d) ? 1.0 : 0.0) * w;
      weightSum += w;
    }
  }

  float rawShadow = sum / max(weightSum, 1.0);

  // Smooth fade near shadow frustum edges so the ortho boundary is never visible.
  vec2 edgeDist = min(proj.xy, 1.0 - proj.xy);
  float edgeMask = smoothstep(0.0, 0.07, min(edgeDist.x, edgeDist.y));
  return mix(1.0, rawShadow, edgeMask);
}

vec3 sampleProceduralSky(vec3 R, vec3 L, vec3 lightCol, float darkMix) {
  float h = clamp(R.y, 0.0, 1.0);

  // Sunlit glacial pearl-aqua & cerulean silk sky (light) vs obsidian-cobalt (dark).
  vec3 darkHorizon = vec3(0.048, 0.105, 0.240);
  vec3 darkMid = vec3(0.014, 0.036, 0.098);
  vec3 darkZenith = vec3(0.005, 0.011, 0.028);
  vec3 darkSky = mix(darkHorizon, darkMid, smoothstep(0.0, 0.30, h));
  darkSky = mix(darkSky, darkZenith, smoothstep(0.24, 0.92, h));

  vec3 lightHorizon = vec3(0.955, 0.960, 0.975);
  vec3 lightMid = vec3(0.825, 0.905, 0.965);
  vec3 lightZenith = vec3(0.665, 0.805, 0.925);
  vec3 lightSky = mix(lightHorizon, lightMid, smoothstep(0.0, 0.28, h));
  lightSky = mix(lightSky, lightZenith, smoothstep(0.22, 0.90, h));

  vec3 sky = mix(lightSky, darkSky, darkMix);

  // Procedural multi-softbox studio reflections.
  vec3 stripLeftDir = safeNormalize3(vec3(-0.78, 0.40, -0.48));
  vec3 stripRightDir = safeNormalize3(vec3(0.82, 0.34, -0.46));
  vec3 overheadDir = safeNormalize3(vec3(0.08, 0.94, 0.32));

  float stripLeft = safePow(max(dot(R, stripLeftDir), 0.0), 16.0);
  float stripRight = safePow(max(dot(R, stripRightDir), 0.0), 12.0);
  float overhead = safePow(max(dot(R, overheadDir), 0.0), 9.0);

  vec3 leftCol = mix(vec3(0.98, 0.99, 1.00), vec3(0.22, 0.62, 1.25), darkMix);
  vec3 rightCol = mix(vec3(1.00, 0.96, 0.90), vec3(0.54, 0.30, 0.95), darkMix);
  vec3 topCol = mix(vec3(0.97, 0.98, 1.00), vec3(0.24, 0.46, 0.82), darkMix);

  sky += leftCol * stripLeft * mix(0.30, 0.58, darkMix);
  sky += rightCol * stripRight * mix(0.26, 0.42, darkMix);
  sky += topCol * overhead * mix(0.26, 0.24, darkMix);

  // Soft porcelain-ivory horizon reflection ribbon.
  float horizonBand = exp(-abs(R.y) * 8.0);
  vec3 bandCol = mix(vec3(0.985, 0.975, 0.955), vec3(0.16, 0.34, 0.68), darkMix);
  sky += bandCol * horizonBand * mix(0.26, 0.36, darkMix);

  // Reflected warm ivory key-light aureole.
  float sunHalo = safePow(max(dot(R, L), 0.0), 22.0);
  vec3 haloTint = mix(vec3(1.00, 0.97, 0.90), lightCol, darkMix);
  sky += mix(lightCol, haloTint, 0.5) * sunHalo * mix(0.42, 0.82, darkMix);

  return sky;
}

void main() {
  float darkMix = clamp(uDark, 0.0, 1.0);
  vec3 viewVec = uCameraPos - vWorldPos;
  float camDist = safeSqrt(dot(viewVec, viewVec) + 1e-6);
  vec3 V = safeNormalize3(viewVec);
  vec3 L = safeNormalize3(uLightDir);
  vec3 lightCol = max(uLightColor, vec3(0.0));

  vec3 N = safeNormalize3(vNormal);

  // Layer delicate analytical capillary shimmer onto smooth Gerstner normals.
  vec2 microGrad;
  computeMicroSlope(vWorldPos.xz, uTime, camDist, microGrad);
  N.xz -= microGrad;

  // Crisp high-frequency capillary ripple rings synced with the pointer wave.
  if (uRippleAge >= 0.0 && uRippleAge < 6.5) {
    vec2 rDelta = vWorldPos.xz - uRipplePos;
    float rDist = safeSqrt(dot(rDelta, rDelta) + 1e-6);
    vec2 rDir = rDelta / max(rDist, 1e-3);

    float front = uRippleAge * 4.6;
    float dr = rDist - front;
    float sigma = 1.15 + uRippleAge * 0.38;
    float env = exp(-clamp((dr * dr) / max(2.0 * sigma * sigma, 1e-4), 0.0, 40.0));
    float fade = exp(-uRippleAge * 0.78) * smoothstep(0.0, 0.08, uRippleAge) * smoothstep(0.0, 0.30, rDist);
    float fineSlope = cos(dr * 6.2) * env * fade * 0.22;
    N.xz -= rDir * fineSlope;
  }

  N = safeNormalize3(N);

  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float NdotL = clamp(dot(N, L), 0.0, 1.0);
  float shadow = sampleShadowPCF(vShadowCoord, N, L);

  // Dual-frequency procedural caustic ribbons concentrated across wave troughs.
  float caustics = computeCaustics(vWorldPos.xz, N.xz, uTime);
  float troughMask = clamp(0.72 - vWaveH * 2.05, 0.20, 1.0);
  float causticDistFade = exp(-camDist * 0.048);
  float causticVis = caustics * troughMask * causticDistFade * mix(0.42, 1.0, shadow);

  // Water body absorption: sunlit glacial pearl-aqua & cerulean silk (light) vs obsidian-sapphire (dark).
  vec3 deepDark = vec3(0.004, 0.012, 0.034);
  vec3 shallowDark = vec3(0.018, 0.095, 0.210);
  vec3 deepLight = vec3(0.300, 0.595, 0.725);
  vec3 shallowLight = vec3(0.665, 0.865, 0.910);

  vec3 deepCol = mix(deepLight, deepDark, darkMix);
  vec3 shallowCol = mix(shallowLight, shallowDark, darkMix);

  // Soft tinted cerulean-lavender shadow instead of dark black shadows in light mode.
  float crestMask = smoothstep(-0.05, 0.25, vWaveH);
  vec3 litBody = mix(deepCol, shallowCol, crestMask * 0.74 + (1.0 - NdotV) * 0.26);
  vec3 shadowTintLight = vec3(0.68, 0.76, 0.89);
  vec3 shadowTintDark = vec3(0.26, 0.28, 0.34);
  vec3 shadowBodyTint = mix(mix(shadowTintLight, shadowTintDark, darkMix), vec3(1.0), shadow);
  vec3 bodyColor = litBody * shadowBodyTint;

  // Subsurface forward scatter through backlit sunlit glacial wave crests.
  vec3 hSSS = safeNormalize3(L + N * 0.45);
  float sss = safePow(clamp(dot(V, -hSSS), 0.0, 1.0), 2.8) * smoothstep(-0.06, 0.26, vWaveH + 0.05);
  vec3 sssTint = mix(vec3(0.56, 0.90, 0.92), vec3(0.06, 0.42, 0.88), darkMix);
  bodyColor += sssTint * lightCol * sss * mix(0.45, 0.62, shadow) * mix(0.48, 0.82, darkMix);

  // Delicate shimmering aqua & champagne caustic ribbons woven into wave troughs.
  vec3 causticDarkCol = mix(vec3(0.12, 0.52, 1.00), vec3(0.28, 0.94, 0.98), clamp(caustics * 0.8, 0.0, 1.0));
  vec3 causticLightCol = mix(vec3(0.54, 0.89, 0.94), vec3(1.00, 0.94, 0.82), clamp(caustics * 0.82, 0.0, 1.0));
  vec3 causticCol = mix(causticLightCol, causticDarkCol, darkMix);
  bodyColor += causticCol * causticVis * mix(0.46, 0.36, darkMix);

  // Schlick Fresnel reflection blending glacial water absorption with bright ivory-sky softboxes.
  float f0 = mix(0.062, 0.048, darkMix);
  float fresnel = clamp(f0 + (1.0 - f0) * safePow(1.0 - NdotV, 4.6), 0.04, 0.96);

  vec3 R = reflect(-V, N);
  R.y = max(R.y, 0.001);
  vec3 reflColor = sampleProceduralSky(safeNormalize3(R), L, lightCol, darkMix);
  // Soft atmospheric tinted shadow attenuation keeps cast silhouettes delicate and luminous.
  vec3 reflShadowTint = mix(mix(vec3(0.76, 0.82, 0.92), vec3(0.48, 0.50, 0.56), darkMix), vec3(1.0), shadow);
  reflColor *= reflShadowTint;

  vec3 color = mix(bodyColor, reflColor, fresnel);

  // Crisp specular sun/key-light glints with HDR peaks (> 1.0) so Post-FX Bloom catches sparkles.
  vec3 H = safeNormalize3(L + V);
  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float lightGate = smoothstep(0.0, 0.09, NdotL) * mix(0.25, 1.0, shadow);

  float specTight = safePow(NdotH, 520.0) * mix(3.2, 4.6, darkMix);
  float specWide = safePow(NdotH, 42.0) * mix(0.32, 0.42, darkMix);
  vec3 glintTint = mix(mix(vec3(1.00, 0.97, 0.91), lightCol, 0.45), lightCol, darkMix);
  color += glintTint * (specTight + specWide) * lightGate * mix(0.92, 1.18, darkMix);

  // Subtle counter-angle cool silk-pearl rim glint across opposing wave facets.
  vec3 L2 = safeNormalize3(vec3(-0.62, 0.38, -0.68));
  vec3 H2 = safeNormalize3(L2 + V);
  float specRim = safePow(clamp(dot(N, H2), 0.0, 1.0), 130.0) * mix(0.30, 0.72, darkMix);
  vec3 rimLightCol = mix(vec3(0.90, 0.95, 1.00), vec3(0.34, 0.68, 1.35), darkMix);
  color += rimLightCol * specRim * mix(0.68, 1.0, shadow);

  // Subtle pearl-opalescent iridescent crest highlight (aqua, champagne, blush-lavender sheen).
  float phase = 1.0 - NdotV;
  vec3 iridSpectrum = 0.5 + 0.5 * cos(6.28318530718 * (phase * 1.18 + vWaveH * 1.55 + vec3(0.0, 0.33, 0.67)));
  vec3 iridLight = mix(vec3(0.94, 0.98, 1.00), mix(vec3(1.00, 0.94, 0.88), iridSpectrum, 0.48), 0.72);
  vec3 iridTint = mix(iridLight * 1.08, iridSpectrum * vec3(0.72, 0.96, 1.38), darkMix);
  float iridMask = crestMask * safePow(phase, 2.3) * mix(0.34, 0.78, darkMix);
  color += iridTint * iridMask * mix(0.72, 1.0, shadow);

  // Soft porcelain-mist exponential atmospheric fog + circular radial UV edge fade.
  float fogDens = max(uFogDensity, 0.0);
  float fogFactor = clamp(1.0 - exp(-min(safePow(camDist * fogDens, 1.48), 40.0)), 0.0, 1.0);

  vec2 uvCentered = (vUv - 0.5) * 2.0;
  float uvRadius = safeSqrt(dot(uvCentered, uvCentered));
  float radialFogFade = smoothstep(0.50, 0.92, uvRadius);
  float finalFog = max(fogFactor, radialFogFade);

  // Blend gently with porcelain-mist floor in light mode so horizon stays luminous even under varied fog uniforms.
  vec3 mistColor = mix(mix(vec3(0.945, 0.948, 0.956), uFogColor, 0.68), uFogColor, darkMix);
  color = mix(color, mistColor, finalFog);

  // Smooth alpha dissolve at the outer ring if blending is enabled by the renderer.
  float alpha = 1.0 - smoothstep(0.78, 0.985, uvRadius);
  fragColor = vec4(max(color, vec3(0.0)), alpha);
}
`;

function compileShader(gl, type, source, label) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error(`Failed to allocate ${label} shader.`);
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "Unknown compile error";
    gl.deleteShader(shader);
    throw new Error(`${label} shader compile error: ${info}`);
  }
  return shader;
}

/**
 * Compiles and links the Gerstner water WebGL2 program.
 * @param {WebGL2RenderingContext} gl
 * @returns {{ program: WebGLProgram, locs: Record<string, WebGLUniformLocation | null> }}
 */
export function createWaterShader(gl) {
  const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE, "water-vertex");
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE, "water-fragment");

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    throw new Error("Failed to allocate water shader program.");
  }

  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.bindAttribLocation(program, 1, "aNormal");
  gl.bindAttribLocation(program, 2, "aUv");
  gl.linkProgram(program);

  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || "Unknown link error";
    gl.deleteProgram(program);
    throw new Error(`water shader link error: ${info}`);
  }

  const locs = {};
  for (let i = 0; i < UNIFORM_NAMES.length; i++) {
    const name = UNIFORM_NAMES[i];
    locs[name] = gl.getUniformLocation(program, name);
  }

  const prevProgram = gl.getParameter(gl.CURRENT_PROGRAM);
  gl.useProgram(program);
  if (locs.uShadowMap !== null) {
    gl.uniform1i(locs.uShadowMap, 0);
  }
  gl.useProgram(prevProgram);

  return { program, locs };
}
