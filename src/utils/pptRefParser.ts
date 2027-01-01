export interface ParsedPptChip {
  docFile: string;
  slideNum: number;
  label: string;
}

const DECK_LABELS: Record<string, string> = {
  'Electrostatic_Field_1.pdf': '11-1 静电场与场强',
  'jingdianchang2.pdf': '11-2 高斯定理',
  'jingdianchang3.pdf': '11-3 电势与梯度',
  'RC_01_JingDianChang_Summary_Part1_20260921.pdf': '雨课堂 静电场小结(上)',
  'RC_02_JingDianChang_Summary_Part2_20260924.pdf': '雨课堂 静电场小结(下)',
  'daotidianjiezhi1.pdf': '12-1 导体静电平衡',
  'daotidianjiezhi2.pdf': '12-2 电介质与D矢量',
  'daotidianjiezhi3.pdf': '12-3 电容与电场能',
  'RC_03_Ch13_1_Current_Density_20260924.pdf': '雨课堂 13-1 电流密度',
  'cichang1.pdf': '13-1 毕奥-萨伐尔定律',
  'cichang2.pdf': '13-2 安培环路定理',
  'cichang3.pdf': '13-3 磁场力与磁力矩',
  'cichang4cijiezhi.pdf': '13-4 磁介质与H矢量',
  'cichangxiaojiexitike.pdf': '13-5 磁场小结习题课',
  'dianciganying1.pdf': '14-1 电磁感应与电动势',
  'dianciganying2.pdf': '14-2 自感互感与磁能',
  'dianciganying3.pdf': '14-3 位移电流与麦克斯韦',
  'RC_04_Ch14_4_Magnetic_Energy_20261029.pdf': '雨课堂 14-4 磁场能量',
  'RC_05_Ch14_5_Displacement_Current_Maxwell_20261102.pdf': '雨课堂 14-5 位移电流',
  'RC_06_Ch14_6_EM_Waves_20261102.pdf': '雨课堂 14-6 电磁波',
  'RC_07_Ch13_14_Magnetic_Induction_Summary_20261102.pdf': '雨课堂 磁场电磁感应小结',
  'xiangduilun1.pdf': '15-1 相对论时空观',
  'xiangduilun2.pdf': '15-2 洛伦兹变换',
  'xiangduilun3.pdf': '15-3 相对论动力学',
  'liangzi1.pdf': '16-1 黑体辐射与光电效应',
  'liangzi2.pdf': '16-2 康普顿与玻尔理论',
  'liangzi3.pdf': '16-3 德布罗意波',
  'liangzi4.pdf': '16-4 波函数与薛定谔方程',
  'liangzi5.pdf': '16-5 氢原子与自旋',
  'RC_08_Ch16_Quantum1_2026_20261129.pdf': '雨课堂 量子1(2026)',
  'RC_09_Ch16_Quantum2_2026_20261129.pdf': '雨课堂 量子2(2026)',
  'RC_10_Ch16_Quantum2_WaveFunc_20261206.pdf': '雨课堂 量子2 不确定关系与波函数',
  'RC_11_Ch16_Quantum2_Schrodinger_Well_Harmonic_20261213.pdf': '雨课堂 量子2 薛定谔方程与势阱',
  'RC_12_Ch16_Quantum2_Operators_Degeneracy_20261220.pdf': '雨课堂 量子2 算符对易与简并度',
  'jiguang.pdf': '17-1 激光原理',
  'gutidenengdaijiegou.pdf': '17-2 固体能带结构',
};

const RC_SHORT_TO_PDF: Record<string, string> = {
  RC_01: 'RC_01_JingDianChang_Summary_Part1_20260921.pdf',
  RC_02: 'RC_02_JingDianChang_Summary_Part2_20260924.pdf',
  RC_03: 'RC_03_Ch13_1_Current_Density_20260924.pdf',
  RC_04: 'RC_04_Ch14_4_Magnetic_Energy_20261029.pdf',
  RC_05: 'RC_05_Ch14_5_Displacement_Current_Maxwell_20261102.pdf',
  RC_06: 'RC_06_Ch14_6_EM_Waves_20261102.pdf',
  RC_07: 'RC_07_Ch13_14_Magnetic_Induction_Summary_20261102.pdf',
  RC_08: 'RC_08_Ch16_Quantum1_2026_20261129.pdf',
  RC_09: 'RC_09_Ch16_Quantum2_2026_20261129.pdf',
  RC_10: 'RC_10_Ch16_Quantum2_WaveFunc_20261206.pdf',
  RC_11: 'RC_11_Ch16_Quantum2_Schrodinger_Well_Harmonic_20261213.pdf',
  RC_12: 'RC_12_Ch16_Quantum2_Operators_Degeneracy_20261220.pdf',
};

const CHAPTER_TO_DECK: Record<string, string> = {
  ch11: 'jingdianchang2.pdf',
  ch12: 'daotidianjiezhi1.pdf',
  ch13: 'cichang2.pdf',
  ch14: 'dianciganying1.pdf',
  ch15: 'xiangduilun2.pdf',
  ch16: 'liangzi2.pdf',
  ch17: 'gutidenengdaijiegou.pdf',
};

export function parsePptRefChips(refText: string, chapterId: string): ParsedPptChip[] {
  const chips: ParsedPptChip[] = [];
  const seen = new Set<string>();

  const re =
    /([A-Za-z0-9_.\-]+\.(?:pdf|pptx?))(?:\s*[PS](\d+)(?:[–-](?:[PS])?(\d+))?)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(refText)) !== null) {
    const docFile = m[1];
    if (!DECK_LABELS[docFile]) continue;
    const shortName = DECK_LABELS[docFile];
    const slideNum = m[2] ? parseInt(m[2], 10) : 1;
    const rangeEnd = m[3] ? `~${parseInt(m[3], 10)}` : '';
    const key = `${docFile}:${slideNum}`;
    if (seen.has(key)) continue;
    seen.add(key);
    chips.push({
      docFile,
      slideNum,
      label: m[2] ? `${shortName} 第${slideNum}${rangeEnd}页` : `${shortName} 首页`,
    });
  }

  // Also recognize shorthand RC_10 / RC_11 / RC_12 references when full .pdf filename is abbreviated
  const shortRe = /\b(RC_(?:0[1-9]|1[0-2]))(?:\s*[/,、]\s*(?:RC_)?(0[1-9]|1[0-2]))?/g;
  let sm: RegExpExecArray | null;
  while ((sm = shortRe.exec(refText)) !== null) {
    const codes = [sm[1]];
    if (sm[2]) codes.push(`RC_${sm[2]}`);
    for (const code of codes) {
      const docFile = RC_SHORT_TO_PDF[code];
      if (!docFile || !DECK_LABELS[docFile]) continue;
      const key = `${docFile}:1`;
      if (seen.has(key) || chips.some((c) => c.docFile === docFile)) continue;
      seen.add(key);
      chips.push({
        docFile,
        slideNum: 1,
        label: `${DECK_LABELS[docFile]} 首页`,
      });
    }
  }

  if (chips.length === 0) {
    const fallbackDeck = CHAPTER_TO_DECK[chapterId] ?? 'Electrostatic_Field_1.pdf';
    const shortName = DECK_LABELS[fallbackDeck] ?? fallbackDeck;
    chips.push({
      docFile: fallbackDeck,
      slideNum: 1,
      label: `${shortName} 第1页`,
    });
  }

  return chips.slice(0, 3);
}
