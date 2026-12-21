export * from './examCramDataCore';
export * from './examCramDataPlaybook';

import {
  CRAM_COMPARE_TABLES,
  CRAM_CONCLUSIONS,
  CRAM_CONSTANTS,
  CRAM_FORMULAS,
} from './examCramDataCore';
import {
  CRAM_ESSAYS,
  CRAM_TEMPLATES,
  CRAM_TRAPS,
  CRAM_TRIGGERS,
} from './examCramDataPlaybook';

export type CramSectionKey =
  | 'all'
  | 'formulas'
  | 'constants'
  | 'conclusions'
  | 'qualitative'
  | 'templates'
  | 'essays'
  | 'triggers'
  | 'traps';

export const CRAM_SECTIONS: Array<{
  id: CramSectionKey;
  label: string;
  shortLabel: string;
  desc: string;
  count: number;
}> = [
  {
    id: 'all',
    label: '全部高回报必背',
    shortLabel: '全部',
    desc: '第 11–17 章所有公式、常数单位、二级结论、模板与坑点一站全览',
    count:
      CRAM_FORMULAS.length +
      CRAM_CONSTANTS.length +
      CRAM_CONCLUSIONS.length +
      CRAM_COMPARE_TABLES.length +
      CRAM_TEMPLATES.length +
      CRAM_ESSAYS.length +
      CRAM_TRIGGERS.length +
      CRAM_TRAPS.length,
  },
  {
    id: 'formulas',
    label: '核心公式总表',
    shortLabel: '核心公式',
    desc: '第 11–17 章 34 组必背主方程与适用边界（含对易关系、简并度、隧道与谐振子）',
    count: CRAM_FORMULAS.length,
  },
  {
    id: 'constants',
    label: '常数·单位·换算',
    shortLabel: '常数单位',
    desc: '必背物理常量、SI 量纲恒等式与考场心算速算系数',
    count: CRAM_CONSTANTS.length,
  },
  {
    id: 'conclusions',
    label: '选填秒杀二级结论',
    shortLabel: '二级结论',
    desc: '24A/B、22B 真题与雨课堂高频 3 秒直接套用结论',
    count: CRAM_CONCLUSIONS.length,
  },
  {
    id: 'qualitative',
    label: '定性对照大表',
    shortLabel: '定性对照',
    desc: '电容断电/接电、静电/感生、六大场矢量、磁介质、能带与量子算符 6 张核心表',
    count: CRAM_COMPARE_TABLES.length,
  },
  {
    id: 'templates',
    label: '计算大题模板 (30分)',
    shortLabel: '大题模板',
    desc: '广工第 21 / 22 / 23 题 7 套阅卷采分脚手架',
    count: CRAM_TEMPLATES.length,
  },
  {
    id: 'essays',
    label: '简答满分话术 (10分)',
    shortLabel: '简答默写',
    desc: '广工第 24 / 25 题与量子算符简并 9 道考场逐条默写得分句',
    count: CRAM_ESSAYS.length,
  },
  {
    id: 'triggers',
    label: '审题条件反射套路',
    shortLabel: '审题套路',
    desc: '看到什么题干关键词 → 第一秒立刻写什么公式',
    count: CRAM_TRIGGERS.length,
  },
  {
    id: 'traps',
    label: '高频坑点红黑榜',
    shortLabel: '避坑指南',
    desc: '专治“会做但正负号/系数/概念算反”的 15 大血泪坑',
    count: CRAM_TRAPS.length,
  },
];

export const ALL_CRAM_ITEM_IDS: string[] = [
  ...CRAM_FORMULAS.map((x) => x.id),
  ...CRAM_CONSTANTS.map((x) => x.id),
  ...CRAM_CONCLUSIONS.map((x) => x.id),
  ...CRAM_COMPARE_TABLES.map((x) => x.id),
  ...CRAM_TEMPLATES.map((x) => x.id),
  ...CRAM_ESSAYS.map((x) => x.id),
  ...CRAM_TRIGGERS.map((x) => x.id),
  ...CRAM_TRAPS.map((x) => x.id),
];

export function exportCramSheetMarkdown(): string {
  const lines: string[] = [];
  lines.push('# 广工《大学物理 A(2)》考前必背高回报速记宝典（第 11–17 章）');
  lines.push('');
  lines.push('> 覆盖：核心公式总表 · 物理常数/SI单位/速算换算 · 选填秒杀二级结论 · 定性对照大表 · 第 21–23 题计算大题模板 · 第 24–25 题简答满分话术 · 审题条件反射套路 · 高频坑点红黑榜');
  lines.push('');

  lines.push('## 一、核心公式总表');
  lines.push('');
  for (const f of CRAM_FORMULAS) {
    lines.push(`- **[${f.chapterId.toUpperCase()}] ${f.name}**（${f.freqTag}）：${f.formula}`);
    lines.push(`  - 适用条件：${f.condition}`);
    lines.push(`  - 记忆口诀：${f.memoryTip}`);
  }
  lines.push('');

  lines.push('## 二、物理常数、SI 单位与高频换算');
  lines.push('');
  lines.push('| 符号 | 名称 | 精确值 / 单位 | 考场速算技巧 |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (const c of CRAM_CONSTANTS) {
    lines.push(`| ${c.symbol} | ${c.name} | ${c.value} | ${c.shortcut} |`);
  }
  lines.push('');

  lines.push('## 三、选填秒杀二级结论');
  lines.push('');
  for (const con of CRAM_CONCLUSIONS) {
    lines.push(`- **[${con.chapterId.toUpperCase()} · ${con.sourceTag}] ${con.title}**`);
    lines.push(`  - 情景：${con.scenario}`);
    lines.push(`  - 秒杀结论：${con.result}`);
    lines.push(`  - 防坑：${con.trap}`);
  }
  lines.push('');

  lines.push('## 四、定性结论与概念对照大表');
  lines.push('');
  for (const tbl of CRAM_COMPARE_TABLES) {
    lines.push(`### ${tbl.title}`);
    lines.push('');
    lines.push(`| ${tbl.columns.join(' | ')} |`);
    lines.push(`| ${tbl.columns.map(() => ':---').join(' | ')} |`);
    for (const row of tbl.rows) {
      lines.push(`| ${row.join(' | ')} |`);
    }
    lines.push('');
    lines.push(`> **一句话总口诀**：${tbl.takeaway}`);
    lines.push('');
  }

  lines.push('## 五、计算大题 30 分阅卷采分模板（第 21–23 题）');
  lines.push('');
  for (const tpl of CRAM_TEMPLATES) {
    lines.push(`### ${tpl.title}（${tpl.examSlot}）`);
    lines.push(`- **真题原型**：${tpl.prototype}`);
    for (const st of tpl.steps) {
      lines.push(`- ${st}`);
    }
    lines.push(`- **必写得分方程**：${tpl.mustWriteEquations}`);
    lines.push(`- **易扣分点**：${tpl.deductionTraps}`);
    lines.push('');
  }

  lines.push('## 六、简答题 10 分满分背诵话术（第 24–25 题）');
  lines.push('');
  for (const ess of CRAM_ESSAYS) {
    lines.push(`### ${ess.question}（${ess.examSlot}）`);
    for (const kp of ess.keyPoints) {
      lines.push(`- **${kp.lead}**：${kp.body}`);
    }
    lines.push(`- **速记口诀**：${ess.mnemonic}`);
    lines.push('');
  }

  lines.push('## 七、审题触发词 → 条件反射套路');
  lines.push('');
  lines.push('| 题干触发信号 | 第一秒动作 | 核心公式 / 结论 | 防坑 |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (const t of CRAM_TRIGGERS) {
    lines.push(`| ${t.cue} | ${t.action} | ${t.formula} | ${t.watchOut} |`);
  }
  lines.push('');

  lines.push('## 八、考场高频坑点红黑榜');
  lines.push('');
  for (const tr of CRAM_TRAPS) {
    lines.push(`- **[${tr.chapterId.toUpperCase()}] ${tr.title}**`);
    lines.push(`  - ✕ 常见错法：${tr.wrongWay}`);
    lines.push(`  - ✓ 正确铁律：${tr.rightWay}`);
    lines.push(`  - 原因：${tr.why}`);
  }

  return lines.join('\n');
}
