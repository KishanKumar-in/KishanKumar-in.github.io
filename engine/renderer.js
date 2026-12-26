// Zero-dependency WebGL2 Real-Time 3D Engine Orchestrator.
// Multi-pass pipeline: 1024x1024 Shadow Depth -> HDR Main Scene (Sky Dome,
// Cook-Torrance PBR Centerpiece, 128 Instanced Monoliths, Gerstner Water,
// 2,000 GPU Particles) -> Bright-Pass + Ping-Pong Bloom + ACES + Grade.

import {
  clamp,
  vec3Normalize,
  mat4Create,
  mat4Identity,
  mat4Multiply,
  mat4Perspective,
  mat4Ortho,
  mat4LookAt,
  mat4FromTRS,
  mat4Invert,
} from "./math3d.js";
import {
  createTorusKnot,
  createCrystalMonolith,
  createGyroRing,
  createWaterPlane,
  createSphere,
  createInstanceTransforms,
} from "./geometry.js";
import {
  PBR_MATERIALS,
  createPBRShader,
  createShadowShader,
} from "./pbr.js";
import { createWaterShader } from "./water.js";
import { createParticleSystem } from "./particles.js";
import {
  COLOR_GRADES,
  createShadowMap,
  createPostFXPipeline,
} from "./postfx.js";

const INSTANCE_COUNT = 128;
const PARTICLE_COUNT = 2000;
const SHADOW_SIZE = 1024;
const MAX_DPR = 1.75;
const CENTER_Y = 1.66;

const VALID_MODES = ["knot", "crystal", "gyro"];
const VALID_MATERIALS = Object.keys(PBR_MATERIALS);
const VALID_GRADES = Object.keys(COLOR_GRADES);
const VALID_CAMERA_PRESETS = ["hero", "aerial", "macro", "horizon"];
const VALID_PALETTE_TINTS = ["pearl", "sage", "sky", "blush"];

const CAMERA_PRESETS = Object.freeze({
  hero: Object.freeze({
    pos: Object.freeze([0.0, 3.0, 9.2]),
    target: Object.freeze([0.0, 1.35, 0.0]),
  }),
  aerial: Object.freeze({
    pos: Object.freeze([1.8, 7.6, 8.0]),
    target: Object.freeze([0.0, 0.85, 0.0]),
  }),
  macro: Object.freeze({
    pos: Object.freeze([1.55, 1.95, 4.35]),
    target: Object.freeze([0.0, 1.40, 0.0]),
  }),
  horizon: Object.freeze({
    pos: Object.freeze([-2.8, 1.15, 10.6]),
    target: Object.freeze([0.0, 1.55, 0.0]),
  }),
});

const PALETTE_TINTS = Object.freeze({
  pearl: Object.freeze({
    fog: Object.freeze([0.922, 0.938, 0.965]),
    zenith: Object.freeze([0.74, 0.84, 0.96]),
    mid: Object.freeze([0.88, 0.92, 0.98]),
    horizon: Object.freeze([0.98, 0.97, 0.95]),
  }),
  sage: Object.freeze({
    fog: Object.freeze([0.902, 0.942, 0.922]),
    zenith: Object.freeze([0.71, 0.86, 0.82]),
    mid: Object.freeze([0.86, 0.93, 0.90]),
    horizon: Object.freeze([0.96, 0.98, 0.95]),
  }),
  sky: Object.freeze({
    fog: Object.freeze([0.888, 0.932, 0.978]),
    zenith: Object.freeze([0.65, 0.81, 0.98]),
    mid: Object.freeze([0.83, 0.91, 0.99]),
    horizon: Object.freeze([0.96, 0.98, 1.00]),
  }),
  blush: Object.freeze({
    fog: Object.freeze([0.952, 0.918, 0.934]),
    zenith: Object.freeze([0.86, 0.82, 0.93]),
    mid: Object.freeze([0.94, 0.90, 0.94]),
    horizon: Object.freeze([0.99, 0.96, 0.95]),
  }),
});

const KEY_LIGHT_DIR = vec3Normalize([0.52, 0.78, 0.36]);
const LIGHT_FOG_COLOR = [0.915, 0.935, 0.968];
const LIGHT_LIGHT_COLOR = [2.25, 2.18, 2.08];
const GRADE_ATMOSPHERE = Object.freeze({
  pearl: Object.freeze({
    fog: Object.freeze([0.922, 0.938, 0.965]),
    light: Object.freeze([2.25, 2.18, 2.08]),
    zenith: Object.freeze([0.74, 0.84, 0.96]),
    mid: Object.freeze([0.88, 0.92, 0.98]),
    horizon: Object.freeze([0.98, 0.97, 0.95]),
    auroraA: Object.freeze([0.76, 0.86, 1.00]),
    auroraB: Object.freeze([0.93, 0.84, 0.96]),
  }),
  cobalt: Object.freeze({
    fog: Object.freeze([0.878, 0.922, 0.978]),
    light: Object.freeze([2.18, 2.22, 2.30]),
    zenith: Object.freeze([0.64, 0.79, 0.98]),
    mid: Object.freeze([0.82, 0.90, 0.99]),
    horizon: Object.freeze([0.95, 0.97, 1.00]),
    auroraA: Object.freeze([0.62, 0.80, 1.00]),
    auroraB: Object.freeze([0.82, 0.86, 1.00]),
  }),
  tealAmber: Object.freeze({
    fog: Object.freeze([0.892, 0.932, 0.928]),
    light: Object.freeze([2.35, 2.18, 1.94]),
    zenith: Object.freeze([0.68, 0.84, 0.86]),
    mid: Object.freeze([0.86, 0.93, 0.92]),
    horizon: Object.freeze([0.99, 0.95, 0.90]),
    auroraA: Object.freeze([0.66, 0.89, 0.88]),
    auroraB: Object.freeze([0.99, 0.86, 0.72]),
  }),
  noir: Object.freeze({
    fog: Object.freeze([0.905, 0.912, 0.924]),
    light: Object.freeze([2.16, 2.18, 2.24]),
    zenith: Object.freeze([0.76, 0.79, 0.84]),
    mid: Object.freeze([0.87, 0.89, 0.92]),
    horizon: Object.freeze([0.96, 0.96, 0.97]),
    auroraA: Object.freeze([0.80, 0.84, 0.90]),
    auroraB: Object.freeze([0.90, 0.91, 0.94]),
  }),
  prism: Object.freeze({
    fog: Object.freeze([0.928, 0.910, 0.958]),
    light: Object.freeze([2.26, 2.15, 2.26]),
    zenith: Object.freeze([0.78, 0.82, 0.98]),
    mid: Object.freeze([0.91, 0.88, 0.98]),
    horizon: Object.freeze([0.99, 0.94, 0.97]),
    auroraA: Object.freeze([0.84, 0.78, 1.00]),
    auroraB: Object.freeze([0.99, 0.80, 0.91]),
  }),
});

const SKY_VERT_SRC = `#version 300 es
precision highp float;

out vec2 vNdc;

void main() {
  vec2 pos = vec2(
    gl_VertexID == 1 ? 3.0 : -1.0,
    gl_VertexID == 2 ? 3.0 : -1.0
  );
  vNdc = pos;
  gl_Position = vec4(pos, 0.9999, 1.0);
}
`;

const SKY_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vNdc;
out vec4 fragColor;

uniform mat4 uInvViewProj;
uniform vec3 uCameraPos;
uniform vec3 uLightDir;
uniform vec3 uFogColor;
uniform vec3 uZenithColor;
uniform vec3 uMidColor;
uniform vec3 uHorizonColor;
uniform vec3 uAuroraA;
uniform vec3 uAuroraB;
uniform float uDark;
uniform float uTime;

float safePow(float b, float e) {
  return pow(max(b, 0.0001), e);
}

vec3 safeNormalize(vec3 v) {
  float l2 = dot(v, v);
  return l2 > 1e-10 ? v * inversesqrt(l2) : vec3(0.0, 1.0, 0.0);
}

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

void main() {
  vec4 farH = uInvViewProj * vec4(vNdc, 1.0, 1.0);
  vec3 farP = farH.xyz / max(abs(farH.w), 1e-5) * (farH.w < 0.0 ? -1.0 : 1.0);
  vec3 dir = safeNormalize(farP - uCameraPos);
  vec3 L = safeNormalize(uLightDir);
  float darkMix = clamp(uDark, 0.0, 1.0);

  float h = clamp(dir.y, -1.0, 1.0);
  float up = smoothstep(-0.08, 0.72, h);
  float horizonBand = exp(-safePow(abs(h - 0.015) / 0.19, 1.65));
  float wideGlow = exp(-safePow(abs(h - 0.06) / 0.42, 1.8));

  // Airy sunlit pearl / lavender / sky studio dome gradient
  vec3 nadirColor = mix(uFogColor, uZenithColor, 0.24);
  vec3 col = mix(uMidColor, uZenithColor, safePow(up, 0.78));
  col = mix(col, uHorizonColor, horizonBand * 0.86);
  col = mix(nadirColor, col, smoothstep(-0.28, 0.06, h));

  // Whisper-soft pastel skylight veil drifting across the upper atrium dome
  float ribbonCoord = dir.x * 1.9 - dir.z * 0.75 + sin(uTime * 0.11 + dir.x * 1.2) * 0.32;
  float auroraD = (h - 0.26 - 0.05 * sin(ribbonCoord)) / 0.19;
  float aurora = exp(-(auroraD * auroraD)) * wideGlow;
  vec3 auroraCol = mix(uAuroraA, uAuroraB, 0.5 + 0.5 * sin(dir.x * 2.0 + uTime * 0.08));
  col = mix(col, auroraCol, aurora * 0.36);

  // Soft sunlit ivory solar/skylight aureole (gentle HDR peak for whisper-soft bloom)
  float sunDot = max(dot(dir, L), 0.0);
  float sunHalo = safePow(sunDot, 8.0) * 0.22 + safePow(sunDot, 64.0) * 0.42;
  float sunCore = safePow(sunDot, 320.0) * 0.65;
  col += vec3(1.00, 0.96, 0.90) * sunHalo * 0.34 + vec3(1.22, 1.18, 1.10) * sunCore * 0.36;

  // Keep slight warmth/coolness balance from uDark (stays luminous at all values)
  float lumLift = 1.0 + clamp(1.0 - darkMix, 0.0, 1.0) * 0.02;
  col *= lumLift;

  // Seamless horizon dissolve into exact fog color used by water & PBR shaders
  float fogD = h / 0.085;
  float fogMatch = exp(-(fogD * fogD));
  col = mix(col, uFogColor, fogMatch * 0.62);

  // Tiny anti-banding dither in linear space
  float dither = (hash21(gl_FragCoord.xy + fract(uTime) * 13.7) - 0.5) * 0.0020;
  fragColor = vec4(max(col + dither, vec3(0.0)), 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createSkyShader(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, SKY_VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, SKY_FRAG_SRC);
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
    gl.deleteProgram(program);
    return null;
  }
  const names = [
    "uInvViewProj",
    "uCameraPos",
    "uLightDir",
    "uFogColor",
    "uZenithColor",
    "uMidColor",
    "uHorizonColor",
    "uAuroraA",
    "uAuroraB",
    "uDark",
    "uTime",
  ];
  const locs = {};
  for (const name of names) {
    locs[name] = gl.getUniformLocation(program, name);
  }
  return { program, locs };
}

function uploadMesh(gl, mesh, instData = null) {
  const vao = gl.createVertexArray();
  if (!vao) return null;
  gl.bindVertexArray(vao);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const normBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  let instMatBuf = null;
  let instMetaBuf = null;
  if (instData) {
    instMatBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instMatBuf);
    gl.bufferData(gl.ARRAY_BUFFER, instData.matrices, gl.STATIC_DRAW);
    for (let col = 0; col < 4; col++) {
      const loc = 3 + col;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 64, col * 16);
      gl.vertexAttribDivisor(loc, 1);
    }

    instMetaBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instMetaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, instData.meta, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 4, gl.FLOAT, false, 16, 0);
    gl.vertexAttribDivisor(7, 1);
  }

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const indexType = mesh.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  return {
    vao,
    posBuf,
    normBuf,
    uvBuf,
    idxBuf,
    instMatBuf,
    instMetaBuf,
    indexCount: mesh.indexCount,
    indexType,
  };
}

function deleteMesh(gl, gpuMesh) {
  if (!gpuMesh) return;
  if (gpuMesh.posBuf) gl.deleteBuffer(gpuMesh.posBuf);
  if (gpuMesh.normBuf) gl.deleteBuffer(gpuMesh.normBuf);
  if (gpuMesh.uvBuf) gl.deleteBuffer(gpuMesh.uvBuf);
  if (gpuMesh.idxBuf) gl.deleteBuffer(gpuMesh.idxBuf);
  if (gpuMesh.instMatBuf) gl.deleteBuffer(gpuMesh.instMatBuf);
  if (gpuMesh.instMetaBuf) gl.deleteBuffer(gpuMesh.instMetaBuf);
  if (gpuMesh.vao) gl.deleteVertexArray(gpuMesh.vao);
}

function mix3(out, a, b, t) {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
}

function transformPoint(out, m, x, y, z) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  const invW = Math.abs(w) > 1e-6 ? 1 / w : 1;
  out[0] = (m[0] * x + m[4] * y + m[8] * z + m[12]) * invW;
  out[1] = (m[1] * x + m[5] * y + m[9] * z + m[13]) * invW;
  out[2] = (m[2] * x + m[6] * y + m[10] * z + m[14]) * invW;
}

function pickInitialGrade(requested) {
  if (requested && VALID_GRADES.includes(requested)) return requested;
  return "pearl";
}

function createCanvas2DFallback(canvas, state, listeners) {
  const ctx = canvas.getContext("2d");
  let destroyed = false;
  let rafId = 0;
  let inView = true;
  let tabVisible = typeof document !== "undefined" ? !document.hidden : true;
  let width = 1280;
  let height = 720;
  let dpr = 1;
  let time = 0;
  let lastTs = 0;
  let fps = 60;
  let fpsFrames = 0;
  let fpsAccum = 0;
  let ripple = { x: 0.5, y: 0.68, age: 99 };

  const dust = Array.from({ length: 48 }, (_, i) => {
    const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    const f1 = s - Math.floor(s);
    const s2 = Math.sin(i * 78.233 + 1.19) * 19283.17;
    const f2 = s2 - Math.floor(s2);
    return { x: f1, y: f2, r: 0.9 + (i % 4) * 0.55, sp: 0.015 + f1 * 0.03 };
  });

  const resize = () => {
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    width = Math.max(1, Math.round(rect.width || (typeof window !== "undefined" ? window.innerWidth : 1280)));
    height = Math.max(1, Math.round(rect.height || (typeof window !== "undefined" ? window.innerHeight : 720)));
    dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  };

  const renderFrame = (dt) => {
    if (!ctx || destroyed) return;
    time += dt;
    ripple.age += dt;
    state.darkMix = 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const horizonY = height * 0.58;

    // Soft sunlit sky gradient (always light & luminous)
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
    sky.addColorStop(0, "#cfdcf0");
    sky.addColorStop(0.55, "#e8eef7");
    sky.addColorStop(1, "#f7f5f2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Glacial pearl-aqua water gradient
    const water = ctx.createLinearGradient(0, horizonY, 0, height);
    water.addColorStop(0, "#e5eef6");
    water.addColorStop(0.45, "#c5d9e8");
    water.addColorStop(1, "#a7c3d8");
    ctx.fillStyle = water;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Centerpiece aura & orbital wireframe rings
    const cx = width * 0.5 + state.mx * 18;
    const cy = height * 0.42 + state.my * 12;
    const baseR = Math.min(width, height) * 0.16;

    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseR * 2.2);
    glow.addColorStop(0, "rgba(255, 252, 245, 0.72)");
    glow.addColorStop(0.55, "rgba(182, 206, 238, 0.22)");
    glow.addColorStop(1, "rgba(182, 206, 238, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    const rings = state.mode === "gyro" ? 3 : 2;
    for (let i = 0; i < rings; i++) {
      ctx.save();
      ctx.rotate(time * (0.28 + i * 0.14) * (i % 2 === 0 ? 1 : -1) + i * 0.9);
      ctx.scale(1, 0.44 + i * 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * (0.72 + i * 0.24), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(52, 78, 120, ${0.42 - i * 0.08})`;
      ctx.lineWidth = state.mode === "gyro" ? 2.4 : 1.5;
      ctx.stroke();
      ctx.restore();
    }
    if (state.mode === "crystal") {
      ctx.beginPath();
      ctx.moveTo(0, -baseR * 0.86);
      ctx.lineTo(baseR * 0.42, 0);
      ctx.lineTo(0, baseR * 0.86);
      ctx.lineTo(-baseR * 0.42, 0);
      ctx.closePath();
      ctx.fillStyle = "rgba(128, 162, 206, 0.24)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 86, 134, 0.50)";
      ctx.stroke();
    }
    ctx.restore();

    // Ripple ring on water
    if (ripple.age < 3.6) {
      const rpR = ripple.age * 140;
      const alpha = Math.max(0, 1 - ripple.age / 3.6) * 0.42;
      ctx.beginPath();
      ctx.ellipse(ripple.x * width, Math.max(horizonY + 8, ripple.y * height), rpR, rpR * 0.22, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(68, 114, 162, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Soft opalescent bokeh dust
    if (state.particles) {
      for (const p of dust) {
        const py = ((p.y - time * p.sp) % 1 + 1) % 1;
        ctx.fillStyle = "rgba(110, 142, 188, 0.26)";
        ctx.beginPath();
        ctx.arc(p.x * width, py * height, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const loop = (ts) => {
    if (destroyed) return;
    rafId = 0;
    if (!inView || !tabVisible || state.reducedMotion) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    fpsFrames += 1;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      fps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
    }

    state.mx += (state.tmx - state.mx) * Math.min(1, dt * 4.5);
    state.my += (state.tmy - state.my) * Math.min(1, dt * 4.5);
    renderFrame(dt);
    rafId = requestAnimationFrame(loop);
  };

  const ensureLoop = () => {
    if (destroyed) return;
    if (state.reducedMotion) {
      renderFrame(0.016);
      return;
    }
    if (!rafId && inView && tabVisible) {
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }
  };

  const io = typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      if (inView) ensureLoop();
    }, { threshold: 0.01 })
    : null;
  if (io) io.observe(canvas);

  const onVis = () => {
    tabVisible = !document.hidden;
    if (tabVisible) ensureLoop();
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVis);
  }

  resize();
  renderFrame(0.016);
  ensureLoop();

  return {
    renderer: "Canvas2D",
    setGeometry(name) {
      if (VALID_MODES.includes(name)) state.mode = name;
      if (state.reducedMotion) renderFrame(0);
    },
    setMaterial(name) {
      if (VALID_MATERIALS.includes(name)) state.material = name;
      if (state.reducedMotion) renderFrame(0);
    },
    setGrade(name) {
      if (VALID_GRADES.includes(name)) state.grade = name;
      if (state.reducedMotion) renderFrame(0);
    },
    setParams(partial = {}) {
      if (typeof partial.particles === "boolean") state.particles = partial.particles;
      if (typeof partial.shadows === "boolean") state.shadows = partial.shadows;
      if (state.reducedMotion) renderFrame(0);
    },
    setDark() {
      // Strictly light luxury palette; method retained for API compatibility.
      state.targetDark = 0;
      if (state.reducedMotion) renderFrame(0);
    },
    triggerRipple(normX = 0.5, normY = 0.68) {
      ripple.x = clamp(Number(normX) || 0.5, 0, 1);
      ripple.y = clamp(Number(normY) || 0.68, 0, 1);
      ripple.age = 0.02;
      if (state.reducedMotion) renderFrame(0);
    },
    getTelemetry() {
      return {
        fps,
        mode: state.mode,
        material: state.material,
        grade: state.grade,
        cameraPreset: state.cameraPreset,
        instances: 0,
        particles: state.particles ? 48 : 0,
        drawCalls: 1,
        hdr: false,
        shadows: false,
        mx: Number(state.mx.toFixed(3)),
        my: Number(state.my.toFixed(3)),
        scroll: Number(state.scroll.toFixed(3)),
        renderer: "Canvas2D",
      };
    },
    setCameraPreset(name) {
      if (VALID_CAMERA_PRESETS.includes(name)) state.cameraPreset = name;
      if (state.reducedMotion) renderFrame(0);
    },
    setPaletteTint(name) {
      if (VALID_PALETTE_TINTS.includes(name)) state.paletteTint = name;
      if (state.reducedMotion) renderFrame(0);
    },
    resize() {
      resize();
      renderFrame(0);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (io) io.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVis);
      }
      listeners.cleanup();
    },
  };
}

/**
 * Creates the full multi-pass WebGL2 3D hero engine with graceful Canvas2D fallback.
 */
export function createEngine3D(canvas, opts = {}) {
  // Always start in soft, luminous gallery light mode ("pearl" grade default).
  const initialMode = VALID_MODES.includes(opts.mode || opts.geometry)
    ? (opts.mode || opts.geometry)
    : "knot";
  const initialMat = VALID_MATERIALS.includes(opts.material) ? opts.material : "titanium";
  const initialGrade = pickInitialGrade(opts.grade);
  const initialPreset = VALID_CAMERA_PRESETS.includes(opts.cameraPreset) ? opts.cameraPreset : "hero";
  const initialTint = VALID_PALETTE_TINTS.includes(opts.paletteTint) ? opts.paletteTint : "pearl";
  const matPreset = PBR_MATERIALS[initialMat];
  const gradePreset = COLOR_GRADES[initialGrade];

  const reducedMotionQuery = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  const state = {
    mode: initialMode,
    material: initialMat,
    grade: initialGrade,
    cameraPreset: initialPreset,
    paletteTint: initialTint,
    targetDark: 0,
    darkMix: 0,
    metalness: matPreset.metalness,
    roughness: matPreset.roughness,
    bloom: gradePreset.bloomStrength,
    exposure: gradePreset.exposure,
    chroma: gradePreset.chroma,
    waveHeight: 0.68,
    shadows: true,
    particles: true,
    mx: 0,
    my: 0,
    tmx: 0,
    tmy: 0,
    orbitYaw: 0,
    orbitPitch: 0,
    orbitVelYaw: 0,
    orbitVelPitch: 0,
    dragging: false,
    scroll: 0,
    tScroll: 0,
    scrollVel: 0,
    reducedMotion: Boolean(reducedMotionQuery && reducedMotionQuery.matches),
  };

  // Shared pointer + scroll + reduced-motion + interactive orbit drag listeners
  let activeDragId = null;
  let lastDragX = 0;
  let lastDragY = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragDist = 0;
  let dragReleasedAt = 0;

  const onPointerMove = (e) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    state.tmx = clamp((e.clientX / w) * 2 - 1, -1, 1);
    state.tmy = clamp((e.clientY / h) * 2 - 1, -1, 1);

    if (state.dragging && activeDragId === e.pointerId) {
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      dragDist = Math.max(dragDist, Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY));
      if (dragDist > 4) {
        const yawDelta = -dx * 0.0068;
        const pitchDelta = dy * 0.0052;
        state.orbitYaw = clamp(state.orbitYaw + yawDelta, -1.65, 1.65);
        state.orbitPitch = clamp(state.orbitPitch + pitchDelta, -0.58, 0.72);
        state.orbitVelYaw = yawDelta * 18.0;
        state.orbitVelPitch = pitchDelta * 18.0;
      }
    }
  };
  const onCanvasPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    activeDragId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    dragDist = 0;
    state.dragging = true;
    state.orbitVelYaw = 0;
    state.orbitVelPitch = 0;
    if (canvas && typeof canvas.setPointerCapture === "function" && e.pointerId !== undefined) {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
  };
  const onCanvasPointerUp = (e) => {
    if (activeDragId !== null && e.pointerId !== undefined && e.pointerId !== activeDragId) return;
    if (canvas && typeof canvas.releasePointerCapture === "function" && activeDragId !== null) {
      try { canvas.releasePointerCapture(activeDragId); } catch {}
    }
    const wasDrag = dragDist > 4;
    state.dragging = false;
    activeDragId = null;
    if (wasDrag) {
      dragReleasedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
    }
    dragDist = 0;
  };
  const onScroll = () => {
    const h = Math.max(window.innerHeight || 1, 1);
    state.tScroll = clamp((window.scrollY || 0) / h, 0, 1.5);
  };
  const onReducedMotionChange = (e) => {
    state.reducedMotion = Boolean(e.matches);
    scheduleTick();
  };

  let scheduleTick = () => {};

  if (typeof window !== "undefined") {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onCanvasPointerUp, { passive: true });
    window.addEventListener("pointercancel", onCanvasPointerUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    state.scroll = state.tScroll;
  }
  if (canvas && typeof canvas.addEventListener === "function") {
    canvas.addEventListener("pointerdown", onCanvasPointerDown, { passive: true });
  }
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);
  }

  const listenerController = {
    cleanup() {
      if (typeof window !== "undefined") {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onCanvasPointerUp);
        window.removeEventListener("pointercancel", onCanvasPointerUp);
        window.removeEventListener("scroll", onScroll);
      }
      if (canvas && typeof canvas.removeEventListener === "function") {
        canvas.removeEventListener("pointerdown", onCanvasPointerDown);
      }
      if (reducedMotionQuery && typeof reducedMotionQuery.removeEventListener === "function") {
        reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
      }
    },
  };

  if (!canvas) {
    listenerController.cleanup();
    throw new TypeError("createEngine3D requires a valid canvas element");
  }

  let gl = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false, // Post-FX FBO + DPR supersampling handles smoothing cleanly
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
  } catch {
    gl = null;
  }

  if (!gl) {
    return createCanvas2DFallback(canvas, state, listenerController);
  }

  // GPU resource container (rebuilt cleanly on webglcontextrestored)
  let res = null;
  let destroyed = false;
  let contextLost = false;
  let inView = true;
  let tabVisible = typeof document !== "undefined" ? !document.hidden : true;
  let rafId = 0;

  let width = 1280;
  let height = 720;
  let drawW = 1280;
  let drawH = 720;
  let dpr = 1;

  let time = 0;
  let lastTs = 0;
  let fps = 60;
  let fpsFrames = 0;
  let fpsAccum = 0;
  let drawCalls = 0;
  let isHDR = false;

  // Interactive water ripple state (inactive when rippleAge >= 6.5)
  const ripplePos = new Float32Array([0, 0]);
  let rippleAge = 10.0;

  // Pre-allocated math buffers (zero per-frame GC churn)
  const proj = mat4Create();
  const view = mat4Create();
  const viewProj = mat4Create();
  const invViewProj = mat4Create();
  const lightView = mat4Create();
  const lightProj = mat4Create();
  const lightViewProj = mat4Create();
  const identityMat = mat4Identity(mat4Create());
  const modelMat = mat4Create();
  const initPresetObj = CAMERA_PRESETS[initialPreset] || CAMERA_PRESETS.hero;
  const initTintObj = PALETTE_TINTS[initialTint] || PALETTE_TINTS.pearl;
  const cameraBasePos = new Float32Array(initPresetObj.pos);
  const cameraBaseTarget = new Float32Array(initPresetObj.target);
  const cameraPos = new Float32Array(initPresetObj.pos);
  const cameraTarget = new Float32Array(initPresetObj.target);
  const worldUp = new Float32Array([0, 1, 0]);
  const lightEye = new Float32Array([
    KEY_LIGHT_DIR[0] * 28.0,
    KEY_LIGHT_DIR[1] * 28.0,
    KEY_LIGHT_DIR[2] * 28.0,
  ]);
  const lightTarget = new Float32Array([0, 0.85, 0]);
  const fogColor = new Float32Array(initTintObj.fog);
  const lightColor = new Float32Array(LIGHT_LIGHT_COLOR);
  const zenithColor = new Float32Array(initTintObj.zenith);
  const midColor = new Float32Array(initTintObj.mid);
  const horizonColor = new Float32Array(initTintObj.horizon);
  const auroraA = new Float32Array(GRADE_ATMOSPHERE.pearl.auroraA);
  const auroraB = new Float32Array(GRADE_ATMOSPHERE.pearl.auroraB);
  const targetFog = new Float32Array(initTintObj.fog);
  const targetZenith = new Float32Array(initTintObj.zenith);
  const targetMid = new Float32Array(initTintObj.mid);
  const targetHorizon = new Float32Array(initTintObj.horizon);
  const monoBase = new Float32Array(3);
  const monoEmissive = new Float32Array(3);
  const coreBase = new Float32Array(3);
  const coreEmissive = new Float32Array(3);
  const tmpPos = [0, 0, 0];
  const tmpRot = [0, 0, 0];
  const tmpScale = [1, 1, 1];
  const rayNear = new Float32Array(3);
  const rayFar = new Float32Array(3);

  // Build static shadow light-space matrix once (tightly frames centerpiece + 128 monoliths)
  mat4LookAt(lightView, lightEye, lightTarget, worldUp);
  mat4Ortho(lightProj, -18.5, 18.5, -18.5, 18.5, 4.0, 58.0);
  mat4Multiply(lightViewProj, lightProj, lightView);

  // Pre-allocated centerpiece part buffers (max 7 sub-meshes for crystal mode)
  const centerpieceParts = [];
  const partMatrices = Array.from({ length: 8 }, () => mat4Create());

  function initGLResources() {
    disposeGLResources();

    const pbrSolid = createPBRShader(gl, { instanced: false });
    const pbrInst = createPBRShader(gl, { instanced: true });
    const shadowSolid = createShadowShader(gl, { instanced: false });
    const shadowInst = createShadowShader(gl, { instanced: true });
    const waterShader = createWaterShader(gl);
    const skyShader = createSkyShader(gl);

    if (!pbrSolid || !pbrInst || !shadowSolid || !shadowInst || !waterShader || !skyShader) {
      if (pbrSolid) gl.deleteProgram(pbrSolid.program);
      if (pbrInst) gl.deleteProgram(pbrInst.program);
      if (shadowSolid) gl.deleteProgram(shadowSolid.program);
      if (shadowInst) gl.deleteProgram(shadowInst.program);
      if (waterShader) gl.deleteProgram(waterShader.program);
      if (skyShader) gl.deleteProgram(skyShader.program);
      return false;
    }

    const skyVao = gl.createVertexArray();
    const knotMesh = uploadMesh(gl, createTorusKnot(3, 5, 160, 28, 1.05, 0.28));
    const ringMesh = uploadMesh(gl, createGyroRing(1.35, 0.055, 128, 20));
    const sphereMesh = uploadMesh(gl, createSphere(0.42, 28, 40));
    const waterMesh = uploadMesh(gl, createWaterPlane(48, 96));
    const instData = createInstanceTransforms(INSTANCE_COUNT, 42);
    const crystalMesh = uploadMesh(gl, createCrystalMonolith(6, 1.8, 0.34, 0.28));
    const instCrystalMesh = uploadMesh(gl, createCrystalMonolith(6, 1.8, 0.34, 0.28), instData);

    const shadowMap = createShadowMap(gl, SHADOW_SIZE);
    const particles = createParticleSystem(gl, PARTICLE_COUNT);
    const postfx = createPostFXPipeline(gl, drawW, drawH);

    if (!skyVao || !knotMesh || !ringMesh || !sphereMesh || !waterMesh || !crystalMesh || !instCrystalMesh || !shadowMap || !particles || !postfx) {
      gl.deleteProgram(pbrSolid.program);
      gl.deleteProgram(pbrInst.program);
      gl.deleteProgram(shadowSolid.program);
      gl.deleteProgram(shadowInst.program);
      gl.deleteProgram(waterShader.program);
      gl.deleteProgram(skyShader.program);
      if (skyVao) gl.deleteVertexArray(skyVao);
      deleteMesh(gl, knotMesh);
      deleteMesh(gl, ringMesh);
      deleteMesh(gl, sphereMesh);
      deleteMesh(gl, waterMesh);
      deleteMesh(gl, crystalMesh);
      deleteMesh(gl, instCrystalMesh);
      if (shadowMap) shadowMap.destroy();
      if (particles) particles.destroy();
      if (postfx) postfx.destroy();
      return false;
    }

    particles.setDpr(dpr);
    isHDR = postfx.isHDR();

    res = {
      pbrSolid,
      pbrInst,
      shadowSolid,
      shadowInst,
      waterShader,
      skyShader,
      skyVao,
      knotMesh,
      ringMesh,
      sphereMesh,
      waterMesh,
      crystalMesh,
      instCrystalMesh,
      shadowMap,
      particles,
      postfx,
    };

    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.frontFace(gl.CCW);
    gl.cullFace(gl.BACK);
    return true;
  }

  function disposeGLResources() {
    if (!res) return;
    const r = res;
    res = null;
    if (r.postfx) r.postfx.destroy();
    if (r.particles) r.particles.destroy();
    if (r.shadowMap) r.shadowMap.destroy();
    deleteMesh(gl, r.knotMesh);
    deleteMesh(gl, r.ringMesh);
    deleteMesh(gl, r.sphereMesh);
    deleteMesh(gl, r.waterMesh);
    deleteMesh(gl, r.crystalMesh);
    deleteMesh(gl, r.instCrystalMesh);
    if (r.skyVao) gl.deleteVertexArray(r.skyVao);
    if (r.pbrSolid) gl.deleteProgram(r.pbrSolid.program);
    if (r.pbrInst) gl.deleteProgram(r.pbrInst.program);
    if (r.shadowSolid) gl.deleteProgram(r.shadowSolid.program);
    if (r.shadowInst) gl.deleteProgram(r.shadowInst.program);
    if (r.waterShader) gl.deleteProgram(r.waterShader.program);
    if (r.skyShader) gl.deleteProgram(r.skyShader.program);
  }

  function updateSize() {
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    width = Math.max(1, Math.round(rect.width || (typeof window !== "undefined" ? window.innerWidth : 1280)));
    height = Math.max(1, Math.round(rect.height || (typeof window !== "undefined" ? window.innerHeight : 720)));
    dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, MAX_DPR);
    drawW = Math.max(1, Math.round(width * dpr));
    drawH = Math.max(1, Math.round(height * dpr));

    if (canvas.width !== drawW || canvas.height !== drawH) {
      canvas.width = drawW;
      canvas.height = drawH;
    }
    if (res) {
      res.particles.setDpr(dpr);
      res.postfx.resize(drawW, drawH);
    }
  }

  function buildCenterpieceList(t) {
    centerpieceParts.length = 0;
    let partIdx = 0;
    const pushPart = (mesh, pos, rot, scale, role) => {
      const m = mat4FromTRS(partMatrices[partIdx++], pos, rot, scale);
      centerpieceParts.push({ mesh, matrix: m, role });
    };
    const hoverY = CENTER_Y + Math.sin(t * 0.85) * 0.12;

    if (state.mode === "knot") {
      // Silky twisted torus-knot core + 2 precision orbiting rings
      tmpPos[0] = 0; tmpPos[1] = hoverY; tmpPos[2] = 0;
      tmpRot[0] = t * 0.22 + state.my * 0.14;
      tmpRot[1] = t * 0.34 + state.mx * 0.22;
      tmpRot[2] = Math.sin(t * 0.31) * 0.18;
      tmpScale[0] = 0.96; tmpScale[1] = 0.96; tmpScale[2] = 0.96;
      pushPart(res.knotMesh, tmpPos, tmpRot, tmpScale, "hero");

      tmpRot[0] = 1.05 + t * 0.19;
      tmpRot[1] = -t * 0.27;
      tmpRot[2] = 0.36;
      tmpScale[0] = 1.04; tmpScale[1] = 1.04; tmpScale[2] = 0.82;
      pushPart(res.ringMesh, tmpPos, tmpRot, tmpScale, "ring");

      tmpRot[0] = -0.68 - t * 0.13;
      tmpRot[1] = t * 0.22 + 1.1;
      tmpRot[2] = -0.44;
      tmpScale[0] = 1.24; tmpScale[1] = 1.24; tmpScale[2] = 0.62;
      pushPart(res.ringMesh, tmpPos, tmpRot, tmpScale, "ring");
    } else if (state.mode === "crystal") {
      // Central crystalline spire cluster + orbiting shards + floating halo rings
      tmpPos[0] = 0; tmpPos[1] = hoverY + 0.06; tmpPos[2] = 0;
      tmpRot[0] = 0.08 * Math.sin(t * 0.6);
      tmpRot[1] = t * 0.28 + state.mx * 0.18;
      tmpRot[2] = 0.06 * Math.cos(t * 0.48);
      tmpScale[0] = 1.48; tmpScale[1] = 1.46; tmpScale[2] = 1.48;
      pushPart(res.crystalMesh, tmpPos, tmpRot, tmpScale, "hero");

      const satCount = 4;
      for (let i = 0; i < satCount; i++) {
        const ang = (i / satCount) * Math.PI * 2 + t * 0.42;
        const orbR = 0.92 + Math.sin(t * 0.9 + i * 1.57) * 0.08;
        tmpPos[0] = Math.cos(ang) * orbR;
        tmpPos[1] = hoverY + Math.sin(t * 1.1 + i * 1.6) * 0.28 + (i % 2 === 0 ? 0.14 : -0.18);
        tmpPos[2] = Math.sin(ang) * orbR;
        tmpRot[0] = (i % 2 === 0 ? 0.34 : -0.32);
        tmpRot[1] = -ang + t * 0.35;
        tmpRot[2] = Math.sin(ang) * 0.38;
        const sc = 0.56 + (i % 2) * 0.14;
        tmpScale[0] = sc * 0.78; tmpScale[1] = sc * 1.16; tmpScale[2] = sc * 0.78;
        pushPart(res.crystalMesh, tmpPos, tmpRot, tmpScale, "accent");
      }

      tmpPos[0] = 0; tmpPos[1] = hoverY; tmpPos[2] = 0;
      tmpRot[0] = 1.16 + Math.sin(t * 0.35) * 0.12;
      tmpRot[1] = t * 0.22;
      tmpRot[2] = -0.26;
      tmpScale[0] = 1.14; tmpScale[1] = 1.14; tmpScale[2] = 0.68;
      pushPart(res.ringMesh, tmpPos, tmpRot, tmpScale, "ring");
    } else {
      // "gyro": 3 nested counter-rotating gimbal rings + glowing central core sphere
      tmpPos[0] = 0; tmpPos[1] = hoverY; tmpPos[2] = 0;

      tmpRot[0] = 0.38 + t * 0.24;
      tmpRot[1] = -t * 0.32 + state.mx * 0.22;
      tmpRot[2] = 0.18;
      tmpScale[0] = 1.16; tmpScale[1] = 1.16; tmpScale[2] = 1.10;
      pushPart(res.ringMesh, tmpPos, tmpRot, tmpScale, "hero");

      tmpRot[0] = -0.74 - t * 0.41;
      tmpRot[1] = t * 0.52;
      tmpRot[2] = 0.92;
      tmpScale[0] = 0.89; tmpScale[1] = 0.89; tmpScale[2] = 1.05;
      pushPart(res.ringMesh, tmpPos, tmpRot, tmpScale, "ring");

      tmpRot[0] = t * 0.68 + 1.24;
      tmpRot[1] = -t * 0.46;
      tmpRot[2] = -t * 0.29;
      tmpScale[0] = 0.63; tmpScale[1] = 0.63; tmpScale[2] = 0.96;
      pushPart(res.ringMesh, tmpPos, tmpRot, tmpScale, "ring");

      const pulse = 1.0 + Math.sin(t * 2.2) * 0.06;
      tmpRot[0] = 0; tmpRot[1] = t * 0.4; tmpRot[2] = 0;
      tmpScale[0] = pulse; tmpScale[1] = pulse; tmpScale[2] = pulse;
      pushPart(res.sphereMesh, tmpPos, tmpRot, tmpScale, "core");
    }
  }

  function updateCamera() {
    const s = clamp(state.scroll, 0, 1.35);
    const preset = CAMERA_PRESETS[state.cameraPreset] || CAMERA_PRESETS.hero;
    const camLerp = state.reducedMotion ? 1.0 : 0.085;
    mix3(cameraBasePos, cameraBasePos, preset.pos, camLerp);
    mix3(cameraBaseTarget, cameraBaseTarget, preset.target, camLerp);

    // Derive spherical coords around current preset target so orbit drag & presets blend seamlessly
    const offX = cameraBasePos[0] - cameraBaseTarget[0];
    const offY = cameraBasePos[1] - cameraBaseTarget[1];
    const offZ = cameraBasePos[2] - cameraBaseTarget[2];
    const baseDist = Math.hypot(offX, offY, offZ) || 9.2;
    const baseYaw = Math.atan2(offX, offZ);
    const basePitch = Math.asin(clamp(offY / baseDist, -0.85, 0.92));

    // Gentle pointer parallax + interactive orbit drag + scroll cinematic swoop
    const yaw = baseYaw + state.orbitYaw + state.mx * 0.19 + Math.sin(time * 0.14) * 0.04 + s * 0.42;
    const pitch = clamp(
      basePitch + state.orbitPitch - state.my * 0.055 - s * 0.09,
      -0.06,
      1.18,
    );
    const radius = Math.max(3.6, baseDist - s * 1.45);
    const cosP = Math.cos(pitch);

    cameraTarget[0] = cameraBaseTarget[0] + state.mx * 0.22;
    cameraTarget[1] = cameraBaseTarget[1] - s * 0.34;
    cameraTarget[2] = cameraBaseTarget[2];

    cameraPos[0] = cameraTarget[0] + Math.sin(yaw) * cosP * radius;
    cameraPos[1] = clamp(cameraTarget[1] + Math.sin(pitch) * radius + Math.sin(time * 0.22) * 0.05, 0.72, 10.5);
    cameraPos[2] = cameraTarget[2] + Math.cos(yaw) * cosP * radius;

    const aspect = Math.max(0.2, width / Math.max(1, height));
    mat4Perspective(proj, (42 * Math.PI) / 180, aspect, 0.25, 110.0);
    mat4LookAt(view, cameraPos, cameraTarget, worldUp);
    mat4Multiply(viewProj, proj, view);
    mat4Invert(invViewProj, viewProj);
  }

  function applyAtmosphereTargets() {
    const atmo = GRADE_ATMOSPHERE[state.grade] || GRADE_ATMOSPHERE.pearl;
    const tint = PALETTE_TINTS[state.paletteTint] || PALETTE_TINTS.pearl;
    // Harmonize grade mood (62%) with active page palette tint (38%)
    mix3(targetFog, atmo.fog, tint.fog, state.paletteTint === "pearl" ? 0.22 : 0.48);
    mix3(targetZenith, atmo.zenith, tint.zenith, state.paletteTint === "pearl" ? 0.22 : 0.46);
    mix3(targetMid, atmo.mid, tint.mid, state.paletteTint === "pearl" ? 0.22 : 0.46);
    mix3(targetHorizon, atmo.horizon, tint.horizon, state.paletteTint === "pearl" ? 0.22 : 0.46);
  }

  function renderFrame() {
    if (!res || contextLost || destroyed) return;

    drawCalls = 0;
    const darkMix = 0.0;
    const atmo = GRADE_ATMOSPHERE[state.grade] || GRADE_ATMOSPHERE.pearl;
    applyAtmosphereTargets();
    const blendSpeed = state.reducedMotion ? 1.0 : 0.08;
    mix3(fogColor, fogColor, targetFog, blendSpeed);
    mix3(lightColor, lightColor, atmo.light, blendSpeed);
    mix3(zenithColor, zenithColor, targetZenith, blendSpeed);
    mix3(midColor, midColor, targetMid, blendSpeed);
    mix3(horizonColor, horizonColor, targetHorizon, blendSpeed);
    mix3(auroraA, auroraA, atmo.auroraA, blendSpeed);
    mix3(auroraB, auroraB, atmo.auroraB, blendSpeed);

    updateCamera();
    buildCenterpieceList(time);

    const activeMat = PBR_MATERIALS[state.material] || PBR_MATERIALS.titanium;
    const activeMetal = clamp(state.metalness, 0, 1);
    const activeRough = clamp(state.roughness, 0.04, 1);

    // -----------------------------------------------------------------------
    // 1. Shadow Depth Pass (1024x1024 directional key light ortho frustum)
    // -----------------------------------------------------------------------
    // Unbind shadow map texture before writing to its FBO (prevents feedback loop).
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);

    if (state.shadows) {
      res.shadowMap.bind();
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.disable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.4, 2.2);

      // Centerpiece shadow meshes
      const shSolid = res.shadowSolid;
      gl.useProgram(shSolid.program);
      gl.uniformMatrix4fv(shSolid.locs.uLightViewProj, false, lightViewProj);
      gl.uniform1f(shSolid.locs.uTime, time);

      for (let i = 0; i < centerpieceParts.length; i++) {
        const part = centerpieceParts[i];
        gl.uniformMatrix4fv(shSolid.locs.uModel, false, part.matrix);
        gl.bindVertexArray(part.mesh.vao);
        gl.drawElements(gl.TRIANGLES, part.mesh.indexCount, part.mesh.indexType, 0);
        drawCalls += 1;
      }

      // 128 instanced crystal monoliths shadow pass (1 draw call)
      const shInst = res.shadowInst;
      gl.useProgram(shInst.program);
      gl.uniformMatrix4fv(shInst.locs.uLightViewProj, false, lightViewProj);
      gl.uniformMatrix4fv(shInst.locs.uModel, false, identityMat);
      gl.uniform1f(shInst.locs.uTime, time);
      gl.bindVertexArray(res.instCrystalMesh.vao);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        res.instCrystalMesh.indexCount,
        res.instCrystalMesh.indexType,
        0,
        INSTANCE_COUNT,
      );
      drawCalls += 1;

      gl.disable(gl.POLYGON_OFFSET_FILL);
      res.shadowMap.unbind();
    }

    // -----------------------------------------------------------------------
    // 2. HDR Main Scene Pass
    // -----------------------------------------------------------------------
    res.postfx.bindScene();
    gl.viewport(0, 0, drawW, drawH);
    gl.clearColor(fogColor[0], fogColor[1], fogColor[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 2a. Sky / Atmospheric Horizon Dome (fullscreen triangle, depth off)
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);

    const sky = res.skyShader;
    gl.useProgram(sky.program);
    gl.uniformMatrix4fv(sky.locs.uInvViewProj, false, invViewProj);
    gl.uniform3fv(sky.locs.uCameraPos, cameraPos);
    gl.uniform3fv(sky.locs.uLightDir, KEY_LIGHT_DIR);
    gl.uniform3fv(sky.locs.uFogColor, fogColor);
    gl.uniform3fv(sky.locs.uZenithColor, zenithColor);
    gl.uniform3fv(sky.locs.uMidColor, midColor);
    gl.uniform3fv(sky.locs.uHorizonColor, horizonColor);
    gl.uniform3fv(sky.locs.uAuroraA, auroraA);
    gl.uniform3fv(sky.locs.uAuroraB, auroraB);
    gl.uniform1f(sky.locs.uDark, darkMix);
    gl.uniform1f(sky.locs.uTime, time);
    gl.bindVertexArray(res.skyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawCalls += 1;

    // Bind shadow map safely on unit 0 for PBR + Water
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, res.shadowMap.tex);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    // 2b. Procedural Centerpiece (Cook-Torrance PBR + 3x3 PCF shadows)
    const pbr = res.pbrSolid;
    gl.useProgram(pbr.program);
    gl.uniformMatrix4fv(pbr.locs.uViewProj, false, viewProj);
    gl.uniformMatrix4fv(pbr.locs.uLightViewProj, false, lightViewProj);
    gl.uniform1i(pbr.locs.uShadowMap, 0);
    gl.uniform3fv(pbr.locs.uCameraPos, cameraPos);
    gl.uniform3fv(pbr.locs.uLightDir, KEY_LIGHT_DIR);
    gl.uniform3fv(pbr.locs.uLightColor, lightColor);
    gl.uniform1f(pbr.locs.uTime, time);
    gl.uniform1f(pbr.locs.uShadowsEnabled, state.shadows ? 1.0 : 0.0);
    gl.uniform1f(pbr.locs.uDark, darkMix);
    gl.uniform3fv(pbr.locs.uFogColor, fogColor);
    gl.uniform1f(pbr.locs.uFogDensity, 0.022);

    for (let i = 0; i < centerpieceParts.length; i++) {
      const part = centerpieceParts[i];
      gl.uniformMatrix4fv(pbr.locs.uModel, false, part.matrix);

      if (part.role === "core") {
        // Soft sunlit opalescent gyro core sphere (gentle luminous pearl bloom)
        const pulse = 1.0 + Math.sin(time * 2.2) * 0.14;
        mix3(coreBase, [0.95, 0.97, 1.0], [0.95, 0.97, 1.0], 0.0);
        if (state.material === "copper") {
          coreEmissive[0] = 1.48 * pulse;
          coreEmissive[1] = 0.92 * pulse;
          coreEmissive[2] = 0.62 * pulse;
        } else if (state.material === "obsidian") {
          coreEmissive[0] = 1.05 * pulse;
          coreEmissive[1] = 0.88 * pulse;
          coreEmissive[2] = 1.52 * pulse;
        } else {
          coreEmissive[0] = 0.78 * pulse;
          coreEmissive[1] = 1.18 * pulse;
          coreEmissive[2] = 1.58 * pulse;
        }
        gl.uniform3fv(pbr.locs.uBaseColor, coreBase);
        gl.uniform1f(pbr.locs.uMetalness, 0.14);
        gl.uniform1f(pbr.locs.uRoughness, 0.08);
        gl.uniform3fv(pbr.locs.uEmissive, coreEmissive);
        gl.uniform1f(pbr.locs.uIrid, 0.95);
      } else if (part.role === "ring") {
        // Precision rings stay slightly brighter & sleeker for optical depth
        gl.uniform3fv(pbr.locs.uBaseColor, activeMat.baseColor);
        gl.uniform1f(pbr.locs.uMetalness, clamp(activeMetal * 0.9 + 0.08, 0, 1));
        gl.uniform1f(pbr.locs.uRoughness, clamp(activeRough * 0.82, 0.04, 1));
        gl.uniform3fv(pbr.locs.uEmissive, activeMat.emissive);
        gl.uniform1f(pbr.locs.uIrid, clamp(activeMat.irid + 0.16, 0, 1));
      } else {
        gl.uniform3fv(pbr.locs.uBaseColor, activeMat.baseColor);
        gl.uniform1f(pbr.locs.uMetalness, activeMetal);
        gl.uniform1f(pbr.locs.uRoughness, activeRough);
        gl.uniform3fv(pbr.locs.uEmissive, activeMat.emissive);
        gl.uniform1f(pbr.locs.uIrid, activeMat.irid);
      }

      gl.bindVertexArray(part.mesh.vao);
      gl.drawElements(gl.TRIANGLES, part.mesh.indexCount, part.mesh.indexType, 0);
      drawCalls += 1;
    }

    // 2c. 128 Instanced Crystal Monoliths (1 drawElementsInstanced call)
    const pbrI = res.pbrInst;
    gl.useProgram(pbrI.program);
    gl.uniformMatrix4fv(pbrI.locs.uViewProj, false, viewProj);
    gl.uniformMatrix4fv(pbrI.locs.uModel, false, identityMat);
    gl.uniformMatrix4fv(pbrI.locs.uLightViewProj, false, lightViewProj);
    gl.uniform1i(pbrI.locs.uShadowMap, 0);
    gl.uniform3fv(pbrI.locs.uCameraPos, cameraPos);
    gl.uniform3fv(pbrI.locs.uLightDir, KEY_LIGHT_DIR);
    gl.uniform3fv(pbrI.locs.uLightColor, lightColor);

    mix3(monoBase, [0.76, 0.84, 0.96], activeMat.baseColor, 0.62);
    monoEmissive[0] = activeMat.emissive[0] * 0.58;
    monoEmissive[1] = activeMat.emissive[1] * 0.64;
    monoEmissive[2] = activeMat.emissive[2] * 0.72;
    gl.uniform3fv(pbrI.locs.uBaseColor, monoBase);
    gl.uniform1f(pbrI.locs.uMetalness, clamp(activeMetal * 0.78 + 0.14, 0, 1));
    gl.uniform1f(pbrI.locs.uRoughness, clamp(activeRough * 0.92 + 0.05, 0.04, 1));
    gl.uniform3fv(pbrI.locs.uEmissive, monoEmissive);
    gl.uniform1f(pbrI.locs.uIrid, clamp(activeMat.irid + 0.25, 0, 1));
    gl.uniform1f(pbrI.locs.uTime, time);
    gl.uniform1f(pbrI.locs.uShadowsEnabled, state.shadows ? 1.0 : 0.0);
    gl.uniform1f(pbrI.locs.uDark, darkMix);
    gl.uniform3fv(pbrI.locs.uFogColor, fogColor);
    gl.uniform1f(pbrI.locs.uFogDensity, 0.025);

    gl.bindVertexArray(res.instCrystalMesh.vao);
    gl.drawElementsInstanced(
      gl.TRIANGLES,
      res.instCrystalMesh.indexCount,
      res.instCrystalMesh.indexType,
      0,
      INSTANCE_COUNT,
    );
    drawCalls += 1;

    // 2d. Animated Gerstner Water Plane (96x96) + PCF Shadows + Pointer Ripple
    gl.disable(gl.CULL_FACE);
    const water = res.waterShader;
    gl.useProgram(water.program);
    gl.uniformMatrix4fv(water.locs.uViewProj, false, viewProj);
    gl.uniformMatrix4fv(water.locs.uModel, false, identityMat);
    gl.uniformMatrix4fv(water.locs.uLightViewProj, false, lightViewProj);
    gl.uniform1i(water.locs.uShadowMap, 0);
    gl.uniform3fv(water.locs.uCameraPos, cameraPos);
    gl.uniform3fv(water.locs.uLightDir, KEY_LIGHT_DIR);
    gl.uniform3fv(water.locs.uLightColor, lightColor);
    gl.uniform1f(water.locs.uTime, time);
    gl.uniform1f(water.locs.uWaveHeight, clamp(state.waveHeight, 0, 2.2));
    gl.uniform2fv(water.locs.uRipplePos, ripplePos);
    gl.uniform1f(water.locs.uRippleAge, rippleAge);
    gl.uniform1f(water.locs.uShadowsEnabled, state.shadows ? 1.0 : 0.0);
    gl.uniform1f(water.locs.uDark, darkMix);
    gl.uniform3fv(water.locs.uFogColor, fogColor);
    gl.uniform1f(water.locs.uFogDensity, 0.030);

    gl.bindVertexArray(res.waterMesh.vao);
    gl.drawElements(gl.TRIANGLES, res.waterMesh.indexCount, res.waterMesh.indexType, 0);
    drawCalls += 1;

    // 2e. 2,000 GPU-driven soft opalescent bokeh particles (light blend mode)
    if (state.particles) {
      res.particles.draw(viewProj, time, state.scrollVel, 0.0, true);
      drawCalls += 1;
    }

    // -----------------------------------------------------------------------
    // 3. Post-FX Pass (Bright-Pass -> Ping-Pong Bloom -> ACES -> Grade)
    // -----------------------------------------------------------------------
    gl.bindVertexArray(null);
    res.postfx.render({
      grade: state.grade,
      dark: false,
      exposure: state.exposure,
      bloom: state.bloom,
      chroma: state.chroma,
      time,
    });
    // Bright-pass (1) + 2x(H+V) Gaussian blur (4) + Composite (1)
    drawCalls += 6;
  }

  function tick(ts) {
    if (destroyed) return;
    rafId = 0;
    if (contextLost || !inView || !tabVisible || state.reducedMotion) return;

    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    fpsFrames += 1;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      fps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
    }

    const prevScroll = state.scroll;
    state.mx += (state.tmx - state.mx) * Math.min(1, dt * 4.5);
    state.my += (state.tmy - state.my) * Math.min(1, dt * 4.5);
    state.scroll += (state.tScroll - state.scroll) * Math.min(1, dt * 6.0);
    const instantVel = (state.scroll - prevScroll) / dt;
    state.scrollVel += (clamp(instantVel, -6, 6) - state.scrollVel) * Math.min(1, dt * 8.0);
    state.darkMix = 0;

    // Inertial orbit damping + soft gentle spring return after release
    if (!state.dragging) {
      state.orbitYaw = clamp(state.orbitYaw + state.orbitVelYaw * dt, -1.65, 1.65);
      state.orbitPitch = clamp(state.orbitPitch + state.orbitVelPitch * dt, -0.58, 0.72);
      const damp = Math.exp(-dt * 4.8);
      state.orbitVelYaw *= damp;
      state.orbitVelPitch *= damp;
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (nowMs - dragReleasedAt > 1800) {
        const settle = Math.min(1, dt * 0.55);
        state.orbitYaw += (0 - state.orbitYaw) * settle;
        state.orbitPitch += (0 - state.orbitPitch) * settle;
      }
    }

    time += dt;
    rippleAge += dt;

    renderFrame();
    rafId = requestAnimationFrame(tick);
  }

  scheduleTick = () => {
    if (destroyed || contextLost) return;
    if (state.reducedMotion) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      state.darkMix = state.targetDark;
      state.scroll = state.tScroll;
      renderFrame();
      return;
    }
    if (!rafId && inView && tabVisible) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  const onContextRestored = () => {
    if (destroyed) return;
    contextLost = false;
    updateSize();
    if (initGLResources()) {
      renderFrame();
      scheduleTick();
    }
  };

  canvas.addEventListener("webglcontextlost", onContextLost, false);
  canvas.addEventListener("webglcontextrestored", onContextRestored, false);

  const io = typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      if (inView) {
        scheduleTick();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }, { threshold: 0.01 })
    : null;
  if (io) io.observe(canvas);

  const onVisibilityChange = () => {
    tabVisible = !document.hidden;
    if (tabVisible) {
      scheduleTick();
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  updateSize();
  const ready = initGLResources();
  if (!ready) {
    canvas.removeEventListener("webglcontextlost", onContextLost, false);
    canvas.removeEventListener("webglcontextrestored", onContextRestored, false);
    if (io) io.disconnect();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    return createCanvas2DFallback(canvas, state, listenerController);
  }

  renderFrame();
  scheduleTick();

  const rendererLabel = isHDR ? "WebGL2-HDR" : "WebGL2";

  return {
    renderer: rendererLabel,

    setGeometry(name) {
      if (!VALID_MODES.includes(name)) return;
      state.mode = name;
      if (state.reducedMotion) renderFrame();
    },

    setMaterial(name) {
      if (!VALID_MATERIALS.includes(name)) return;
      state.material = name;
      const preset = PBR_MATERIALS[name];
      state.metalness = preset.metalness;
      state.roughness = preset.roughness;
      if (state.reducedMotion) renderFrame();
    },

    setGrade(name) {
      if (!VALID_GRADES.includes(name)) return;
      state.grade = name;
      const preset = COLOR_GRADES[name];
      state.bloom = preset.bloomStrength;
      state.exposure = preset.exposure;
      state.chroma = preset.chroma;
      if (state.reducedMotion) {
        const atmo = GRADE_ATMOSPHERE[name] || GRADE_ATMOSPHERE.pearl;
        applyAtmosphereTargets();
        fogColor.set(targetFog);
        lightColor.set(atmo.light);
        zenithColor.set(targetZenith);
        midColor.set(targetMid);
        horizonColor.set(targetHorizon);
        auroraA.set(atmo.auroraA);
        auroraB.set(atmo.auroraB);
        renderFrame();
      }
    },

    setCameraPreset(name) {
      if (!VALID_CAMERA_PRESETS.includes(name)) return;
      state.cameraPreset = name;
      // Gently reset drag offset so preset framing lands cleanly
      state.orbitVelYaw = 0;
      state.orbitVelPitch = 0;
      if (state.reducedMotion) {
        state.orbitYaw = 0;
        state.orbitPitch = 0;
        const p = CAMERA_PRESETS[name];
        cameraBasePos.set(p.pos);
        cameraBaseTarget.set(p.target);
        renderFrame();
      } else {
        dragReleasedAt = 0;
      }
    },

    setPaletteTint(name) {
      if (!VALID_PALETTE_TINTS.includes(name)) return;
      state.paletteTint = name;
      if (state.reducedMotion) {
        applyAtmosphereTargets();
        fogColor.set(targetFog);
        zenithColor.set(targetZenith);
        midColor.set(targetMid);
        horizonColor.set(targetHorizon);
        renderFrame();
      }
    },

    setParams(partial = {}) {
      if (!partial || typeof partial !== "object") return;
      if (Number.isFinite(partial.metalness)) state.metalness = clamp(partial.metalness, 0, 1);
      if (Number.isFinite(partial.roughness)) state.roughness = clamp(partial.roughness, 0.04, 1);
      if (Number.isFinite(partial.bloom)) state.bloom = clamp(partial.bloom, 0, 1.5);
      if (Number.isFinite(partial.exposure)) state.exposure = clamp(partial.exposure, 0.25, 2.5);
      if (Number.isFinite(partial.chroma)) state.chroma = clamp(partial.chroma, 0, 0.02);
      if (Number.isFinite(partial.waveHeight)) state.waveHeight = clamp(partial.waveHeight, 0, 2.2);
      if (typeof partial.shadows === "boolean") state.shadows = partial.shadows;
      if (typeof partial.particles === "boolean") state.particles = partial.particles;
      if (state.reducedMotion) renderFrame();
    },

    setDark() {
      // Strictly soft luminous light mode; method retained so existing callers never throw.
      state.targetDark = 0;
      state.darkMix = 0;
      if (state.reducedMotion) renderFrame();
    },

    triggerRipple(normX = 0.5, normY = 0.68) {
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const ny = clamp(Number.isFinite(normY) ? normY : 0.68, 0, 1);
      const ndcX = nx * 2 - 1;
      const ndcY = 1 - ny * 2;

      updateCamera();
      transformPoint(rayNear, invViewProj, ndcX, ndcY, -1);
      transformPoint(rayFar, invViewProj, ndcX, ndcY, 1);

      const dx = rayFar[0] - rayNear[0];
      const dy = rayFar[1] - rayNear[1];
      const dz = rayFar[2] - rayNear[2];
      const dLen = Math.hypot(dx, dy, dz) || 1;
      const dirX = dx / dLen;
      const dirY = dy / dLen;
      const dirZ = dz / dLen;

      if (Math.abs(dirY) > 1e-4) {
        const t = -rayNear[1] / dirY;
        if (t > 0 && t < 80) {
          ripplePos[0] = clamp(rayNear[0] + dirX * t, -20, 20);
          ripplePos[1] = clamp(rayNear[2] + dirZ * t, -20, 20);
        } else {
          // Click above horizon: drop ripple gently on visible mid-water along ray azimuth
          const hLen = Math.hypot(dirX, dirZ) || 1;
          ripplePos[0] = clamp(cameraPos[0] + (dirX / hLen) * 10.5, -16, 16);
          ripplePos[1] = clamp(cameraPos[2] + (dirZ / hLen) * 10.5, -16, 12);
        }
      } else {
        ripplePos[0] = clamp(ndcX * 6.5, -12, 12);
        ripplePos[1] = -2.0;
      }
      rippleAge = 0.02;
      if (state.reducedMotion) renderFrame();
    },

    getTelemetry() {
      return {
        fps,
        mode: state.mode,
        material: state.material,
        grade: state.grade,
        cameraPreset: state.cameraPreset,
        instances: INSTANCE_COUNT,
        particles: state.particles ? PARTICLE_COUNT : 0,
        drawCalls,
        hdr: isHDR,
        shadows: state.shadows,
        mx: Number(state.mx.toFixed(3)),
        my: Number(state.my.toFixed(3)),
        scroll: Number(state.scroll.toFixed(3)),
        renderer: rendererLabel,
      };
    },

    resize() {
      if (destroyed || contextLost) return;
      updateSize();
      renderFrame();
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (io) io.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      canvas.removeEventListener("webglcontextlost", onContextLost, false);
      canvas.removeEventListener("webglcontextrestored", onContextRestored, false);
      disposeGLResources();
      listenerController.cleanup();
    },
  };
}
