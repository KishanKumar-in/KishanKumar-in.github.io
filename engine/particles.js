// Zero-dependency WebGL2 GPU-driven particle system.
// Single static VBO seeded deterministically; 100% of advection runs on the GPU.
// Tuned for soft luminous sunlit pearl-sky light scenes (normal alpha blending so
// champagne-gold, opalescent sky, and blush-lavender bokeh discs stay crisp and dreamy).

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aSeedData;   // x: seed, y: angle, z: radius, w: height
layout(location = 1) in vec4 aMotionData; // x: speed, y: size, z: hueMix, w: layer

uniform mat4 uViewProj;
uniform float uTime;
uniform float uScrollVel;
uniform float uDarkMix;
uniform float uDpr;

out vec3 vColor;
out vec3 vCoreColor;
out float vAlpha;

const float TWO_PI = 6.28318530718;

vec2 rot2(vec2 p, float a) {
  float s = sin(a);
  float c = cos(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

void main() {
  float seed = aSeedData.x;
  float angle = aSeedData.y;
  float radius = aSeedData.z;
  float height = aSeedData.w;

  float speed = aMotionData.x;
  float size = aMotionData.y;
  float hueMix = aMotionData.z;
  float layer = aMotionData.w;

  float t = uTime;
  float scrollClamped = clamp(uScrollVel, -6.0, 6.0);
  float dark = clamp(uDarkMix, 0.0, 1.0);

  vec3 pos = vec3(0.0);
  float basePx = 38.0 * size;
  float alpha = 0.72;
  vec3 haloDark = vec3(0.32, 0.78, 1.85);
  vec3 haloLight = vec3(0.56, 0.77, 0.96);
  vec3 coreDark = vec3(1.55, 1.85, 2.20);
  vec3 coreLight = vec3(1.18, 1.14, 1.06);

  if (layer < 0.5) {
    // Layer 0: Orbital glowing sparks revolving in 3 tilted helical bands
    // around the central sculpture at (0.0, 1.38, 0.0).
    float bandIdx = floor(seed * 3.0);
    float bandDir = (bandIdx > 0.5 && bandIdx < 1.5) ? -1.0 : 1.0;

    float theta = angle + t * speed * bandDir + scrollClamped * 0.14 * bandDir;
    float radialBreath = sin(t * (0.48 + 0.18 * bandIdx) + seed * TWO_PI * 2.0) * 0.24;
    float r = radius + radialBreath;

    float yHelix = height
      + sin(theta * 2.0 + seed * TWO_PI * 3.0) * 0.42
      + cos(t * 0.68 + bandIdx * 2.094395 + seed * 9.0) * 0.18
      + scrollClamped * 0.12 * (seed - 0.35);

    vec3 local = vec3(cos(theta) * r, yHelix, sin(theta) * r);

    // Distinct orbital band inclinations for an astrolabe / quantum halo silhouette.
    float tiltX = 0.42;
    float tiltZ = -0.24;
    if (bandIdx > 0.5 && bandIdx < 1.5) {
      tiltX = -0.56;
      tiltZ = 0.59;
    } else if (bandIdx >= 1.5) {
      tiltX = 0.19;
      tiltZ = 0.33;
    }

    local.yz = rot2(local.yz, tiltX + sin(t * 0.11 + bandIdx) * 0.04);
    local.xy = rot2(local.xy, tiltZ + cos(t * 0.09 + bandIdx * 1.7) * 0.03);

    pos = vec3(0.0, 1.38, 0.0) + local;
    // Gently float lowest dips cleanly above the water plane reflections.
    float rawY = pos.y;
    pos.y = 0.26 + max(rawY - 0.26, 0.0) + 0.12 * (1.0 - smoothstep(0.10, 0.55, rawY));

    float twinkle = 0.72 + 0.28 * sin(t * (2.0 + speed * 3.2) + seed * 53.0);
    basePx = mix((42.0 + 20.0 * twinkle), (34.0 + 18.0 * twinkle), dark) * size;
    alpha = (0.58 + 0.34 * twinkle) * mix(0.84, 1.0, dark);

    // Dark-mode HDR palette (retained cleanly if caller ever sets darkMix -> 1).
    vec3 cSapphire = vec3(0.24, 0.68, 1.92);
    vec3 cCyan     = vec3(0.38, 1.56, 2.15);
    vec3 cViolet   = vec3(1.02, 0.48, 1.96);
    vec3 cAmber    = vec3(2.08, 1.18, 0.52);

    if (hueMix < 0.42) {
      haloDark = mix(cSapphire, cCyan, hueMix / 0.42);
      coreDark = mix(vec3(1.38, 1.78, 2.20), vec3(1.58, 2.02, 2.20), hueMix / 0.42);
    } else if (hueMix < 0.80) {
      float k = (hueMix - 0.42) / 0.38;
      haloDark = mix(cCyan, cViolet, k);
      coreDark = mix(vec3(1.55, 1.96, 2.20), vec3(1.88, 1.54, 2.20), k);
    } else {
      float k = (hueMix - 0.80) / 0.20;
      haloDark = mix(cViolet, cAmber, k);
      coreDark = mix(vec3(1.88, 1.54, 2.20), vec3(2.20, 1.88, 1.42), k);
    }

    // Light-mode luxury sunlit bokeh palette:
    // opalescent sky -> blush-lavender -> warm champagne-gold with crisp tinted rims.
    vec3 lSky       = vec3(0.36, 0.62, 0.90);
    vec3 lOpal      = vec3(0.50, 0.72, 0.94);
    vec3 lLavender  = vec3(0.68, 0.54, 0.84);
    vec3 lBlush     = vec3(0.86, 0.60, 0.68);
    vec3 lChampagne = vec3(0.84, 0.64, 0.38);

    if (hueMix < 0.34) {
      float k = hueMix / 0.34;
      haloLight = mix(lSky, lOpal, k);
      coreLight = mix(vec3(1.06, 1.18, 1.28), vec3(1.16, 1.22, 1.28), k);
    } else if (hueMix < 0.66) {
      float k = (hueMix - 0.34) / 0.32;
      haloLight = mix(lLavender, lBlush, k);
      coreLight = mix(vec3(1.14, 1.06, 1.22), vec3(1.24, 1.12, 1.14), k);
    } else {
      float k = (hueMix - 0.66) / 0.34;
      haloLight = mix(lBlush, lChampagne, k);
      coreLight = mix(vec3(1.24, 1.14, 1.06), vec3(1.30, 1.18, 0.96), k);
    }
  } else if (layer < 1.5) {
    // Layer 1: Rising caustic micro-motes ascending smoothly from the water plane
    // and wrapping cleanly with soft fade-in / fade-out.
    float life = fract(height + t * speed);
    float fadeIn = smoothstep(0.0, 0.14, life);
    float fadeOut = 1.0 - smoothstep(0.74, 1.0, life);
    float envelope = fadeIn * fadeOut;

    float swayDir = (seed > 0.5) ? 1.0 : -1.0;
    float orbit = angle + t * 0.065 * swayDir;
    float driftX = sin(t * 0.58 + seed * 29.0 + life * 4.4) * 0.36;
    float driftZ = cos(t * 0.52 + seed * 31.0 + life * 3.9) * 0.36;

    pos.x = cos(orbit) * radius + driftX;
    pos.z = sin(orbit) * radius + driftZ;
    pos.y = mix(0.05, 5.45, life) + scrollClamped * 0.20 * (0.3 + 0.7 * life);

    float causticPulse = 0.68 + 0.32 * sin(pos.x * 0.85 + t * 1.45) * cos(pos.z * 0.75 - t * 1.22);
    basePx = mix((34.0 + 14.0 * causticPulse), (28.0 + 10.0 * causticPulse), dark) * size;
    alpha = envelope * (0.44 + 0.34 * causticPulse) * mix(0.76, 0.92, dark);

    vec3 cAqua = vec3(0.28, 1.40, 1.85);
    vec3 cMist = vec3(0.56, 1.12, 1.92);
    vec3 cPearlGold = vec3(1.52, 1.38, 0.98);
    haloDark = hueMix < 0.78
      ? mix(cAqua, cMist, hueMix / 0.78)
      : mix(cMist, cPearlGold, (hueMix - 0.78) / 0.22);
    coreDark = mix(vec3(1.32, 1.72, 1.98), vec3(1.75, 1.88, 2.05), causticPulse);

    // Light-mode rising glacial aqua, opalescent mist, and sunlit champagne sparkles.
    vec3 lAqua = vec3(0.32, 0.64, 0.82);
    vec3 lSkyMist = vec3(0.50, 0.66, 0.88);
    vec3 lChamp = vec3(0.84, 0.68, 0.44);
    haloLight = hueMix < 0.68
      ? mix(lAqua, lSkyMist, hueMix / 0.68)
      : mix(lSkyMist, lChamp, (hueMix - 0.68) / 0.32);
    coreLight = mix(vec3(1.02, 1.16, 1.24), vec3(1.24, 1.18, 1.00), causticPulse);
  } else {
    // Layer 2: Wide atmospheric bokeh dust drifting in depth with scroll-velocity lift.
    float yaw = angle + t * speed * 0.28 * (seed > 0.5 ? 1.0 : -1.0);
    float radialDrift = radius + sin(t * 0.14 + seed * 17.0) * 0.75;

    float baseY = 0.55 + fract(height + t * speed * 0.18) * 10.8;
    float liftY = scrollClamped * (0.30 + 0.52 * seed);
    float dustFade = smoothstep(0.55, 1.8, baseY) * (1.0 - smoothstep(9.4, 11.35, baseY));

    pos.x = cos(yaw) * radialDrift;
    pos.z = sin(yaw) * radialDrift;
    pos.y = max(0.35, baseY + liftY);

    float twinkle = 0.58 + 0.42 * sin(t * (0.9 + speed * 14.0) + seed * 89.0);
    basePx = mix((38.0 + 18.0 * twinkle), (30.0 + 16.0 * twinkle), dark) * size;
    alpha = dustFade * (0.32 + 0.30 * twinkle) * mix(0.62, 0.80, dark);

    vec3 cStarBlue = vec3(0.64, 0.96, 1.72);
    vec3 cStarLav  = vec3(1.06, 0.78, 1.68);
    vec3 cStarWarm = vec3(1.66, 1.34, 1.02);
    haloDark = hueMix < 0.55
      ? mix(cStarBlue, cStarLav, hueMix / 0.55)
      : mix(cStarLav, cStarWarm, (hueMix - 0.55) / 0.45);
    coreDark = mix(vec3(1.30, 1.48, 1.78), vec3(1.78, 1.82, 1.98), twinkle);

    // Light-mode airy pastel bokeh: periwinkle sky, blush-lavender, sunlit champagne.
    vec3 lDustSky = vec3(0.46, 0.64, 0.88);
    vec3 lDustLav = vec3(0.70, 0.58, 0.82);
    vec3 lDustGold = vec3(0.84, 0.68, 0.46);
    haloLight = hueMix < 0.50
      ? mix(lDustSky, lDustLav, hueMix / 0.50)
      : mix(lDustLav, lDustGold, (hueMix - 0.50) / 0.50);
    coreLight = mix(vec3(1.04, 1.12, 1.24), vec3(1.22, 1.14, 1.00), twinkle);
  }

  vec4 clipPos = uViewProj * vec4(pos, 1.0);
  gl_Position = clipPos;

  float dist = max(clipPos.w, 0.25);
  float logicalSize = clamp(basePx / dist, 1.5, 18.0);
  gl_PointSize = logicalSize * max(uDpr, 0.5);

  // Soft near-camera and far-horizon clipping fade.
  float nearFade = smoothstep(0.65, 2.1, clipPos.w);
  float farFade = 1.0 - smoothstep(24.0, 40.0, clipPos.w);

  // Subtle brightness lift only on sunlit highlights so normal-blend discs glow gently
  // without washing to flat white against the pearl sky.
  vec3 finalHalo = mix(haloLight, haloDark, dark);
  vec3 finalCore = mix(coreLight, coreDark, dark);

  vColor = clamp(finalHalo, vec3(0.0), vec3(2.2));
  vCoreColor = clamp(finalCore, vec3(0.0), vec3(2.2));
  vAlpha = clamp(alpha * nearFade * farFade, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

uniform float uDarkMix;

in vec3 vColor;
in vec3 vCoreColor;
in float vAlpha;

out vec4 fragColor;

void main() {
  vec2 centered = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(centered, centered);

  // Ultra-smooth radial Gaussian disc (zero square clipping).
  float gauss = exp(-d2 * 7.5);
  float alpha = gauss * vAlpha;
  if (alpha < 0.01) {
    discard;
  }

  float dark = clamp(uDarkMix, 0.0, 1.0);
  float light = 1.0 - dark;

  // On sunlit pearl scenes, shape a delicate tinted bokeh ring around a luminous
  // ivory-champagne/opalescent center so sparks stay legible and refined on bright skies.
  float ringDist = sqrt(max(d2, 0.0)) - 0.34;
  float bokehRing = exp(-(ringDist * ringDist) * 18.0) * 0.24 * light;
  float coreMix = smoothstep(0.28, 0.92, gauss) * mix(0.58, 0.72, dark);
  vec3 color = mix(vColor, vCoreColor, coreMix);

  // Light-mode normal blending keeps saturated pastel chroma clean instead of clipping white.
  float outerClip = 1.0 - smoothstep(0.76, 1.0, d2);
  float finalAlpha = clamp((alpha + bokehRing * vAlpha) * outerClip, 0.0, 0.95);
  fragColor = vec4(color, finalAlpha);
}
`;

const FLOATS_PER_PARTICLE = 8; // vec4 aSeedData + vec4 aMotionData
const STRIDE_BYTES = FLOATS_PER_PARTICLE * 4;
const DEFAULT_SEED = 0x4b495348;

function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildParticleBuffer(count) {
  const data = new Float32Array(count * FLOATS_PER_PARTICLE);
  const rng = mulberry32(DEFAULT_SEED);

  const orbitalEnd = Math.floor(count * 0.42);
  const causticEnd = Math.floor(count * 0.76);
  const TWO_PI = Math.PI * 2;

  for (let i = 0; i < count; i++) {
    const base = i * FLOATS_PER_PARTICLE;
    const seed = rng();
    const angle = rng() * TWO_PI;
    const hueMix = rng();

    let radius;
    let height;
    let speed;
    let size;
    let layer;

    if (i < orbitalEnd) {
      // Layer 0: Orbital helical sparks framing the centerpiece sculpture.
      layer = 0.0;
      const bandPick = Math.floor(seed * 3);
      if (bandPick === 0) {
        radius = 1.62 + rng() * 1.18;
      } else if (bandPick === 1) {
        radius = 1.95 + rng() * 1.38;
      } else {
        radius = 2.85 + rng() * 1.65;
      }
      height = (rng() - 0.5) * 1.45;
      speed = 0.22 + rng() * 0.44;
      const heroChance = rng();
      size = heroChance > 0.88 ? 1.2 + rng() * 0.45 : 0.56 + rng() * 0.62;
    } else if (i < causticEnd) {
      // Layer 1: Rising caustic micro-motes ascending from the water plane.
      layer = 1.0;
      radius = 1.15 + Math.pow(rng(), 0.72) * 13.85;
      height = rng(); // normalized vertical phase [0, 1)
      speed = 0.042 + rng() * 0.088;
      size = 0.36 + rng() * 0.68;
    } else {
      // Layer 2: Wide atmospheric star-dust filling depth and horizon.
      layer = 2.0;
      radius = 6.8 + Math.pow(rng(), 0.85) * 17.2;
      height = rng(); // normalized vertical phase [0, 1)
      speed = 0.02 + rng() * 0.045;
      size = 0.42 + rng() * 0.82;
    }

    data[base + 0] = seed;
    data[base + 1] = angle;
    data[base + 2] = radius;
    data[base + 3] = height;
    data[base + 4] = speed;
    data[base + 5] = size;
    data[base + 6] = hueMix;
    data[base + 7] = layer;
  }

  return data;
}

function compileShader(gl, type, source, label) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error(`particles: failed to allocate ${label} shader`);
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "unknown compile error";
    gl.deleteShader(shader);
    throw new Error(`particles: ${label} shader compile failed: ${info}`);
  }
  return shader;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc, "vertex");
  let fs = null;
  let program = null;
  try {
    fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, "fragment");
    program = gl.createProgram();
    if (!program) {
      throw new Error("particles: failed to allocate WebGL program");
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program) || "unknown link error";
      throw new Error(`particles: program link failed: ${info}`);
    }
    return program;
  } catch (err) {
    if (program) gl.deleteProgram(program);
    throw err;
  } finally {
    if (program) {
      gl.detachShader(program, vs);
      if (fs) gl.detachShader(program, fs);
    }
    gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
  }
}

function detectInitialDpr(gl) {
  if (gl && gl.canvas && gl.canvas.clientWidth > 0 && gl.drawingBufferWidth > 0) {
    const ratio = gl.drawingBufferWidth / gl.canvas.clientWidth;
    if (Number.isFinite(ratio) && ratio > 0) {
      return Math.max(0.5, Math.min(3.0, ratio));
    }
  }
  if (typeof globalThis.devicePixelRatio === "number" && Number.isFinite(globalThis.devicePixelRatio)) {
    return Math.max(0.5, Math.min(1.75, globalThis.devicePixelRatio));
  }
  return 1.0;
}

export function createParticleSystem(gl, count = 2000) {
  if (!gl) {
    throw new Error("particles: WebGL2RenderingContext is required");
  }

  const safeCount = Math.max(1, Math.min(200000, Math.floor(Number.isFinite(count) ? count : 2000)));
  let program = null;
  let vao = null;
  let vbo = null;
  let dpr = detectInitialDpr(gl);
  let destroyed = false;

  try {
    program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);

    const staticData = buildParticleBuffer(safeCount);
    vao = gl.createVertexArray();
    vbo = gl.createBuffer();
    if (!vao || !vbo) {
      throw new Error("particles: failed to create VAO/VBO");
    }

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, staticData, gl.STATIC_DRAW);

    // layout(location = 0) aSeedData: (seed, angle, radius, height)
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE_BYTES, 0);

    // layout(location = 1) aMotionData: (speed, size, hueMix, layer)
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE_BYTES, 16);

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  } catch (err) {
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (vbo) gl.deleteBuffer(vbo);
    if (vao) gl.deleteVertexArray(vao);
    if (program) gl.deleteProgram(program);
    throw err;
  }

  const locs = {
    uViewProj: gl.getUniformLocation(program, "uViewProj"),
    uTime: gl.getUniformLocation(program, "uTime"),
    uScrollVel: gl.getUniformLocation(program, "uScrollVel"),
    uDarkMix: gl.getUniformLocation(program, "uDarkMix"),
    uDpr: gl.getUniformLocation(program, "uDpr"),
  };

  function setDpr(nextDpr) {
    if (Number.isFinite(nextDpr) && nextDpr > 0) {
      dpr = Math.max(0.5, Math.min(3.0, nextDpr));
    }
  }

  function updateUniforms(viewProj, time, scrollVel, darkMix) {
    const safeTime = Number.isFinite(time) ? time : 0.0;
    const safeScroll = Number.isFinite(scrollVel) ? Math.max(-6.0, Math.min(6.0, scrollVel)) : 0.0;
    const safeDark = Number.isFinite(darkMix) ? Math.max(0.0, Math.min(1.0, darkMix)) : 0.0;

    if (locs.uViewProj !== null) gl.uniformMatrix4fv(locs.uViewProj, false, viewProj);
    if (locs.uTime !== null) gl.uniform1f(locs.uTime, safeTime);
    if (locs.uScrollVel !== null) gl.uniform1f(locs.uScrollVel, safeScroll);
    if (locs.uDarkMix !== null) gl.uniform1f(locs.uDarkMix, safeDark);
    if (locs.uDpr !== null) gl.uniform1f(locs.uDpr, dpr);
  }

  function draw(viewProj, time = 0, scrollVel = 0, darkMix = 0, enabled = true) {
    if (destroyed || !enabled || !viewProj) return;
    if (typeof gl.isContextLost === "function" && gl.isContextLost()) return;

    const safeDark = Number.isFinite(darkMix) ? Math.max(0.0, Math.min(1.0, darkMix)) : 0.0;

    gl.useProgram(program);
    updateUniforms(viewProj, time, scrollVel, safeDark);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    // Light sunlit scenes use normal alpha blending so champagne-gold, opalescent sky,
    // and blush-lavender bokeh discs stay crisp instead of washing out to flat white.
    if (safeDark < 0.5) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    }

    gl.bindVertexArray(vao);
    gl.drawArrays(gl.POINTS, 0, safeCount);
    gl.bindVertexArray(null);

    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (vbo) {
      gl.deleteBuffer(vbo);
      vbo = null;
    }
    if (vao) {
      gl.deleteVertexArray(vao);
      vao = null;
    }
    if (program) {
      gl.deleteProgram(program);
      program = null;
    }
  }

  return {
    count: safeCount,
    setDpr,
    draw,
    destroy,
  };
}
