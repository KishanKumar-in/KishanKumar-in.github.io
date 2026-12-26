/**
 * Zero-dependency WebGL2 iridescent optical prism orb shader +
 * dark-band ambient topographic contour / optical constellation canvases.
 * Respects prefers-reduced-motion, caps DPR <= 2.0, pauses offscreen,
 * recovers cleanly from context loss, and degrades to Canvas2D/CSS.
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
out vec2 vUv;
void main() {
  vUv = POS[gl_VertexID] * 0.5 + 0.5;
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uDark;

// Smooth 3D value noise for organic liquid-glass refraction
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

vec3 spectral(float t) {
  // Luminous optical prism dispersion: pearl -> ice cyan -> iris violet -> blush quartz
  vec3 a = vec3(0.72, 0.76, 0.88);
  vec3 b = vec3(0.28, 0.24, 0.22);
  vec3 c = vec3(1.0, 1.0, 1.0);
  vec3 d = vec3(0.48, 0.64, 0.92);
  return a + b * cos(6.28318 * (c * t + d));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float r = length(uv);
  float radius = 0.44 + 0.025 * sin(uScroll * 3.14159);

  if (r > radius + 0.09) {
    fragColor = vec4(0.0);
    return;
  }

  // Smooth anti-aliased sphere mask
  float mask = smoothstep(radius + 0.008, radius - 0.006, r);
  float z = sqrt(max(radius * radius - r * r, 0.0));
  vec3 n = normalize(vec3(uv, z));

  // Tilt light and normal by spring-damped pointer
  vec3 flowCoord = n * 2.15 + vec3(uTime * 0.14, -uTime * 0.10, uScroll * 1.4) + vec3(uMouse * 0.65, 0.0);
  float n1 = fbm(flowCoord);
  float n2 = fbm(flowCoord + vec3(n1 * 1.2, -n1 * 0.9, uTime * 0.08));

  // Subtle normal perturbation for molten glass surface
  vec3 grad = normalize(vec3(
    fbm(flowCoord + vec3(0.05, 0.0, 0.0)) - n1,
    fbm(flowCoord + vec3(0.0, 0.05, 0.0)) - n1,
    0.0
  ));
  vec3 N = normalize(n + grad * 0.42);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(-0.65 + uMouse.x * 0.5, 0.72 + uMouse.y * 0.45, 0.75));
  vec3 L2 = normalize(vec3(0.8, -0.5, 0.45));

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
  float diff1 = max(dot(N, L1), 0.0);
  float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 42.0);
  float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 18.0);

  // Chromatic dispersion channels along surface contour
  float shift = n2 * 0.9 + fresnel * 0.55 + uScroll * 0.35;
  vec3 irid = vec3(
    spectral(shift + 0.06).r,
    spectral(shift).g,
    spectral(shift - 0.07).b
  );

  // Crisp optical glass core with luminous pearl/cyan/violet/rose rim dispersion
  vec3 baseLight = mix(vec3(0.24, 0.28, 0.36), irid, 0.68 + fresnel * 0.32);
  vec3 col = baseLight * (0.58 + 0.56 * diff1);
  col += irid * fresnel * (0.95 + 0.2 * uDark);
  col += vec3(0.99, 0.995, 1.0) * spec1 * 1.25;
  col += vec3(0.84, 0.91, 1.0) * spec2 * 0.52;

  // Soft outer atmospheric halo for dark surfaces, crisp subtle shadow rim for light
  float halo = smoothstep(radius + 0.085, radius - 0.01, r) * (1.0 - mask) * (uDark > 0.5 ? 0.36 : 0.14);
  vec3 finalCol = mix(irid * halo, col, mask);
  float alpha = clamp(mask + halo, 0.0, 1.0);
  fragColor = vec4(finalCol, alpha);
}`;

function compileShader(gl, type, src) {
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
  if (!canvas) return () => {};
  const isDark = opts.dark ? 1.0 : 0.0;
  let rafId = null;
  let visible = true;
  let contextLost = false;
  let gl = null;
  let program = null;
  let uniforms = {};
  let fallbackCtx = null;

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
    const r = Math.min(w, h) * 0.43;
    fallbackCtx.clearRect(0, 0, w, h);

    const mx = smoothMouse.x * r * 0.25;
    const my = -smoothMouse.y * r * 0.25;
    const g = fallbackCtx.createRadialGradient(
      cx - r * 0.3 + mx,
      cy - r * 0.35 + my,
      r * 0.05,
      cx,
      cy,
      r
    );
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.28, "#cfe5ff");
    g.addColorStop(0.55, "#cbb8ff");
    g.addColorStop(0.76, "#ffcde1");
    g.addColorStop(0.92, isDark ? "#202430" : "#111319");
    g.addColorStop(1, "rgba(10,12,18,0)");

    fallbackCtx.save();
    fallbackCtx.beginPath();
    fallbackCtx.arc(cx, cy, r, 0, Math.PI * 2);
    fallbackCtx.clip();
    fallbackCtx.fillStyle = g;
    fallbackCtx.fillRect(0, 0, w, h);

    // Subtle specular sheen drift
    const angle = t * 0.35 + scrollProgress * 1.4;
    const sg = fallbackCtx.createLinearGradient(
      cx + Math.cos(angle) * r,
      cy + Math.sin(angle) * r,
      cx - Math.cos(angle) * r,
      cy - Math.sin(angle) * r
    );
    sg.addColorStop(0, "rgba(255,255,255,0.55)");
    sg.addColorStop(0.45, "rgba(255,255,255,0)");
    sg.addColorStop(1, "rgba(8,10,16,0.45)");
    fallbackCtx.fillStyle = sg;
    fallbackCtx.fillRect(0, 0, w, h);
    fallbackCtx.restore();
  }

  function initWebGL() {
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        powerPreference: "low-power",
      });
    } catch {
      gl = null;
    }
    if (!gl) return false;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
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
      dark: gl.getUniformLocation(program, "uDark"),
    };
    return true;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (gl && !contextLost) gl.viewport(0, 0, w, h);
  }

  function renderFrame(now) {
    const t = (now - start) * 0.001;
    // Spring-damped interpolation for natural inertia
    smoothMouse.x += (targetMouse.x - smoothMouse.x) * 0.06;
    smoothMouse.y += (targetMouse.y - smoothMouse.y) * 0.06;

    if (gl && program && !contextLost) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, t);
      gl.uniform2f(uniforms.mouse, smoothMouse.x, smoothMouse.y);
      gl.uniform1f(uniforms.scroll, scrollProgress);
      gl.uniform1f(uniforms.dark, isDark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      drawFallback(t);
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
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    targetMouse.x = Math.max(-1, Math.min(1, nx));
    targetMouse.y = Math.max(-1, Math.min(1, ny));
  };

  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / max));
  };

  const onLost = (e) => {
    e.preventDefault();
    contextLost = true;
    drawFallback(0.5);
  };
  const onRestored = () => {
    contextLost = false;
    if (initWebGL()) {
      resize();
      renderFrame(performance.now());
    }
  };

  initWebGL();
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
    { rootMargin: "120px" }
  );
  io.observe(canvas);

  if (!REDUCED_MOTION()) {
    rafId = requestAnimationFrame(loop);
  }

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    io.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("scroll", onScroll);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    if (gl && program) gl.deleteProgram(program);
  };
}

/**
 * Ambient topographic contour field for obsidian sections (Vision + Bento India node).
 * Pure Canvas2D — lightweight, crisp, pauses offscreen & stops under reduced motion.
 */
export function mountContourCanvas(canvas, opts = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const lineCount = opts.lines || 14;
  const stroke = opts.stroke || "rgba(255,255,255,0.09)";
  const accentStroke = opts.accentStroke || "rgba(206,226,255,0.18)";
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
    const t = now * 0.00035;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < lineCount; i++) {
      const p = i / Math.max(1, lineCount - 1);
      const baseY = h * (0.12 + p * 0.76);
      ctx.beginPath();
      ctx.lineWidth = i === Math.floor(lineCount * 0.5) ? 1.4 : 0.9;
      ctx.strokeStyle = i % 5 === 0 ? accentStroke : stroke;

      const steps = 64;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = u * w;
        const wave =
          Math.sin(u * 5.2 + t + i * 0.45) * (h * 0.045) +
          Math.cos(u * 9.5 - t * 0.7 + i * 0.3) * (h * 0.018);
        const y = baseY + wave;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Subtle registration dots evoking Indian node grid
    if (opts.nodes) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pts = [
        [0.24, 0.36],
        [0.37, 0.62],
        [0.52, 0.44],
        [0.64, 0.32],
        [0.72, 0.58],
        [0.84, 0.41],
      ];
      pts.forEach(([px, py], idx) => {
        const pulse = 0.55 + 0.45 * Math.sin(t * 4.5 + idx * 1.1);
        ctx.beginPath();
        ctx.arc(px * w, py * h, (idx === 2 ? 4.2 : 2.6) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? `rgba(255,255,255,${0.75 + pulse * 0.25})` : `rgba(255,255,255,${0.25 + pulse * 0.35})`;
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
