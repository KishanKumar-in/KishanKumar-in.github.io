// Zero-dependency WebGL2 (#version 300 es) Shadow Map + HDR Bloom + Post-FX + Colour Grading pipeline.

const FULLSCREEN_VERT = `#version 300 es
precision highp float;

out vec2 vUv;

void main() {
  vec2 pos = vec2(
    gl_VertexID == 1 ? 2.0 : 0.0,
    gl_VertexID == 2 ? 2.0 : 0.0
  );
  vUv = pos;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`;

const BRIGHT_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uSceneTex;
uniform vec2 uTexelSize;
uniform float uBloomThreshold;

vec3 sanitize(vec3 c, float maxVal) {
  vec3 bad = vec3(
    isnan(c.r) || isinf(c.r) ? 1.0 : 0.0,
    isnan(c.g) || isinf(c.g) ? 1.0 : 0.0,
    isnan(c.b) || isinf(c.b) ? 1.0 : 0.0
  );
  c = mix(c, vec3(0.0), bad);
  return clamp(c, vec3(0.0), vec3(maxVal));
}

void main() {
  vec2 o = uTexelSize * 0.5;
  vec3 c = sanitize(texture(uSceneTex, clamp(vUv + vec2(-o.x, -o.y), 0.001, 0.999)).rgb, 12.0);
  c += sanitize(texture(uSceneTex, clamp(vUv + vec2(o.x, -o.y), 0.001, 0.999)).rgb, 12.0);
  c += sanitize(texture(uSceneTex, clamp(vUv + vec2(-o.x, o.y), 0.001, 0.999)).rgb, 12.0);
  c += sanitize(texture(uSceneTex, clamp(vUv + vec2(o.x, o.y), 0.001, 0.999)).rgb, 12.0);
  c *= 0.25;

  float threshold = max(uBloomThreshold, 0.05);
  float lum = max(c.r, max(c.g, c.b));
  float knee = threshold * 0.45;
  float soft = clamp(lum - threshold + knee, 0.0, 2.0 * knee);
  soft = (soft * soft) / (4.0 * knee + 0.00001);
  float contrib = max(soft, lum - threshold) / max(lum, 0.0001);

  vec3 bloom = c * clamp(contrib, 0.0, 1.0);
  fragColor = vec4(sanitize(bloom, 12.0), 1.0);
}
`;

const BLUR_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;
uniform vec2 uDir;

vec3 sanitize(vec3 c, float maxVal) {
  vec3 bad = vec3(
    isnan(c.r) || isinf(c.r) ? 1.0 : 0.0,
    isnan(c.g) || isinf(c.g) ? 1.0 : 0.0,
    isnan(c.b) || isinf(c.b) ? 1.0 : 0.0
  );
  c = mix(c, vec3(0.0), bad);
  return clamp(c, vec3(0.0), vec3(maxVal));
}

void main() {
  vec3 sum = sanitize(texture(uTex, vUv).rgb, 12.0) * 0.2270270270;

  sum += sanitize(texture(uTex, clamp(vUv + uDir * 1.0, 0.001, 0.999)).rgb, 12.0) * 0.1945945946;
  sum += sanitize(texture(uTex, clamp(vUv - uDir * 1.0, 0.001, 0.999)).rgb, 12.0) * 0.1945945946;

  sum += sanitize(texture(uTex, clamp(vUv + uDir * 2.0, 0.001, 0.999)).rgb, 12.0) * 0.1216216216;
  sum += sanitize(texture(uTex, clamp(vUv - uDir * 2.0, 0.001, 0.999)).rgb, 12.0) * 0.1216216216;

  sum += sanitize(texture(uTex, clamp(vUv + uDir * 3.0, 0.001, 0.999)).rgb, 12.0) * 0.0540540541;
  sum += sanitize(texture(uTex, clamp(vUv - uDir * 3.0, 0.001, 0.999)).rgb, 12.0) * 0.0540540541;

  sum += sanitize(texture(uTex, clamp(vUv + uDir * 4.0, 0.001, 0.999)).rgb, 12.0) * 0.0162162162;
  sum += sanitize(texture(uTex, clamp(vUv - uDir * 4.0, 0.001, 0.999)).rgb, 12.0) * 0.0162162162;

  fragColor = vec4(sanitize(sum, 12.0), 1.0);
}
`;

const COMPOSITE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
uniform float uExposure;
uniform float uBloomStrength;
uniform float uChroma;
uniform float uVignette;
uniform float uGrain;
uniform float uTime;
uniform float uSkipChroma;
uniform float uSkipGrain;
uniform vec3 uLift;
uniform vec3 uGamma;
uniform vec3 uGain;
uniform float uSaturation;
uniform float uContrast;
uniform float uTemp;
uniform float uTint;

vec3 sanitize(vec3 c, float maxVal) {
  vec3 bad = vec3(
    isnan(c.r) || isinf(c.r) ? 1.0 : 0.0,
    isnan(c.g) || isinf(c.g) ? 1.0 : 0.0,
    isnan(c.b) || isinf(c.b) ? 1.0 : 0.0
  );
  c = mix(c, vec3(0.0), bad);
  return clamp(c, vec3(0.0), vec3(maxVal));
}

vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / max(x * (c * x + d) + e, vec3(0.0001)), 0.0, 1.0);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 centered = vUv - 0.5;
  vec3 sceneCol;

  if (uSkipChroma < 0.5 && uChroma > 0.00001) {
    vec2 off = centered * length(centered) * 2.0 * uChroma;
    float r = texture(uSceneTex, clamp(vUv + off, 0.001, 0.999)).r;
    float g = texture(uSceneTex, vUv).g;
    float b = texture(uSceneTex, clamp(vUv - off, 0.001, 0.999)).b;
    sceneCol = vec3(r, g, b);
  } else {
    sceneCol = texture(uSceneTex, vUv).rgb;
  }

  vec3 col = sanitize(sceneCol, 12.0);
  if (uBloomStrength > 0.0001) {
    vec3 bloom = sanitize(texture(uBloomTex, vUv).rgb, 12.0);
    // Additive HDR bloom.
    col += bloom * max(uBloomStrength, 0.0);
  }
  col *= max(uExposure, 0.01);

  // Subtle white balance in linear HDR prior to ACES rolloff.
  vec3 wb = vec3(
    1.0 + uTemp * 0.16 + uTint * 0.04,
    1.0 - uTint * 0.10,
    1.0 - uTemp * 0.16 + uTint * 0.04
  );
  col *= max(wb, vec3(0.25));

  // Narkowicz ACES filmic tone mapping.
  col = acesFilm(sanitize(col, 64.0));

  // Saturation before split-toning so Noir stays true monochrome + subtle cyan sheen.
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(luma), col, max(uSaturation, 0.0)), vec3(0.0));

  // Lift / Gamma / Gain grading.
  vec3 lifted = max(col + uLift * (1.0 - col), vec3(0.0));
  vec3 gained = max(lifted * uGain, vec3(0.0));
  vec3 invGamma = 1.0 / max(uGamma, vec3(0.25));
  col = pow(max(gained, vec3(0.000001)), invGamma) * step(vec3(0.000001), gained);
  col = clamp(col, 0.0, 1.0);

  // Smooth optical vignette kept whisper-soft so sunlit edges never darken.
  float dist = dot(centered, centered) * 2.0;
  float vig = 1.0 - clamp(uVignette, 0.0, 0.14) * smoothstep(0.28, 1.35, dist);
  col *= clamp(vig, 0.86, 1.0);

  // Linear -> sRGB gamma encode.
  col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

  // Perceptual contrast around mid-grey in display space.
  col = clamp((col - 0.5) * max(uContrast, 0.1) + 0.5, 0.0, 1.0);

  // Subtle temporal film grain weighted toward midtones to reduce banding.
  if (uSkipGrain < 0.5 && uGrain > 0.0001) {
    float t = fract(uTime * 0.731) * 100.0;
    float n = hash12(gl_FragCoord.xy + vec2(t * 17.3, t * 29.1)) - 0.5;
    float dLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float mask = 0.35 + 0.65 * (1.0 - abs(dLum * 2.0 - 1.0));
    col += n * uGrain * mask;
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function freezeGrade(grade) {
  return Object.freeze({
    ...grade,
    lift: Object.freeze([...grade.lift]),
    gamma: Object.freeze([...grade.gamma]),
    gain: Object.freeze([...grade.gain]),
  });
}

export const COLOR_GRADES = Object.freeze({
  pearl: freezeGrade({
    label: "Pearl",
    lift: [0.012, 0.012, 0.015],
    gamma: [1.02, 1.02, 1.03],
    gain: [1.03, 1.02, 1.02],
    saturation: 0.96,
    contrast: 1.02,
    temp: 0.03,
    tint: 0.01,
    exposure: 1.02,
    bloomThreshold: 1.12,
    bloomStrength: 0.22,
    vignette: 0.08,
    grain: 0.010,
    chroma: 0.0010,
  }),
  cobalt: freezeGrade({
    label: "Cobalt",
    lift: [0.010, 0.018, 0.036],
    gamma: [0.99, 1.02, 1.06],
    gain: [1.04, 1.03, 1.04],
    saturation: 1.04,
    contrast: 1.04,
    temp: -0.05,
    tint: 0.02,
    exposure: 1.03,
    bloomThreshold: 1.08,
    bloomStrength: 0.26,
    vignette: 0.11,
    grain: 0.012,
    chroma: 0.0013,
  }),
  tealAmber: freezeGrade({
    label: "Teal / Amber",
    lift: [0.006, 0.022, 0.024],
    gamma: [1.03, 1.02, 0.99],
    gain: [1.07, 1.03, 0.96],
    saturation: 1.05,
    contrast: 1.05,
    temp: 0.09,
    tint: -0.03,
    exposure: 1.04,
    bloomThreshold: 1.06,
    bloomStrength: 0.28,
    vignette: 0.12,
    grain: 0.013,
    chroma: 0.0014,
  }),
  noir: freezeGrade({
    label: "Noir",
    lift: [0.022, 0.024, 0.028],
    gamma: [1.05, 1.06, 1.07],
    gain: [1.02, 1.03, 1.05],
    saturation: 0.0,
    contrast: 1.08,
    temp: -0.03,
    tint: -0.01,
    exposure: 1.06,
    bloomThreshold: 1.12,
    bloomStrength: 0.20,
    vignette: 0.14,
    grain: 0.016,
    chroma: 0.0008,
  }),
  prism: freezeGrade({
    label: "Prism",
    lift: [0.022, 0.014, 0.032],
    gamma: [1.04, 1.01, 1.06],
    gain: [1.06, 1.02, 1.08],
    saturation: 1.08,
    contrast: 1.02,
    temp: -0.02,
    tint: 0.16,
    exposure: 1.04,
    bloomThreshold: 1.04,
    bloomStrength: 0.30,
    vignette: 0.09,
    grain: 0.011,
    chroma: 0.0018,
  }),
});

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "Shader compile error";
    console.warn("[postfx]", info);
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(gl, vertSrc, fragSrc, uniformNames) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || "Program link error";
    console.warn("[postfx]", info);
    gl.deleteProgram(program);
    return null;
  }
  const locs = {};
  for (const name of uniformNames) {
    locs[name] = gl.getUniformLocation(program, name);
  }
  return { program, locs };
}

function finiteOr(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function vec3Or(value, fallback) {
  if (
    value &&
    typeof value.length === "number" &&
    value.length >= 3 &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    Number.isFinite(value[2])
  ) {
    return value;
  }
  return fallback;
}

function drainErrors(gl) {
  try {
    let guard = 0;
    while (guard < 16 && gl.getError() !== gl.NO_ERROR) {
      guard++;
    }
  } catch {
    // ignore driver getError failures
  }
}

function safeGetError(gl) {
  try {
    return gl.getError();
  } catch {
    return -1;
  }
}

function safeDelete(fn) {
  try {
    fn();
  } catch {
    // ignore teardown faults on lost/buggy drivers
  }
}

function attachDepthRenderbuffer(gl, fbo, w, h, depthFormat) {
  let depthRbo = null;
  try {
    depthRbo = gl.createRenderbuffer();
    if (!depthRbo) return null;
    drainErrors(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthRbo);
    gl.renderbufferStorage(gl.RENDERBUFFER, depthFormat, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRbo);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    const err = safeGetError(gl);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (err === gl.NO_ERROR && status === gl.FRAMEBUFFER_COMPLETE) {
      return depthRbo;
    }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
    safeDelete(() => gl.deleteRenderbuffer(depthRbo));
    return null;
  } catch {
    if (depthRbo) {
      safeDelete(() => gl.bindRenderbuffer(gl.RENDERBUFFER, null));
      safeDelete(() => gl.deleteRenderbuffer(depthRbo));
    }
    return null;
  }
}

function createColorTarget(gl, w, h, internalFormat, format, type, withDepth) {
  let tex = null;
  let fbo = null;
  let depthRbo = null;
  try {
    tex = gl.createTexture();
    fbo = gl.createFramebuffer();
    if (!tex || !fbo) {
      if (tex) safeDelete(() => gl.deleteTexture(tex));
      if (fbo) safeDelete(() => gl.deleteFramebuffer(fbo));
      return null;
    }

    drainErrors(gl);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    let ok = false;
    if (withDepth) {
      depthRbo = attachDepthRenderbuffer(gl, fbo, w, h, gl.DEPTH_COMPONENT24);
      if (!depthRbo && gl.DEPTH_COMPONENT16) {
        depthRbo = attachDepthRenderbuffer(gl, fbo, w, h, gl.DEPTH_COMPONENT16);
      }
      ok = Boolean(depthRbo);
    } else {
      const err = safeGetError(gl);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      ok = err === gl.NO_ERROR && status === gl.FRAMEBUFFER_COMPLETE;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);

    if (!ok) {
      if (depthRbo) safeDelete(() => gl.deleteRenderbuffer(depthRbo));
      safeDelete(() => gl.deleteFramebuffer(fbo));
      safeDelete(() => gl.deleteTexture(tex));
      return null;
    }

    return { fbo, tex, depthRbo, w, h };
  } catch {
    safeDelete(() => gl.bindRenderbuffer(gl.RENDERBUFFER, null));
    safeDelete(() => gl.bindFramebuffer(gl.FRAMEBUFFER, null));
    safeDelete(() => gl.bindTexture(gl.TEXTURE_2D, null));
    if (depthRbo) safeDelete(() => gl.deleteRenderbuffer(depthRbo));
    if (fbo) safeDelete(() => gl.deleteFramebuffer(fbo));
    if (tex) safeDelete(() => gl.deleteTexture(tex));
    return null;
  }
}

function destroyTarget(gl, target) {
  if (!target) return;
  if (target.depthRbo) safeDelete(() => gl.deleteRenderbuffer(target.depthRbo));
  if (target.fbo) safeDelete(() => gl.deleteFramebuffer(target.fbo));
  if (target.tex) safeDelete(() => gl.deleteTexture(target.tex));
}

export function createShadowMap(gl, size = 1024) {
  const s = Math.max(64, Math.floor(finiteOr(size, 1024)));
  let destroyed = false;
  let savedViewport = null;

  const makeDepthTarget = (internalFormat, type) => {
    let tex = null;
    let fbo = null;
    try {
      tex = gl.createTexture();
      fbo = gl.createFramebuffer();
      if (!tex || !fbo) {
        if (tex) safeDelete(() => gl.deleteTexture(tex));
        if (fbo) safeDelete(() => gl.deleteFramebuffer(fbo));
        return null;
      }

      drainErrors(gl);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, s, s, 0, gl.DEPTH_COMPONENT, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);

      const err = safeGetError(gl);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, null);

      if (err !== gl.NO_ERROR || status !== gl.FRAMEBUFFER_COMPLETE) {
        safeDelete(() => gl.deleteFramebuffer(fbo));
        safeDelete(() => gl.deleteTexture(tex));
        return null;
      }
      return { fbo, tex };
    } catch {
      safeDelete(() => gl.bindFramebuffer(gl.FRAMEBUFFER, null));
      safeDelete(() => gl.bindTexture(gl.TEXTURE_2D, null));
      if (fbo) safeDelete(() => gl.deleteFramebuffer(fbo));
      if (tex) safeDelete(() => gl.deleteTexture(tex));
      return null;
    }
  };

  let target = null;
  if (gl && typeof gl.createFramebuffer === "function") {
    target = makeDepthTarget(gl.DEPTH_COMPONENT24, gl.UNSIGNED_INT);
    if (!target) {
      target = makeDepthTarget(gl.DEPTH_COMPONENT16, gl.UNSIGNED_SHORT);
    }
  }

  const fbo = target ? target.fbo : null;
  const tex = target ? target.tex : null;

  return {
    fbo,
    tex,
    size: s,
    ready: Boolean(fbo && tex),
    bind() {
      if (destroyed || !fbo || !gl || gl.isContextLost()) return false;
      try {
        savedViewport = gl.getParameter(gl.VIEWPORT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, s, s);
        gl.colorMask(false, false, false, false);
        gl.depthMask(true);
        gl.enable(gl.DEPTH_TEST);
        gl.clearDepth(1.0);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        return true;
      } catch {
        return false;
      }
    },
    unbind() {
      if (destroyed || !gl || gl.isContextLost()) return;
      try {
        gl.colorMask(true, true, true, true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (savedViewport && savedViewport.length >= 4) {
          gl.viewport(savedViewport[0], savedViewport[1], savedViewport[2], savedViewport[3]);
        }
      } catch {
        // ignore unbind failures during context loss
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (!gl || gl.isContextLost()) return;
      if (fbo) safeDelete(() => gl.deleteFramebuffer(fbo));
      if (tex) safeDelete(() => gl.deleteTexture(tex));
    },
  };
}

export function createPostFXPipeline(gl, width, height) {
  let baseW = Math.max(1, Math.floor(finiteOr(width, 1)));
  let baseH = Math.max(1, Math.floor(finiteOr(height, 1)));
  let renderScale = 1.0;
  let curW = baseW;
  let curH = baseH;
  let destroyed = false;
  let hdrEnabled = false;

  const safeExt = (name) => {
    try {
      return gl.getExtension(name);
    } catch {
      return null;
    }
  };

  // Query HDR render-target & float linear extensions cleanly.
  const extColorFloat = safeExt("EXT_color_buffer_float");
  safeExt("OES_texture_float_linear");
  const extColorHalf = safeExt("EXT_color_buffer_half_float");
  safeExt("OES_texture_half_float_linear");
  const canTryHDR = Boolean(extColorFloat || extColorHalf);

  const brightProg = linkProgram(gl, FULLSCREEN_VERT, BRIGHT_FRAG, [
    "uSceneTex",
    "uTexelSize",
    "uBloomThreshold",
  ]);
  const blurProg = linkProgram(gl, FULLSCREEN_VERT, BLUR_FRAG, ["uTex", "uDir"]);
  const compProg = linkProgram(gl, FULLSCREEN_VERT, COMPOSITE_FRAG, [
    "uSceneTex",
    "uBloomTex",
    "uExposure",
    "uBloomStrength",
    "uChroma",
    "uVignette",
    "uGrain",
    "uTime",
    "uSkipChroma",
    "uSkipGrain",
    "uLift",
    "uGamma",
    "uGain",
    "uSaturation",
    "uContrast",
    "uTemp",
    "uTint",
  ]);

  let emptyVao = null;
  try {
    emptyVao = gl.createVertexArray();
  } catch {
    emptyVao = null;
  }
  let sceneTarget = null;
  let bloomA = null;
  let bloomB = null;

  const clearTargets = () => {
    destroyTarget(gl, sceneTarget);
    destroyTarget(gl, bloomA);
    destroyTarget(gl, bloomB);
    sceneTarget = null;
    bloomA = null;
    bloomB = null;
  };

  const tryAllocateFormat = (w, h, internalFormat, format, type) => {
    const bw = Math.max(1, Math.floor(w * 0.5));
    const bh = Math.max(1, Math.floor(h * 0.5));
    const s = createColorTarget(gl, w, h, internalFormat, format, type, true);
    const a = s ? createColorTarget(gl, bw, bh, internalFormat, format, type, false) : null;
    const b = a ? createColorTarget(gl, bw, bh, internalFormat, format, type, false) : null;
    if (!s || !a || !b) {
      destroyTarget(gl, s);
      destroyTarget(gl, a);
      destroyTarget(gl, b);
      return null;
    }
    return { s, a, b };
  };

  const allocateTargets = (w, h) => {
    clearTargets();
    if (canTryHDR) {
      drainErrors(gl);
      const hdrPack = tryAllocateFormat(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
      const err = safeGetError(gl);
      if (hdrPack && err === gl.NO_ERROR) {
        sceneTarget = hdrPack.s;
        bloomA = hdrPack.a;
        bloomB = hdrPack.b;
        hdrEnabled = true;
        return;
      }
      if (hdrPack) {
        destroyTarget(gl, hdrPack.s);
        destroyTarget(gl, hdrPack.a);
        destroyTarget(gl, hdrPack.b);
      }
    }

    drainErrors(gl);
    const ldrPack = tryAllocateFormat(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    if (ldrPack) {
      sceneTarget = ldrPack.s;
      bloomA = ldrPack.a;
      bloomB = ldrPack.b;
    }
    hdrEnabled = false;
  };

  const computeScaledDims = () => {
    curW = Math.max(1, Math.floor(baseW * renderScale));
    curH = Math.max(1, Math.floor(baseH * renderScale));
  };

  computeScaledDims();
  allocateTargets(curW, curH);

  const drawFullscreen = () => {
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };

  return {
    isHDR() {
      return hdrEnabled;
    },
    isReady() {
      return Boolean(
        !destroyed &&
          sceneTarget &&
          bloomA &&
          bloomB &&
          brightProg &&
          blurProg &&
          compProg &&
          emptyVao
      );
    },
    bindScene() {
      if (destroyed || !sceneTarget || !compProg || !emptyVao || gl.isContextLost()) {
        if (!destroyed && gl && !gl.isContextLost()) {
          safeDelete(() => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, baseW, baseH);
            gl.colorMask(true, true, true, true);
            gl.depthMask(true);
            gl.enable(gl.DEPTH_TEST);
          });
        }
        return false;
      }
      try {
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneTarget.fbo);
        gl.viewport(0, 0, curW, curH);
        gl.colorMask(true, true, true, true);
        gl.depthMask(true);
        gl.enable(gl.DEPTH_TEST);
        return true;
      } catch {
        return false;
      }
    },
    render(params = {}) {
      if (
        destroyed ||
        !sceneTarget ||
        !bloomA ||
        !bloomB ||
        !brightProg ||
        !blurProg ||
        !compProg ||
        !emptyVao ||
        gl.isContextLost()
      ) {
        return;
      }

      const defaultKey = "pearl";
      const grade =
        typeof params.grade === "string"
          ? COLOR_GRADES[params.grade] || COLOR_GRADES[defaultKey]
          : params.grade && typeof params.grade === "object"
            ? { ...COLOR_GRADES[defaultKey], ...params.grade }
            : COLOR_GRADES[defaultKey];

      const rawBloomIter =
        params.bloomIterations !== undefined ? Math.floor(finiteOr(params.bloomIterations, 2)) : 2;
      const bloomIterations = Math.max(0, Math.min(2, rawBloomIter));

      const exposure = finiteOr(params.exposure, grade.exposure);
      const rawBloomStrength = finiteOr(
        params.bloomStrength !== undefined ? params.bloomStrength : params.bloom,
        grade.bloomStrength
      );
      const bloomStrength = bloomIterations > 0 ? Math.max(0.0, rawBloomStrength) : 0.0;
      const bloomThreshold = finiteOr(params.bloomThreshold, grade.bloomThreshold);
      const chroma = finiteOr(params.chroma, grade.chroma);
      const skipChroma = Boolean(
        params.skipChroma || bloomIterations === 0 || chroma <= 0.00001
      );
      const grain = finiteOr(params.grain, grade.grain);
      const skipGrain = Boolean(
        params.skipGrain || bloomIterations === 0 || grain <= 0.0001
      );
      const vignette = Math.min(0.14, Math.max(0.0, finiteOr(params.vignette, grade.vignette)));
      const time = finiteOr(params.time, 0);
      const lift = vec3Or(params.lift, grade.lift);
      const gamma = vec3Or(params.gamma, grade.gamma);
      const gain = vec3Or(params.gain, grade.gain);
      const saturation = finiteOr(params.saturation, grade.saturation);
      const contrast = finiteOr(params.contrast, grade.contrast);
      const temp = finiteOr(params.temp, grade.temp);
      const tint = finiteOr(params.tint, grade.tint);

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.colorMask(true, true, true, true);
      gl.depthMask(false);

      const bw = bloomA.w;
      const bh = bloomA.h;
      const runBloom = bloomIterations > 0 && bloomStrength > 0.0001;

      if (runBloom) {
        // Pass A: Bright-pass extraction (half-res, NaN-safe spike clamp <= 12.0).
        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fbo);
        gl.viewport(0, 0, bw, bh);
        gl.useProgram(brightProg.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sceneTarget.tex);
        gl.uniform1i(brightProg.locs.uSceneTex, 0);
        gl.uniform2f(brightProg.locs.uTexelSize, 1.0 / curW, 1.0 / curH);
        gl.uniform1f(brightProg.locs.uBloomThreshold, bloomThreshold);
        drawFullscreen();

        // Pass B: 1–2 full ping-pong separable 9-tap Gaussian blur iterations (H + V).
        gl.useProgram(blurProg.program);
        gl.uniform1i(blurProg.locs.uTex, 0);
        const invBw = 1.0 / bw;
        const invBh = 1.0 / bh;
        const spreads = bloomIterations === 1 ? [1.25] : [1.0, 1.85];
        for (let i = 0; i < spreads.length; i++) {
          const s = spreads[i];
          // Horizontal: bloomA -> bloomB
          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomB.fbo);
          gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
          gl.uniform2f(blurProg.locs.uDir, invBw * s, 0.0);
          drawFullscreen();

          // Vertical: bloomB -> bloomA
          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fbo);
          gl.bindTexture(gl.TEXTURE_2D, bloomB.tex);
          gl.uniform2f(blurProg.locs.uDir, 0.0, invBh * s);
          drawFullscreen();
        }
      }

      // Pass C: Composite + Chromatic Aberration + Bloom + Exposure + ACES + Grade + Vignette + Grain + sRGB.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, baseW, baseH);
      gl.useProgram(compProg.program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneTarget.tex);
      gl.uniform1i(compProg.locs.uSceneTex, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, runBloom ? bloomA.tex : sceneTarget.tex);
      gl.uniform1i(compProg.locs.uBloomTex, 1);

      gl.uniform1f(compProg.locs.uExposure, exposure);
      gl.uniform1f(compProg.locs.uBloomStrength, runBloom ? bloomStrength : 0.0);
      gl.uniform1f(compProg.locs.uChroma, skipChroma ? 0.0 : chroma);
      gl.uniform1f(compProg.locs.uVignette, vignette);
      gl.uniform1f(compProg.locs.uGrain, skipGrain ? 0.0 : grain);
      gl.uniform1f(compProg.locs.uTime, time);
      if (compProg.locs.uSkipChroma !== null) {
        gl.uniform1f(compProg.locs.uSkipChroma, skipChroma ? 1.0 : 0.0);
      }
      if (compProg.locs.uSkipGrain !== null) {
        gl.uniform1f(compProg.locs.uSkipGrain, skipGrain ? 1.0 : 0.0);
      }
      gl.uniform3f(compProg.locs.uLift, lift[0], lift[1], lift[2]);
      gl.uniform3f(compProg.locs.uGamma, gamma[0], gamma[1], gamma[2]);
      gl.uniform3f(compProg.locs.uGain, gain[0], gain[1], gain[2]);
      gl.uniform1f(compProg.locs.uSaturation, saturation);
      gl.uniform1f(compProg.locs.uContrast, contrast);
      gl.uniform1f(compProg.locs.uTemp, temp);
      gl.uniform1f(compProg.locs.uTint, tint);

      drawFullscreen();

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.depthMask(true);
    },
    setScale(scale = 1.0) {
      if (destroyed || gl.isContextLost()) return;
      const next = Math.max(0.5, Math.min(1.0, finiteOr(scale, 1.0)));
      if (Math.abs(next - renderScale) < 0.005) return;
      renderScale = next;
      const prevW = curW;
      const prevH = curH;
      computeScaledDims();
      if (curW !== prevW || curH !== prevH || !sceneTarget) {
        allocateTargets(curW, curH);
      }
    },
    resize(w, h) {
      if (destroyed || gl.isContextLost()) return;
      const nbw = Math.max(1, Math.floor(finiteOr(w, baseW)));
      const nbh = Math.max(1, Math.floor(finiteOr(h, baseH)));
      baseW = nbw;
      baseH = nbh;
      const prevW = curW;
      const prevH = curH;
      computeScaledDims();
      if (curW === prevW && curH === prevH && sceneTarget) return;
      allocateTargets(curW, curH);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (!gl || gl.isContextLost()) return;
      clearTargets();
      if (emptyVao) safeDelete(() => gl.deleteVertexArray(emptyVao));
      if (brightProg) safeDelete(() => gl.deleteProgram(brightProg.program));
      if (blurProg) safeDelete(() => gl.deleteProgram(blurProg.program));
      if (compProg) safeDelete(() => gl.deleteProgram(compProg.program));
    },
  };
}
