/**
 * Kishan Kumar v2.0 Optical Engine
 * 1. Silky WebGL2 GLSL raymarched SDF liquid-glass sphere + smooth-blended
 *    orbiting satellite sphere (C2 cubic polynomial smin — zero bumpy noise!).
 *    Single uber-shader switching smoothly between:
 *      0 = Iridescent Glass (pearl / sapphire / iris / rose refraction)
 *      1 = Liquid Chrome (mirror studio titanium + softbox strips)
 *      2 = Obsidian Prism (smoked crystal + spectral Fresnel edge)
 * 2. Depth-projected 3D Canvas2D particle warp field for #vision.
 * 3. Honest renderer reporting, DPR cap <= 2.0, offscreen pause, context recovery.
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

const FRAG_SRC = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uMode;   // smooth float 0..2 (glass -> chrome -> obsidian prism)
uniform float uDark;   // 0=light gallery, 1=dark studio

// C2 cubic polynomial smooth-min (eliminates quadratic reflection seams!)
float sminCubic(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

// Clean studio sculptural SDF: central sphere + 2 smoothly fused orbiting satellites
float map(vec3 p) {
  p.xz *= rot(uMouse.x * 0.52 + uTime * 0.24);
  p.yz *= rot(-uMouse.y * 0.36 + sin(uTime * 0.22) * 0.12);

  // Subtle harmonic liquid breathing — silky smooth, zero bumpy rock noise
  float breathe = 0.018 * sin(p.x * 2.4 + uTime * 0.9) * cos(p.y * 2.2 - uTime * 0.7);
  float mainS = length(p) - (0.78 + breathe);

  float sep = 0.86 + 0.14 * sin(uTime * 0.55) + 0.18 * uScroll;
  vec3 sat1Pos = vec3(
    cos(uTime * 0.62) * sep,
    sin(uTime * 0.48) * 0.42,
    sin(uTime * 0.62) * 0.52
  );
  vec3 sat2Pos = vec3(
    -cos(uTime * 0.44 + 1.2) * (sep * 0.92),
    -sin(uTime * 0.56 + 0.7) * 0.46,
    cos(uTime * 0.44 + 1.2) * 0.48
  );

  float sat1 = length(p - sat1Pos) - 0.29;
  float sat2 = length(p - sat2Pos) - 0.22;

  float d = sminCubic(mainS, sat1, 0.52);
  d = sminCubic(d, sat2, 0.46);
  return d;
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0018, -0.0018);
  return normalize(
    e.xyy * map(p + e.xyy) +
    e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) +
    e.xxx * map(p + e.xxx)
  );
}

// High-contrast studio environment map with crisp curved softbox strips
vec3 studioEnv(vec3 rd) {
  // Base studio gradient
  vec3 base = mix(vec3(0.11, 0.13, 0.18), vec3(0.92, 0.95, 1.0), smoothstep(-0.65, 0.92, rd.y));

  // Curved primary softbox overhead-left
  float strip1 = smoothstep(0.66, 0.94, dot(rd, normalize(vec3(-0.55, 0.76, 0.34))));
  // Cool rim softbox right
  float strip2 = smoothstep(0.58, 0.92, dot(rd, normalize(vec3(0.84, 0.16, -0.52))));
  // Razor horizon reflection ribbon
  float horizon = exp(-pow((rd.y + 0.08 * sin(rd.x * 3.0)) * 9.5, 2.0));
  // Subtle lower bounce strip
  float bounce = smoothstep(0.70, 0.95, dot(rd, normalize(vec3(0.12, -0.82, 0.56))));

  vec3 col = base * 0.62;
  col += vec3(1.00, 0.99, 0.97) * strip1 * 1.45;
  col += vec3(0.68, 0.85, 1.00) * strip2 * 1.15;
  col += vec3(0.94, 0.96, 1.00) * horizon * 0.78;
  col += vec3(0.92, 0.78, 0.98) * bounce * 0.42;
  return col;
}

// Thin-film iridescent optical spectral curve (pearl -> ice cyan -> iris -> quartz rose)
vec3 thinFilm(float phase) {
  vec3 a = vec3(0.72, 0.77, 0.88);
  vec3 b = vec3(0.28, 0.23, 0.25);
  vec3 c = vec3(1.0, 1.0, 1.0);
  vec3 d = vec3(0.54, 0.68, 0.91);
  return a + b * cos(6.28318 * (c * phase + d));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec3 ro = vec3(0.0, 0.0, 3.65);
  vec3 rd = normalize(vec3(uv, -1.62));

  float t = 0.0;
  float minDist = 10.0;
  bool hit = false;
  for (int i = 0; i < 42; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    minDist = min(minDist, d);
    if (d < 0.0014) {
      hit = true;
      break;
    }
    if (t > 6.5) break;
    t += d * 0.92;
  }

  // Soft optical halo on miss
  if (!hit) {
    float glow = exp(-minDist * 6.5) * mix(0.11, 0.30, uDark);
    vec3 haloCol = mix(vec3(0.62, 0.74, 1.0), vec3(0.85, 0.72, 1.0), clamp(uv.y * 0.5 + 0.5, 0.0, 1.0));
    fragColor = vec4(haloCol * glow, clamp(glow * 1.15, 0.0, 0.65));
    return;
  }

  vec3 p = ro + rd * t;
  vec3 N = calcNormal(p);
  vec3 V = -rd;
  vec3 R = reflect(-V, N);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 3.1);

  // Chromatic dispersion sampling across three refracted ray offsets
  vec3 rR = refract(-V, N, 0.90);
  vec3 rG = refract(-V, N, 0.94);
  vec3 rB = refract(-V, N, 0.98);
  vec3 refracted = vec3(
    studioEnv(rR).r,
    studioEnv(rG).g,
    studioEnv(rB).b
  );
  vec3 reflected = studioEnv(R);

  // Smooth thin-film optical phase
  float filmPhase = ndv * 0.95 + dot(R, vec3(0.45, 0.65, 0.35)) * 0.55 + uTime * 0.08 + uScroll * 0.4;
  vec3 irid = thinFilm(filmPhase);

  // Mode weights: 0=Glass, 1=Chrome, 2=Obsidian Prism
  float wGlass = clamp(1.0 - abs(uMode - 0.0), 0.0, 1.0);
  float wChrome = clamp(1.0 - abs(uMode - 1.0), 0.0, 1.0);
  float wObsidian = clamp(1.0 - abs(uMode - 2.0), 0.0, 1.0);

  // Material 0: Silky Iridescent Optical Glass
  vec3 colGlass = mix(refracted * mix(vec3(0.92, 0.96, 1.0), irid, 0.45), reflected, 0.25 + fresnel * 0.72);
  colGlass += irid * fresnel * 0.72;
  // Crisp glass core depth shadow
  colGlass = mix(vec3(0.18, 0.25, 0.40) * colGlass, colGlass, 0.48 + 0.52 * (1.0 - pow(ndv, 1.4) * 0.5));

  // Material 1: Mirror Liquid Chrome (pure architectural titanium)
  vec3 colChrome = reflected * vec3(0.96, 0.97, 1.0);
  colChrome = mix(colChrome * 0.38, colChrome * 1.18, smoothstep(0.15, 0.88, fresnel + reflected.b * 0.45));

  // Material 2: Obsidian Prism (smoked black glass + vivid spectral rim)
  vec3 colObs = vec3(0.025, 0.028, 0.036) + reflected * (0.28 + fresnel * 0.95);
  colObs += irid * pow(1.0 - ndv, 2.6) * 1.25;

  vec3 col = colGlass * wGlass + colChrome * wChrome + colObs * wObsidian;

  // Crisp primary specular dot
  vec3 L1 = normalize(vec3(-0.52 + uMouse.x * 0.3, 0.72 + uMouse.y * 0.25, 0.75));
  vec3 H1 = normalize(L1 + V);
  float spec = pow(max(dot(N, H1), 0.0), 96.0);
  col += vec3(1.0) * spec * 1.2;

  // Subtle ACES-ish tone mapping for silky studio rolloff
  col = col / (col + vec3(0.62));
  col = pow(max(col, vec3(0.0)), vec3(0.92));

  // Soft anti-aliased edge
  float edgeAlpha = smoothstep(0.0, 0.012, max(0.012 - abs(minDist), 0.012));
  fragColor = vec4(col, edgeAlpha);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function mountPrismOrb(canvas, opts = {}) {
  if (!canvas) return { destroy() {}, setMode() {}, renderer: "none" };

  let gl = null;
  let program = null;
  let uniforms = {};
  let fallbackCtx = null;
  let contextLost = false;
  let visible = true;
  let rafId = null;

  let targetMode = Number(opts.mode ?? 0);
  let smoothMode = targetMode;
  let isDark = opts.dark ? 1.0 : 0.0;
  const targetMouse = { x: 0, y: 0 };
  const smoothMouse = { x: 0, y: 0 };
  let scrollProgress = 0;
  const start = performance.now();

  function drawFallback(t) {
    if (!fallbackCtx) fallbackCtx = canvas.getContext("2d");
    if (!fallbackCtx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.34;
    fallbackCtx.clearRect(0, 0, w, h);

    const mx = smoothMouse.x * r * 0.16;
    const my = -smoothMouse.y * r * 0.16;
    const g = fallbackCtx.createRadialGradient(
      cx - r * 0.32 + mx,
      cy - r * 0.34 + my,
      r * 0.05,
      cx,
      cy,
      r
    );
    if (targetMode === 1) {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.35, "#cfd6de");
      g.addColorStop(0.7, "#3a4048");
      g.addColorStop(1, "#0b0d11");
    } else if (targetMode === 2) {
      g.addColorStop(0, "#2d3548");
      g.addColorStop(0.45, "#0d0f15");
      g.addColorStop(0.84, "#9cb8ff");
      g.addColorStop(1, "#e5b8ff");
    } else {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.28, "#c7e0ff");
      g.addColorStop(0.58, "#cfc0ff");
      g.addColorStop(0.82, "#ffd1e6");
      g.addColorStop(1, "#1e2638");
    }

    fallbackCtx.save();
    fallbackCtx.beginPath();
    fallbackCtx.arc(cx, cy, r, 0, Math.PI * 2);
    fallbackCtx.fillStyle = g;
    fallbackCtx.fill();

    // Smooth orbiting satellite fallback
    const sx = cx + Math.cos(t * 0.6) * r * 0.92;
    const sy = cy + Math.sin(t * 0.45) * r * 0.38;
    fallbackCtx.beginPath();
    fallbackCtx.arc(sx, sy, r * 0.34, 0, Math.PI * 2);
    fallbackCtx.fillStyle = g;
    fallbackCtx.fill();
    fallbackCtx.restore();
  }

  function initWebGL() {
    if (opts.force2D) return false;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        powerPreference: "default",
      });
    } catch {
      gl = null;
    }
    if (!gl) return false;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      gl = null;
      return false;
    }
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl = null;
      program = null;
      return false;
    }
    uniforms = {
      res: gl.getUniformLocation(program, "uRes"),
      time: gl.getUniformLocation(program, "uTime"),
      mouse: gl.getUniformLocation(program, "uMouse"),
      scroll: gl.getUniformLocation(program, "uScroll"),
      mode: gl.getUniformLocation(program, "uMode"),
      dark: gl.getUniformLocation(program, "uDark"),
    };
    return true;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round((rect.width || canvas.width || 120) * dpr));
    const h = Math.max(1, Math.round((rect.height || canvas.height || 120) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (gl && !contextLost) gl.viewport(0, 0, w, h);
  }

  function renderFrame(now) {
    const t = (now - start) * 0.001;
    smoothMouse.x += (targetMouse.x - smoothMouse.x) * 0.065;
    smoothMouse.y += (targetMouse.y - smoothMouse.y) * 0.065;
    smoothMode += (targetMode - smoothMode) * 0.1;

    if (gl && program && !contextLost) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, REDUCED_MOTION() ? 0.65 : t);
      gl.uniform2f(uniforms.mouse, smoothMouse.x, smoothMouse.y);
      gl.uniform1f(uniforms.scroll, scrollProgress);
      gl.uniform1f(uniforms.mode, smoothMode);
      gl.uniform1f(uniforms.dark, isDark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      drawFallback(REDUCED_MOTION() ? 0.65 : t);
    }
  }

  function loop(now) {
    if (!visible || REDUCED_MOTION()) {
      rafId = null;
      return;
    }
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  const onMove = (e) => {
    targetMouse.x = Math.max(-1, Math.min(1, (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1));
    targetMouse.y = Math.max(-1, Math.min(1, -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1)));
  };
  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / max));
  };
  const onLost = (e) => {
    e.preventDefault();
    contextLost = true;
    drawFallback(0.65);
  };
  const onRestored = () => {
    contextLost = false;
    if (initWebGL()) {
      resize();
      renderFrame(performance.now());
    }
  };

  const hasWebGL = initWebGL();
  resize();
  renderFrame(performance.now());

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !rafId && !REDUCED_MOTION()) rafId = requestAnimationFrame(loop);
    },
    { rootMargin: "140px" }
  );
  io.observe(canvas);
  if (!REDUCED_MOTION()) rafId = requestAnimationFrame(loop);

  return {
    renderer: hasWebGL ? "WebGL2" : "Canvas2D",
    setMode(m) {
      targetMode = Math.max(0, Math.min(2, Number(m) || 0));
      if (REDUCED_MOTION()) {
        smoothMode = targetMode;
        renderFrame(performance.now());
      }
    },
    setDark(darkBool) {
      isDark = darkBool ? 1.0 : 0.0;
      if (REDUCED_MOTION()) renderFrame(performance.now());
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (gl && program) gl.deleteProgram(program);
    },
  };
}

/**
 * Depth-projected 3D spatial particle warp field for #vision dark stage.
 * Zero shadowBlur (fast on mobile), DPR capped <= 2.0, cursor bend, scroll stretch.
 */
export function mountWarpField(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const COUNT = window.innerWidth < 768 ? 110 : 210;
  const particles = Array.from({ length: COUNT }, (_, i) => {
    const seed = (i * 9301 + 49297) % 233280;
    const r1 = seed / 233280;
    const r2 = ((seed * 7 + 12345) % 233280) / 233280;
    const r3 = ((seed * 13 + 6789) % 233280) / 233280;
    return {
      x: (r1 - 0.5) * 2.4,
      y: (r2 - 0.5) * 1.9,
      z: r3 * 1.8 + 0.2,
      hue: i % 3 === 0 ? "198,224,255" : i % 3 === 1 ? "214,200,255" : "245,245,242",
    };
  });

  let w = 0;
  let h = 0;
  let dpr = 1;
  let visible = true;
  let rafId = null;
  let mx = 0;
  let my = 0;
  let lastY = window.scrollY;
  let vel = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(rect.width * dpr));
    h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const dy = window.scrollY - lastY;
    lastY = window.scrollY;
    vel += (Math.max(-35, Math.min(35, dy)) - vel) * 0.14;
    const speed = 0.0028 + Math.abs(vel) * 0.0014;

    const cx = w * 0.5 + mx * w * 0.04;
    const cy = h * 0.5 + my * h * 0.04;
    const scale = Math.min(w, h) * 0.72;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!REDUCED_MOTION()) {
        p.z -= speed;
        if (p.z < 0.08) p.z = 2.0;
      }
      const k = 1.0 / p.z;
      const sx = cx + p.x * scale * k;
      const sy = cy + p.y * scale * k;
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;

      const alpha = Math.max(0.08, Math.min(0.88, (1.9 - p.z) * 0.52));
      const size = Math.max(1.0, (2.2 - p.z) * 1.45 * dpr);

      // Subtle warp streak only when scrolling fast
      if (Math.abs(vel) > 2.5 && !REDUCED_MOTION()) {
        const prevK = 1.0 / (p.z + speed * 4.5);
        const px = cx + p.x * scale * prevK;
        const py = cy + p.y * scale * prevK;
        ctx.strokeStyle = `rgba(${p.hue},${(alpha * 0.55).toFixed(2)})`;
        ctx.lineWidth = Math.max(0.8, size * 0.55);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${p.hue},${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function loop() {
    if (!visible || REDUCED_MOTION()) {
      rafId = null;
      return;
    }
    draw();
    rafId = requestAnimationFrame(loop);
  }

  const onMove = (e) => {
    mx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    my = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
  };

  resize();
  draw();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !rafId && !REDUCED_MOTION()) rafId = requestAnimationFrame(loop);
    },
    { rootMargin: "100px" }
  );
  io.observe(canvas);
  if (!REDUCED_MOTION()) rafId = requestAnimationFrame(loop);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    io.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
  };
}

/**
 * Ambient topographic contour lines for Bento India node & Ethos card.
 */
export function mountContourCanvas(canvas, opts = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const lineCount = opts.lines || 13;
  const stroke = opts.stroke || "rgba(255,255,255,0.09)";
  const accentStroke = opts.accentStroke || "rgba(206,226,255,0.2)";
  let rafId = null;
  let visible = true;
  let w = 0;
  let h = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(rect.width * dpr));
    h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function draw(now) {
    const t = now * 0.00038;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < lineCount; i++) {
      const p = i / Math.max(1, lineCount - 1);
      const baseY = h * (0.12 + p * 0.76);
      ctx.beginPath();
      ctx.lineWidth = i === Math.floor(lineCount * 0.5) ? 1.4 : 0.9;
      ctx.strokeStyle = i % 4 === 0 ? accentStroke : stroke;
      for (let s = 0; s <= 56; s++) {
        const u = s / 56;
        const x = u * w;
        const y =
          baseY +
          Math.sin(u * 5.0 + t + i * 0.44) * (h * 0.048) +
          Math.cos(u * 9.0 - t * 0.65 + i * 0.31) * (h * 0.018);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    if (opts.nodes) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      [[0.22, 0.38], [0.36, 0.62], [0.52, 0.44], [0.68, 0.32], [0.82, 0.58]].forEach(([px, py], idx) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + idx * 1.3);
        ctx.beginPath();
        ctx.arc(px * w, py * h, (idx === 2 ? 4.4 : 2.6) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? `rgba(255,255,255,${0.72 + pulse * 0.28})` : `rgba(198,224,255,${0.25 + pulse * 0.4})`;
        ctx.fill();
      });
    }
  }

  function loop(now) {
    if (!visible || REDUCED_MOTION()) {
      rafId = null;
      return;
    }
    draw(now);
    rafId = requestAnimationFrame(loop);
  }

  resize();
  draw(0);
  window.addEventListener("resize", resize, { passive: true });
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !rafId && !REDUCED_MOTION()) rafId = requestAnimationFrame(loop);
    },
    { rootMargin: "80px" }
  );
  io.observe(canvas);
  if (!REDUCED_MOTION()) rafId = requestAnimationFrame(loop);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    io.disconnect();
    window.removeEventListener("resize", resize);
  };
}
