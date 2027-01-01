import type { ReactNode } from 'react';
import type { FormulaAtlasKind } from './formulaQuantityData';
import type { SvgMarkerIds } from './FormulaQuantitySvgEm';

export function renderModernQuantitySvg(kind: FormulaAtlasKind, m: SvgMarkerIds): ReactNode {
  switch (kind) {
    case 'ch15_spacetime_lorentz':
      return (
        <g>
          {/* Rest frame S' rod of proper length l0 */}
          <text x="24" y="34" className="fqa-txt-ink">静止系 S&apos;：原长 l₀</text>
          <rect x="44" y="44" width="142" height="18" className="fqa-tint-b fqa-stroke-b" strokeWidth="2" />
          <text x="106" y="57" className="fqa-txt-b">l₀</text>
          {/* Transverse height h0 unchanged */}
          <line x1="196" y1="44" x2="196" y2="62" className="fqa-stroke-d" strokeWidth="2" />
          <text x="204" y="57" className="fqa-txt-d">横向 h₀ 不变</text>

          {/* Moving frame S contracted length l = l0/gamma */}
          <text x="24" y="102" className="fqa-txt-ink">运动系 S：收缩长度 l = l₀/γ</text>
          <rect x="44" y="112" width="90" height="18" className="fqa-tint-a fqa-stroke-a" strokeWidth="2" />
          <text x="82" y="125" className="fqa-txt-a">l</text>
          <line x1="142" y1="121" x2="196" y2="121" className="fqa-stroke-a" strokeWidth="2.4" markerEnd={`url(#${m.a})`} />
          <text x="202" y="125" className="fqa-txt-a">v</text>

          {/* Right: Light clock time dilation */}
          <line x1="268" y1="18" x2="268" y2="174" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="292" y1="44" x2="386" y2="44" className="fqa-stroke-ink" strokeWidth="2.4" />
          <line x1="292" y1="138" x2="386" y2="138" className="fqa-stroke-ink" strokeWidth="2.4" />
          {/* Proper time vertical bounce */}
          <line x1="306" y1="136" x2="306" y2="48" className="fqa-stroke-b" strokeWidth="2" markerEnd={`url(#${m.b})`} />
          <text x="284" y="96" className="fqa-txt-b">Δτ</text>
          {/* Dilated time diagonal path */}
          <polyline points="326,136 354,48 380,136" className="fqa-stroke-c" strokeWidth="2.2" fill="none" markerEnd={`url(#${m.c})`} />
          <text x="358" y="96" className="fqa-txt-c">Δt = γΔτ</text>
          <text x="286" y="164" className="fqa-txt-muted">同地最短为原时</text>
        </g>
      );

    case 'ch15_vel_doppler':
      return (
        <g>
          {/* Frame S ground line */}
          <line x1="26" y1="146" x2="246" y2="146" className="fqa-stroke-ink" strokeWidth="2" />
          <text x="26" y="166" className="fqa-txt-ink">地面参考系 S</text>
          {/* Moving frame S' box */}
          <rect x="64" y="64" width="154" height="66" className="fqa-tint-a fqa-stroke-a" strokeWidth="1.8" />
          <text x="72" y="82" className="fqa-txt-a">运动系 S&apos;，速度 v</text>
          <line x1="218" y1="100" x2="254" y2="100" className="fqa-stroke-a" strokeWidth="2.4" markerEnd={`url(#${m.a})`} />
          {/* Particle inside S' */}
          <circle cx="110" cy="108" r="5.5" className="fqa-fill-b" />
          <line x1="116" y1="108" x2="178" y2="108" className="fqa-stroke-b" strokeWidth="2.2" markerEnd={`url(#${m.b})`} />
          <text x="142" y="100" className="fqa-txt-b">u&apos;x</text>
          {/* Combined ux below */}
          <line x1="70" y1="36" x2="206" y2="36" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="80" y="26" className="fqa-txt-c">合成速度 ux &lt; c</text>

          {/* Divider */}
          <line x1="268" y1="20" x2="268" y2="174" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />

          {/* Right: Doppler wavefronts */}
          <circle cx="332" cy="94" r="5" className="fqa-fill-a" />
          <circle cx="338" cy="94" r="18" className="fqa-stroke-d" strokeWidth="1.5" fill="none" />
          <circle cx="344" cy="94" r="34" className="fqa-stroke-d" strokeWidth="1.5" fill="none" />
          <circle cx="350" cy="94" r="50" className="fqa-stroke-d" strokeWidth="1.5" fill="none" />
          <text x="292" y="34" className="fqa-txt-d">蓝移 ν &gt; ν₀</text>
          <text x="292" y="168" className="fqa-txt-muted">远离则红移 ν &lt; ν₀</text>
        </g>
      );

    case 'ch15_energy_momentum':
      return (
        <g>
          {/* Right triangle: base m0 c^2, height pc, hypotenuse E */}
          <polygon points="74,154 274,154 274,40" className="fqa-tint-b" />
          {/* Base leg m0 c^2 */}
          <line x1="74" y1="154" x2="274" y2="154" className="fqa-stroke-b" strokeWidth="3" />
          <text x="136" y="174" className="fqa-txt-b">静能 E₀ = m₀c²</text>
          {/* Vertical leg pc */}
          <line x1="274" y1="154" x2="274" y2="40" className="fqa-stroke-a" strokeWidth="3" />
          <text x="284" y="102" className="fqa-txt-a">动量项 pc</text>
          {/* Hypotenuse E */}
          <line x1="74" y1="154" x2="274" y2="40" className="fqa-stroke-c" strokeWidth="3.2" />
          <text x="114" y="84" className="fqa-txt-c">总能 E = γm₀c²</text>
          {/* Right angle symbol */}
          <rect x="260" y="140" width="14" height="14" fill="none" className="fqa-stroke-ink" strokeWidth="1.5" />
          {/* Kinetic energy arc marking E - E0 */}
          <path d="M 274 154 A 200 200 0 0 0 248 56" className="fqa-stroke-d" strokeWidth="1.8" strokeDasharray="4 3" fill="none" />
          <text x="284" y="54" className="fqa-txt-d">Ek = E - E₀</text>
          <text x="284" y="72" className="fqa-txt-muted">= (γ - 1)m₀c²</text>
        </g>
      );

    case 'ch16_blackbody_photo':
      return (
        <g>
          {/* Left: Phototube cathode + incident photon + ejected electron */}
          <rect x="34" y="38" width="14" height="114" className="fqa-tint-d fqa-stroke-ink" strokeWidth="2" />
          <text x="22" y="168" className="fqa-txt-d">金属阴极 W₀</text>
          {/* Anode */}
          <rect x="172" y="38" width="10" height="114" className="fqa-tint-b fqa-stroke-ink" strokeWidth="1.8" />
          <text x="156" y="168" className="fqa-txt-b">反向 Ua</text>
          {/* Incident photon wavy line */}
          <path d="M 118 28 Q 108 42 96 48 Q 84 54 74 68 L 54 84" className="fqa-stroke-a" strokeWidth="2.4" fill="none" markerEnd={`url(#${m.a})`} />
          <text x="110" y="28" className="fqa-txt-a">光子 hν</text>
          {/* Ejected photoelectron */}
          <circle cx="76" cy="108" r="5" className="fqa-fill-c" />
          <line x1="82" y1="108" x2="152" y2="108" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="86" y="130" className="fqa-txt-c">光电子 Ek,max</text>

          {/* Divider */}
          <line x1="210" y1="20" x2="210" y2="174" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />

          {/* Right: Ek,max vs nu linear plot */}
          <line x1="234" y1="132" x2="394" y2="132" className="fqa-stroke-ink" strokeWidth="1.6" markerEnd={`url(#${m.ink})`} />
          <line x1="246" y1="168" x2="246" y2="26" className="fqa-stroke-ink" strokeWidth="1.6" markerEnd={`url(#${m.ink})`} />
          <text x="386" y="148" className="fqa-txt-ink">ν</text>
          <text x="254" y="34" className="fqa-txt-c">Ek,max</text>
          {/* Dashed intercept to -W0 and solid line above nu0 */}
          <line x1="246" y1="160" x2="288" y2="132" className="fqa-stroke-d" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="288" y1="132" x2="378" y2="72" className="fqa-stroke-c" strokeWidth="2.6" />
          <circle cx="288" cy="132" r="4" className="fqa-fill-d" />
          <text x="282" y="150" className="fqa-txt-d">ν₀</text>
          <text x="218" y="166" className="fqa-txt-d">-W₀</text>
          <text x="318" y="72" className="fqa-txt-c">斜率 = h</text>
        </g>
      );

    case 'ch16_compton':
      return (
        <g>
          {/* Horizontal axis */}
          <line x1="34" y1="98" x2="386" y2="98" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="4 4" />
          {/* Incident photon */}
          <path d="M 40 98 Q 52 86 64 98 Q 76 110 88 98 Q 100 86 112 98 L 166 98" className="fqa-stroke-a" strokeWidth="2.5" fill="none" markerEnd={`url(#${m.a})`} />
          <text x="48" y="78" className="fqa-txt-a">入射光子 λ₀, p₀</text>
          {/* Stationary electron */}
          <circle cx="178" cy="98" r="8" className="fqa-tint-b fqa-stroke-b" strokeWidth="2.2" />
          <text x="156" y="126" className="fqa-txt-b">静止电子 m₀</text>
          {/* Scattered photon at angle phi */}
          <line x1="184" y1="93" x2="322" y2="34" className="fqa-stroke-c" strokeWidth="2.5" markerEnd={`url(#${m.c})`} />
          <text x="290" y="28" className="fqa-txt-c">散射光子 λ = λ₀+Δλ</text>
          {/* Angle phi arc */}
          <path d="M 226 98 A 48 48 0 0 0 220 78" className="fqa-stroke-c" strokeWidth="2" fill="none" />
          <text x="234" y="84" className="fqa-txt-c">φ</text>
          {/* Recoil electron at angle theta */}
          <line x1="184" y1="103" x2="314" y2="156" className="fqa-stroke-d" strokeWidth="2.4" markerEnd={`url(#${m.d})`} />
          <text x="304" y="172" className="fqa-txt-d">反冲电子 pe</text>
          {/* Angle theta arc */}
          <path d="M 226 98 A 48 48 0 0 1 221 117" className="fqa-stroke-d" strokeWidth="2" fill="none" />
          <text x="234" y="122" className="fqa-txt-d">θ</text>
        </g>
      );

    case 'ch16_bohr_hydrogen':
      return (
        <g>
          {/* Energy levels n = 1, 2, 3, 4, inf */}
          <line x1="46" y1="26" x2="274" y2="26" className="fqa-stroke-muted" strokeWidth="1.4" strokeDasharray="4 3" />
          <text x="282" y="30" className="fqa-txt-muted">n=∞  0 eV</text>

          <line x1="46" y1="48" x2="274" y2="48" className="fqa-stroke-b" strokeWidth="1.8" />
          <text x="282" y="52" className="fqa-txt-b">n=4  -0.85 eV</text>

          <line x1="46" y1="74" x2="274" y2="74" className="fqa-stroke-b" strokeWidth="1.8" />
          <text x="282" y="78" className="fqa-txt-b">n=3  -1.51 eV</text>

          <line x1="46" y1="112" x2="274" y2="112" className="fqa-stroke-b" strokeWidth="2" />
          <text x="282" y="116" className="fqa-txt-b">n=2  -3.40 eV</text>

          <line x1="46" y1="166" x2="274" y2="166" className="fqa-stroke-ink" strokeWidth="2.6" />
          <text x="282" y="170" className="fqa-txt-ink">n=1  -13.6 eV</text>

          {/* Lyman transition -> k=1 */}
          <line x1="92" y1="112" x2="92" y2="160" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="58" y="144" className="fqa-txt-c">赖曼 k=1</text>

          {/* Balmer transition -> k=2 */}
          <line x1="166" y1="74" x2="166" y2="106" className="fqa-stroke-a" strokeWidth="2.4" markerEnd={`url(#${m.a})`} />
          <line x1="184" y1="48" x2="184" y2="106" className="fqa-stroke-a" strokeWidth="2.4" markerEnd={`url(#${m.a})`} />
          <text x="144" y="130" className="fqa-txt-a">巴耳末 k=2</text>

          {/* Paschen transition -> k=3 */}
          <line x1="238" y1="48" x2="238" y2="69" className="fqa-stroke-d" strokeWidth="2.2" markerEnd={`url(#${m.d})`} />
          <text x="218" y="92" className="fqa-txt-d">帕邢 k=3</text>
        </g>
      );

    case 'ch16_wave_uncertainty':
      return (
        <g>
          {/* Incident de Broglie plane wave */}
          {[42, 62, 82].map((x) => (
            <line key={x} x1={x} y1="54" x2={x} y2="138" className="fqa-stroke-a" strokeWidth="2" />
          ))}
          <text x="34" y="42" className="fqa-txt-a">物质波 λ = h/p</text>
          {/* Slit wall with opening Delta x */}
          <rect x="128" y="20" width="12" height="54" className="fqa-fill-ink" />
          <rect x="128" y="118" width="12" height="54" className="fqa-fill-ink" />
          <line x1="118" y1="74" x2="118" y2="118" className="fqa-stroke-b" strokeWidth="2" />
          <text x="90" y="100" className="fqa-txt-b">Δx</text>
          {/* Diffraction cone */}
          <line x1="140" y1="96" x2="342" y2="96" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="4 4" />
          <line x1="140" y1="96" x2="334" y2="42" className="fqa-stroke-c" strokeWidth="2.2" markerEnd={`url(#${m.c})`} />
          <line x1="140" y1="96" x2="334" y2="150" className="fqa-stroke-c" strokeWidth="2.2" markerEnd={`url(#${m.c})`} />
          {/* Screen intensity envelope */}
          <path d="M 342 36 C 350 72, 392 84, 392 96 C 392 108, 350 120, 342 156" className="fqa-tint-c fqa-stroke-c" strokeWidth="2" />
          <line x1="342" y1="26" x2="342" y2="168" className="fqa-stroke-ink" strokeWidth="1.6" />
          {/* Transverse momentum spread Delta px */}
          <line x1="258" y1="96" x2="258" y2="66" className="fqa-stroke-c" strokeWidth="2.4" markerEnd={`url(#${m.c})`} />
          <text x="264" y="74" className="fqa-txt-c">Δpx = p sinθ</text>
          <text x="192" y="176" className="fqa-txt-d">缝 Δx 越窄，Δpx 展宽越大</text>
        </g>
      );

    case 'ch16_well_tunnel_osc':
      return (
        <g>
          {/* Left: 1D infinite square well [0, a] */}
          <polyline points="42,28 42,152 192,152 192,28" className="fqa-stroke-ink" strokeWidth="2.4" fill="none" />
          <text x="36" y="168" className="fqa-txt-b">0</text>
          <text x="188" y="168" className="fqa-txt-b">a</text>
          <text x="96" y="178" className="fqa-txt-b">势阱宽度 a</text>
          {/* Standing wave n=1 */}
          <path d="M 42 152 Q 117 44 192 152" className="fqa-stroke-a" strokeWidth="2.4" fill="none" />
          <text x="100" y="54" className="fqa-txt-a">ψ₁(x)</text>
          {/* Shaded probability region [x1, x2] under |psi|^2 */}
          <path d="M 86 152 L 86 106 Q 117 88 148 106 L 148 152 Z" className="fqa-tint-c fqa-stroke-c" strokeWidth="1.5" />
          <text x="96" y="142" className="fqa-txt-c">P = ∫|ψ|²dx</text>

          {/* Divider */}
          <line x1="224" y1="20" x2="224" y2="174" className="fqa-stroke-rule" strokeWidth="1" strokeDasharray="3 3" />

          {/* Right: Barrier tunneling */}
          <rect x="292" y="52" width="46" height="100" className="fqa-tint-d fqa-stroke-d" strokeWidth="1.8" />
          <text x="302" y="44" className="fqa-txt-d">势垒 U₀</text>
          <line x1="242" y1="98" x2="394" y2="98" className="fqa-stroke-muted" strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="242" y="90" className="fqa-txt-ink">E &lt; U₀</text>
          {/* Incident wave -> exponential decay -> transmitted wave */}
          <path d="M 240 116 Q 254 80 268 116 Q 280 144 292 104 C 306 106, 322 118, 338 122 Q 354 114 370 124 Q 382 130 394 120" className="fqa-stroke-c" strokeWidth="2.3" fill="none" />
          <text x="334" y="156" className="fqa-txt-c">透射率 T ∝ e⁻²ᵏᵃ</text>
        </g>
      );

    case 'ch16_operators_qnum':
      return (
        <g>
          {/* z-axis */}
          <line x1="136" y1="168" x2="136" y2="24" className="fqa-stroke-ink" strokeWidth="2" markerEnd={`url(#${m.ink})`} />
          <text x="142" y="28" className="fqa-txt-ink">外磁场 z 轴</text>
          {/* Precession cone ellipse for l=1, ml=+1 */}
          <ellipse cx="136" cy="54" rx="54" ry="12" className="fqa-stroke-b" strokeWidth="1.6" strokeDasharray="4 3" fill="none" />
          {/* Angular momentum vector L for ml = +1, 0, -1 */}
          <line x1="136" y1="112" x2="190" y2="54" className="fqa-stroke-b" strokeWidth="2.6" markerEnd={`url(#${m.b})`} />
          <text x="196" y="58" className="fqa-txt-b">L = √l(l+1) ħ</text>
          <line x1="136" y1="112" x2="212" y2="112" className="fqa-stroke-b" strokeWidth="1.8" strokeDasharray="3 2" markerEnd={`url(#${m.b})`} />
          <line x1="136" y1="112" x2="190" y2="166" className="fqa-stroke-b" strokeWidth="1.8" strokeDasharray="3 2" markerEnd={`url(#${m.b})`} />
          {/* Projection lines to Lz */}
          <line x1="190" y1="54" x2="136" y2="54" className="fqa-stroke-c" strokeWidth="1.4" strokeDasharray="3 2" />
          <circle cx="136" cy="54" r="4" className="fqa-fill-c" />
          <circle cx="136" cy="112" r="4" className="fqa-fill-c" />
          <circle cx="136" cy="166" r="4" className="fqa-fill-c" />
          <text x="64" y="58" className="fqa-txt-c">Lz = +ħ</text>
          <text x="72" y="116" className="fqa-txt-c">Lz = 0</text>
          <text x="66" y="170" className="fqa-txt-c">Lz = -ħ</text>
          {/* Right summary rules */}
          <text x="242" y="54" className="fqa-txt-ink">n = 1, 2, 3...</text>
          <text x="242" y="84" className="fqa-txt-b">l = 0, 1... n-1</text>
          <text x="242" y="114" className="fqa-txt-c">ml = 0, ±1... ±l</text>
          <text x="242" y="144" className="fqa-txt-a">ms = ±½，[x̂, p̂x] = iħ</text>
          <text x="242" y="170" className="fqa-txt-muted">壳层简并度 2n²</text>
        </g>
      );

    case 'ch17_laser':
      return (
        <g>
          {/* Left: 3-level pumping & population inversion */}
          <line x1="34" y1="42" x2="166" y2="42" className="fqa-stroke-b" strokeWidth="2" />
          <text x="172" y="46" className="fqa-txt-b">E₃ 泵浦态</text>
          <line x1="34" y1="84" x2="166" y2="84" className="fqa-stroke-a" strokeWidth="2.8" />
          <text x="172" y="88" className="fqa-txt-a">E₂ 亚稳态 N₂ 多</text>
          <line x1="34" y1="154" x2="166" y2="154" className="fqa-stroke-ink" strokeWidth="2.4" />
          <text x="172" y="158" className="fqa-txt-ink">E₁ 基态 N₁ 少</text>
          {/* Pump up arrow */}
          <line x1="62" y1="152" x2="62" y2="48" className="fqa-stroke-b" strokeWidth="2.2" markerEnd={`url(#${m.b})`} />
          <text x="34" y="116" className="fqa-txt-b">泵浦</text>
          {/* Fast decay E3 -> E2 */}
          <line x1="106" y1="44" x2="106" y2="78" className="fqa-stroke-muted" strokeWidth="1.8" strokeDasharray="3 2" markerEnd={`url(#${m.ink})`} />
          {/* Stimulated emission E2 -> E1 */}
          <line x1="138" y1="86" x2="138" y2="148" className="fqa-stroke-c" strokeWidth="2.6" markerEnd={`url(#${m.c})`} />
          <text x="90" y="132" className="fqa-txt-c">受激 hν</text>

          {/* Right: Optical resonator cavity */}
          <rect x="278" y="48" width="8" height="96" className="fqa-fill-ink" />
          <text x="270" y="38" className="fqa-txt-d">M₁全反</text>
          <rect x="372" y="48" width="6" height="96" className="fqa-tint-d fqa-stroke-d" strokeWidth="1.8" />
          <text x="356" y="38" className="fqa-txt-d">M₂半透</text>
          {/* Active medium */}
          <rect x="294" y="64" width="70" height="64" className="fqa-tint-a fqa-stroke-a" strokeWidth="1.4" />
          <line x1="292" y1="96" x2="408" y2="96" className="fqa-stroke-c" strokeWidth="2.6" markerEnd={`url(#${m.c})`} />
          <text x="304" y="90" className="fqa-txt-c">激光放大</text>
          {/* Cavity length L */}
          <line x1="286" y1="160" x2="372" y2="160" className="fqa-stroke-d" strokeWidth="1.6" />
          <text x="294" y="176" className="fqa-txt-d">腔长 L，Δν=c/2L</text>
        </g>
      );

    case 'ch17_band':
      return (
        <g>
          {/* Intrinsic semiconductor */}
          <rect x="34" y="28" width="94" height="36" className="fqa-tint-c fqa-stroke-c" strokeWidth="1.8" />
          <text x="54" y="50" className="fqa-txt-c">导带 Ec</text>
          <rect x="34" y="120" width="94" height="44" className="fqa-tint-b fqa-stroke-b" strokeWidth="1.8" />
          <text x="54" y="146" className="fqa-txt-b">价带 Ev</text>
          {/* Band gap Eg arrow */}
          <line x1="81" y1="118" x2="81" y2="68" className="fqa-stroke-a" strokeWidth="2.2" markerEnd={`url(#${m.a})`} />
          <text x="88" y="96" className="fqa-txt-a">禁带 Eg</text>
          <text x="48" y="182" className="fqa-txt-ink">本征半导体</text>

          {/* N-type donor Ed */}
          <rect x="164" y="28" width="94" height="36" className="fqa-tint-c fqa-stroke-c" strokeWidth="1.8" />
          <text x="194" y="50" className="fqa-txt-c">导带</text>
          <line x1="170" y1="78" x2="252" y2="78" className="fqa-stroke-d" strokeWidth="2.2" strokeDasharray="5 3" />
          <text x="170" y="96" className="fqa-txt-d">施主 Ed 供电子</text>
          <rect x="164" y="120" width="94" height="44" className="fqa-tint-b fqa-stroke-b" strokeWidth="1.8" />
          <text x="194" y="146" className="fqa-txt-b">价带</text>
          <text x="176" y="182" className="fqa-txt-ink">N 型半导体</text>

          {/* P-type acceptor Ea */}
          <rect x="294" y="28" width="94" height="36" className="fqa-tint-c fqa-stroke-c" strokeWidth="1.8" />
          <text x="324" y="50" className="fqa-txt-c">导带</text>
          <line x1="300" y1="106" x2="382" y2="106" className="fqa-stroke-d" strokeWidth="2.2" strokeDasharray="5 3" />
          <text x="300" y="98" className="fqa-txt-d">受主 Ea 供空穴</text>
          <rect x="294" y="120" width="94" height="44" className="fqa-tint-b fqa-stroke-b" strokeWidth="1.8" />
          <text x="324" y="146" className="fqa-txt-b">价带</text>
          <text x="306" y="182" className="fqa-txt-ink">P 型半导体</text>
        </g>
      );

    default:
      return null;
  }
}
