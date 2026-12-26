/**
 * Zero-dependency procedural indexed mesh builders & instancing transforms.
 * Every mesh uses outward CCW winding for WebGL2 back-face culling.
 */

import { clamp, mat4FromTRS } from "./math3d.js";

const TAU = Math.PI * 2;
const EPS = 1e-8;

function makeIndexArray(indices, vertexCount) {
  return vertexCount > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
}

function finalizeMesh(posArr, normArr, uvArr, idxArr) {
  const positions = new Float32Array(posArr);
  const normals = new Float32Array(normArr);
  const uvs = new Float32Array(uvArr);
  const vertexCount = positions.length / 3;
  const indices = makeIndexArray(idxArr, vertexCount);
  return {
    positions,
    normals,
    uvs,
    indices,
    vertexCount,
    indexCount: indices.length,
  };
}

function signedPow(v, e) {
  return v < 0 ? -Math.pow(-v, e) : Math.pow(v, e);
}

/**
 * Mulberry32 deterministic PRNG returning values in [0, 1).
 */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Evaluates a harmonic (p, q) torus knot positioned in the XY plane so it
 * faces a +Z viewer as a dramatic woven rosette with smooth periodic normals.
 */
function evalKnotPoint(out, t, p, q, R) {
  const major = 0.62 * R;
  const minor = 0.26 * R;
  const zAmp = 0.36 * R;
  const qt = q * t;
  const pt = p * t;
  const radial = major + minor * Math.cos(qt);
  out[0] = radial * Math.cos(pt);
  out[1] = radial * Math.sin(pt);
  out[2] = zAmp * Math.sin(qt);
}

function evalKnotSurface(out, u, v, p, q, R, r) {
  const t = u * TAU;
  const phi = v * TAU;
  const dt = 0.0008;

  const c = [0, 0, 0];
  const cp = [0, 0, 0];
  const cm = [0, 0, 0];
  evalKnotPoint(c, t, p, q, R);
  evalKnotPoint(cp, t + dt, p, q, R);
  evalKnotPoint(cm, t - dt, p, q, R);

  // Tangent T
  let tx = cp[0] - cm[0];
  let ty = cp[1] - cm[1];
  let tz = cp[2] - cm[2];
  let tLen = Math.hypot(tx, ty, tz) || 1;
  tx /= tLen; ty /= tLen; tz /= tLen;

  // Strictly 2pi-periodic reference vector pointing away from the major circle center
  const major = 0.62 * R;
  const pt = p * t;
  let rx = c[0] - major * Math.cos(pt);
  let ry = c[1] - major * Math.sin(pt);
  let rz = c[2];

  // Gram-Schmidt orthogonalize reference against T to get twist-free N
  const rDotT = rx * tx + ry * ty + rz * tz;
  let nx = rx - rDotT * tx;
  let ny = ry - rDotT * ty;
  let nz = rz - rDotT * tz;
  let nLen = Math.hypot(nx, ny, nz);
  if (nLen < EPS) {
    // Fallback should never trigger on valid (p, q) torus knots
    const ax = Math.abs(tz) < 0.9 ? 0 : 1;
    const az = Math.abs(tz) < 0.9 ? 1 : 0;
    nx = ty * az;
    ny = tz * ax - tx * az;
    nz = -ty * ax;
    nLen = Math.hypot(nx, ny, nz) || 1;
  }
  nx /= nLen; ny /= nLen; nz /= nLen;

  // Bitangent B = T x N
  const bx = ty * nz - tz * ny;
  const by = tz * nx - tx * nz;
  const bz = tx * ny - ty * nx;

  // Subtle organic sculptural thickness modulation while keeping tube lush and clean
  const localR = r * (0.72 + 0.08 * Math.cos(q * t));
  const cv = Math.cos(phi);
  const sv = Math.sin(phi);

  out[0] = c[0] + localR * (cv * nx + sv * bx);
  out[1] = c[1] + localR * (cv * ny + sv * by);
  out[2] = c[2] + localR * (cv * nz + sv * bz);
}

/**
 * Silky closed harmonic torus-knot sculpture with smooth analytical-grade normals
 * and seamless wrapped UVs.
 */
export function createTorusKnot(p = 3, q = 5, tubular = 160, radial = 28, R = 1.05, r = 0.28) {
  const segU = Math.max(24, Math.floor(tubular));
  const segV = Math.max(8, Math.floor(radial));
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const du = 0.0005;
  const dv = 0.0005;
  const p0 = [0, 0, 0];
  const pu = [0, 0, 0];
  const pm = [0, 0, 0];
  const pv = [0, 0, 0];
  const pq = [0, 0, 0];

  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      evalKnotSurface(p0, u, v, p, q, R, r);
      evalKnotSurface(pu, u + du, v, p, q, R, r);
      evalKnotSurface(pm, u - du, v, p, q, R, r);
      evalKnotSurface(pv, u, v + dv, p, q, R, r);
      evalKnotSurface(pq, u, v - dv, p, q, R, r);

      const ux = pu[0] - pm[0], uy = pu[1] - pm[1], uz = pu[2] - pm[2];
      const vx = pv[0] - pq[0], vy = pv[1] - pq[1], vz = pv[2] - pq[2];

      // With N = radialOut, B = T x N, phi = 0 at N increasing toward B:
      // dP/du ~ T, dP/dv ~ B -> dP/dv x dP/du ~ B x T = -N (inward)
      // dP/du x dP/dv ~ T x B = -N (wait: T x (T x N) = -N! So flip sign: dP/dv x dP/du = +N outward!)
      let nx = vy * uz - vz * uy;
      let ny = vz * ux - vx * uz;
      let nz = vx * uy - vy * ux;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      positions.push(p0[0], p0[1], p0[2]);
      normals.push(nx, ny, nz);
      uvs.push(u * 4, v);
    }
  }

  const stride = segV + 1;
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = i * stride + (j + 1);
      const d = (i + 1) * stride + (j + 1);

      // Outward normal is (c - a) x (b - a) ~ dP/dv x dP/du = +N
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  return finalizeMesh(positions, normals, uvs, indices);
}

/**
 * Faceted beveled crystalline prism spire with sharp per-face normals
 * for crisp sparkling PBR specular hits.
 */
export function createCrystalMonolith(sides = 6, height = 1.8, radius = 0.34, bevel = 0.28) {
  const nSides = Math.max(3, Math.floor(sides));
  const halfH = height * 0.5;
  const safeBevel = clamp(bevel, 0.06, 0.42);
  const bevelH = height * safeBevel;

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const pushTri = (a, b, c, uva, uvb, uvc) => {
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;

    const base = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    uvs.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
    indices.push(base, base + 1, base + 2);
  };

  const pushQuad = (a, b, c, d, uva, uvb, uvc, uvd) => {
    // Expects a (bottom-left), b (bottom-right), c (top-right), d (top-left) CCW outward
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const adx = d[0] - a[0], ady = d[1] - a[1], adz = d[2] - a[2];
    let nx = aby * adz - abz * ady;
    let ny = abz * adx - abx * adz;
    let nz = abx * ady - aby * adx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;

    const base = positions.length / 3;
    positions.push(
      a[0], a[1], a[2],
      b[0], b[1], b[2],
      c[0], c[1], c[2],
      d[0], d[1], d[2],
    );
    normals.push(
      nx, ny, nz,
      nx, ny, nz,
      nx, ny, nz,
      nx, ny, nz,
    );
    uvs.push(
      uva[0], uva[1],
      uvb[0], uvb[1],
      uvc[0], uvc[1],
      uvd[0], uvd[1],
    );
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const bottomApex = [0, -halfH, 0];
  const topApex = [0, halfH, 0];

  const rings = [
    { y: -halfH + bevelH * 0.78, rad: radius * 0.72, v: 0.20 },
    { y: -halfH + bevelH * 1.18, rad: radius * 0.90, v: 0.30 },
    { y:  halfH - bevelH * 1.05, rad: radius * 1.00, v: 0.72 },
    { y:  halfH - bevelH * 0.62, rad: radius * 0.74, v: 0.84 },
  ];

  const ringPts = rings.map((ring) => {
    const pts = [];
    for (let i = 0; i < nSides; i++) {
      const ang = (i / nSides) * TAU;
      pts.push([Math.cos(ang) * ring.rad, ring.y, Math.sin(ang) * ring.rad]);
    }
    return pts;
  });

  // Note: with x = cos(ang), z = sin(ang), increasing angle moves clockwise when viewed from +Y
  // (from +X toward +Z). So outward CCW order on the side face from lower-i to higher-i is:
  // bottom-left = i+1, bottom-right = i, top-right = i, top-left = i+1.
  for (let i = 0; i < nSides; i++) {
    const next = (i + 1) % nSides;
    const u0 = i / nSides;
    const u1 = (i + 1) / nSides;
    const uMid = (u0 + u1) * 0.5;

    // Bottom keel pyramid facets (normal points downward & outward)
    pushTri(
      bottomApex,
      ringPts[0][i],
      ringPts[0][next],
      [uMid, 0],
      [u0, rings[0].v],
      [u1, rings[0].v],
    );

    // Side beveled bands (lower chamfer, tall prism shaft, upper chamfer)
    for (let r = 0; r < rings.length - 1; r++) {
      pushQuad(
        ringPts[r][next],
        ringPts[r][i],
        ringPts[r + 1][i],
        ringPts[r + 1][next],
        [u1, rings[r].v],
        [u0, rings[r].v],
        [u0, rings[r + 1].v],
        [u1, rings[r + 1].v],
      );
    }

    // Top crown spire facets (normal points upward & outward)
    const last = rings.length - 1;
    pushTri(
      ringPts[last][next],
      ringPts[last][i],
      topApex,
      [u1, rings[last].v],
      [u0, rings[last].v],
      [uMid, 1],
    );
  }

  return finalizeMesh(positions, normals, uvs, indices);
}

/**
 * Evaluates a precision chamfered gimbal ring lying in the XY plane.
 */
function evalGyroSurface(out, u, v, R, tube) {
  const theta = u * TAU;
  const phi = v * TAU;

  // Superellipse cross-section creates crisp machined chamfers with smooth bevels
  const chamferExp = 0.62;
  const radialHalf = tube * 0.86;
  const axialHalf = tube * 1.32;
  const localR = signedPow(Math.cos(phi), chamferExp) * radialHalf;
  const localZ = signedPow(Math.sin(phi), chamferExp) * axialHalf;

  const ringR = R + localR;
  out[0] = ringR * Math.cos(theta);
  out[1] = ringR * Math.sin(theta);
  out[2] = localZ;
}

/**
 * Precision chamfered gimbal ring mesh lying in the XY plane.
 */
export function createGyroRing(R = 1.35, tube = 0.055, tubular = 128, radial = 20) {
  const segU = Math.max(24, Math.floor(tubular));
  const segV = Math.max(8, Math.floor(radial));
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const du = 0.0005;
  const dv = 0.0005;
  const p0 = [0, 0, 0];
  const pu = [0, 0, 0];
  const pm = [0, 0, 0];
  const pv = [0, 0, 0];
  const pq = [0, 0, 0];

  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      evalGyroSurface(p0, u, v, R, tube);
      evalGyroSurface(pu, u + du, v, R, tube);
      evalGyroSurface(pm, u - du, v, R, tube);
      evalGyroSurface(pv, u, v + dv, R, tube);
      evalGyroSurface(pq, u, v - dv, R, tube);

      const ux = pu[0] - pm[0], uy = pu[1] - pm[1], uz = pu[2] - pm[2];
      const vx = pv[0] - pq[0], vy = pv[1] - pq[1], vz = pv[2] - pq[2];

      // At u=0, v=0: dP/du = (0, +1, 0), dP/dv = (0, 0, +1) -> dP/du x dP/dv = (+1, 0, 0) outward!
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      positions.push(p0[0], p0[1], p0[2]);
      normals.push(nx, ny, nz);
      uvs.push(u * 6, v);
    }
  }

  const stride = segV + 1;
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = i * stride + (j + 1);
      const d = (i + 1) * stride + (j + 1);

      // (b - a) x (c - a) ~ dP/du x dP/dv = outward normal
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  return finalizeMesh(positions, normals, uvs, indices);
}

/**
 * Subdivided XZ water plane centered at y = 0 with clean 0..1 UVs and +Y normals.
 */
export function createWaterPlane(size = 48, segs = 96) {
  const n = Math.max(1, Math.floor(segs));
  const half = size * 0.5;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= n; iz++) {
    const v = iz / n;
    const z = -half + v * size;
    for (let ix = 0; ix <= n; ix++) {
      const u = ix / n;
      const x = -half + u * size;
      positions.push(x, 0, z);
      normals.push(0, 1, 0);
      uvs.push(u, v);
    }
  }

  const stride = n + 1;
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      // (c - a) x (b - a) = +Z x +X = +Y
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  return finalizeMesh(positions, normals, uvs, indices);
}

/**
 * Smooth UV sphere centered at the origin.
 */
export function createSphere(radius = 0.42, latSegs = 28, lonSegs = 40) {
  const latN = Math.max(6, Math.floor(latSegs));
  const lonN = Math.max(8, Math.floor(lonSegs));
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= latN; i++) {
    const v = i / latN;
    const theta = v * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    for (let j = 0; j <= lonN; j++) {
      const u = j / lonN;
      const phi = u * TAU;
      const nx = sinT * Math.cos(phi);
      const ny = cosT;
      const nz = sinT * Math.sin(phi);

      positions.push(nx * radius, ny * radius, nz * radius);
      normals.push(nx, ny, nz);
      uvs.push(u, 1 - v);
    }
  }

  const stride = lonN + 1;
  for (let i = 0; i < latN; i++) {
    for (let j = 0; j < lonN; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      // Skip zero-area cap triangles cleanly while keeping full outward CCW shell
      if (i !== 0) {
        indices.push(a, b, c);
      }
      if (i !== latN - 1) {
        indices.push(b, d, c);
      }
    }
  }

  return finalizeMesh(positions, normals, uvs, indices);
}

/**
 * Generates deterministic layered orbital ring transforms for floating crystal monoliths.
 * Keeps a clear sightline wedge around +Z so crystals never block the center camera.
 *
 * Returns:
 * - matrices: Float32Array(count * 16) column-major model matrices
 * - meta: Float32Array(count * 4) packing (phase, orbitRadius, heightOffset, scale)
 */
export function createInstanceTransforms(count = 128, seed = 42) {
  const n = Math.max(0, Math.floor(count));
  const matrices = new Float32Array(n * 16);
  const meta = new Float32Array(n * 4);
  const rng = createRng(seed);

  const layers = [
    { share: 0.22, rMin: 4.2,  rMax: 6.2,  hMin: 0.90, hMax: 2.35, sMin: 0.34, sMax: 0.62, tilt: 0.22, guardHalfAngle: 0.56 },
    { share: 0.32, rMin: 6.6,  rMax: 10.2, hMin: 0.85, hMax: 3.15, sMin: 0.52, sMax: 0.92, tilt: 0.28, guardHalfAngle: 0.48 },
    { share: 0.28, rMin: 10.6, rMax: 14.5, hMin: 1.05, hMax: 4.15, sMin: 0.78, sMax: 1.28, tilt: 0.24, guardHalfAngle: 0.40 },
    { share: 0.18, rMin: 14.8, rMax: 17.5, hMin: 1.55, hMax: 5.20, sMin: 0.95, sMax: 1.62, tilt: 0.18, guardHalfAngle: 0.30 },
  ];

  // Assign exact counts summing to n
  const layerCounts = layers.map((l) => Math.floor(l.share * n));
  let assigned = layerCounts.reduce((acc, c) => acc + c, 0);
  let li = 0;
  while (assigned < n) {
    layerCounts[li % layers.length] += 1;
    assigned += 1;
    li += 1;
  }

  const tmpPos = [0, 0, 0];
  const tmpRot = [0, 0, 0];
  const tmpScale = [1, 1, 1];
  const tmpMat = new Float32Array(16);

  let idx = 0;
  for (let ring = 0; ring < layers.length; ring++) {
    const cfg = layers[ring];
    const rc = layerCounts[ring];
    if (rc <= 0) continue;

    // Distribute evenly outside the front camera corridor centered at angle = 0 (+Z)
    const arcSpan = TAU - cfg.guardHalfAngle * 2;

    for (let k = 0; k < rc; k++) {
      const frac = (k + 0.15 + rng() * 0.70) / rc;
      const angle = cfg.guardHalfAngle + frac * arcSpan;

      const orbitRadius = clamp(
        cfg.rMin + rng() * (cfg.rMax - cfg.rMin),
        4.2,
        17.5,
      );

      // Gentle sinusoidal height cadence around the archipelago
      const waveHeight = Math.sin(angle * (ring + 2) + ring * 1.1) * 0.45;
      const scale = cfg.sMin + rng() * (cfg.sMax - cfg.sMin);
      const yStretch = 0.88 + rng() * 0.48;
      const xzTaper = 0.72 + rng() * 0.36;
      const minClearance = 0.9 * scale * yStretch + 0.22;
      const rawHeight = cfg.hMin + rng() * (cfg.hMax - cfg.hMin) + waveHeight;
      const heightOffset = Math.max(rawHeight, minClearance);

      const x = Math.sin(angle) * orbitRadius;
      const z = Math.cos(angle) * orbitRadius;
      const phase = rng() * TAU;

      // Slight radial lean creates dramatic cathedral framing pointing subtly toward/away from center
      tmpPos[0] = x;
      tmpPos[1] = heightOffset;
      tmpPos[2] = z;

      tmpRot[0] = (rng() - 0.5) * cfg.tilt * 2;
      tmpRot[1] = -angle + (rng() - 0.5) * 0.65;
      tmpRot[2] = (rng() - 0.5) * cfg.tilt * 2;

      tmpScale[0] = scale * xzTaper;
      tmpScale[1] = scale * yStretch;
      tmpScale[2] = scale * xzTaper;

      mat4FromTRS(tmpMat, tmpPos, tmpRot, tmpScale);
      matrices.set(tmpMat, idx * 16);

      const mOff = idx * 4;
      meta[mOff] = phase;
      meta[mOff + 1] = orbitRadius;
      meta[mOff + 2] = heightOffset;
      meta[mOff + 3] = scale;

      idx += 1;
    }
  }

  return { matrices, meta };
}
