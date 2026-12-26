/**
 * Zero-dependency 3D math primitives for WebGL2.
 * All matrices are column-major Float32Array(16) matching OpenGL / GLSL ES 3.00.
 */

const EPS = 1e-12;

export function clamp(v, a, b) {
  const lo = a < b ? a : b;
  const hi = a < b ? b : a;
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}

export function vec3Normalize(v) {
  const x = v[0];
  const y = v[1];
  const z = v[2];
  const lenSq = x * x + y * y + z * z;
  const out = new Float32Array(3);
  if (lenSq > EPS) {
    const inv = 1 / Math.sqrt(lenSq);
    out[0] = x * inv;
    out[1] = y * inv;
    out[2] = z * inv;
  }
  return out;
}

export function mat4Create() {
  const out = new Float32Array(16);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

export function mat4Identity(out) {
  const m = out || new Float32Array(16);
  m[0] = 1;  m[1] = 0;  m[2] = 0;  m[3] = 0;
  m[4] = 0;  m[5] = 1;  m[6] = 0;  m[7] = 0;
  m[8] = 0;  m[9] = 0;  m[10] = 1; m[11] = 0;
  m[12] = 0; m[13] = 0; m[14] = 0; m[15] = 1;
  return m;
}

export function mat4Multiply(out, a, b) {
  const a00 = a[0],  a01 = a[1],  a02 = a[2],  a03 = a[3];
  const a10 = a[4],  a11 = a[5],  a12 = a[6],  a13 = a[7];
  const a20 = a[8],  a21 = a[9],  a22 = a[10], a23 = a[11];
  const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

  const b00 = b[0],  b01 = b[1],  b02 = b[2],  b03 = b[3];
  const b10 = b[4],  b11 = b[5],  b12 = b[6],  b13 = b[7];
  const b20 = b[8],  b21 = b[9],  b22 = b[10], b23 = b[11];
  const b30 = b[12], b31 = b[13], b32 = b[14], b33 = b[15];

  out[0]  = a00 * b00 + a10 * b01 + a20 * b02 + a30 * b03;
  out[1]  = a01 * b00 + a11 * b01 + a21 * b02 + a31 * b03;
  out[2]  = a02 * b00 + a12 * b01 + a22 * b02 + a32 * b03;
  out[3]  = a03 * b00 + a13 * b01 + a23 * b02 + a33 * b03;

  out[4]  = a00 * b10 + a10 * b11 + a20 * b12 + a30 * b13;
  out[5]  = a01 * b10 + a11 * b11 + a21 * b12 + a31 * b13;
  out[6]  = a02 * b10 + a12 * b11 + a22 * b12 + a32 * b13;
  out[7]  = a03 * b10 + a13 * b11 + a23 * b12 + a33 * b13;

  out[8]  = a00 * b20 + a10 * b21 + a20 * b22 + a30 * b23;
  out[9]  = a01 * b20 + a11 * b21 + a21 * b22 + a31 * b23;
  out[10] = a02 * b20 + a12 * b21 + a22 * b22 + a32 * b23;
  out[11] = a03 * b20 + a13 * b21 + a23 * b22 + a33 * b23;

  out[12] = a00 * b30 + a10 * b31 + a20 * b32 + a30 * b33;
  out[13] = a01 * b30 + a11 * b31 + a21 * b32 + a31 * b33;
  out[14] = a02 * b30 + a12 * b31 + a22 * b32 + a32 * b33;
  out[15] = a03 * b30 + a13 * b31 + a23 * b32 + a33 * b33;

  return out;
}

export function mat4Perspective(out, fovYRad, aspect, near, far) {
  const safeFov = clamp(fovYRad, 0.05, Math.PI - 0.05);
  const f = 1 / Math.tan(safeFov * 0.5);
  const safeAspect = Math.abs(aspect) > EPS ? aspect : 1;
  const nf = far - near;
  const invNf = Math.abs(nf) > EPS ? 1 / nf : 0;

  out[0] = f / safeAspect;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;

  out[4] = 0;
  out[5] = f;
  out[6] = 0;
  out[7] = 0;

  out[8] = 0;
  out[9] = 0;
  out[10] = -(far + near) * invNf;
  out[11] = -1;

  out[12] = 0;
  out[13] = 0;
  out[14] = -2 * far * near * invNf;
  out[15] = 0;

  return out;
}

export function mat4Ortho(out, l, r, b, t, n, f) {
  const rl = r - l;
  const tb = t - b;
  const fn = f - n;
  const invRL = Math.abs(rl) > EPS ? 1 / rl : 0;
  const invTB = Math.abs(tb) > EPS ? 1 / tb : 0;
  const invFN = Math.abs(fn) > EPS ? 1 / fn : 0;

  out[0] = 2 * invRL;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;

  out[4] = 0;
  out[5] = 2 * invTB;
  out[6] = 0;
  out[7] = 0;

  out[8] = 0;
  out[9] = 0;
  out[10] = -2 * invFN;
  out[11] = 0;

  out[12] = -(r + l) * invRL;
  out[13] = -(t + b) * invTB;
  out[14] = -(f + n) * invFN;
  out[15] = 1;

  return out;
}

export function mat4LookAt(out, eye, target, up) {
  const ex = eye[0], ey = eye[1], ez = eye[2];
  let zx = ex - target[0];
  let zy = ey - target[1];
  let zz = ez - target[2];

  let zLen = Math.hypot(zx, zy, zz);
  if (zLen <= EPS) {
    zx = 0; zy = 0; zz = 1;
  } else {
    zx /= zLen; zy /= zLen; zz /= zLen;
  }

  let ux = up ? up[0] : 0;
  let uy = up ? up[1] : 1;
  let uz = up ? up[2] : 0;

  let xx = uy * zz - uz * zy;
  let xy = uz * zx - ux * zz;
  let xz = ux * zy - uy * zx;

  let xLen = Math.hypot(xx, xy, xz);
  if (xLen <= 1e-6) {
    // Fallback axis when view direction is nearly parallel to up
    if (Math.abs(zz) < 0.9) {
      ux = 0; uy = 0; uz = 1;
    } else {
      ux = 1; uy = 0; uz = 0;
    }
    xx = uy * zz - uz * zy;
    xy = uz * zx - ux * zz;
    xz = ux * zy - uy * zx;
    xLen = Math.hypot(xx, xy, xz);
  }
  if (xLen > EPS) {
    xx /= xLen; xy /= xLen; xz /= xLen;
  }

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;

  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;

  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;

  out[12] = -(xx * ex + xy * ey + xz * ez);
  out[13] = -(yx * ex + yy * ey + yz * ez);
  out[14] = -(zx * ex + zy * ey + zz * ez);
  out[15] = 1;

  return out;
}

/**
 * Builds a column-major TRS matrix with rotation order Rz * Ry * Rx.
 */
export function mat4FromTRS(out, pos, rotXYZ, scale) {
  const px = pos ? pos[0] : 0;
  const py = pos ? pos[1] : 0;
  const pz = pos ? pos[2] : 0;

  const rx = rotXYZ ? rotXYZ[0] : 0;
  const ry = rotXYZ ? rotXYZ[1] : 0;
  const rz = rotXYZ ? rotXYZ[2] : 0;

  const sx = scale ? scale[0] : 1;
  const sy = scale ? scale[1] : 1;
  const sz = scale ? scale[2] : 1;

  const cx = Math.cos(rx), sinX = Math.sin(rx);
  const cy = Math.cos(ry), sinY = Math.sin(ry);
  const cz = Math.cos(rz), sinZ = Math.sin(rz);

  out[0] = (cz * cy) * sx;
  out[1] = (sinZ * cy) * sx;
  out[2] = (-sinY) * sx;
  out[3] = 0;

  out[4] = (cz * sinY * sinX - sinZ * cx) * sy;
  out[5] = (sinZ * sinY * sinX + cz * cx) * sy;
  out[6] = (cy * sinX) * sy;
  out[7] = 0;

  out[8] = (cz * sinY * cx + sinZ * sinX) * sz;
  out[9] = (sinZ * sinY * cx - cz * sinX) * sz;
  out[10] = (cy * cx) * sz;
  out[11] = 0;

  out[12] = px;
  out[13] = py;
  out[14] = pz;
  out[15] = 1;

  return out;
}

export function mat4Invert(out, m) {
  const a00 = m[0],  a01 = m[1],  a02 = m[2],  a03 = m[3];
  const a10 = m[4],  a11 = m[5],  a12 = m[6],  a13 = m[7];
  const a20 = m[8],  a21 = m[9],  a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < EPS) {
    return mat4Identity(out);
  }

  const invDet = 1 / det;

  out[0]  = (a11 * b11 - a12 * b10 + a13 * b09) * invDet;
  out[1]  = (a02 * b10 - a01 * b11 - a03 * b09) * invDet;
  out[2]  = (a31 * b05 - a32 * b04 + a33 * b03) * invDet;
  out[3]  = (a22 * b04 - a21 * b05 - a23 * b03) * invDet;

  out[4]  = (a12 * b08 - a10 * b11 - a13 * b07) * invDet;
  out[5]  = (a00 * b11 - a02 * b08 + a03 * b07) * invDet;
  out[6]  = (a32 * b02 - a30 * b05 - a33 * b01) * invDet;
  out[7]  = (a20 * b05 - a22 * b02 + a23 * b01) * invDet;

  out[8]  = (a10 * b10 - a11 * b08 + a13 * b06) * invDet;
  out[9]  = (a01 * b08 - a00 * b10 - a03 * b06) * invDet;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * invDet;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * invDet;

  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * invDet;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * invDet;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * invDet;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * invDet;

  return out;
}

/**
 * Computes column-major 3x3 normal matrix: transpose(inverse(upperLeft3x3(m))).
 */
export function mat4NormalFromMat4(out, m) {
  const dst = out || new Float32Array(9);

  const a00 = m[0], a01 = m[4], a02 = m[8];
  const a10 = m[1], a11 = m[5], a12 = m[9];
  const a20 = m[2], a21 = m[6], a22 = m[10];

  const c00 = a11 * a22 - a12 * a21;
  const c01 = a12 * a20 - a10 * a22;
  const c02 = a10 * a21 - a11 * a20;

  const det = a00 * c00 + a01 * c01 + a02 * c02;
  if (Math.abs(det) < EPS) {
    dst[0] = 1; dst[1] = 0; dst[2] = 0;
    dst[3] = 0; dst[4] = 1; dst[5] = 0;
    dst[6] = 0; dst[7] = 0; dst[8] = 1;
    return dst;
  }

  const invDet = 1 / det;

  dst[0] = c00 * invDet;
  dst[1] = (a02 * a21 - a01 * a22) * invDet;
  dst[2] = (a01 * a12 - a02 * a11) * invDet;

  dst[3] = c01 * invDet;
  dst[4] = (a00 * a22 - a02 * a20) * invDet;
  dst[5] = (a02 * a10 - a00 * a12) * invDet;

  dst[6] = c02 * invDet;
  dst[7] = (a01 * a20 - a00 * a21) * invDet;
  dst[8] = (a00 * a11 - a01 * a10) * invDet;

  return dst;
}
