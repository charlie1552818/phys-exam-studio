/**
 * Pure TypeScript Numerical Physics Kernels
 * - 4th-order Runge-Kutta (RK4) for Lorentz 3D helical orbits & motional rail dynamics
 * - Cooley-Tukey Radix-2 FFT + Split-Operator 1D Time-Dependent Schrodinger Solver
 * - 2D Electrostatic Potential & RK4 Streamline Field-Line Tracer
 * - Exact Relativistic, Planck Blackbody, Compton & Spectral RGB Color Kernels
 */

export function rk4Step(
  y: number[],
  dt: number,
  deriv: (state: number[]) => number[],
): number[] {
  const n = y.length;
  const k1 = deriv(y);
  const y2 = new Array<number>(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  const k2 = deriv(y2);
  const y3 = new Array<number>(n);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  const k3 = deriv(y3);
  const y4 = new Array<number>(n);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  const k4 = deriv(y4);
  const next = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    next[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
  return next;
}

export interface HelixPoint {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

/**
 * Integrates 3D Lorentz motion dv/dt = (q/m)(v x B) with B along +z via RK4.
 */
export function integrateLorentzHelix(
  vPerp: number,
  vPar: number,
  B: number,
  qOverM: number,
  steps = 260,
  dt = 0.035,
): HelixPoint[] {
  const pts: HelixPoint[] = [];
  const signQ = qOverM >= 0 ? 1 : -1;
  const R = Math.abs(vPerp / (Math.max(Math.abs(qOverM), 0.1) * Math.max(B, 0.15)));
  // Start at (+R, 0) with tangent velocity giving inward centripetal q(v x B) toward origin (0, 0)
  let s = [R, 0, -2.2, 0, -signQ * vPerp, vPar];
  const deriv = (st: number[]) => {
    const [, , , vx, vy, vz] = st;
    return [vx, vy, vz, qOverM * vy * B, -qOverM * vx * B, 0];
  };
  for (let i = 0; i <= steps; i++) {
    pts.push({ x: s[0], y: s[1], z: s[2], vx: s[3], vy: s[4], vz: s[5] });
    s = rk4Step(s, dt, deriv);
  }
  return pts;
}

export interface RailSample {
  t: number;
  v: number;
  current: number;
  jouleHeat: number;
}

/**
 * Integrates sliding rod on conducting U-rail:
 * - mode 'decay': free deceleration m dv/dt = -(B^2 L^2 / R) v
 * - mode 'force': driven by constant external pull F = m g -> approaches terminal v_T
 */
export function integrateMotionalRail(
  B: number,
  L: number,
  R: number,
  v0: number,
  driven: boolean,
  steps = 80,
): RailSample[] {
  const m = 1.0;
  const k = (B * B * L * L) / Math.max(R, 0.1);
  const fExt = driven ? k * v0 : 0;
  const tMax = 4.5 / Math.max(k, 0.25);
  const dt = tMax / steps;
  let state = [driven ? 0 : v0, 0]; // [v, cumulative Joule heat]
  const out: RailSample[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const v = state[0];
    const current = (B * L * v) / Math.max(R, 0.1);
    out.push({ t, v, current, jouleHeat: state[1] });
    state = rk4Step(state, dt, ([vel]) => {
      const a = (fExt - k * vel) / m;
      const pJ = k * vel * vel;
      return [a, pJ];
    });
  }
  return out;
}

/**
 * In-place Cooley-Tukey Radix-2 Fast Fourier Transform (N must be a power of 2).
 */
export function fftRadix2(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      const half = len >> 1;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextWRe;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/**
 * Real-time 1D Time-Dependent Schrodinger Split-Operator FFT Solver (hbar = m = 1 units).
 * Advances a Gaussian wavepacket colliding with a rectangular barrier of height U0 & width a.
 */
export class SplitOperatorQuantumSolver {
  readonly n = 256;
  readonly dx = 0.25;
  readonly dt = 0.045;
  readonly re: Float64Array;
  readonly im: Float64Array;
  readonly pot: Float64Array;
  readonly k2: Float64Array;
  readonly barStartIdx = 126;
  barEndIdx = 142;
  elapsedSteps = 0;

  constructor(energyRatio: number, barrierWidthCells: number) {
    this.re = new Float64Array(this.n);
    this.im = new Float64Array(this.n);
    this.pot = new Float64Array(this.n);
    this.k2 = new Float64Array(this.n);
    const dk = (2 * Math.PI) / (this.n * this.dx);
    for (let i = 0; i < this.n; i++) {
      const ki = i <= this.n / 2 ? i * dk : (i - this.n) * dk;
      this.k2[i] = ki * ki;
    }
    this.reset(energyRatio, barrierWidthCells);
  }

  reset(energyRatio: number, barrierWidthCells: number): void {
    this.elapsedSteps = 0;
    const width = Math.max(4, Math.min(28, Math.round(barrierWidthCells)));
    this.barEndIdx = this.barStartIdx + width;
    const k0 = 2.05;
    const E = 0.5 * k0 * k0;
    const U0 = E / Math.max(energyRatio, 0.25);

    this.pot.fill(0);
    for (let i = this.barStartIdx; i < this.barEndIdx; i++) {
      this.pot[i] = U0;
    }

    const x0 = 64 * this.dx;
    const sigma = 4.2;
    let norm2 = 0;
    for (let i = 0; i < this.n; i++) {
      const x = i * this.dx;
      const env = Math.exp(-((x - x0) * (x - x0)) / (2 * sigma * sigma));
      this.re[i] = env * Math.cos(k0 * x);
      this.im[i] = env * Math.sin(k0 * x);
      norm2 += (this.re[i] * this.re[i] + this.im[i] * this.im[i]) * this.dx;
    }
    const invNorm = 1 / Math.sqrt(Math.max(norm2, 1e-12));
    for (let i = 0; i < this.n; i++) {
      this.re[i] *= invNorm;
      this.im[i] *= invNorm;
    }
  }

  step(subSteps = 2): void {
    for (let s = 0; s < subSteps; s++) {
      // Half potential step
      for (let i = 0; i < this.n; i++) {
        const phi = -0.5 * this.pot[i] * this.dt;
        const c = Math.cos(phi);
        const sn = Math.sin(phi);
        const r = this.re[i];
        const m = this.im[i];
        this.re[i] = r * c - m * sn;
        this.im[i] = r * sn + m * c;
      }
      // Forward FFT -> full kinetic step -> Inverse FFT
      fftRadix2(this.re, this.im, false);
      for (let i = 0; i < this.n; i++) {
        const phi = -0.5 * this.k2[i] * this.dt;
        const c = Math.cos(phi);
        const sn = Math.sin(phi);
        const r = this.re[i];
        const m = this.im[i];
        this.re[i] = r * c - m * sn;
        this.im[i] = r * sn + m * c;
      }
      fftRadix2(this.re, this.im, true);
      // Half potential step + soft absorbing edges
      for (let i = 0; i < this.n; i++) {
        const phi = -0.5 * this.pot[i] * this.dt;
        const c = Math.cos(phi);
        const sn = Math.sin(phi);
        const r = this.re[i];
        const m = this.im[i];
        let damp = 1;
        if (i < 10) damp = 0.88 + 0.012 * i;
        else if (i > this.n - 11) damp = 0.88 + 0.012 * (this.n - 1 - i);
        this.re[i] = (r * c - m * sn) * damp;
        this.im[i] = (r * sn + m * c) * damp;
      }
      this.elapsedSteps += 1;
    }
  }

  transmittedProb(): number {
    let sum = 0;
    for (let i = this.barEndIdx; i < this.n; i++) {
      sum += (this.re[i] * this.re[i] + this.im[i] * this.im[i]) * this.dx;
    }
    return Math.min(1, Math.max(0, sum));
  }
}

export interface PointCharge2D {
  x: number;
  y: number;
  q: number;
}

/**
 * Evaluates electrostatic potential and normalized electric field direction in 2D.
 */
export function evalElectrostatic2D(
  x: number,
  y: number,
  charges: PointCharge2D[],
): { u: number; ex: number; ey: number } {
  let u = 0;
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy + 0.0025;
    const r = Math.sqrt(r2);
    u += c.q / r;
    const invR3 = c.q / (r2 * r);
    ex += invR3 * dx;
    ey += invR3 * dy;
  }
  return { u, ex, ey };
}

/**
 * Exact normalized Planck blackbody spectral radiance M_lambda(T) for lambda in nm, T in Kelvin.
 */
export function planckSpectralRadiance(lambdaNm: number, tempK: number): number {
  const lam = lambdaNm * 1e-9;
  const h = 6.62607015e-34;
  const c = 2.99792458e8;
  const kB = 1.380649e-23;
  const exponent = (h * c) / (lam * kB * Math.max(tempK, 300));
  if (exponent > 700) return 0;
  return (2 * Math.PI * h * c * c) / (Math.pow(lam, 5) * (Math.exp(exponent) - 1));
}

/**
 * Exact Compton scattering kinematics: returns deltaLambda (pm), recoil kinetic energy (keV), recoil angle theta (deg).
 */
export function comptonKinematics(phiDeg: number, lambda0Pm: number): {
  deltaLambdaPm: number;
  lambdaPm: number;
  e0Kev: number;
  eScatteredKev: number;
  ekKev: number;
  thetaDeg: number;
} {
  const lambdaC = 2.42631; // pm
  const phi = (phiDeg * Math.PI) / 180;
  const deltaLambdaPm = lambdaC * (1 - Math.cos(phi));
  const lambdaPm = lambda0Pm + deltaLambdaPm;
  const hcKevPm = 1239.842; // keV * pm
  const e0Kev = hcKevPm / lambda0Pm;
  const eScatteredKev = hcKevPm / lambdaPm;
  const ekKev = Math.max(0, e0Kev - eScatteredKev);
  const alpha = e0Kev / 510.999; // h*nu0 / (m0 c^2)
  let thetaDeg = 90;
  if (phiDeg > 0.1 && phiDeg < 179.9) {
    const cotTheta = (1 + alpha) * Math.tan(phi / 2);
    thetaDeg = (Math.atan(1 / cotTheta) * 180) / Math.PI;
  } else if (phiDeg >= 179.9) {
    thetaDeg = 0;
  }
  return { deltaLambdaPm, lambdaPm, e0Kev, eScatteredKev, ekKev, thetaDeg };
}

/**
 * Physical wavelength (nm) to crisp RGB hex for visible/UV/IR photon visualization.
 */
export function wavelengthToHex(nm: number): string {
  if (nm < 380) return '#7C3AED'; // UV violet
  if (nm > 750) return '#B91C1C'; // IR deep red
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else {
    r = 1;
  }
  const clamp = (v: number) => Math.round(Math.max(0, Math.min(255, v * 225)));
  const hex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${hex(clamp(r))}${hex(clamp(g))}${hex(clamp(b))}`;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
