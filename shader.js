/**
 * Kishan Kumar v3.0 Spatial Optical Engine
 * 1. Full-bleed WebGL2 silk caustic atmosphere field (mountHeroField)
 * 2. Raymarched SDF 4-mode sculpture (Glass / Mercury / Prism / Gyro Knot)
 *    with C2 cubic smin, curved softbox studio strips, and live uniform telemetry.
 * 3. Depth-projected 3D Canvas2D particle warp field (mountWarpField)
 * 4. Ambient contour canvas (mountContourCanvas)
 * DPR <= 2.0, offscreen pause, context-loss recovery, reduced-motion safe.
 */

const REDUCED_MOTION = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}`;

/* ---- 1. FULL-BLEED SILK CAUSTIC ATMOSPHERE FIELD ---- */
const FIELD_FRAG_SRC = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uDark;

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec2 p = uv - uMouse * 0.14;
  float r = length(p);

  // Flowing optical caustic silk waves (smooth trigonometric interference — silky, zero grain noise)
  float t = uTime * 0.22 + uScroll * 1.8;
  float w1 = sin(p.x * 2.8 + sin(p.y * 2.3 + t) * 1.3 + t * 0.6);
  float w2 = cos(p.y * 3.1 - cos(p.x * 2.1 - t * 0.8) * 1.2 - t * 0.4);
  float caustic = pow(clamp(0.5 + 0.5 * (w1 * w2), 0.0, 1.0), 3.4);

  // Luminous radial aura behind sculpture
  float halo = exp(-r * r * 2.1);
  float wide = exp(-r * r * 0.68);

  // Palette: spectral sapphire / iris / champagne-rose on Obsidian OR ultra-subtle prism mist on Light
  vec3 cA = vec3(0.24, 0.54, 1.00);
  vec3 cB = vec3(0.58, 0.38, 1.00);
  vec3 cC = vec3(0.95, 0.56, 0.82);
  vec3 silk = mix(cA, cB, smoothstep(-0.7, 0.7, p.x + 0.3 * sin(t)));
  silk = mix(silk, cC, clamp(0.5 + 0.5 * sin(p.y * 1.8 - t * 0.7), 0.0, 1.0) * 0.48);

  // Dark Studio backdrop vs Swiss Gallery Light backdrop
  vec3 darkBg = vec3(0.018, 0.022, 0.036);
  vec3 darkCol = darkBg + silk * (halo * 0.34 + caustic * wide * 0.22);
  // Subtle perspective horizon glow band
  float band = exp(-pow((uv.y + 0.04) * 5.2, 2.0)) * 0.09;
  darkCol += mix(vec3(0.45, 0.70, 1.0), vec3(0.75, 0.55, 1.0), uv.x * 0.5 + 0.5) * band;

  vec3 lightBg = vec3(0.985, 0.986, 0.992);
  vec3 lightCol = lightBg - (1.0 - silk) * (halo * 0.08 + caustic * wide * 0.055);

  fragColor = vec4(mix(lightCol, darkCol, uDark), 1.0);
}`;

/* ---- 2. RAYMARCHED 4-MODE SDF SCULPTURE ---- */
const ORB_FRAG_SRC = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uMode;   // 0=Glass, 1=Mercury, 2=Obsidian Prism, 3=Gyro Torus Knot
uniform float uDark;

float sminCubic(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

// Mode 0..2: Liquid Sphere + two orbiting satellites (C2 cubic smooth-min)
float mapMetaball(vec3 p) {
  float breathe = 0.016 * sin(p.x * 2.3 + uTime * 0.9) * cos(p.y * 2.1 - uTime * 0.75);
  float mainS = length(p) - (0.76 + breathe);
  float sep = 0.90 + 0.14 * sin(uTime * 0.55) + 0.16 * uScroll;
  vec3 s1 = vec3(cos(uTime * 0.62) * sep, sin(uTime * 0.48) * 0.40, sin(uTime * 0.62) * 0.54);
  vec3 s2 = vec3(-cos(uTime * 0.45 + 1.3) * sep * 0.9, -sin(uTime * 0.54 + 0.8) * 0.44, cos(uTime * 0.45 + 1.3) * 0.46);
  float d = sminCubic(mainS, length(p - s1) - 0.28, 0.54);
  return sminCubic(d, length(p - s2) - 0.22, 0.48);
}

// Mode 3: Futuristic Gyroscopic Orbital Torus Core
float mapGyro(vec3 p) {
  vec3 p1 = p;
  p1.xy *= rot(uTime * 0.42);
  p1.yz *= rot(0.75 + uScroll * 0.8);
  float r1 = sdTorus(p1, vec2(0.96, 0.095));

  vec3 p2 = p;
  p2.xz *= rot(-uTime * 0.56);
  p2.xy *= rot(1.12);
  float r2 = sdTorus(p2, vec2(0.74, 0.085));

  vec3 p3 = p;
  p3.yz *= rot(uTime * 0.68);
  float r3 = sdTorus(p3, vec2(0.52, 0.072));

  float core = length(p) - 0.30;
  float rings = min(min(r1, r2), r3);
  return sminCubic(rings, core, 0.14);
}

float map(vec3 p) {
  p.xz *= rot(uMouse.x * 0.58 + uTime * 0.22);
  p.yz *= rot(-uMouse.y * 0.40 + sin(uTime * 0.20) * 0.14);
  float gyroMix = smoothstep(2.05, 2.95, uMode);
  if (gyroMix < 0.002) return mapMetaball(p);
  if (gyroMix > 0.998) return mapGyro(p);
  return mix(mapMetaball(p), mapGyro(p), gyroMix);
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0016, -0.0016);
  return normalize(
    e.xyy * map(p + e.xyy) +
    e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) +
    e.xxx * map(p + e.xxx)
  );
}

vec3 studioEnv(vec3 rd) {
  vec3 base = mix(vec3(0.06, 0.08, 0.14), vec3(0.90, 0.94, 1.0), smoothstep(-0.68, 0.90, rd.y));
  float strip1 = smoothstep(0.68, 0.96, dot(rd, normalize(vec3(-0.56, 0.74, 0.36))));
  float strip2 = smoothstep(0.60, 0.94, dot(rd, normalize(vec3(0.84, 0.18, -0.50))));
  float strip3 = smoothstep(0.66, 0.95, dot(rd, normalize(vec3(0.0, -0.82, 0.56))));
  float horizon = exp(-pow((rd.y + 0.09 * sin(rd.x * 3.1 + uTime * 0.3)) * 10.5, 2.0));

  vec3 col = base * 0.58;
  col += vec3(1.00, 0.99, 0.97) * strip1 * 1.85;
  col += vec3(0.45, 0.76, 1.00) * strip2 * 1.55;
  col += vec3(0.92, 0.56, 0.96) * strip3 * 0.92;
  col += vec3(0.94, 0.97, 1.00) * horizon * 1.05;
  return col;
}

vec3 thinFilm(float phase) {
  vec3 a = vec3(0.68, 0.74, 0.90);
  vec3 b = vec3(0.32, 0.26, 0.24);
  vec3 c = vec3(1.0, 1.0, 1.0);
  vec3 d = vec3(0.50, 0.65, 0.92);
  return a + b * cos(6.28318 * (c * phase + d));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec3 ro = vec3(0.0, 0.0, 3.72);
  vec3 rd = normalize(vec3(uv, -1.62));

  float t = 0.0;
  float minDist = 10.0;
  bool hit = false;
  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    minDist = min(minDist, d);
    if (d < 0.0012) { hit = true; break; }
    if (t > 6.8) break;
    t += d * 0.90;
  }

  if (!hit) {
    float glow = exp(-minDist * 5.8) * mix(0.16, 0.42, uDark);
    vec3 haloCol = mix(vec3(0.45, 0.70, 1.0), vec3(0.88, 0.58, 1.0), clamp(uv.y * 0.5 + 0.5 + 0.2 * sin(uTime * 0.3), 0.0, 1.0));
    fragColor = vec4(haloCol * glow, clamp(glow * 1.25, 0.0, 0.72));
    return;
  }

  vec3 p = ro + rd * t;
  vec3 N = calcNormal(p);
  vec3 V = -rd;
  vec3 R = reflect(-V, N);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 2.8);

  vec3 refracted = vec3(
    studioEnv(refract(-V, N, 0.88)).r,
    studioEnv(refract(-V, N, 0.93)).g,
    studioEnv(refract(-V, N, 0.98)).b
  );
  vec3 reflected = studioEnv(R);
  float filmPhase = ndv * 0.95 + dot(R, vec3(0.45, 0.65, 0.35)) * 0.6 + uTime * 0.09 + uScroll * 0.4;
  vec3 irid = thinFilm(filmPhase);

  float wGlass = clamp(1.0 - abs(uMode - 0.0), 0.0, 1.0);
  float wChrome = clamp(1.0 - abs(uMode - 1.0), 0.0, 1.0);
  float wPrism = clamp(1.0 - abs(uMode - 2.0), 0.0, 1.0);
  float wGyro = clamp(1.0 - abs(uMode - 3.0), 0.0, 1.0);

  vec3 colGlass = mix(refracted * mix(vec3(0.90, 0.96, 1.0), irid, 0.55), reflected, 0.28 + fresnel * 0.72) + irid * fresnel * 0.92;
  vec3 colChrome = reflected * vec3(0.97, 0.98, 1.0);
  colChrome = mix(colChrome * 0.34, colChrome * 1.25, smoothstep(0.12, 0.88, fresnel + reflected.b * 0.48));
  vec3 colPrism = vec3(0.025, 0.030, 0.045) + reflected * (0.28 + fresnel * 1.05) + irid * pow(1.0 - ndv, 2.35) * 1.65;
  vec3 colGyro = mix(colChrome * 0.72, colPrism, 0.45) + irid * fresnel * 1.15;

  vec3 col = colGlass * wGlass + colChrome * wChrome + colPrism * wPrism + colGyro * wGyro;

  vec3 L1 = normalize(vec3(-0.52 + uMouse.x * 0.3, 0.76 + uMouse.y * 0.25, 0.75));
  float spec = pow(max(dot(N, normalize(L1 + V)), 0.0), 110.0);
  col += vec3(1.0) * spec * 1.45;

  col = col / (col + vec3(0.56));
  col = pow(max(col, vec3(0.0)), vec3(0.90));
  fragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
  return s;
}

function makeProgram(gl, fragSrc) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
  return p;
}

/* Live shared telemetry object read by HUD overlay */
export const SHADER_TELEMETRY = {
  fps: 60,
  mode: 0,
  mx: 0,
  my: 0,
  scroll: 0,
  renderer: "WebGL2",
};

export function mountHeroField(canvas, opts = {}) {
  if (!canvas) return { setDark() {}, destroy() {} };
  let gl = null;
  let prog = null;
  let u = {};
  let isDark = opts.dark ? 1.0 : 0.0;
  let mx = 0, my = 0, tx = 0, ty = 0;
  let scrollP = 0, visible = true, raf = null;
  const start = performance.now();

  try {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  } catch { gl = null; }
  if (!gl) return { setDark(d) { isDark = d ? 1.0 : 0.0; }, destroy() {} };

  prog = makeProgram(gl, FIELD_FRAG_SRC);
  if (!prog) return { setDark() {}, destroy() {} };
  u = {
    res: gl.getUniformLocation(prog, "uRes"),
    time: gl.getUniformLocation(prog, "uTime"),
    mouse: gl.getUniformLocation(prog, "uMouse"),
    scroll: gl.getUniformLocation(prog, "uScroll"),
    dark: gl.getUniformLocation(prog, "uDark"),
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    // Render background field at 0.75x DPR for silky 60fps fill-rate across huge 4K monitors
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.65;
    const w = Math.max(1, Math.round((rect.width || window.innerWidth) * scale));
    const h = Math.max(1, Math.round((rect.height || window.innerHeight) * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  }
  function draw(now) {
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    gl.useProgram(prog);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.time, REDUCED_MOTION() ? 1.2 : (now - start) * 0.001);
    gl.uniform2f(u.mouse, mx, my);
    gl.uniform1f(u.scroll, scrollP);
    gl.uniform1f(u.dark, isDark);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    if (!visible || REDUCED_MOTION()) { raf = null; return; }
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  const onMove = (e) => {
    tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    ty = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  };
  const onScroll = () => {
    scrollP = Math.max(0, Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)));
  };

  resize(); draw(performance.now());
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  const io = new IntersectionObserver((en) => {
    visible = en[0]?.isIntersecting ?? true;
    if (visible && !raf && !REDUCED_MOTION()) raf = requestAnimationFrame(loop);
  });
  io.observe(canvas);
  if (!REDUCED_MOTION()) raf = requestAnimationFrame(loop);

  return {
    setDark(darkBool) { isDark = darkBool ? 1.0 : 0.0; if (REDUCED_MOTION()) draw(performance.now()); },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      gl.deleteProgram(prog);
    },
  };
}

export function mountPrismOrb(canvas, opts = {}) {
  if (!canvas) return { destroy() {}, setMode() {}, setDark() {}, renderer: "none" };
  let gl = null, prog = null, u = {}, ctx2d = null;
  let lost = false, visible = true, raf = null;
  let targetMode = Number(opts.mode ?? 0), smoothMode = targetMode;
  let isDark = opts.dark ? 1.0 : 0.0;
  let tx = 0, ty = 0, mx = 0, my = 0, scrollP = 0;
  let frames = 0, fpsLast = performance.now();
  const start = performance.now();
  const primary = Boolean(opts.primary);
  const force2D = Boolean(opts.force2D);

  function draw2D(t) {
    if (!ctx2d) ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;
    const w = canvas.width, h = canvas.height, cx = w * 0.5, cy = h * 0.5;
    const r = Math.min(w, h) * (targetMode === 3 ? 0.34 : 0.38);
    const tiltX = mx * r * 0.14;
    const tiltY = -my * r * 0.14;
    ctx2d.clearRect(0, 0, w, h);

    // Outer ambient pearl aura
    const aura = ctx2d.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.48);
    aura.addColorStop(0, "rgba(155, 192, 245, 0.34)");
    aura.addColorStop(0.55, "rgba(214, 196, 246, 0.16)");
    aura.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx2d.fillStyle = aura;
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
    ctx2d.fill();

    // Base iridescent pearl sphere body
    const base = ctx2d.createRadialGradient(
      cx - r * 0.34 + tiltX * 0.6,
      cy - r * 0.36 + tiltY * 0.6,
      r * 0.06,
      cx,
      cy,
      r
    );
    if (targetMode === 1) {
      base.addColorStop(0, "#ffffff");
      base.addColorStop(0.35, "#e6ecf5");
      base.addColorStop(0.74, "#9ca8b8");
      base.addColorStop(1, "#5c697a");
    } else if (targetMode === 2) {
      base.addColorStop(0, "#fdfcff");
      base.addColorStop(0.32, "#cfd7f4");
      base.addColorStop(0.68, "#a596cf");
      base.addColorStop(1, "#625b86");
    } else {
      base.addColorStop(0, "#ffffff");
      base.addColorStop(0.28, "#dbeafe");
      base.addColorStop(0.60, "#d7c9f5");
      base.addColorStop(0.84, "#f4d1e2");
      base.addColorStop(1, "#8aa4c9");
    }
    ctx2d.fillStyle = base;
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
    ctx2d.fill();

    // Internal drifting soft caustic shimmer lobes
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
    ctx2d.clip();
    const causticA = ctx2d.createRadialGradient(
      cx + Math.cos(t * 0.85) * r * 0.32,
      cy + Math.sin(t * 0.65) * r * 0.28,
      r * 0.02,
      cx + Math.cos(t * 0.85) * r * 0.25,
      cy + Math.sin(t * 0.65) * r * 0.22,
      r * 0.72
    );
    causticA.addColorStop(0, "rgba(130, 224, 240, 0.52)");
    causticA.addColorStop(1, "rgba(130, 224, 240, 0)");
    ctx2d.fillStyle = causticA;
    ctx2d.fillRect(cx - r, cy - r, r * 2, r * 2);

    const causticB = ctx2d.createRadialGradient(
      cx - Math.sin(t * 0.7) * r * 0.34,
      cy + Math.cos(t * 0.9) * r * 0.30,
      r * 0.02,
      cx - Math.sin(t * 0.7) * r * 0.24,
      cy + Math.cos(t * 0.9) * r * 0.22,
      r * 0.66
    );
    causticB.addColorStop(0, "rgba(248, 198, 222, 0.50)");
    causticB.addColorStop(1, "rgba(248, 198, 222, 0)");
    ctx2d.fillStyle = causticB;
    ctx2d.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Subtle specular crescent
    const spec = ctx2d.createRadialGradient(
      cx - r * 0.36 + tiltX * 0.5,
      cy - r * 0.38 + tiltY * 0.5,
      r * 0.02,
      cx - r * 0.34,
      cy - r * 0.36,
      r * 0.42
    );
    spec.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    spec.addColorStop(0.45, "rgba(255, 255, 255, 0.42)");
    spec.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx2d.fillStyle = spec;
    ctx2d.beginPath();
    ctx2d.arc(cx - r * 0.34, cy - r * 0.36, r * 0.42, 0, Math.PI * 2);
    ctx2d.fill();
    ctx2d.restore();

    // Precision rim border
    ctx2d.lineWidth = Math.max(1, r * 0.045);
    ctx2d.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, r - ctx2d.lineWidth * 0.3, 0, Math.PI * 2);
    ctx2d.stroke();

    // Gyro precision gimbal rings for mode 3 (tracks orb!)
    if (targetMode === 3) {
      ctx2d.save();
      ctx2d.translate(cx, cy);
      ctx2d.rotate(t * 0.32 + mx * 0.35);
      ctx2d.strokeStyle = "rgba(76, 108, 166, 0.58)";
      ctx2d.lineWidth = Math.max(1.2, r * 0.075);
      ctx2d.beginPath();
      ctx2d.ellipse(0, 0, r * 1.32, r * 0.56, 0.25, 0, Math.PI * 2);
      ctx2d.stroke();

      ctx2d.rotate(-t * 0.58 - my * 0.3);
      ctx2d.strokeStyle = "rgba(164, 128, 198, 0.62)";
      ctx2d.lineWidth = Math.max(1.0, r * 0.06);
      ctx2d.beginPath();
      ctx2d.ellipse(0, 0, r * 1.24, r * 0.44, -0.6, 0, Math.PI * 2);
      ctx2d.stroke();
      ctx2d.restore();
    } else {
      // Orbiting micro-droplet satellite for mode 0..2
      const ox = cx + Math.cos(t * 0.9) * r * 1.06;
      const oy = cy + Math.sin(t * 0.72) * r * 0.44;
      const dr = r * 0.24;
      const dg = ctx2d.createRadialGradient(ox - dr * 0.3, oy - dr * 0.3, dr * 0.1, ox, oy, dr);
      dg.addColorStop(0, "#ffffff");
      dg.addColorStop(0.6, "#b7d8fb");
      dg.addColorStop(1, "rgba(128, 152, 206, 0.75)");
      ctx2d.fillStyle = dg;
      ctx2d.beginPath();
      ctx2d.arc(ox, oy, dr, 0, Math.PI * 2);
      ctx2d.fill();
    }
  }

  function initGL() {
    if (force2D) return false;
    try { gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: false, failIfMajorPerformanceCaveat: false }); }
    catch { gl = null; }
    if (!gl) return false;
    prog = makeProgram(gl, ORB_FRAG_SRC);
    if (!prog) { gl = null; return false; }
    u = {
      res: gl.getUniformLocation(prog, "uRes"),
      time: gl.getUniformLocation(prog, "uTime"),
      mouse: gl.getUniformLocation(prog, "uMouse"),
      scroll: gl.getUniformLocation(prog, "uScroll"),
      mode: gl.getUniformLocation(prog, "uMode"),
      dark: gl.getUniformLocation(prog, "uDark"),
    };
    return true;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round((rect.width || canvas.width || 120) * dpr));
    const h = Math.max(1, Math.round((rect.height || canvas.height || 120) * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (gl && !lost) gl.viewport(0, 0, w, h);
  }

  function frame(now) {
    const t = (now - start) * 0.001;
    mx += (tx - mx) * 0.068; my += (ty - my) * 0.068;
    smoothMode += (targetMode - smoothMode) * 0.095;
    if (primary) {
      SHADER_TELEMETRY.mode = targetMode;
      SHADER_TELEMETRY.mx = mx;
      SHADER_TELEMETRY.my = my;
      SHADER_TELEMETRY.scroll = scrollP;
      frames++;
      if (now - fpsLast >= 500) {
        SHADER_TELEMETRY.fps = Math.round((frames * 1000) / (now - fpsLast));
        frames = 0; fpsLast = now;
      }
    }
    if (gl && prog && !lost) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, REDUCED_MOTION() ? 0.72 : t);
      gl.uniform2f(u.mouse, mx, my);
      gl.uniform1f(u.scroll, scrollP);
      gl.uniform1f(u.mode, smoothMode);
      gl.uniform1f(u.dark, isDark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else draw2D(REDUCED_MOTION() ? 0.72 : t);
  }

  function loop(now) {
    if (!visible || REDUCED_MOTION()) { raf = null; return; }
    frame(now); raf = requestAnimationFrame(loop);
  }
  const onMove = (e) => {
    tx = Math.max(-1, Math.min(1, (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1));
    ty = Math.max(-1, Math.min(1, -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1)));
  };
  const onScroll = () => {
    scrollP = Math.max(0, Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)));
  };
  const onLost = (e) => { e.preventDefault(); lost = true; draw2D(0.72); };
  const onRestored = () => { lost = false; if (initGL()) { resize(); frame(performance.now()); } };

  const ok = initGL();
  if (primary) SHADER_TELEMETRY.renderer = ok ? "WebGL2" : "Canvas2D";
  resize(); frame(performance.now());
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  const io = new IntersectionObserver((en) => {
    visible = en[0]?.isIntersecting ?? true;
    if (visible && !raf && !REDUCED_MOTION()) raf = requestAnimationFrame(loop);
  }, { rootMargin: "140px" });
  io.observe(canvas);
  if (!REDUCED_MOTION()) raf = requestAnimationFrame(loop);

  return {
    renderer: ok ? "WebGL2" : "Canvas2D",
    setMode(m) {
      targetMode = Math.max(0, Math.min(3, Number(m) || 0));
      if (REDUCED_MOTION()) { smoothMode = targetMode; frame(performance.now()); }
    },
    setDark(darkBool) { isDark = darkBool ? 1.0 : 0.0; if (REDUCED_MOTION()) frame(performance.now()); },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (gl && prog) gl.deleteProgram(prog);
    },
  };
}

export function mountWarpField(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const isLowSpec = (() => {
    try {
      const cores = navigator.hardwareConcurrency || 8;
      const mem = navigator.deviceMemory || 8;
      const saveData = Boolean(navigator.connection && navigator.connection.saveData);
      return cores <= 4 || mem <= 4 || saveData;
    } catch { return false; }
  })();
  const COUNT = isLowSpec ? 65 : window.innerWidth < 768 ? 120 : 240;
  const particles = Array.from({ length: COUNT }, (_, i) => {
    const seed = (i * 9301 + 49297) % 233280;
    return {
      x: (seed / 233280 - 0.5) * 2.5,
      y: (((seed * 7 + 12345) % 233280) / 233280 - 0.5) * 2.0,
      z: (((seed * 13 + 6789) % 233280) / 233280) * 1.9 + 0.15,
      hue: i % 3 === 0 ? "82,126,196" : i % 3 === 1 ? "144,116,196" : "196,124,154",
    };
  });
  let w = 0, h = 0, dpr = 1, visible = true, raf = null, mx = 0, my = 0, lastY = window.scrollY, vel = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(rect.width * dpr));
    h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const dy = window.scrollY - lastY; lastY = window.scrollY;
    vel += (Math.max(-42, Math.min(42, dy)) - vel) * 0.14;
    const speed = 0.0034 + Math.abs(vel) * 0.0018;
    const cx = w * 0.5 + mx * w * 0.05, cy = h * 0.5 + my * h * 0.05, scale = Math.min(w, h) * 0.72;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!REDUCED_MOTION()) { p.z -= speed; if (p.z < 0.08) p.z = 2.05; }
      const k = 1.0 / p.z, sx = cx + p.x * scale * k, sy = cy + p.y * scale * k;
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
      const alpha = Math.max(0.08, Math.min(0.62, (2.0 - p.z) * 0.34));
      const size = Math.max(1.1, (2.3 - p.z) * 1.55 * dpr);
      if (Math.abs(vel) > 1.8 && !REDUCED_MOTION()) {
        const pk = 1.0 / (p.z + speed * 5.2);
        ctx.strokeStyle = `rgba(${p.hue},${(alpha * 0.75).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.0, size * 0.58);
        ctx.beginPath(); ctx.moveTo(cx + p.x * scale * pk, cy + p.y * scale * pk); ctx.lineTo(sx, sy); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${p.hue},${alpha.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(sx, sy, size * 0.65, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  function loop() { if (!visible || REDUCED_MOTION()) { raf = null; return; } draw(); raf = requestAnimationFrame(loop); }
  const onMove = (e) => { mx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1; my = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1; };
  resize(); draw();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  const io = new IntersectionObserver((en) => { visible = en[0]?.isIntersecting ?? true; if (visible && !raf && !REDUCED_MOTION()) raf = requestAnimationFrame(loop); }, { rootMargin: "100px" });
  io.observe(canvas);
  if (!REDUCED_MOTION()) raf = requestAnimationFrame(loop);
  return () => { if (raf) cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", onMove); };
}

export function mountContourCanvas(canvas, opts = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const lines = opts.lines || 13;
  let raf = null, visible = true, w = 0, h = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(rect.width * dpr)); h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function draw(now) {
    const t = now * 0.0004;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const p = i / Math.max(1, lines - 1);
      const baseY = h * (0.12 + p * 0.76);
      ctx.beginPath();
      ctx.lineWidth = i === Math.floor(lines * 0.5) ? 1.5 : 0.9;
      ctx.strokeStyle = i % 4 === 0 ? "rgba(75,105,158,0.28)" : "rgba(28,35,48,0.08)";
      for (let s = 0; s <= 56; s++) {
        const u = s / 56;
        const y = baseY + Math.sin(u * 5.0 + t + i * 0.44) * (h * 0.048) + Math.cos(u * 9.0 - t * 0.65 + i * 0.31) * (h * 0.018);
        s === 0 ? ctx.moveTo(u * w, y) : ctx.lineTo(u * w, y);
      }
      ctx.stroke();
    }
    if (opts.nodes) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      [[0.22, 0.38], [0.36, 0.62], [0.52, 0.44], [0.68, 0.32], [0.82, 0.58]].forEach(([px, py], idx) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + idx * 1.3);
        ctx.beginPath(); ctx.arc(px * w, py * h, (idx === 2 ? 4.6 : 2.8) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? `rgba(58,92,150,${0.68 + pulse * 0.28})` : `rgba(115,135,190,${0.28 + pulse * 0.42})`;
        ctx.fill();
      });
    }
  }
  function loop(now) { if (!visible || REDUCED_MOTION()) { raf = null; return; } draw(now); raf = requestAnimationFrame(loop); }
  resize(); draw(0);
  window.addEventListener("resize", resize, { passive: true });
  const io = new IntersectionObserver((en) => { visible = en[0]?.isIntersecting ?? true; if (visible && !raf && !REDUCED_MOTION()) raf = requestAnimationFrame(loop); }, { rootMargin: "80px" });
  io.observe(canvas);
  if (!REDUCED_MOTION()) raf = requestAnimationFrame(loop);
  return () => { if (raf) cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", resize); };
}
