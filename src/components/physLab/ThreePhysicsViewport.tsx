import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { FormulaAtlasKind, QuantityTone } from '../formulaAtlas/formulaQuantityData';
import type { LabPalette } from './labCatalog';
import { integrateLorentzHelix, integrateMotionalRail } from './physicsKernels';

interface Callout3D {
  text: string;
  pos: THREE.Vector3;
  tone: QuantityTone;
}

interface ThreePhysicsViewportProps {
  kind: FormulaAtlasKind;
  params: Record<string, number>;
  palette: LabPalette;
}

function addVectorArrow(
  parent: THREE.Group,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: string,
  headLen = 0.28,
  headWidth = 0.14,
): THREE.ArrowHelper {
  const unit = dir.clone().normalize();
  const arrow = new THREE.ArrowHelper(unit, origin, Math.max(0.05, length), colorHex, headLen, headWidth);
  parent.add(arrow);
  return arrow;
}

function addRingTube(
  parent: THREE.Group,
  radius: number,
  tube: number,
  colorHex: string,
  opacity = 1,
): THREE.Mesh {
  const geo = new THREE.TorusGeometry(radius, tube, 16, 64);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.35,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  parent.add(mesh);
  return mesh;
}

function disposeGroup(group: THREE.Object3D): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

export default function ThreePhysicsViewport({
  kind,
  params,
  palette,
}: ThreePhysicsViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const resetCamRef = useRef<(() => void) | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  // Persistent WebGL runtime ref so slider drags keep camera orbit & never recreate WebGL contexts
  const runtimeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    modelGroup: THREE.Group;
    grid: THREE.GridHelper | null;
    callouts: Callout3D[];
    labelEls: HTMLSpanElement[];
    labelSizes: Array<{ bw: number; bh: number }>;
    animators: Array<(t: number) => void>;
    simTime: number;
  } | null>(null);

  // Effect 1: Persistent WebGLRenderer, Camera, OrbitControls & rAF loop (created once on mount)
  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 420, host.clientHeight || 290);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      (host.clientWidth || 420) / Math.max(host.clientHeight || 290, 1),
      0.1,
      100,
    );
    const defaultCamPos = new THREE.Vector3(4.6, 3.2, 5.4);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enableZoom = false; // Keep normal page scrolling smooth
    controls.enablePan = false;
    controls.target.set(0, 0, 0);

    resetCamRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.set(0, 0, 0);
      controls.update();
    };

    // Studio three-point lighting
    scene.add(new THREE.AmbientLight('#ffffff', 0.72));
    const keyLight = new THREE.DirectionalLight('#fff8eb', 1.15);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#cce4ff', 0.55);
    fillLight.position.set(-6, -3, -4);
    scene.add(fillLight);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    const rt = {
      renderer,
      scene,
      camera,
      controls,
      modelGroup,
      grid: null as THREE.GridHelper | null,
      callouts: [] as Callout3D[],
      labelEls: [] as HTMLSpanElement[],
      labelSizes: [] as Array<{ bw: number; bh: number }>,
      animators: [] as Array<(t: number) => void>,
      simTime: 0,
    };
    runtimeRef.current = rt;

    const projVec = new THREE.Vector3();
    const updateLabels = () => {
      const labelHost = labelsRef.current;
      if (!labelHost || rt.callouts.length === 0) return;
      const w = host.clientWidth || 420;
      const h = host.clientHeight || 260;

      // Project all visible callouts without triggering per-frame DOM reflow
      const items: Array<{ i: number; x: number; y: number; bw: number; bh: number }> = [];
      for (let i = 0; i < rt.callouts.length; i++) {
        const co = rt.callouts[i];
        const el = rt.labelEls[i];
        if (!el) continue;
        projVec.copy(co.pos);
        rt.modelGroup.localToWorld(projVec);
        projVec.project(camera);
        if (projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }
        const sz = rt.labelSizes[i] ?? { bw: 96, bh: 22 };
        const rawX = (projVec.x * 0.5 + 0.5) * w - sz.bw * 0.5;
        const x = Math.max(8, Math.min(w - sz.bw - 8, rawX));
        const y = Math.max(8, Math.min(h - sz.bh - 8, (-projVec.y * 0.5 + 0.5) * h - sz.bh * 0.5));
        items.push({ i, x, y, bw: sz.bw, bh: sz.bh });
      }

      // Deterministic top-to-bottom monotonic collision resolution (never oscillates)
      items.sort((a, b) => a.y - b.y);
      for (let k = 1; k < items.length; k++) {
        for (let p = 0; p < k; p++) {
          const a = items[p];
          const b = items[k];
          const xOverlap = b.x < a.x + a.bw + 4 && b.x + b.bw + 4 > a.x;
          if (xOverlap && b.y < a.y + a.bh + 4) {
            b.y = a.y + a.bh + 4;
          }
        }
      }
      // Clamp from bottom upward if any label pushed past bottom edge
      for (let k = items.length - 1; k >= 0; k--) {
        if (items[k].y + items[k].bh > h - 6) {
          items[k].y = Math.max(6, h - 6 - items[k].bh);
        }
        for (let p = k - 1; p >= 0; p--) {
          const a = items[p];
          const b = items[k];
          const xOverlap = b.x < a.x + a.bw + 4 && b.x + b.bw + 4 > a.x;
          if (xOverlap && a.y + a.bh + 4 > b.y) {
            a.y = Math.max(6, b.y - a.bh - 4);
          }
        }
      }

      for (const it of items) {
        const el = rt.labelEls[it.i];
        if (!el) continue;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${it.x.toFixed(0)}px, ${it.y.toFixed(0)}px, 0)`;
      }
    };

    let rafId = 0;
    let lastTs = performance.now();
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!pausedRef.current) {
        rt.simTime += dt;
        for (const fn of rt.animators) fn(rt.simTime);
      } else if (rt.simTime === 0) {
        for (const fn of rt.animators) fn(0.6);
      }
      controls.update();
      renderer.render(scene, camera);
      updateLabels();
    };
    rafId = window.requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || 420;
      const h = host.clientHeight || 290;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      disposeGroup(modelGroup);
      if (rt.grid) {
        rt.grid.geometry.dispose();
        (rt.grid.material as THREE.Material).dispose();
      }
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // ignore context loss error on torn-down canvas
      }
      runtimeRef.current = null;
    };
  }, []);

  // Effect 2: Lightweight scene rebuild on [kind, params, palette] without destroying WebGL context
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;

    const { scene, modelGroup } = rt;
    disposeGroup(modelGroup);
    modelGroup.clear();
    modelGroup.rotation.set(0, 0, 0);
    modelGroup.position.set(0, 0, 0);

    if (rt.grid) {
      scene.remove(rt.grid);
      rt.grid.geometry.dispose();
      (rt.grid.material as THREE.Material).dispose();
    }
    const grid = new THREE.GridHelper(6.4, 12, palette.grid, palette.grid);
    grid.position.y = -2.15;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.38;
    scene.add(grid);
    rt.grid = grid;

    const callouts: Callout3D[] = [];
    const animators: Array<(t: number) => void> = [];

    const toneColor = (t: QuantityTone) =>
      t === 'a' ? palette.a : t === 'b' ? palette.b : t === 'c' ? palette.c : t === 'd' ? palette.d : palette.ink;

    // Build physics-accurate 3D scene for each of the 13 Three.js 3D models
    if (kind === 'ch11_coulomb_superpos') {
      const xPos = (params.xRatio ?? 0.71) * 1.35;
      const ring = addRingTube(modelGroup, 1.35, 0.08, palette.a);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = -1.1;

      // Axis line
      const axisGeo = new THREE.CylinderGeometry(0.015, 0.015, 5.2, 8);
      const axis = new THREE.Mesh(axisGeo, new THREE.MeshBasicMaterial({ color: palette.muted }));
      axis.rotation.z = Math.PI / 2;
      axis.position.x = 0.6;
      modelGroup.add(axis);

      // Highlighted charge element dq orbiting gently around ring
      const dqSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({ color: palette.a, emissive: palette.a, emissiveIntensity: 0.35 }),
      );
      dqSphere.position.set(-1.1, 1.35, 0);
      modelGroup.add(dqSphere);

      const pPos = new THREE.Vector3(-1.1 + xPos, 0, 0);
      const pDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 16),
        new THREE.MeshStandardMaterial({ color: palette.ink }),
      );
      pDot.position.copy(pPos);
      modelGroup.add(pDot);

      // Position vector r from dq to P
      const rVec = pPos.clone().sub(dqSphere.position);
      const rArrow = addVectorArrow(modelGroup, dqSphere.position, rVec, rVec.length() - 0.12, palette.b);
      const xRatioVal = params.xRatio ?? 0.71;
      const eMag = 1.9 * (xRatioVal / Math.pow(1 + xRatioVal ** 2, 1.5)) * 2.5;
      const dEArrow = addVectorArrow(modelGroup, pPos, rVec, 1.25, palette.c);
      if (xRatioVal >= 0.02) {
        addVectorArrow(modelGroup, pPos, new THREE.Vector3(1, 0, 0), Math.max(0.25, eMag), palette.d, 0.32, 0.16);
      }

      callouts.push(
        { text: '电荷元 dq', pos: new THREE.Vector3(-1.1, 1.62, 0), tone: 'a' },
        { text: '位矢 r, r̂', pos: new THREE.Vector3(-1.1 + xPos * 0.45, 0.85, 0), tone: 'b' },
        {
          text: xRatioVal < 0.02 ? '圆心合场强 E = 0' : '合场强 Ex',
          pos: new THREE.Vector3(-1.1 + xPos + (xRatioVal < 0.02 ? 0.25 : Math.max(0.4, eMag)), 0.32, 0),
          tone: 'd',
        },
        { text: '元场强 dE', pos: pPos.clone().add(rVec.clone().normalize().multiplyScalar(1.35)), tone: 'c' },
      );

      animators.push((t) => {
        const ang = t * 0.75;
        dqSphere.position.set(-1.1, 1.35 * Math.cos(ang), 1.35 * Math.sin(ang));
        const rv = pPos.clone().sub(dqSphere.position);
        rArrow.position.copy(dqSphere.position);
        rArrow.setDirection(rv.clone().normalize());
        rArrow.setLength(rv.length() - 0.12, 0.26, 0.13);
        dEArrow.setDirection(rv.clone().normalize());
      });
    } else if (kind === 'ch11_gauss_radial') {
      const rScaled = Math.max(0.22, (params.rRatio ?? 1.35) * 0.92);
      const isShell = (params.shellMode ?? 0) === 1;
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: palette.a,
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: isShell ? 0.28 : 0.78,
      });
      modelGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 32), coreMat));

      // Interactive translucent Gaussian sphere of radius r
      const gMesh = new THREE.Mesh(
        new THREE.SphereGeometry(rScaled, 32, 24),
        new THREE.MeshPhysicalMaterial({
          color: palette.b,
          transparent: true,
          opacity: 0.18,
          roughness: 0.15,
          depthWrite: false,
        }),
      );
      modelGroup.add(gMesh);
      const wire = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.SphereGeometry(rScaled, 18, 12)),
        new THREE.LineBasicMaterial({ color: palette.b, transparent: true, opacity: 0.38 }),
      );
      modelGroup.add(wire);

      // Radial E arrows on Gaussian surface
      const eScale = rScaled < 0.92 ? (isShell ? 0 : (rScaled / 0.92) * 0.9) : (0.92 / rScaled) ** 2 * 1.1;
      const dirs = [
        [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
        [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, 0, 0.7], [-0.7, 0, -0.7],
      ];
      if (eScale > 0.05) {
        for (const [dx, dy, dz] of dirs) {
          const v = new THREE.Vector3(dx, dy, dz).normalize();
          addVectorArrow(modelGroup, v.clone().multiplyScalar(rScaled), v, Math.max(0.25, eScale), palette.c, 0.22, 0.1);
        }
      }
      // Outward dS normal highlight
      const dsDir = new THREE.Vector3(0.65, 0.75, 0.2).normalize();
      addVectorArrow(modelGroup, dsDir.clone().multiplyScalar(rScaled), dsDir, 0.78, palette.d, 0.22, 0.11);

      callouts.push(
        { text: isShell ? '薄球壳 R' : '带电球 q内 (R)', pos: new THREE.Vector3(-0.6, -0.4, 0.8), tone: 'a' },
        { text: `高斯面 S (r=${(params.rRatio ?? 1.35).toFixed(2)}R)`, pos: new THREE.Vector3(-rScaled * 0.8, rScaled * 0.85, 0), tone: 'b' },
        { text: '面元 dS', pos: dsDir.clone().multiplyScalar(rScaled + 0.85), tone: 'd' },
        {
          text: eScale <= 0.05 ? '壳内场强 E = 0' : '场强 E',
          pos: new THREE.Vector3(rScaled + Math.max(0.4, eScale), 0.2, 0),
          tone: 'c',
        },
      );
      animators.push((t) => {
        modelGroup.rotation.y = t * 0.22;
      });
    } else if (kind === 'ch11_cavity_flux') {
      const aOff = (params.aRatio ?? 0.35) * 1.65;
      // Large sphere +rho
      modelGroup.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(1.65, 32, 32),
          new THREE.MeshPhysicalMaterial({ color: palette.a, transparent: true, opacity: 0.24, depthWrite: false }),
        ),
      );
      // Eccentric cavity centered at (+aOff, 0, 0)
      const cav = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 28, 28),
        new THREE.MeshPhysicalMaterial({ color: palette.paper, transparent: true, opacity: 0.78, roughness: 0.2 }),
      );
      cav.position.set(aOff, 0, 0);
      modelGroup.add(cav);
      const cavWire = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.SphereGeometry(0.66, 14, 10)),
        new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.35 }),
      );
      cavWire.position.copy(cav.position);
      modelGroup.add(cavWire);

      // Center-to-center vector a
      addVectorArrow(modelGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), Math.max(0.2, aOff), palette.b, 0.22, 0.11);
      // Uniform cavity field vectors parallel to a
      for (const yOff of [-0.28, 0, 0.28]) {
        addVectorArrow(
          modelGroup,
          new THREE.Vector3(aOff - 0.38, yOff, 0),
          new THREE.Vector3(1, 0, 0),
          0.76,
          palette.c,
          0.18,
          0.09,
        );
      }
      callouts.push(
        { text: '满球 +ρ (O₁)', pos: new THREE.Vector3(-1.35, 1.35, 0), tone: 'a' },
        { text: '中心连线 a', pos: new THREE.Vector3(aOff * 0.5, -0.35, 0.2), tone: 'b' },
        { text: '腔内匀强场 E腔', pos: new THREE.Vector3(aOff + 0.85, 0.55, 0), tone: 'c' },
      );
      animators.push((t) => {
        modelGroup.rotation.y = Math.sin(t * 0.35) * 0.45;
      });
    } else if (kind === 'ch12_conductor_shield') {
      const qIn = params.qInner ?? 2;
      const qShell = params.qShell ?? 1;
      const grounded = (params.grounded ?? 0) === 1;
      const qOut = grounded ? 0 : qIn + qShell;
      // Cutaway outer metallic shell (hemisphere + slice)
      const outerShell = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 36, 28, 0, Math.PI * 1.45),
        new THREE.MeshStandardMaterial({
          color: palette.b,
          metalness: 0.65,
          roughness: 0.32,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.58,
        }),
      );
      modelGroup.add(outerShell);
      const innerShell = new THREE.Mesh(
        new THREE.SphereGeometry(1.02, 32, 24, 0, Math.PI * 1.45),
        new THREE.MeshStandardMaterial({
          color: palette.d,
          metalness: 0.5,
          roughness: 0.38,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68,
        }),
      );
      modelGroup.add(innerShell);

      // Central charge sphere
      modelGroup.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 24, 24),
          new THREE.MeshStandardMaterial({ color: palette.a, emissive: palette.a, emissiveIntensity: 0.4 }),
        ),
      );

      // Outer field arrows only if qOut != 0
      if (Math.abs(qOut) > 0.05) {
        const sign = qOut > 0 ? 1 : -1;
        for (const [dx, dy, dz] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0]]) {
          const dir = new THREE.Vector3(dx, dy, dz).multiplyScalar(sign);
          const orig = new THREE.Vector3(dx, dy, dz).multiplyScalar(sign > 0 ? 1.6 : 2.35);
          addVectorArrow(modelGroup, orig, dir, 0.72, palette.c, 0.22, 0.1);
        }
      }
      callouts.push(
        { text: `腔内 q = ${qIn.toFixed(1)} μC`, pos: new THREE.Vector3(0, 0.42, 0.2), tone: 'a' },
        { text: `内壁 q内 = ${(-qIn).toFixed(1)} μC`, pos: new THREE.Vector3(-0.95, 0.85, 0.3), tone: 'd' },
        { text: grounded ? '接地：外壁 q外 = 0' : `外壁 q外 = ${qOut.toFixed(1)} μC`, pos: new THREE.Vector3(1.65, 1.15, 0), tone: 'c' },
      );
      animators.push((t) => {
        modelGroup.rotation.y = t * 0.25;
      });
    } else if (kind === 'ch12_dielectric_cap') {
      const eps = params.epsR ?? 3.0;
      const constU = (params.constU ?? 0) === 1;
      // Left & right metallic plates
      const plateGeo = new THREE.BoxGeometry(0.16, 2.5, 2.2);
      const plateMatL = new THREE.MeshStandardMaterial({ color: palette.a, metalness: 0.65, roughness: 0.28 });
      const plateMatR = new THREE.MeshStandardMaterial({ color: palette.b, metalness: 0.65, roughness: 0.28 });
      const pL = new THREE.Mesh(plateGeo, plateMatL);
      pL.position.x = -1.35;
      const pR = new THREE.Mesh(plateGeo, plateMatR);
      pR.position.x = 1.35;
      modelGroup.add(pL, pR);

      // Translucent dielectric slab between plates
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.35, 2.05),
        new THREE.MeshPhysicalMaterial({
          color: palette.b,
          transparent: true,
          opacity: Math.min(0.45, 0.1 + eps * 0.055),
          roughness: 0.15,
          depthWrite: false,
        }),
      );
      modelGroup.add(slab);

      // Polarized dipole rods inside dielectric
      for (const yy of [-0.65, 0, 0.65]) {
        for (const zz of [-0.55, 0.55]) {
          const rod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10),
            new THREE.MeshStandardMaterial({ color: palette.d }),
          );
          rod.rotation.z = Math.PI / 2;
          rod.position.set(0, yy, zz);
          modelGroup.add(rod);
          const negCap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshStandardMaterial({ color: palette.b }));
          negCap.position.set(-0.22, yy, zz);
          const posCap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshStandardMaterial({ color: palette.c }));
          posCap.position.set(0.22, yy, zz);
          modelGroup.add(negCap, posCap);
        }
      }

      const dLen = constU ? Math.min(2.1, 0.6 + eps * 0.24) : 1.5;
      const eLen = constU ? 1.5 : Math.max(0.35, 1.8 / eps);
      addVectorArrow(modelGroup, new THREE.Vector3(-0.85, 1.55, 0), new THREE.Vector3(1, 0, 0), dLen, palette.c, 0.24, 0.11);
      addVectorArrow(modelGroup, new THREE.Vector3(-0.85, -1.55, 0), new THREE.Vector3(1, 0, 0), eLen, palette.b, 0.24, 0.11);

      callouts.push(
        { text: '自由电荷 +σ₀', pos: new THREE.Vector3(-1.45, 1.55, 0), tone: 'a' },
        { text: `介质极化 εr=${eps.toFixed(1)}`, pos: new THREE.Vector3(0, 0.25, 1.15), tone: 'd' },
        { text: '电位移 D', pos: new THREE.Vector3(0.4, 1.72, 0), tone: 'c' },
        { text: '合场强 E = D/ε₀εr', pos: new THREE.Vector3(0.3, -1.75, 0), tone: 'b' },
      );
      animators.push((t) => {
        modelGroup.rotation.y = Math.sin(t * 0.32) * 0.42;
      });
    } else if (kind === 'ch13_biotsavart_arc') {
      const deg = params.arcDeg ?? 180;
      const zOff = (params.zRatio ?? 0) * 1.3;
      const arcRad = (deg * Math.PI) / 180;
      // Rotate -pi/2 around X so increasing angle runs counter-clockwise viewed from +Y (+X -> -Z -> -X),
      // giving right-hand rule magnetic field B strictly along +Y upward!
      const arcGeo = new THREE.TorusGeometry(1.45, 0.08, 16, 64, arcRad);
      const arcMesh = new THREE.Mesh(
        arcGeo,
        new THREE.MeshStandardMaterial({ color: palette.a, metalness: 0.5, roughness: 0.3 }),
      );
      arcMesh.rotation.x = -Math.PI / 2;
      modelGroup.add(arcMesh);

      // Moving current bead along counter-clockwise arc matching +Y magnetic field
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: palette.c, emissive: palette.c, emissiveIntensity: 0.4 }),
      );
      modelGroup.add(bead);

      const pPos = new THREE.Vector3(0, zOff, 0);
      modelGroup.add(
        new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), new THREE.MeshStandardMaterial({ color: palette.ink })).translateY(zOff),
      );

      const bLen = Math.max(0.35, 1.8 * (deg / 360) / Math.pow(1 + (params.zRatio ?? 0) ** 2, 1.5));
      addVectorArrow(modelGroup, pPos, new THREE.Vector3(0, 1, 0), bLen, palette.c, 0.28, 0.14);
      const rArrow = addVectorArrow(modelGroup, new THREE.Vector3(1.45, 0, 0), pPos.clone().sub(new THREE.Vector3(1.45, 0, 0)), 1.4, palette.b);

      callouts.push(
        { text: `载流圆弧 θ=${deg}° (逆时针 I)`, pos: new THREE.Vector3(1.55, -0.25, -0.4), tone: 'a' },
        { text: '位矢 r', pos: new THREE.Vector3(0.8, zOff * 0.5 + 0.15, -0.35), tone: 'b' },
        { text: '轴线合磁场 B (+y)', pos: new THREE.Vector3(0.25, zOff + bLen + 0.2, 0), tone: 'c' },
      );

      animators.push((t) => {
        const frac = (t * 0.45) % 1;
        const a = frac * arcRad;
        bead.position.set(1.45 * Math.cos(a), 0, -1.45 * Math.sin(a));
        const rv = pPos.clone().sub(bead.position);
        rArrow.position.copy(bead.position);
        rArrow.setDirection(rv.clone().normalize());
        rArrow.setLength(Math.max(0.2, rv.length() - 0.12), 0.24, 0.12);
      });
    } else if (kind === 'ch13_ampere_loop') {
      const rLoop = Math.max(0.25, (params.rRatio ?? 0.75) * 0.85);
      const coax = (params.coaxReturn ?? 0) === 1;
      // Inner solid current cylinder radius R = 0.85
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 3.6, 32),
        new THREE.MeshPhysicalMaterial({ color: palette.a, transparent: true, opacity: 0.42, roughness: 0.3 }),
      );
      modelGroup.add(cyl);

      if (coax) {
        const shield = new THREE.Mesh(
          new THREE.CylinderGeometry(1.62, 1.62, 3.4, 32, 1, true),
          new THREE.MeshPhysicalMaterial({
            color: palette.d,
            transparent: true,
            opacity: 0.25,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        modelGroup.add(shield);
      }

      // Amperian closed circular loop L of radius rLoop
      const loop = addRingTube(modelGroup, rLoop, 0.055, palette.b);
      loop.rotation.x = Math.PI / 2;

      // Tangent B arrows around loop obeying right-hand rule for +Y upward current (counter-clockwise from +Y)
      const bMag = (params.rRatio ?? 0.75) < 1 ? (params.rRatio ?? 0.75) : coax && (params.rRatio ?? 0.75) >= 1.9 ? 0 : 1 / (params.rRatio ?? 0.75);
      if (bMag > 0.04) {
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          const orig = new THREE.Vector3(rLoop * Math.cos(ang), 0, rLoop * Math.sin(ang));
          // Right-hand curl around +Y: at (+r, 0, 0) tangent is (0, 0, -1) -> (+X) x (-Z) = +Y
          const tan = new THREE.Vector3(Math.sin(ang), 0, -Math.cos(ang));
          addVectorArrow(modelGroup, orig, tan, Math.max(0.35, bMag * 0.9), palette.c, 0.24, 0.11);
        }
      }
      // Current arrow along +y
      addVectorArrow(modelGroup, new THREE.Vector3(0, -1.6, 0), new THREE.Vector3(0, 1, 0), 3.2, palette.a, 0.34, 0.16);

      callouts.push(
        { text: '载流圆柱 I (R)', pos: new THREE.Vector3(0.3, 1.85, 0), tone: 'a' },
        { text: `环路 L (r=${(params.rRatio ?? 0.75).toFixed(2)}R)`, pos: new THREE.Vector3(-rLoop, 0.25, 0.3), tone: 'b' },
        { text: '切向磁场 B', pos: new THREE.Vector3(rLoop + 0.3, 0.2, -0.6), tone: 'c' },
      );
      animators.push((t) => {
        modelGroup.rotation.y = t * 0.24;
      });
    } else if (kind === 'ch13_lorentz_orbit') {
      const vp = params.vPerp ?? 1.2;
      const vz = params.vPar ?? 0.6;
      const B = params.B ?? 1.2;
      const pts = integrateLorentzHelix(vp * 0.85, vz * 0.65, B, 1.0, 220, 0.042);
      // Scale cleanly to stay well-framed even at extreme vPerp/B, using right-handed map (x, z, -y) (det = +1)
      const maxR = Math.max(...pts.map((pt) => Math.hypot(pt.x, pt.y)), 0.8);
      const scaleXY = Math.min(1.0, 1.65 / maxR);
      const zMin = pts[0]?.z ?? -2.2;
      const zMax = pts[pts.length - 1]?.z ?? 2.2;
      const zMid = 0.5 * (zMin + zMax);
      const zSpan = Math.max(1.0, zMax - zMin);
      const scaleZ = Math.min(0.58, 3.1 / zSpan);
      const mapPt = (pt: { x: number; y: number; z: number }) =>
        new THREE.Vector3(pt.x * scaleXY, (pt.z - zMid) * scaleZ, -pt.y * scaleXY);

      const vecs = pts.map(mapPt);
      const curve = new THREE.CatmullRomCurve3(vecs);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 180, 0.045, 10, false),
        new THREE.MeshStandardMaterial({ color: palette.b, metalness: 0.25, roughness: 0.35 }),
      );
      modelGroup.add(tube);

      // Uniform B field arrows upward (+Y in Three scene = +z physics axis)
      for (const [bx, bz] of [[-1.9, -1.2], [1.9, -1.2], [-1.9, 1.2], [1.9, 1.2]]) {
        addVectorArrow(modelGroup, new THREE.Vector3(bx, -1.7, bz), new THREE.Vector3(0, 1, 0), 3.4, palette.d, 0.25, 0.11);
      }

      // Animated particle with velocity & exact right-handed Lorentz force vectors
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({ color: palette.a, emissive: palette.a, emissiveIntensity: 0.45 }),
      );
      modelGroup.add(particle);
      const vArrow = addVectorArrow(modelGroup, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), 0.9, palette.b, 0.24, 0.11);
      const fArrow = addVectorArrow(modelGroup, new THREE.Vector3(), new THREE.Vector3(-1, 0, 0), 0.9, palette.c, 0.24, 0.11);

      callouts.push(
        { text: '匀强磁场 B (+y)', pos: new THREE.Vector3(2.05, 1.75, 1.2), tone: 'd' },
        { text: `回旋半径 R = ${(vp / B).toFixed(2)}`, pos: new THREE.Vector3(-1.3, 0.4, 0.6), tone: 'b' },
        { text: '向心洛伦兹力 Fm = qv×B', pos: new THREE.Vector3(0.4, -0.4, 0.4), tone: 'c' },
      );

      animators.push((t) => {
        const idx = Math.floor((t * 48) % (pts.length - 1));
        const p = pts[idx];
        const pos = mapPt(p);
        particle.position.copy(pos);
        // Right-handed transform (x, z, -y): v_scene = (vx, vz, -vy), f_scene = v_scene x (+Y) = (vy*B, 0, +vx*B)
        const vDir = new THREE.Vector3(p.vx * scaleXY, p.vz * scaleZ, -p.vy * scaleXY).normalize();
        const fDir = new THREE.Vector3(p.vy * B, 0, p.vx * B).normalize();
        vArrow.position.copy(pos);
        vArrow.setDirection(vDir);
        fArrow.position.copy(pos);
        fArrow.setDirection(fDir);
      });
    } else if (kind === 'ch13_hall_effect') {
      const B = params.B ?? 1.0;
      const dThick = Math.max(0.35, (params.dThick ?? 0.8) * 0.65);
      const isHole = (params.carrierType ?? -1) > 0;

      // Translucent 3D Hall slab: length X=3.4, thickness Y=dThick (along B), width Z=1.7 (across UH)
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, dThick, 1.7),
        new THREE.MeshPhysicalMaterial({ color: palette.b, transparent: true, opacity: 0.26, roughness: 0.15, depthWrite: false }),
      );
      modelGroup.add(slab);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, dThick, 1.7)),
        new THREE.LineBasicMaterial({ color: palette.ink }),
      );
      modelGroup.add(edges);

      // Magnetic field arrows pointing UPWARD (+Y) through thickness d so F = q(v x B) pushes BOTH holes (+X) and electrons (-X) to front (+Z) face!
      for (const xPos of [-0.9, 0, 0.9]) {
        addVectorArrow(modelGroup, new THREE.Vector3(xPos, -dThick * 0.5 - 0.85, 0), new THREE.Vector3(0, 1, 0), 1.45 + B * 0.35, palette.c, 0.24, 0.11);
      }
      // Current I along +X
      addVectorArrow(modelGroup, new THREE.Vector3(-2.45, 0, 0), new THREE.Vector3(1, 0, 0), 0.72, palette.a, 0.24, 0.12);

      // Glowing accumulated Hall charges along front (+Z) and back (-Z) faces
      const frontTone = isHole ? palette.c : palette.b;
      const backTone = isHole ? palette.b : palette.c;
      for (const xPos of [-1.1, -0.35, 0.35, 1.1]) {
        const cF = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), new THREE.MeshStandardMaterial({ color: frontTone, emissive: frontTone, emissiveIntensity: 0.35 }));
        cF.position.set(xPos, 0, 0.88);
        const cB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), new THREE.MeshStandardMaterial({ color: backTone, emissive: backTone, emissiveIntensity: 0.35 }));
        cB.position.set(xPos, 0, -0.88);
        modelGroup.add(cF, cB);
      }

      // Animated drifting carriers curving toward front (+Z) face
      const carriers: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 12, 12),
          new THREE.MeshStandardMaterial({ color: palette.a }),
        );
        modelGroup.add(m);
        carriers.push(m);
      }

      // Opposing Fm (+Z) and Fe (-Z) arrows at center
      addVectorArrow(modelGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1), 0.78, palette.c, 0.2, 0.1);
      addVectorArrow(modelGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1), 0.78, palette.d, 0.2, 0.1);

      callouts.push(
        { text: '电流 I (+x)', pos: new THREE.Vector3(-2.2, 0.32, 0), tone: 'a' },
        { text: `向上磁场 B (+y, 厚度 d=${(params.dThick ?? 0.8).toFixed(1)}mm)`, pos: new THREE.Vector3(0, dThick * 0.5 + 1.15, 0), tone: 'c' },
        { text: isHole ? '前侧 (+z) 积累正空穴 (+)' : '前侧 (+z) 积累负电子 (-)', pos: new THREE.Vector3(0, -0.3, 1.15), tone: 'b' },
        { text: '横向宽度 b 测 UH', pos: new THREE.Vector3(1.9, -0.35, 0.6), tone: 'd' },
      );

      animators.push((t) => {
        carriers.forEach((c, idx) => {
          const frac = ((t * 0.55 + idx / carriers.length) % 1);
          const x = isHole ? -1.55 + frac * 3.1 : 1.55 - frac * 3.1;
          const z = 0.55 * Math.sin(frac * Math.PI);
          c.position.set(x, 0, z);
        });
      });
    } else if (kind === 'ch13_ampere_force_media') {
      const deg = params.thetaDeg ?? 60;
      const rad = (deg * Math.PI) / 180;
      // Uniform B horizontal along +X
      for (const yOff of [-1.2, 0, 1.2]) {
        addVectorArrow(modelGroup, new THREE.Vector3(-2.2, yOff, -0.8), new THREE.Vector3(1, 0, 0), 4.4, palette.d, 0.24, 0.11);
      }

      // Tilting rectangular coil group
      const coilGroup = new THREE.Group();
      const coilFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 2.0, 2.0),
        new THREE.MeshPhysicalMaterial({ color: palette.b, transparent: true, opacity: 0.25 }),
      );
      const coilWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.12, 2.0, 2.0)),
        new THREE.LineBasicMaterial({ color: palette.a }),
      );
      coilGroup.add(coilFrame, coilWire);
      // Magnetic moment vector pm normal to coil (+X in local coil coords)
      addVectorArrow(coilGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), 1.9, palette.b, 0.3, 0.14);
      coilGroup.rotation.z = rad;
      modelGroup.add(coilGroup);

      // Torque arrow along -Z when sin(theta) > 0
      const mScale = Math.sin(rad) * 1.5;
      if (mScale > 0.08) {
        addVectorArrow(modelGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1), mScale, palette.c, 0.28, 0.13);
      }

      callouts.push(
        { text: '外磁场 B', pos: new THREE.Vector3(2.2, 1.35, -0.8), tone: 'd' },
        { text: `磁矩 pm (θ=${deg}°)`, pos: new THREE.Vector3(Math.cos(rad) * 2.05, Math.sin(rad) * 2.05, 0), tone: 'b' },
        {
          text: mScale <= 0.08 ? '磁力矩 M = 0' : '磁力矩 M = pm×B',
          pos: new THREE.Vector3(0, -0.3, -1.65),
          tone: 'c',
        },
      );
    } else if (kind === 'ch14_motional_rail') {
      const B = params.B ?? 1.2;
      const R = params.R ?? 1.2;
      const driven = (params.driven ?? 0) === 1;
      const railSamples = integrateMotionalRail(B, 1.0, R, 2.0, driven, 90);
      const maxI = Math.max(0.1, ...railSamples.map((s) => s.current));
      // Pre-integrate normalized unidirectional travel distance along +X
      const distNorm: number[] = [0];
      for (let i = 1; i < railSamples.length; i++) {
        distNorm.push(distNorm[i - 1] + railSamples[i].v);
      }
      const totalDist = Math.max(1e-4, distNorm[distNorm.length - 1]);

      // U-shaped metallic rail in XZ plane
      const railMat = new THREE.MeshStandardMaterial({ color: palette.ink, metalness: 0.7, roughness: 0.3 });
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.12), railMat);
      topRail.position.set(0, 0, -1.1);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.12), railMat);
      botRail.position.set(0, 0, 1.1);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.32), new THREE.MeshStandardMaterial({ color: palette.a, metalness: 0.4, roughness: 0.4 }));
      leftBar.position.set(-2.05, 0, 0);
      modelGroup.add(topRail, botRail, leftBar);

      // Vertical B arrows downward
      for (const [bx, bz] of [[-1.1, -0.45], [0.2, 0.45], [1.3, -0.45]]) {
        addVectorArrow(modelGroup, new THREE.Vector3(bx, 1.35, bz), new THREE.Vector3(0, -1, 0), 1.45 + B * 0.2, palette.b, 0.24, 0.11);
      }

      // Sliding copper conductor rod moving unidirectionally along +X
      const rodGroup = new THREE.Group();
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 2.45, 20),
        new THREE.MeshStandardMaterial({ color: palette.c, metalness: 0.75, roughness: 0.25 }),
      );
      rod.rotation.x = Math.PI / 2;
      rodGroup.add(rod);
      // v arrow (+X), v x B arrow (-Z toward high potential end), F_amp (-X)
      const vArrow = addVectorArrow(rodGroup, new THREE.Vector3(0, 0.18, 0), new THREE.Vector3(1, 0, 0), 1.05, palette.a, 0.24, 0.12);
      const vxbArrow = addVectorArrow(rodGroup, new THREE.Vector3(0, 0.18, 0.65), new THREE.Vector3(0, 0, -1), 1.3, palette.c, 0.24, 0.12);
      const fAmpArrow = addVectorArrow(rodGroup, new THREE.Vector3(0, 0.18, 0), new THREE.Vector3(-1, 0, 0), 0.78, palette.d, 0.22, 0.1);
      modelGroup.add(rodGroup);

      callouts.push(
        { text: '外磁场 B', pos: new THREE.Vector3(-1.1, 1.55, -0.45), tone: 'b' },
        { text: '速度 v (+X)', pos: new THREE.Vector3(1.1, 0.45, 0), tone: 'a' },
        { text: '非静电力 v×B (+极)', pos: new THREE.Vector3(0.2, 0.45, -1.25), tone: 'c' },
        { text: '安培阻力 F安', pos: new THREE.Vector3(-0.85, 0.45, 0.25), tone: 'd' },
      );

      animators.push((t) => {
        const frac = (t * 0.28) % 1;
        const idx = Math.min(railSamples.length - 1, Math.floor(frac * (railSamples.length - 1)));
        const sample = railSamples[idx];
        const xNorm = distNorm[idx] / totalDist;
        rodGroup.position.x = -1.35 + xNorm * 2.85;
        const vLen = Math.max(0.18, (sample.v / 2.0) * 1.15);
        const iLen = Math.max(0.18, (sample.current / maxI) * 1.35);
        vArrow.setLength(vLen, Math.min(0.24, vLen * 0.35), 0.11);
        vxbArrow.setLength(iLen, Math.min(0.24, iLen * 0.35), 0.11);
        fAmpArrow.setLength(Math.max(0.16, iLen * 0.72), Math.min(0.22, iLen * 0.3), 0.1);
      });
    } else if (kind === 'ch14_vortex_efield') {
      const rLoop = Math.max(0.25, (params.rRatio ?? 1.25) * 0.92);
      const rate = params.dBdt ?? 1.2;
      const isZeroRate = Math.abs(rate) < 1e-3;
      // Cylindrical changing B core of radius R = 0.92
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 3.2, 32),
        new THREE.MeshPhysicalMaterial({ color: palette.a, transparent: true, opacity: 0.28, roughness: 0.2, depthWrite: false }),
      );
      modelGroup.add(core);
      addVectorArrow(modelGroup, new THREE.Vector3(0, -1.35, 0), new THREE.Vector3(0, 1, 0), 2.7, palette.a, 0.3, 0.14);

      // Concentric vortex E_i loops
      const ringGroup = new THREE.Group();
      for (const [rad, op] of [[0.52, 0.45], [0.92, 0.85], [1.65, 0.55]]) {
        const ring = addRingTube(ringGroup, rad, 0.032, palette.c, op);
        ring.rotation.x = Math.PI / 2;
      }
      // Highlighted probe loop
      const probeRing = addRingTube(ringGroup, rLoop, 0.06, palette.b, 0.95);
      probeRing.rotation.x = Math.PI / 2;

      // Lenz's law for upward (+Y) B: dB/dt > 0 induces clockwise E_i viewed from +Y (orig x tan = -Y)
      const cwSign = rate >= 0 ? 1 : -1;
      if (!isZeroRate) {
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          const orig = new THREE.Vector3(rLoop * Math.cos(a), 0, rLoop * Math.sin(a));
          const tan = new THREE.Vector3(-Math.sin(a) * cwSign, 0, Math.cos(a) * cwSign);
          addVectorArrow(ringGroup, orig, tan, 0.72, palette.c, 0.24, 0.11);
        }
      }
      modelGroup.add(ringGroup);

      callouts.push(
        { text: '变化磁场 B(t), R', pos: new THREE.Vector3(0.25, 1.75, 0), tone: 'a' },
        { text: `环路 r = ${(params.rRatio ?? 1.25).toFixed(2)} R`, pos: new THREE.Vector3(-rLoop - 0.1, 0.35, 0), tone: 'b' },
        {
          text: isZeroRate ? 'dB/dt = 0，Ei = 0' : rate > 0 ? '顺时针涡旋场 Ei' : '逆时针涡旋场 Ei',
          pos: new THREE.Vector3(rLoop + 0.2, -0.3, 0.65),
          tone: 'c',
        },
      );

      // Negative rotation.y spins clockwise viewed from +Y, matching tangent arrows; static when dB/dt = 0
      if (!isZeroRate) {
        animators.push((t) => {
          ringGroup.rotation.y = -t * 0.55 * cwSign;
        });
      }
    } else if (kind === 'ch14_inductance_rl') {
      // 3D Helical primary solenoid + coupled coaxial secondary coil
      const pts: THREE.Vector3[] = [];
      const turns = 9;
      for (let i = 0; i <= 220; i++) {
        const u = i / 220;
        const ang = u * turns * Math.PI * 2;
        pts.push(new THREE.Vector3(-2.1 + u * 4.2, 0.85 * Math.cos(ang), 0.85 * Math.sin(ang)));
      }
      const solMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.05, 8, false),
        new THREE.MeshStandardMaterial({ color: palette.b, metalness: 0.7, roughness: 0.28 }),
      );
      modelGroup.add(solMesh);

      // Coaxial secondary coil
      const pts2: THREE.Vector3[] = [];
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const ang = u * 4 * Math.PI * 2;
        pts2.push(new THREE.Vector3(-0.7 + u * 1.4, 1.22 * Math.cos(ang), 1.22 * Math.sin(ang)));
      }
      modelGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 90, 0.055, 8, false),
          new THREE.MeshStandardMaterial({ color: palette.c, metalness: 0.6, roughness: 0.3 }),
        ),
      );

      // Internal glowing magnetic flux arrows
      for (const [yy, zz] of [[0, 0], [0.38, 0], [-0.38, 0]]) {
        addVectorArrow(modelGroup, new THREE.Vector3(-2.35, yy, zz), new THREE.Vector3(1, 0, 0), 4.7, palette.a, 0.3, 0.13);
      }

      callouts.push(
        { text: '主螺线管 N₁, L', pos: new THREE.Vector3(-1.85, 1.25, 0), tone: 'b' },
        { text: '耦合副线圈 N₂, M', pos: new THREE.Vector3(0, 1.55, 0), tone: 'c' },
        { text: '管内磁通 Φ 与磁能 Wm', pos: new THREE.Vector3(1.9, -0.45, 0.4), tone: 'a' },
      );
      animators.push((t) => {
        modelGroup.rotation.y = Math.sin(t * 0.35) * 0.4;
      });
    } else if (kind === 'ch14_maxwell_wave') {
      const nIdx = params.nIndex ?? 1.0;
      const amp = (params.amp ?? 1.2) * 0.85;
      // Propagation axis (+X)
      addVectorArrow(modelGroup, new THREE.Vector3(-2.5, 0, 0), new THREE.Vector3(1, 0, 0), 5.2, palette.d, 0.32, 0.14);

      const eArrows: THREE.ArrowHelper[] = [];
      const bArrows: THREE.ArrowHelper[] = [];
      const count = 26;
      const xs: number[] = [];
      for (let i = 0; i < count; i++) {
        const x = -2.3 + (i / (count - 1)) * 4.5;
        xs.push(x);
        const ea = addVectorArrow(modelGroup, new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, 1, 0), 0.1, palette.c, 0.16, 0.08);
        const ba = addVectorArrow(modelGroup, new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, 0, 1), 0.1, palette.b, 0.16, 0.08);
        eArrows.push(ea);
        bArrows.push(ba);
      }

      callouts.push(
        { text: '电场波 E(x,t)', pos: new THREE.Vector3(-1.2, 1.45, 0), tone: 'c' },
        { text: '磁场波 B(x,t)', pos: new THREE.Vector3(-0.3, -0.35, 1.35), tone: 'b' },
        { text: '传播方向 c, 能流 S = E×H', pos: new THREE.Vector3(2.35, 0.32, 0), tone: 'd' },
      );

      animators.push((t) => {
        const kWave = 1.65 * nIdx;
        const phase = t * 2.4;
        for (let i = 0; i < count; i++) {
          const val = amp * Math.sin(kWave * xs[i] - phase);
          const mag = Math.max(0.06, Math.abs(val));
          eArrows[i].setDirection(new THREE.Vector3(0, val >= 0 ? 1 : -1, 0));
          eArrows[i].setLength(mag, Math.min(0.18, mag * 0.4), 0.08);
          bArrows[i].setDirection(new THREE.Vector3(0, 0, val >= 0 ? 1 : -1));
          bArrows[i].setLength(mag, Math.min(0.18, mag * 0.4), 0.08);
        }
      });
    } else if (kind === 'ch16_operators_qnum') {
      const n = Math.max(1, Math.round(params.nQ ?? 3));
      const l = Math.min(n - 1, Math.max(0, Math.round(params.lQ ?? 2)));

      // z-axis (vertical +Y in Three scene)
      addVectorArrow(modelGroup, new THREE.Vector3(0, -1.9, 0), new THREE.Vector3(0, 1, 0), 3.9, palette.ink, 0.28, 0.13);

      if (l === 0) {
        // Spherically symmetric s-state: zero orbital angular momentum L = 0, no precession cone
        const sCloud = new THREE.Mesh(
          new THREE.SphereGeometry(1.15, 28, 28),
          new THREE.MeshPhysicalMaterial({
            color: palette.b,
            transparent: true,
            opacity: 0.22,
            roughness: 0.2,
            depthWrite: false,
          }),
        );
        const originDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 14, 14),
          new THREE.MeshStandardMaterial({ color: palette.c }),
        );
        modelGroup.add(sCloud, originDot);
        callouts.push(
          { text: '外磁场 z 轴', pos: new THREE.Vector3(0.25, 2.05, 0), tone: 'ink' },
          { text: `${n}s 球对称态：L = 0`, pos: new THREE.Vector3(1.25, 0.35, 0), tone: 'a' },
          { text: '仅 1 个投影态 mₗ = 0', pos: new THREE.Vector3(-1.2, -0.8, 0.2), tone: 'c' },
        );
      } else {
        const Lmag = Math.sqrt(l * (l + 1));
        const scale = 1.75 / Math.max(Lmag, 1.2);

        // Precession cone rings for every ml = -l .. +l
        for (let ml = -l; ml <= l; ml++) {
          const y = ml * scale;
          const rad = Math.sqrt(Math.max(0.02, (Lmag * scale) ** 2 - y * y));
          const ring = addRingTube(modelGroup, rad, 0.028, ml === l ? palette.c : palette.b, ml === l ? 0.95 : 0.42);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = y;

          // Discrete Lz disc marker on z-axis
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.08, 12, 12),
            new THREE.MeshStandardMaterial({ color: palette.c }),
          );
          dot.position.set(0, y, 0);
          modelGroup.add(dot);
        }

        // Animated precessing L vector for top ml = +l state
        const yTop = l * scale;
        const rTop = Math.sqrt(Math.max(0.02, (Lmag * scale) ** 2 - yTop * yTop));
        const lArrow = addVectorArrow(
          modelGroup,
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(rTop, yTop, 0),
          Lmag * scale,
          palette.a,
          0.28,
          0.13,
        );

        callouts.push(
          { text: '外磁场 z 轴', pos: new THREE.Vector3(0.25, 2.05, 0), tone: 'ink' },
          { text: `角动量 L = √${l * (l + 1)} ħ`, pos: new THREE.Vector3(rTop + 0.35, yTop + 0.25, 0), tone: 'a' },
          { text: `共 ${2 * l + 1} 个分立投影 Lz`, pos: new THREE.Vector3(-1.35, -0.9, 0.2), tone: 'c' },
        );

        animators.push((t) => {
          const phi = t * 1.4;
          lArrow.setDirection(new THREE.Vector3(rTop * Math.cos(phi), yTop, rTop * Math.sin(phi)).normalize());
        });
      }
    }

    // Build DOM overlay nodes for projected 3D callout labels & cache sizes once (zero per-frame reflow)
    const labelHost = labelsRef.current;
    const labelEls: HTMLSpanElement[] = [];
    const labelSizes: Array<{ bw: number; bh: number }> = [];
    if (labelHost) {
      labelHost.innerHTML = '';
      for (const co of callouts) {
        const span = document.createElement('span');
        span.className = `physlab-3d-tag physlab-3d-tag--${co.tone}`;
        span.textContent = co.text;
        span.style.borderLeftColor = toneColor(co.tone);
        labelHost.appendChild(span);
        labelEls.push(span);
      }
      for (const el of labelEls) {
        labelSizes.push({
          bw: Math.max(64, el.offsetWidth || 96),
          bh: Math.max(20, el.offsetHeight || 22),
        });
      }
    }

    rt.callouts = callouts;
    rt.labelEls = labelEls;
    rt.labelSizes = labelSizes;
    rt.animators = animators;
    for (const fn of animators) fn(rt.simTime || 0.6);
  }, [kind, params, palette]);

  if (webglFallback) {
    return (
      <div className="physlab-viewport physlab-viewport--fallback">
        <span>当前环境未启用 WebGL 加速，右侧交互曲线与下方实时方程仍可正常调节。</span>
      </div>
    );
  }

  return (
    <div className="physlab-viewport" aria-label={`三维交互物理场景：${kind}`}>
      <div ref={mountRef} className="physlab-3d-canvas" />
      <div ref={labelsRef} className="physlab-3d-overlay" aria-hidden="true" />
      <div className="physlab-viewport__hud">
        <span className="physlab-viewport__hint">按住画面左键可 360° 拖动旋转三维模型</span>
        <div className="physlab-viewport__btns">
          <button
            type="button"
            className="physlab-hud-btn"
            aria-label={paused ? '继续三维动画' : '暂停三维动画'}
            onClick={() => setPaused((v) => !v)}
          >
            {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="physlab-hud-btn"
            aria-label="重置三维视角"
            onClick={() => resetCamRef.current?.()}
          >
            <RotateCcw size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
