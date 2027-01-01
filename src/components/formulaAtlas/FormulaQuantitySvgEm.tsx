import type { ReactNode } from 'react';
import type { FormulaAtlasKind } from './formulaQuantityData';

export interface SvgMarkerIds {
  a: string;
  b: string;
  c: string;
  d: string;
  ink: string;
}

export function renderEmQuantitySvg(kind: FormulaAtlasKind, m: SvgMarkerIds): ReactNode {
  switch (kind) {
    case 'ch11_coulomb_superpos':
      return (
        <g>
          {/* Charged ring viewed in perspective on left */}
          <ellipse cx="92" cy="96" rx="22" ry="58" className="fqa-stroke-ink" strokeWidth="2.2" fill="none" />
          {/* Axis x */}
          <line x1="56" y1="96" x2="380" y2="96" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="4 4" markerEnd={`url(#${m.ink})`} />
          <text x="386" y="100" className="fqa-txt-ink">x</text>
          {/* Radius R */}
          <line x1="92" y1="96" x2="92" y2="38" className="fqa-stroke-muted" strokeWidth="1.3" />
          <text x="74" y="72" className="fqa-txt-muted">R</text>
          {/* dq element */}
          <circle cx="92" cy="38" r="5.5" className="fqa-fill-a" />
          <text x="104" y="34" className="fqa-txt-a">dq</text>
          {/* Symmetric dq' at bottom */}
          <circle cx="92" cy="154" r="4" className="fqa-fill-muted" />
          <line x1="92" y1="154" x2="255" y2="96" className="fqa-stroke-muted" strokeWidth="1.1" strokeDasharray="3 3" />
          {/* Vector r from dq to P */}
          <line x1="97" y1="40" x2="250" y2="94" className="fqa-stroke-b" strokeWidth="2.2" markerEnd={`url(#${m.b})`} />
          <text x="168" y="60" className="fqa-txt-b">r, r̂</text>
          {/* Field point P */}
          <circle cx="255" cy="96" r="4.5" className="fqa-fill-ink" />
          <text x="247" y="84" className="fqa-txt-ink">P</text>
          {/* dE vector */}
          <line x1="255" y1="96" x2="348" y2="128" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="342" y="144" className="fqa-txt-c">dE</text>
          {/* dE_x projection */}
          <line x1="255" y1="96" x2="348" y2="96" className="fqa-stroke-c" strokeWidth="2" strokeDasharray="4 2" markerEnd={`url(#${m.c})`} />
          <text x="312" y="88" className="fqa-txt-c">dE cosθ</text>
          {/* dE_y cancel indicator */}
          <line x1="348" y1="96" x2="348" y2="125" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="2 2" />
          {/* Angle theta arc */}
          <path d="M 294 96 A 39 39 0 0 1 291 108" className="fqa-stroke-d" strokeWidth="2" fill="none" />
          <text x="300" y="114" className="fqa-txt-d">θ</text>
          {/* Distance x bracket */}
          <line x1="92" y1="170" x2="255" y2="170" className="fqa-stroke-muted" strokeWidth="1.2" />
          <line x1="92" y1="165" x2="92" y2="175" className="fqa-stroke-muted" strokeWidth="1.2" />
          <line x1="255" y1="165" x2="255" y2="175" className="fqa-stroke-muted" strokeWidth="1.2" />
          <text x="168" y="184" className="fqa-txt-muted">x</text>
        </g>
      );

    case 'ch11_gauss_radial':
      return (
        <g>
          {/* Charged sphere radius R */}
          <circle cx="176" cy="96" r="42" className="fqa-tint-a fqa-stroke-a" strokeWidth="1.8" />
          <text x="155" y="102" className="fqa-txt-a">q内</text>
          <line x1="176" y1="96" x2="146" y2="125" className="fqa-stroke-a" strokeWidth="1.4" />
          <text x="148" y="132" className="fqa-txt-a">R</text>
          {/* Concentric Gaussian surface radius r */}
          <circle cx="176" cy="96" r="76" className="fqa-stroke-b" strokeWidth="2.2" strokeDasharray="6 4" fill="none" />
          <text x="72" y="42" className="fqa-txt-b">高斯面 S</text>
          {/* Radius r arrow */}
          <line x1="176" y1="96" x2="176" y2="20" className="fqa-stroke-b" strokeWidth="1.8" markerEnd={`url(#${m.b})`} />
          <text x="182" y="54" className="fqa-txt-b">r</text>
          {/* Surface patch dS and normal vector */}
          <path d="M 244 62 A 76 76 0 0 1 251 82" className="fqa-stroke-d" strokeWidth="4.5" fill="none" />
          <line x1="248" y1="72" x2="296" y2="54" className="fqa-stroke-d" strokeWidth="2.2" markerEnd={`url(#${m.d})`} />
          <text x="298" y="50" className="fqa-txt-d">dS</text>
          {/* Radial E vector */}
          <line x1="248" y1="116" x2="306" y2="132" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="312" y="138" className="fqa-txt-c">E</text>
          {/* Exterior charge q_out */}
          <circle cx="356" cy="88" r="7" className="fqa-fill-muted" />
          <text x="342" y="72" className="fqa-txt-muted">q外</text>
          <text x="318" y="110" className="fqa-txt-muted">净通量为 0</text>
        </g>
      );

    case 'ch11_cavity_flux':
      return (
        <g>
          {/* Large sphere +rho */}
          <circle cx="172" cy="96" r="74" className="fqa-tint-a fqa-stroke-a" strokeWidth="2" />
          <text x="108" y="54" className="fqa-txt-a">+ρ</text>
          {/* Eccentric cavity -rho */}
          <circle cx="212" cy="96" r="30" className="fqa-fill-paper fqa-stroke-ink" strokeWidth="2" />
          <text x="218" y="118" className="fqa-txt-muted">-ρ</text>
          {/* Center O1 and O2 */}
          <circle cx="172" cy="96" r="3.5" className="fqa-fill-ink" />
          <text x="155" y="112" className="fqa-txt-ink">O₁</text>
          <circle cx="212" cy="96" r="3.5" className="fqa-fill-ink" />
          <text x="215" y="109" className="fqa-txt-ink">O₂</text>
          {/* Vector a from O1 to O2 */}
          <line x1="175" y1="96" x2="206" y2="96" className="fqa-stroke-b" strokeWidth="2.4" markerEnd={`url(#${m.b})`} />
          <text x="187" y="90" className="fqa-txt-b">a</text>
          {/* Point P inside cavity */}
          <circle cx="204" cy="74" r="3.5" className="fqa-fill-d" />
          <text x="200" y="66" className="fqa-txt-d">P</text>
          {/* r1 and r2 vectors */}
          <line x1="172" y1="96" x2="201" y2="76" className="fqa-stroke-d" strokeWidth="1.5" markerEnd={`url(#${m.d})`} />
          <text x="172" y="79" className="fqa-txt-d">r₁</text>
          <line x1="212" y1="96" x2="206" y2="78" className="fqa-stroke-d" strokeWidth="1.5" markerEnd={`url(#${m.d})`} />
          <text x="214" y="86" className="fqa-txt-d">r₂</text>
          {/* Uniform cavity field E_cav */}
          <line x1="286" y1="74" x2="366" y2="74" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <line x1="286" y1="96" x2="366" y2="96" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <line x1="286" y1="118" x2="366" y2="118" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="292" y="58" className="fqa-txt-c">E腔 = ρa / 3ε₀</text>
          <text x="292" y="142" className="fqa-txt-muted">处处均匀且平行 a</text>
        </g>
      );

    case 'ch11_potential_grad':
      return (
        <g>
          {/* Equipotential curves */}
          <path d="M 102 24 Q 76 96 102 168" className="fqa-stroke-b" strokeWidth="2" strokeDasharray="5 4" fill="none" />
          <path d="M 188 22 Q 164 96 188 170" className="fqa-stroke-b" strokeWidth="2" strokeDasharray="5 4" fill="none" />
          <path d="M 278 24 Q 258 96 278 168" className="fqa-stroke-b" strokeWidth="2" strokeDasharray="5 4" fill="none" />
          <text x="86" y="182" className="fqa-txt-b">Ua 高势</text>
          <text x="176" y="182" className="fqa-txt-b">U</text>
          <text x="260" y="182" className="fqa-txt-b">Ub 低势</text>
          {/* Electric field lines perpendicular to equipotentials */}
          <path d="M 60 60 Q 170 50 326 60" className="fqa-stroke-c" strokeWidth="2.2" fill="none" markerEnd={`url(#${m.c})`} />
          <path d="M 60 100 Q 170 96 326 100" className="fqa-stroke-c" strokeWidth="2.2" fill="none" markerEnd={`url(#${m.c})`} />
          <path d="M 60 140 Q 170 146 326 140" className="fqa-stroke-c" strokeWidth="2.2" fill="none" markerEnd={`url(#${m.c})`} />
          <text x="334" y="104" className="fqa-txt-c">E</text>
          {/* Right angle mark */}
          <rect x="176" y="88" width="9" height="9" fill="none" className="fqa-stroke-ink" strokeWidth="1.2" />
          {/* Integration path a to b */}
          <circle cx="94" cy="70" r="4.5" className="fqa-fill-a" />
          <text x="76" y="74" className="fqa-txt-a">a</text>
          <circle cx="272" cy="126" r="4.5" className="fqa-fill-a" />
          <text x="282" y="130" className="fqa-txt-a">b</text>
          <path d="M 98 72 Q 186 138 267 126" className="fqa-stroke-a" strokeWidth="2.2" fill="none" markerEnd={`url(#${m.a})`} />
          <text x="182" y="134" className="fqa-txt-a">dl</text>
          {/* Normal step dn pointing toward higher potential */}
          <line x1="266" y1="42" x2="192" y2="42" className="fqa-stroke-d" strokeWidth="2" markerEnd={`url(#${m.d})`} />
          <text x="210" y="34" className="fqa-txt-d">dn 升势向</text>
        </g>
      );

    case 'ch12_conductor_shield':
      return (
        <g>
          {/* Thick conducting shell */}
          <circle cx="182" cy="96" r="74" className="fqa-tint-b fqa-stroke-ink" strokeWidth="2.2" />
          <circle cx="182" cy="96" r="44" className="fqa-fill-paper fqa-stroke-ink" strokeWidth="1.8" />
          {/* Dashed Gaussian surface inside conductor wall */}
          <circle cx="182" cy="96" r="59" className="fqa-stroke-d" strokeWidth="1.5" strokeDasharray="5 4" fill="none" />
          <text x="134" y="45" className="fqa-txt-d">E内 = 0</text>
          {/* Inner source charge +q */}
          <circle cx="182" cy="96" r="9" className="fqa-fill-a" />
          <text x="174" y="100" className="fqa-txt-paper">+q</text>
          {/* Inner wall induced charge -q */}
          <text x="148" y="76" className="fqa-txt-b">-</text>
          <text x="210" y="76" className="fqa-txt-b">-</text>
          <text x="148" y="122" className="fqa-txt-b">-</text>
          <text x="210" y="122" className="fqa-txt-b">-</text>
          <text x="266" y="42" className="fqa-txt-b">内壁 q内 = -q</text>
          {/* Outer wall charge Q + q */}
          <text x="115" y="99" className="fqa-txt-d">+</text>
          <text x="244" y="99" className="fqa-txt-d">+</text>
          <text x="178" y="34" className="fqa-txt-d">+</text>
          <text x="178" y="164" className="fqa-txt-d">+</text>
          <text x="266" y="72" className="fqa-txt-d">外壁 q外 = Q + q</text>
          {/* Surface normal E = sigma/eps0 */}
          <line x1="256" y1="112" x2="324" y2="128" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="272" y="148" className="fqa-txt-c">表面 E = σ / ε₀</text>
          <text x="272" y="168" className="fqa-txt-muted">导体为等势体</text>
        </g>
      );

    case 'ch12_dielectric_cap':
      return (
        <g>
          {/* Left plate +q0 */}
          <rect x="78" y="30" width="14" height="126" className="fqa-tint-a fqa-stroke-a" strokeWidth="1.8" />
          <text x="48" y="54" className="fqa-txt-a">+σ₀</text>
          <text x="52" y="74" className="fqa-txt-a">+q₀</text>
          {/* Right plate -q0 */}
          <rect x="272" y="30" width="14" height="126" className="fqa-tint-a fqa-stroke-a" strokeWidth="1.8" />
          <text x="294" y="54" className="fqa-txt-a">-σ₀</text>
          <text x="294" y="74" className="fqa-txt-a">-q₀</text>
          {/* Dielectric slab */}
          <rect x="118" y="36" width="128" height="114" className="fqa-tint-b fqa-stroke-b" strokeWidth="1.8" />
          <text x="166" y="56" className="fqa-txt-b">介质 εr</text>
          {/* Bound charges */}
          <text x="123" y="82" className="fqa-txt-d">-σ&apos;</text>
          <text x="123" y="114" className="fqa-txt-d">-</text>
          <text x="224" y="82" className="fqa-txt-d">+σ&apos;</text>
          <text x="231" y="114" className="fqa-txt-d">+</text>
          {/* Vectors D and E inside dielectric */}
          <line x1="146" y1="88" x2="218" y2="88" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="168" y="82" className="fqa-txt-c">D = σ₀</text>
          <line x1="154" y1="114" x2="206" y2="114" className="fqa-stroke-b" strokeWidth="2.2" markerEnd={`url(#${m.b})`} />
          <text x="156" y="132" className="fqa-txt-b">E = D / ε₀εr</text>
          {/* Dimension d */}
          <line x1="92" y1="170" x2="272" y2="170" className="fqa-stroke-b" strokeWidth="1.4" />
          <line x1="92" y1="164" x2="92" y2="176" className="fqa-stroke-b" strokeWidth="1.4" />
          <line x1="272" y1="164" x2="272" y2="176" className="fqa-stroke-b" strokeWidth="1.4" />
          <text x="162" y="185" className="fqa-txt-b">间距 d，面积 S</text>
        </g>
      );

    case 'ch13_biotsavart_arc':
      return (
        <g>
          {/* Left panel: Biot-Savart element */}
          <path d="M 38 152 Q 80 112 72 40" className="fqa-stroke-ink" strokeWidth="2.2" fill="none" />
          <line x1="70" y1="112" x2="76" y2="82" className="fqa-stroke-a" strokeWidth="3.2" markerEnd={`url(#${m.a})`} />
          <text x="30" y="96" className="fqa-txt-a">I dl</text>
          <line x1="74" y1="96" x2="156" y2="66" className="fqa-stroke-b" strokeWidth="2.2" markerEnd={`url(#${m.b})`} />
          <text x="112" y="72" className="fqa-txt-b">r, r̂</text>
          <path d="M 74 74 A 22 22 0 0 1 94 88" className="fqa-stroke-d" strokeWidth="1.8" fill="none" />
          <text x="86" y="66" className="fqa-txt-d">θ</text>
          <circle cx="164" cy="64" r="9" className="fqa-stroke-c" strokeWidth="2" fill="none" />
          <line x1="158" y1="58" x2="170" y2="70" className="fqa-stroke-c" strokeWidth="1.8" />
          <line x1="170" y1="58" x2="158" y2="70" className="fqa-stroke-c" strokeWidth="1.8" />
          <text x="148" y="48" className="fqa-txt-c">dB ⊗</text>

          {/* Divider */}
          <line x1="206" y1="22" x2="206" y2="172" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />

          {/* Right panel: Straight segment (d, theta1, theta2) + Arc (R, theta) */}
          <line x1="230" y1="44" x2="378" y2="44" className="fqa-stroke-a" strokeWidth="2.6" markerEnd={`url(#${m.a})`} />
          <text x="384" y="48" className="fqa-txt-a">I</text>
          <circle cx="298" cy="106" r="4" className="fqa-fill-c" />
          <text x="306" y="110" className="fqa-txt-c">P</text>
          <line x1="298" y1="106" x2="298" y2="44" className="fqa-stroke-d" strokeWidth="1.6" strokeDasharray="3 3" />
          <text x="303" y="80" className="fqa-txt-d">d</text>
          <line x1="230" y1="44" x2="298" y2="106" className="fqa-stroke-b" strokeWidth="1.4" />
          <line x1="366" y1="44" x2="298" y2="106" className="fqa-stroke-b" strokeWidth="1.4" />
          <text x="242" y="62" className="fqa-txt-d">θ₁</text>
          <text x="358" y="62" className="fqa-txt-d">θ₂</text>
          {/* Arc below */}
          <path d="M 250 156 A 52 52 0 0 1 346 156" className="fqa-stroke-c" strokeWidth="2.6" fill="none" />
          <line x1="298" y1="176" x2="250" y2="156" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="2 2" />
          <line x1="298" y1="176" x2="346" y2="156" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="2 2" />
          <text x="284" y="168" className="fqa-txt-c">R, θ弧</text>
        </g>
      );

    case 'ch13_ampere_loop':
      return (
        <g>
          {/* Oriented closed loop L */}
          <ellipse cx="182" cy="96" rx="108" ry="66" className="fqa-stroke-b" strokeWidth="2.4" fill="none" />
          {/* Tangent dl arrow */}
          <line x1="168" y1="30" x2="196" y2="30" className="fqa-stroke-b" strokeWidth="2.6" markerEnd={`url(#${m.b})`} />
          <text x="150" y="22" className="fqa-txt-b">环路 L, dl</text>
          {/* B tangent arrow at bottom */}
          <line x1="196" y1="162" x2="162" y2="162" className="fqa-stroke-c" strokeWidth="2.6" markerEnd={`url(#${m.c})`} />
          <text x="168" y="182" className="fqa-txt-c">B 或 H</text>
          {/* Inner current I1 (out of page, positive if CCW; here CW loop -> in is positive) */}
          <circle cx="142" cy="96" r="11" className="fqa-tint-a fqa-stroke-a" strokeWidth="2" />
          <line x1="136" y1="90" x2="148" y2="102" className="fqa-stroke-a" strokeWidth="2" />
          <line x1="148" y1="90" x2="136" y2="102" className="fqa-stroke-a" strokeWidth="2" />
          <text x="122" y="124" className="fqa-txt-a">I₁ 取正</text>
          {/* Inner current I2 (out of page, negative for CW loop) */}
          <circle cx="222" cy="96" r="11" className="fqa-tint-a fqa-stroke-a" strokeWidth="2" />
          <circle cx="222" cy="96" r="3.5" className="fqa-fill-a" />
          <text x="206" y="124" className="fqa-txt-a">I₂ 取负</text>
          {/* Outer current I3 */}
          <circle cx="348" cy="96" r="11" className="fqa-stroke-d" strokeWidth="2" fill="none" />
          <circle cx="348" cy="96" r="3.5" className="fqa-fill-d" />
          <text x="328" y="124" className="fqa-txt-d">I外</text>
          <text x="310" y="144" className="fqa-txt-muted">环流净贡献 0</text>
        </g>
      );

    case 'ch13_lorentz_orbit':
      return (
        <g>
          {/* Uniform B field dots (out of page, so +q moving +x feels downward Fm = q v x B toward center) */}
          {[56, 118, 180, 242].map((x) =>
            [42, 96, 150].map((y) => (
              <text key={`${x}-${y}`} x={x} y={y} className="fqa-txt-muted" opacity="0.55">⊙</text>
            )),
          )}
          <text x="28" y="28" className="fqa-txt-muted">B ⊙</text>
          {/* Circular orbit */}
          <circle cx="148" cy="96" r="56" className="fqa-stroke-d" strokeWidth="2" strokeDasharray="5 4" fill="none" />
          <circle cx="148" cy="96" r="3.5" className="fqa-fill-ink" />
          <line x1="148" y1="96" x2="102" y2="128" className="fqa-stroke-d" strokeWidth="1.8" />
          <text x="114" y="106" className="fqa-txt-d">R</text>
          {/* Charge +q on top */}
          <circle cx="148" cy="40" r="6" className="fqa-fill-a" />
          <text x="122" y="34" className="fqa-txt-a">+q, m</text>
          {/* Velocity v_perp tangent */}
          <line x1="154" y1="40" x2="212" y2="40" className="fqa-stroke-b" strokeWidth="2.4" markerEnd={`url(#${m.b})`} />
          <text x="218" y="44" className="fqa-txt-b">v⊥</text>
          {/* Centripetal Fm */}
          <line x1="148" y1="46" x2="148" y2="86" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="155" y="72" className="fqa-txt-c">Fm</text>
          {/* Right side: Helix pitch h */}
          <line x1="274" y1="22" x2="274" y2="172" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M 294 124 C 310 58, 336 58, 344 124 C 352 162, 376 162, 388 86" className="fqa-stroke-b" strokeWidth="2.2" fill="none" />
          <line x1="296" y1="46" x2="378" y2="46" className="fqa-stroke-muted" strokeWidth="1.5" markerEnd={`url(#${m.ink})`} />
          <text x="384" y="50" className="fqa-txt-muted">B</text>
          <line x1="316" y1="168" x2="368" y2="168" className="fqa-stroke-d" strokeWidth="1.8" />
          <line x1="316" y1="162" x2="316" y2="174" className="fqa-stroke-d" strokeWidth="1.6" />
          <line x1="368" y1="162" x2="368" y2="174" className="fqa-stroke-d" strokeWidth="1.6" />
          <text x="318" y="184" className="fqa-txt-d">螺距 h = v∥T</text>
        </g>
      );

    case 'ch13_hall_effect':
      return (
        <g>
          {/* Isometric Hall slab */}
          <polygon points="88,72 284,72 318,48 122,48" className="fqa-tint-b fqa-stroke-ink" strokeWidth="1.8" />
          <polygon points="88,72 284,72 284,132 88,132" className="fqa-fill-paper fqa-stroke-ink" strokeWidth="1.8" />
          <polygon points="284,72 318,48 318,108 284,132" className="fqa-tint-d fqa-stroke-ink" strokeWidth="1.8" />
          {/* Current I entering left */}
          <line x1="30" y1="102" x2="82" y2="102" className="fqa-stroke-a" strokeWidth="2.6" markerEnd={`url(#${m.a})`} />
          <text x="42" y="94" className="fqa-txt-a">I</text>
          {/* Magnetic field B downward through thickness d */}
          <line x1="196" y1="16" x2="196" y2="62" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="205" y="34" className="fqa-txt-c">B</text>
          {/* Dimension d (thickness along B) */}
          <line x1="334" y1="48" x2="334" y2="108" className="fqa-stroke-d" strokeWidth="1.8" />
          <line x1="328" y1="48" x2="340" y2="48" className="fqa-stroke-d" strokeWidth="1.6" />
          <line x1="328" y1="108" x2="340" y2="108" className="fqa-stroke-d" strokeWidth="1.6" />
          <text x="344" y="82" className="fqa-txt-d">厚度 d</text>
          <text x="344" y="98" className="fqa-txt-muted">沿 B 方向</text>
          {/* Dimension b (transverse width along Hall voltage) */}
          <line x1="292" y1="140" x2="326" y2="116" className="fqa-stroke-b" strokeWidth="1.8" />
          <text x="314" y="144" className="fqa-txt-b">宽度 b</text>
          {/* Carrier forces balance inside front face */}
          <circle cx="176" cy="102" r="5" className="fqa-fill-a" />
          <line x1="184" y1="102" x2="220" y2="102" className="fqa-stroke-a" strokeWidth="1.8" markerEnd={`url(#${m.a})`} />
          <text x="224" y="106" className="fqa-txt-a">vd</text>
          {/* Hall voltage UH across width b */}
          <text x="150" y="64" className="fqa-txt-c">+ + + 高势侧</text>
          <text x="148" y="152" className="fqa-txt-b">- - -  横向测得 UH = EH b</text>
        </g>
      );

    case 'ch13_ampere_force_media':
      return (
        <g>
          {/* Left: Curved wire with equivalent chord L_chord */}
          <text x="28" y="28" className="fqa-txt-muted">B ⊗</text>
          <path d="M 52 140 Q 98 44 176 92" className="fqa-stroke-ink" strokeWidth="2.4" fill="none" />
          <line x1="52" y1="140" x2="170" y2="94" className="fqa-stroke-a" strokeWidth="2.4" strokeDasharray="5 3" markerEnd={`url(#${m.a})`} />
          <text x="108" y="136" className="fqa-txt-a">L弦</text>
          <line x1="112" y1="116" x2="94" y2="66" className="fqa-stroke-c" strokeWidth="2.6" markerEnd={`url(#${m.c})`} />
          <text x="64" y="64" className="fqa-txt-c">F = I L弦×B</text>

          {/* Divider */}
          <line x1="210" y1="20" x2="210" y2="174" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />

          {/* Right: Current loop magnetic moment pm and torque M */}
          <ellipse cx="304" cy="108" rx="46" ry="20" transform="rotate(-24 304 108)" className="fqa-tint-b fqa-stroke-ink" strokeWidth="2" />
          <text x="334" y="136" className="fqa-txt-muted">面积 S, N匝</text>
          {/* B horizontal */}
          <line x1="304" y1="108" x2="394" y2="108" className="fqa-stroke-c" strokeWidth="2.2" markerEnd={`url(#${m.c})`} />
          <text x="398" y="112" className="fqa-txt-c">B</text>
          {/* pm normal */}
          <line x1="304" y1="108" x2="274" y2="38" className="fqa-stroke-b" strokeWidth="2.6" markerEnd={`url(#${m.b})`} />
          <text x="234" y="38" className="fqa-txt-b">pm = NIS n̂</text>
          {/* Angle theta */}
          <path d="M 336 108 A 32 32 0 0 0 291 79" className="fqa-stroke-d" strokeWidth="2" fill="none" />
          <text x="328" y="76" className="fqa-txt-d">θ, M = pm×B</text>
        </g>
      );

    case 'ch14_motional_rail':
      return (
        <g>
          {/* U-shaped rail */}
          <polyline points="236,42 52,42 52,148 236,148" className="fqa-stroke-ink" strokeWidth="2.4" fill="none" />
          <text x="34" y="98" className="fqa-txt-ink">R</text>
          <text x="92" y="74" className="fqa-txt-b">B ⊗</text>
          <text x="92" y="128" className="fqa-txt-b">B ⊗</text>
          {/* Sliding rod */}
          <line x1="176" y1="36" x2="176" y2="154" className="fqa-stroke-d" strokeWidth="4.2" />
          <text x="182" y="34" className="fqa-txt-c">+ 高电势</text>
          <text x="182" y="168" className="fqa-txt-muted">- 低电势</text>
          {/* Velocity v */}
          <line x1="178" y1="95" x2="234" y2="95" className="fqa-stroke-a" strokeWidth="2.6" markerEnd={`url(#${m.a})`} />
          <text x="238" y="99" className="fqa-txt-a">v</text>
          {/* v x B upward along rod */}
          <line x1="164" y1="126" x2="164" y2="62" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="122" y="99" className="fqa-txt-c">v×B</text>
          {/* Right: Rotating rod */}
          <line x1="274" y1="20" x2="274" y2="172" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="304" cy="138" r="4" className="fqa-fill-ink" />
          <text x="292" y="154" className="fqa-txt-ink">O</text>
          <line x1="304" y1="138" x2="378" y2="56" className="fqa-stroke-d" strokeWidth="3.2" />
          <text x="330" y="92" className="fqa-txt-d">L</text>
          <path d="M 358 104 A 56 56 0 0 0 342 66" className="fqa-stroke-a" strokeWidth="2" fill="none" markerEnd={`url(#${m.a})`} />
          <text x="364" y="108" className="fqa-txt-a">ω</text>
          <text x="292" y="176" className="fqa-txt-c">ε = ½ BωL²</text>
        </g>
      );

    case 'ch14_vortex_efield':
      return (
        <g>
          {/* Cylindrical changing B region radius R */}
          <circle cx="172" cy="96" r="52" className="fqa-tint-a fqa-stroke-b" strokeWidth="2.2" />
          <text x="150" y="92" className="fqa-txt-a">⊗ B(t)</text>
          <text x="140" y="110" className="fqa-txt-a">dB/dt &gt; 0</text>
          {/* Radius R */}
          <line x1="172" y1="96" x2="214" y2="66" className="fqa-stroke-b" strokeWidth="1.8" markerEnd={`url(#${m.b})`} />
          <text x="196" y="70" className="fqa-txt-b">R</text>
          {/* Inner vortex loop r < R */}
          <circle cx="172" cy="96" r="28" className="fqa-stroke-c" strokeWidth="1.8" strokeDasharray="4 3" fill="none" />
          {/* Outer vortex loop r > R */}
          <circle cx="172" cy="96" r="76" className="fqa-stroke-c" strokeWidth="2.2" fill="none" />
          {/* Tangent Ei arrow (CCW for increasing B into page) */}
          <line x1="186" y1="20" x2="152" y2="20" className="fqa-stroke-c" strokeWidth="2.6" markerEnd={`url(#${m.c})`} />
          <text x="96" y="24" className="fqa-txt-c">涡旋 Ei</text>
          {/* Distance r arrow */}
          <line x1="172" y1="96" x2="112" y2="142" className="fqa-stroke-d" strokeWidth="1.8" markerEnd={`url(#${m.d})`} />
          <text x="118" y="130" className="fqa-txt-d">r</text>
          {/* Right summary labels */}
          <text x="272" y="68" className="fqa-txt-c">柱内 r &lt; R：Ei ∝ r</text>
          <text x="272" y="102" className="fqa-txt-c">柱外 r &gt; R：Ei ∝ R²/r</text>
          <text x="272" y="136" className="fqa-txt-muted">楞次定律定绕向</text>
        </g>
      );

    case 'ch14_inductance_rl':
      return (
        <g>
          {/* Long solenoid outline */}
          <rect x="64" y="48" width="212" height="82" className="fqa-tint-d fqa-stroke-b" strokeWidth="1.8" />
          {/* Coil turns */}
          {[82, 106, 130, 154, 178, 202, 226, 250].map((x) => (
            <ellipse key={x} cx={x} cy="89" rx="8" ry="41" className="fqa-stroke-ink" strokeWidth="1.5" fill="none" />
          ))}
          {/* Secondary mutual coil wrapped around middle */}
          <rect x="142" y="38" width="56" height="102" className="fqa-stroke-c" strokeWidth="2.2" strokeDasharray="5 3" fill="none" />
          <text x="142" y="30" className="fqa-txt-c">副线圈 N₂ 互感 M</text>
          {/* Flux lines through core */}
          <line x1="40" y1="89" x2="310" y2="89" className="fqa-stroke-a" strokeWidth="2.2" markerEnd={`url(#${m.a})`} />
          <text x="316" y="93" className="fqa-txt-a">Φ, B = μnI₁</text>
          {/* Length l bracket */}
          <line x1="64" y1="158" x2="276" y2="158" className="fqa-stroke-b" strokeWidth="1.5" />
          <line x1="64" y1="152" x2="64" y2="164" className="fqa-stroke-b" strokeWidth="1.5" />
          <line x1="276" y1="152" x2="276" y2="164" className="fqa-stroke-b" strokeWidth="1.5" />
          <text x="128" y="176" className="fqa-txt-b">长度 l, 匝密度 n = N/l</text>
          {/* Cross section S label */}
          <text x="294" y="64" className="fqa-txt-d">截面 S</text>
          <text x="294" y="122" className="fqa-txt-d">体积 V = Sl</text>
          <text x="294" y="142" className="fqa-txt-c">储能 Wm = ½LI²</text>
        </g>
      );

    case 'ch14_maxwell_wave':
      return (
        <g>
          {/* Left: Charging capacitor displacement current */}
          <line x1="26" y1="96" x2="72" y2="96" className="fqa-stroke-a" strokeWidth="2.4" markerEnd={`url(#${m.a})`} />
          <text x="30" y="84" className="fqa-txt-a">Ic</text>
          <line x1="76" y1="46" x2="76" y2="146" className="fqa-stroke-ink" strokeWidth="3.2" />
          <line x1="146" y1="46" x2="146" y2="146" className="fqa-stroke-ink" strokeWidth="3.2" />
          <line x1="146" y1="96" x2="184" y2="96" className="fqa-stroke-a" strokeWidth="2.4" markerEnd={`url(#${m.a})`} />
          <line x1="84" y1="78" x2="136" y2="78" className="fqa-stroke-c" strokeWidth="1.8" strokeDasharray="3 2" markerEnd={`url(#${m.c})`} />
          <line x1="84" y1="114" x2="136" y2="114" className="fqa-stroke-c" strokeWidth="1.8" strokeDasharray="3 2" markerEnd={`url(#${m.c})`} />
          <text x="90" y="100" className="fqa-txt-a">Id = dΦD/dt</text>

          {/* Divider */}
          <line x1="202" y1="20" x2="202" y2="174" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />

          {/* Right: Orthogonal EM wave E, B, S/c */}
          <line x1="224" y1="108" x2="394" y2="108" className="fqa-stroke-d" strokeWidth="2.2" markerEnd={`url(#${m.d})`} />
          <text x="366" y="128" className="fqa-txt-d">c, S = E×H</text>
          {/* E wave vertical */}
          <path d="M 228 108 Q 258 32 288 108 Q 318 176 348 108" className="fqa-stroke-c" strokeWidth="2.4" fill="none" />
          <line x1="258" y1="108" x2="258" y2="54" className="fqa-stroke-c" strokeWidth="2" markerEnd={`url(#${m.c})`} />
          <text x="252" y="42" className="fqa-txt-c">E</text>
          {/* B wave oblique perspective */}
          <path d="M 228 108 Q 272 134 288 108 Q 304 82 348 108" className="fqa-stroke-b" strokeWidth="2.2" strokeDasharray="4 2" fill="none" />
          <line x1="258" y1="108" x2="274" y2="124" className="fqa-stroke-b" strokeWidth="2" markerEnd={`url(#${m.b})`} />
          <text x="274" y="142" className="fqa-txt-b">B</text>
        </g>
      );

    default:
      return null;
  }
}
