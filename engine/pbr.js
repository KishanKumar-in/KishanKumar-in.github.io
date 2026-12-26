// Zero-dependency WebGL2 (GLSL ES 3.00) Physically Based Rendering shader & material module.
// Exports: PBR_MATERIALS, createPBRShader, createShadowShader

/**
 * Curated PBR material presets matching the kinetic sculpture aesthetic.
 * Linear RGB values tuned for ACES filmic tone mapping + HDR Bloom.
 */
export const PBR_MATERIALS = Object.freeze({
  titanium: Object.freeze({
    baseColor: Object.freeze([0.84, 0.88, 0.94]),
    metalness: 0.96,
    roughness: 0.16,
    emissive: Object.freeze([0.10, 0.20, 0.42]),
    irid: 0.35,
  }),
  glass: Object.freeze({
    baseColor: Object.freeze([0.76, 0.88, 1.00]),
    metalness: 0.12,
    roughness: 0.06,
    emissive: Object.freeze([0.18, 0.34, 0.65]),
    irid: 0.95,
  }),
  obsidian: Object.freeze({
    // Refined smoked slate-quartz preset tuned for sunlit alabaster/pearl studio scenes
    baseColor: Object.freeze([0.24, 0.27, 0.34]),
    metalness: 0.55,
    roughness: 0.11,
    emissive: Object.freeze([0.26, 0.22, 0.44]),
    irid: 0.78,
  }),
  copper: Object.freeze({
    baseColor: Object.freeze([0.95, 0.64, 0.48]),
    metalness: 0.96,
    roughness: 0.22,
    emissive: Object.freeze([0.32, 0.12, 0.06]),
    irid: 0.22,
  }),
});

const PBR_UNIFORM_NAMES = [
  "uViewProj",
  "uModel",
  "uLightViewProj",
  "uShadowMap",
  "uCameraPos",
  "uLightDir",
  "uLightColor",
  "uBaseColor",
  "uMetalness",
  "uRoughness",
  "uEmissive",
  "uIrid",
  "uTime",
  "uShadowsEnabled",
  "uDark",
  "uFogColor",
  "uFogDensity",
];

const SHADOW_UNIFORM_NAMES = [
  "uLightViewProj",
  "uModel",
  "uTime",
];

// Shared GLSL snippet so instanced monolith motion matches identically
// between the shadow depth pass and the main Cook-Torrance PBR pass.
const INSTANCED_ANIM_GLSL = `
mat2 buildInstanceSpin(vec4 meta, float time) {
  float phase = meta.x;
  float randRate = fract(sin(phase * 12.9898 + 4.1414) * 43758.5453);
  float spinRate = 0.20 + 0.16 * randRate;
  float angle = time * spinRate;
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float computeInstanceBob(vec4 meta, float time) {
  float phase = meta.x;
  float scaleHint = clamp(meta.w, 0.35, 2.2);
  float freq = 0.74 + 0.28 * (0.5 + 0.5 * cos(phase * 1.73));
  return sin(time * freq + phase) * 0.16 * (0.7 + 0.3 * scaleHint);
}
`;

function buildPBRVertexSource(instanced) {
  const instDecls = instanced
    ? `
layout(location = 3) in vec4 aInstCol0;
layout(location = 4) in vec4 aInstCol1;
layout(location = 5) in vec4 aInstCol2;
layout(location = 6) in vec4 aInstCol3;
layout(location = 7) in vec4 aInstMeta;
${INSTANCED_ANIM_GLSL}`
    : "";

  const transformBody = instanced
    ? `
  mat2 spinRot = buildInstanceSpin(aInstMeta, uTime);
  vec3 localPos = aPos;
  vec3 localNormal = aNormal;
  localPos.xz = spinRot * localPos.xz;
  localNormal.xz = spinRot * localNormal.xz;

  mat4 instMat = mat4(aInstCol0, aInstCol1, aInstCol2, aInstCol3);
  vec4 instWorld = instMat * vec4(localPos, 1.0);
  instWorld.y += computeInstanceBob(aInstMeta, uTime);

  vec4 worldPos4 = uModel * instWorld;
  mat4 combinedMat = uModel * instMat;
  mat3 linear3 = mat3(combinedMat);
  vMeta = aInstMeta;`
    : `
  vec3 localNormal = aNormal;
  vec4 worldPos4 = uModel * vec4(aPos, 1.0);
  mat3 linear3 = mat3(uModel);
  vMeta = vec4(0.0, 0.0, 0.0, 1.0);`;

  return `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
${instDecls}

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform mat4 uLightViewProj;
uniform float uTime;

out vec3 vWorldPos;
out vec3 vNormal;
out vec2 vUv;
out vec4 vShadowCoord;
out vec4 vMeta;

vec3 safeNormalize(vec3 v) {
  float lenSq = dot(v, v);
  return lenSq > 1e-10 ? v * inversesqrt(lenSq) : vec3(0.0, 1.0, 0.0);
}

void main() {
${transformBody}

  // Adjugate-transpose (cofactor) handles non-uniform scale without calling inverse()
  mat3 cofactor = mat3(
    cross(linear3[1], linear3[2]),
    cross(linear3[2], linear3[0]),
    cross(linear3[0], linear3[1])
  );
  float det = dot(linear3[0], cofactor[0]);
  float detSign = det < 0.0 ? -1.0 : 1.0;

  vWorldPos = worldPos4.xyz;
  vNormal = safeNormalize((cofactor * localNormal) * detSign);
  vUv = aUv;
  vShadowCoord = uLightViewProj * worldPos4;

  gl_Position = uViewProj * worldPos4;
}
`;
}

const PBR_FRAGMENT_SOURCE = `#version 300 es
precision highp float;
precision highp sampler2D;

in vec3 vWorldPos;
in vec3 vNormal;
in vec2 vUv;
in vec4 vShadowCoord;
in vec4 vMeta;

uniform sampler2D uShadowMap;
uniform vec3 uCameraPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uBaseColor;
uniform float uMetalness;
uniform float uRoughness;
uniform vec3 uEmissive;
uniform float uIrid;
uniform float uTime;
uniform float uShadowsEnabled;
uniform float uDark;
uniform vec3 uFogColor;
uniform float uFogDensity;

out vec4 fragColor;

const float PI = 3.14159265359;

vec3 safeNormalize(vec3 v) {
  float lenSq = dot(v, v);
  return lenSq > 1e-10 ? v * inversesqrt(lenSq) : vec3(0.0, 1.0, 0.0);
}

float safePow(float base, float expVal) {
  return pow(max(base, 0.0001), expVal);
}

// --- Zero-texture procedural micro-surface noise ---
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float microSurfacePattern(vec2 uv, vec3 worldPos) {
  // Fine brushed grain along UV plus subtle isotropic crystalline variation
  float brushed = sin(uv.x * 180.0 + valueNoise(uv * 14.0) * 5.2) * 0.5 + 0.5;
  float n1 = valueNoise(uv * 28.0 + worldPos.xz * 0.15);
  float n2 = valueNoise(uv * 72.0 - worldPos.y * 0.35);
  return (brushed * 0.35 + n1 * 0.42 + n2 * 0.23) - 0.5;
}

// --- Cook-Torrance BRDF terms ---
float distributionGGX(float NdotH, float alpha) {
  float a2 = alpha * alpha;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / max(PI * denom * denom, 0.0001);
}

float geometrySchlickGGX(float NdotX, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) * 0.125;
  return NdotX / max(NdotX * (1.0 - k) + k, 0.0001);
}

float geometrySmith(float NdotV, float NdotL, float roughness) {
  return geometrySchlickGGX(NdotV, roughness) * geometrySchlickGGX(NdotL, roughness);
}

vec3 fresnelSchlick(float cosTheta, vec3 F0) {
  float t = clamp(1.0 - cosTheta, 0.0, 1.0);
  return F0 + (1.0 - F0) * safePow(t, 5.0);
}

vec3 fresnelSchlickRoughness(float cosTheta, vec3 F0, float roughness) {
  float t = clamp(1.0 - cosTheta, 0.0, 1.0);
  return F0 + (max(vec3(1.0 - roughness), F0) - F0) * safePow(t, 5.0);
}

// --- Thin-film interference tint (dichroic optical Fresnel) ---
vec3 thinFilmIridescence(float cosTheta, float iridStrength, float phaseSeed, float time, float darkMix) {
  float ndv = clamp(cosTheta, 0.0, 1.0);
  float opd = (1.0 - ndv) * 4.25 + phaseSeed * 0.65 + sin(time * 0.28 + phaseSeed) * 0.18;
  vec3 rainbow = 0.5 + 0.5 * cos(6.2831853 * (opd + vec3(0.0, 0.33, 0.67)));
  // Pastel lilac-pearl opalescence in sunlit gallery mode, richer prism in dark mode
  vec3 pastelPearl = mix(vec3(0.86, 0.90, 1.02), vec3(0.94, 0.80, 1.00) + rainbow * 0.28, 0.62);
  vec3 iridPalette = mix(pastelPearl, rainbow * 1.38 + 0.18, darkMix);
  float edge = safePow(clamp(1.0 - ndv, 0.0, 1.0), 1.45);
  float amount = clamp(iridStrength * (0.28 + 0.92 * edge), 0.0, 1.0);
  return mix(vec3(1.0), iridPalette, amount);
}

// --- Direct light Cook-Torrance evaluation ---
vec3 evalDirectLight(
  vec3 N,
  vec3 V,
  vec3 L,
  vec3 radiance,
  vec3 albedo,
  float metalness,
  float roughness,
  float alpha,
  vec3 F0,
  vec3 iridTint
) {
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  if (NdotL <= 0.0) return vec3(0.0);

  vec3 H = safeNormalize(V + L);
  float NdotH = max(dot(N, H), 0.0);
  float HdotV = max(dot(H, V), 0.0);

  float D = distributionGGX(NdotH, alpha);
  float G = geometrySmith(NdotV, NdotL, roughness);
  vec3 F = fresnelSchlick(HdotV, F0) * iridTint;

  vec3 specular = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
  vec3 kD = (vec3(1.0) - clamp(F, 0.0, 1.0)) * (1.0 - metalness);
  vec3 diffuse = kD * albedo / PI;

  return (diffuse + specular) * radiance * NdotL;
}

// --- Procedural studio softbox evaluation ---
float softboxPanel(vec3 dir, vec3 center, vec2 halfSpan, float softness) {
  vec3 c = safeNormalize(center);
  vec3 refUp = abs(c.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 right = safeNormalize(cross(refUp, c));
  vec3 up = cross(c, right);

  float facing = dot(dir, c);
  if (facing <= 0.0) return 0.0;

  vec2 uv = vec2(dot(dir, right), dot(dir, up)) / max(facing, 0.15);
  vec2 d = abs(uv) - halfSpan;
  float dist = max(d.x, d.y);
  float panel = 1.0 - smoothstep(-softness * 0.2, softness, dist);
  return panel * smoothstep(0.0, 0.25, facing);
}

vec3 sampleStudioSpecularIBL(vec3 R, float roughness, float darkMix, float time) {
  float soft = 0.04 + roughness * 0.62;
  float broad = 0.10 + roughness * 0.95;

  // Base vertical studio dome gradient (deep obsidian cobalt vs sunlit gallery sky-blue / warm-ivory)
  float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 darkBase = mix(
    vec3(0.015, 0.032, 0.075),
    vec3(0.045, 0.095, 0.220),
    safePow(up, 0.85)
  );
  vec3 lightLow = vec3(0.84, 0.86, 0.91);   // cool lavender-alabaster floor bounce
  vec3 lightMid = vec3(0.96, 0.95, 0.93);   // warm sunlit ivory horizon
  vec3 lightSky = vec3(0.76, 0.87, 1.04);   // airy gallery sky-blue zenith
  vec3 lightBase = mix(
    mix(lightLow, lightMid, smoothstep(0.0, 0.48, up)),
    lightSky,
    smoothstep(0.45, 1.0, up)
  );
  vec3 env = mix(lightBase, darkBase, darkMix);

  // Subtle horizon sheen band (automotive / ceramic studio reflection line)
  float hWidth = mix(0.038, 0.28, roughness);
  float hD = (R.y - 0.08) / max(hWidth, 0.01);
  float hLine = exp(-(hD * hD));
  vec3 hColorDark = vec3(0.55, 0.90, 1.65);
  vec3 hColorLight = vec3(1.42, 1.38, 1.34); // warm ivory horizon ribbon
  env += mix(hColorLight, hColorDark, darkMix) * hLine * (1.0 - roughness * 0.46);

  // Panel 1: Overhead sunlit skylight / key softbox (silky HDR highlights)
  float keyBox = softboxPanel(R, vec3(0.32, 0.86, 0.36), vec2(0.52, 0.28), broad);
  vec3 keyTint = mix(vec3(1.88, 1.82, 1.72), vec3(2.35, 2.55, 3.00), darkMix);
  env += keyTint * keyBox * (1.18 - roughness * 0.42);

  // Panel 2: Airy sky-blue right window strip
  float cyanStrip = softboxPanel(R, vec3(0.90, 0.24, -0.20), vec2(0.20, 0.68), soft);
  vec3 cyanTint = mix(vec3(0.88, 1.18, 1.56), vec3(0.48, 1.45, 2.65), darkMix);
  env += cyanTint * cyanStrip * (1.08 - roughness * 0.36);

  // Panel 3: Warm ivory-champagne & soft lilac counter strip
  float warmStrip = softboxPanel(R, vec3(-0.88, 0.28, -0.28), vec2(0.22, 0.62), soft);
  vec3 warmTint = mix(vec3(1.52, 1.34, 1.24), vec3(1.45, 0.72, 1.95), darkMix);
  env += warmTint * warmStrip * (1.02 - roughness * 0.34);

  // Panel 4: Soft lower alabaster-water caustic bounce shimmering upward
  float below = 1.0 - smoothstep(-0.55, 0.08, R.y);
  float causticWave = 0.5 + 0.5 * sin(R.x * 9.0 + time * 1.1) * cos(R.z * 8.0 - time * 0.85);
  vec3 bounceCol = mix(vec3(0.76, 0.86, 0.98), vec3(0.06, 0.24, 0.48), darkMix);
  env += bounceCol * below * (0.55 + 0.45 * causticWave) * mix(0.72, 0.65, darkMix);

  // Rear high gallery clerestory window for delicate silhouette glints
  float backWindow = softboxPanel(R, vec3(-0.15, 0.52, -0.84), vec2(0.58, 0.22), broad);
  vec3 backTint = mix(vec3(1.30, 1.36, 1.52), vec3(0.85, 1.15, 1.95), darkMix);
  env += backTint * backWindow * (0.92 - roughness * 0.28);

  return env;
}

vec3 sampleStudioDiffuseIBL(vec3 N, float darkMix) {
  float up = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 skyDark = vec3(0.075, 0.135, 0.280);
  vec3 gndDark = vec3(0.025, 0.048, 0.095);
  vec3 skyLight = vec3(0.92, 0.96, 1.04);  // crisp airy gallery sky fill
  vec3 gndLight = vec3(0.74, 0.72, 0.82);  // soft cool-lavender floor bounce (no murky shadows)
  vec3 sky = mix(skyLight, skyDark, darkMix);
  vec3 gnd = mix(gndLight, gndDark, darkMix);
  vec3 irrad = mix(gnd, sky, up);
  // Subtle sky-blue & warm-ivory studio wrap fill
  irrad += mix(vec3(0.14, 0.17, 0.22), vec3(0.04, 0.08, 0.16), darkMix) * max(N.x, 0.0);
  irrad += mix(vec3(0.16, 0.13, 0.18), vec3(0.07, 0.04, 0.12), darkMix) * max(-N.x, 0.0);
  return irrad;
}

// --- 3x3 PCF soft shadow lookup with slope-scaled bias ---
float computeShadowPCF(vec4 shadowCoord, vec3 N, vec3 L) {
  if (uShadowsEnabled < 0.5) return 1.0;

  vec3 proj = shadowCoord.xyz / max(shadowCoord.w, 1e-5);
  proj = proj * 0.5 + 0.5;
  if (proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0 || proj.z < 0.0 || proj.z > 1.0) {
    return 1.0;
  }

  float ndotl = max(dot(N, L), 0.0);
  float bias = max(0.0028 * (1.0 - ndotl), 0.00075);
  ivec2 texDim = max(textureSize(uShadowMap, 0), ivec2(1));
  vec2 texelSize = 1.0 / vec2(texDim);

  float visible = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 offset = vec2(float(x), float(y)) * texelSize * 1.15;
      float closestDepth = texture(uShadowMap, clamp(proj.xy + offset, 0.0, 1.0)).r;
      visible += (proj.z - bias) > closestDepth ? 0.0 : 1.0;
    }
  }
  visible /= 9.0;

  float edgeDist = min(min(proj.x, 1.0 - proj.x), min(proj.y, 1.0 - proj.y));
  float edgeFade = smoothstep(0.0, 0.08, edgeDist);
  return mix(1.0, visible, edgeFade);
}

void main() {
  vec3 N = safeNormalize(vNormal);
  vec3 V = safeNormalize(uCameraPos - vWorldPos);
  vec3 L = safeNormalize(uLightDir);
  float darkMix = clamp(uDark, 0.0, 1.0);

  // Subtle double-sided normal safety for thin beveled edges or glass interiors
  if (dot(N, V) < 0.0) {
    N = -N;
  }

  // Zero-fetch procedural micro-surface variation
  float micro = microSurfacePattern(vUv, vWorldPos);
  float metalness = clamp(uMetalness, 0.0, 1.0);
  float roughness = clamp(uRoughness + micro * (0.042 * (0.35 + 0.65 * metalness)), 0.04, 0.96);
  float alpha = max(roughness * roughness, 0.0025);

  vec3 albedo = clamp(uBaseColor * (1.0 + micro * 0.06), 0.0, 1.0);
  float NdotV = max(dot(N, V), 0.001);
  vec3 R = reflect(-V, N);

  vec3 F0 = mix(vec3(0.04), albedo, metalness);
  vec3 iridTint = thinFilmIridescence(NdotV, clamp(uIrid, 0.0, 1.5), vMeta.x, uTime, darkMix);

  // Direct Lighting: Key (soft sunlit shadow) + Airy Sky Rim + Alabaster/Lavender Bounce Fill
  float shadow = computeShadowPCF(vShadowCoord, N, L);
  // High luminous shadow floor in light gallery mode prevents harsh black shadows
  float shadowFactor = mix(mix(0.58, 0.18, darkMix), 1.0, shadow);

  vec3 keyColor = max(uLightColor, vec3(0.0)) * mix(1.92, 2.15, darkMix);
  vec3 directKey = evalDirectLight(N, V, L, keyColor, albedo, metalness, roughness, alpha, F0, iridTint) * shadowFactor;

  vec3 Lrim = safeNormalize(vec3(-L.x * 0.85, 0.34, -L.z * 0.90 - 0.35));
  vec3 rimColor = mix(vec3(0.82, 0.94, 1.24), vec3(0.55, 0.98, 2.05), darkMix);
  vec3 directRim = evalDirectLight(N, V, Lrim, rimColor, albedo, metalness, roughness, alpha, F0, iridTint);

  vec3 Lfill = vec3(0.0, -1.0, 0.0);
  float bouncePulse = 0.90 + 0.10 * sin(uTime * 1.15 + vWorldPos.x * 0.8 + vWorldPos.z * 0.7);
  vec3 fillColor = mix(vec3(0.62, 0.60, 0.74), vec3(0.10, 0.24, 0.48), darkMix) * bouncePulse;
  vec3 directFill = evalDirectLight(N, V, Lfill, fillColor, albedo, metalness, roughness, alpha, F0, vec3(1.0));

  // Soft lavender-tinted ambient fill lifted inside cast shadows in gallery light mode
  vec3 shadowLift = mix(vec3(0.085, 0.078, 0.128), vec3(0.015, 0.025, 0.055), darkMix) * (1.0 - shadow) * albedo;

  // Procedural Multi-Softbox Studio IBL (zero cubemap fetches)
  vec3 F_ibl = fresnelSchlickRoughness(NdotV, F0, roughness) * iridTint;
  vec3 kD_ibl = (vec3(1.0) - clamp(F_ibl, 0.0, 1.0)) * (1.0 - metalness);

  vec3 specIBL = sampleStudioSpecularIBL(R, roughness, darkMix, uTime);
  vec3 diffIBL = sampleStudioDiffuseIBL(N, darkMix);

  // Gentle hemispheric occlusion so underside facets stay luminous in gallery daylight
  float hemiAO = mix(
    clamp(0.72 + 0.28 * (N.y * 0.5 + 0.5), 0.66, 1.0),
    clamp(0.45 + 0.55 * (N.y * 0.5 + 0.5), 0.32, 1.0),
    darkMix
  );
  float specWeight = mix(0.96, 1.15, darkMix);
  vec3 ambient = (kD_ibl * albedo * diffIBL * mix(0.95, 0.85, darkMix) + F_ibl * specIBL * specWeight) * hemiAO;

  // Grazing dichroic Fresnel rim + airy ceramic/glass internal wrap glow
  float fresnelEdge = safePow(clamp(1.0 - NdotV, 0.0, 1.0), 3.0);
  vec3 dichroicRim = (iridTint - vec3(0.5)) * uIrid * fresnelEdge * mix(0.42, 0.95, darkMix);
  float glassFactor = (1.0 - metalness) * (1.0 - smoothstep(0.04, 0.35, roughness));
  float backGlow = safePow(clamp(dot(-L, V) * 0.5 + 0.5, 0.0, 1.0), 2.5);
  vec3 glassTranslucency = albedo * mix(vec3(0.62, 0.78, 0.96), vec3(0.45, 0.82, 1.45), darkMix)
    * glassFactor * (0.20 + 0.52 * fresnelEdge + 0.28 * backGlow);

  // Subtle luminous pearl/emissive accent along sculptural silhouettes
  float emPulse = 0.84 + 0.16 * sin(uTime * 1.4 + vMeta.x * 1.7 + vWorldPos.y * 0.65);
  vec3 emissive = max(uEmissive, vec3(0.0)) * emPulse * (0.26 + 0.72 * fresnelEdge) * mix(0.42, 1.05, darkMix);

  vec3 color = directKey + directRim + directFill + ambient + shadowLift + max(dichroicRim, vec3(0.0)) + glassTranslucency + emissive;

  // Exponential-squared atmospheric fog (dissolves distant crystal rings cleanly)
  float dist = length(uCameraPos - vWorldPos);
  float fogArg = dist * max(uFogDensity, 0.0);
  float fogFactor = clamp(1.0 - exp(-(fogArg * fogArg)), 0.0, 1.0);
  color = mix(color, uFogColor, fogFactor);

  // Clamp extreme HDR outliers to prevent bloom whiteout while preserving > 1.0 highlights
  color = clamp(color, vec3(0.0), vec3(10.0));
  fragColor = vec4(color, 1.0);
}
`;

function buildShadowVertexSource(instanced) {
  const instDecls = instanced
    ? `
layout(location = 3) in vec4 aInstCol0;
layout(location = 4) in vec4 aInstCol1;
layout(location = 5) in vec4 aInstCol2;
layout(location = 6) in vec4 aInstCol3;
layout(location = 7) in vec4 aInstMeta;
${INSTANCED_ANIM_GLSL}`
    : "";

  const transformBody = instanced
    ? `
  mat2 spinRot = buildInstanceSpin(aInstMeta, uTime);
  vec3 localPos = aPos;
  localPos.xz = spinRot * localPos.xz;

  mat4 instMat = mat4(aInstCol0, aInstCol1, aInstCol2, aInstCol3);
  vec4 instWorld = instMat * vec4(localPos, 1.0);
  instWorld.y += computeInstanceBob(aInstMeta, uTime);
  vec4 worldPos4 = uModel * instWorld;`
    : `
  vec4 worldPos4 = uModel * vec4(aPos, 1.0);`;

  return `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
${instDecls}

uniform mat4 uLightViewProj;
uniform mat4 uModel;
uniform float uTime;

void main() {
${transformBody}
  gl_Position = uLightViewProj * worldPos4;
}
`;
}

const SHADOW_FRAGMENT_SOURCE = `#version 300 es
precision highp float;

void main() {
  // Depth-only pass writes hardware gl_FragCoord.z to DEPTH_COMPONENT24 attachment
}
`;

function compileShader(gl, type, source, label) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error(`[pbr] Failed to create shader (${label})`);
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || "Unknown compile error";
    gl.deleteShader(shader);
    throw new Error(`[pbr] Shader compile failed (${label}):\n${log}`);
  }
  return shader;
}

function linkProgram(gl, vertSrc, fragSrc, label, uniformNames) {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc, `${label}:vert`);
  let frag;
  try {
    frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc, `${label}:frag`);
  } catch (err) {
    gl.deleteShader(vert);
    throw err;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    throw new Error(`[pbr] Failed to create program (${label})`);
  }

  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);

  // Shaders can be detached & flagged for deletion immediately after linking
  gl.detachShader(program, vert);
  gl.detachShader(program, frag);
  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) || "Unknown link error";
    gl.deleteProgram(program);
    throw new Error(`[pbr] Program link failed (${label}):\n${log}`);
  }

  const locs = {};
  for (let i = 0; i < uniformNames.length; i++) {
    const name = uniformNames[i];
    locs[name] = gl.getUniformLocation(program, name);
  }

  return { program, locs };
}

/**
 * Creates a WebGL2 Cook-Torrance PBR shader program with procedural studio IBL,
 * thin-film iridescence, 3x3 PCF soft shadows, and HDR-friendly highlights.
 *
 * @param {WebGL2RenderingContext} gl
 * @param {{ instanced?: boolean }} [opts]
 * @returns {{ program: WebGLProgram, locs: Record<string, WebGLUniformLocation | null> }}
 */
export function createPBRShader(gl, { instanced = false } = {}) {
  const label = instanced ? "pbr-instanced" : "pbr";
  const result = linkProgram(
    gl,
    buildPBRVertexSource(Boolean(instanced)),
    PBR_FRAGMENT_SOURCE,
    label,
    PBR_UNIFORM_NAMES
  );

  // Bind uShadowMap sampler default to texture unit 0
  if (result.locs.uShadowMap !== null) {
    gl.useProgram(result.program);
    gl.uniform1i(result.locs.uShadowMap, 0);
    gl.useProgram(null);
  }

  return result;
}

/**
 * Creates a lean depth-only shadow map shader matching `createPBRShader` vertex transforms.
 *
 * @param {WebGL2RenderingContext} gl
 * @param {{ instanced?: boolean }} [opts]
 * @returns {{ program: WebGLProgram, locs: Record<string, WebGLUniformLocation | null> }}
 */
export function createShadowShader(gl, { instanced = false } = {}) {
  const label = instanced ? "shadow-instanced" : "shadow";
  return linkProgram(
    gl,
    buildShadowVertexSource(Boolean(instanced)),
    SHADOW_FRAGMENT_SOURCE,
    label,
    SHADOW_UNIFORM_NAMES
  );
}
