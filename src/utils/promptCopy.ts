import type { MockQuestion } from '../types';
import { classifyPhysQuestion } from './mcqReinforcementEngine';

const KNOWN_PHYSICS_TERMS: Array<{ term: string; pattern: RegExp }> = [
  { term: '高斯定理', pattern: /高斯定理|电通量|高斯面|立方体.*通量|球面.*通量/i },
  { term: '电偶极子', pattern: /电偶极子|偶极矩/i },
  { term: '电势梯度', pattern: /电势梯度|等势面/i },
  { term: '库仑定律', pattern: /库仑|点电荷.*作用力|两电荷.*分成/i },
  { term: '静电场电势', pattern: /电势差|电势能|环路定理.*静电|电势/i },
  { term: '静电屏蔽', pattern: /静电屏蔽|空腔导体|金属球壳/i },
  { term: '静电平衡', pattern: /静电平衡|导体.*接地|感应电荷/i },
  { term: '电介质极化', pattern: /电介质|电位移|束缚电荷|介电常数|极化/i },
  { term: '电容器能量', pattern: /电容器|平行板|极板.*电源|电场能量/i },
  { term: '毕奥-萨伐尔', pattern: /毕奥|萨伐尔|半圆.*磁感应|圆弧.*磁感应|电流元/i },
  { term: '安培环路定理', pattern: /安培环路|同轴电缆|螺线管|螺绕环|载流圆柱/i },
  { term: '霍尔效应', pattern: /霍尔|载流子/i },
  { term: '洛伦兹力', pattern: /洛伦兹|回旋|粒子.*磁场|动量.*穿过.*磁场/i },
  { term: '安培力与磁力矩', pattern: /安培力|磁力矩|磁矩|闭合回路.*磁场/i },
  { term: '磁介质', pattern: /磁介质|磁场强度|顺磁|抗磁|铁磁|磁滞/i },
  { term: '动生电动势', pattern: /动生|切割磁感线|导体棒.*转动|金属半圆/i },
  { term: '感生涡旋电场', pattern: /感生|涡旋电场|变化.*磁场.*电场|\\oint.*E/i },
  { term: '自感与互感', pattern: /自感|互感|矩形线圈.*直导线|磁场能量/i },
  { term: '位移电流', pattern: /位移电流|全电流|麦克斯韦|电磁波|坡印廷/i },
  { term: '狭义相对论', pattern: /相对论|固有长度|火箭|飞船|宇航员|时钟|静能|静止质量|洛伦兹变换/i },
  { term: '黑体辐射', pattern: /黑体|斯特藩|维恩|热辐射/i },
  { term: '光电效应', pattern: /光电效应|遏止电压|逸出功|红限|截止频率/i },
  { term: '康普顿散射', pattern: /康普顿|散射光子|反冲电子/i },
  { term: '玻尔能级跃迁', pattern: /玻尔|氢原子.*跃迁|能级|赖曼|巴耳末|里德伯/i },
  { term: '德布罗意波', pattern: /德布罗意|物质波|电子衍射/i },
  { term: '不确定关系', pattern: /不确定关系|测不准|波包/i },
  { term: '波函数与势阱', pattern: /波函数|概率密度|薛定谔|势阱/i },
  { term: '隧道效应与谐振子', pattern: /隧道效应|势垒|透射系数|谐振子|零点能/i },
  { term: '算符与对易关系', pattern: /对易|算符|厄米|本征值|哈密顿/i },
  { term: '能级简并度与量子数', pattern: /简并|简并度|量子数|壳层|泡利|自旋/i },
  { term: '激光原理', pattern: /激光|受激辐射|粒子数反转|全息/i },
  { term: '能带与半导体', pattern: /能带|禁带|价带|导带|半导体|绝缘体/i },
];

/**
 * Extract a concise, high-signal physics search keyword for jumping directly into TextbookReader.
 */
export function extractSmartPhysicsKeyword(q: MockQuestion): string {
  const combined = `${q.stemMarkdown} ${q.options.map((o) => o.text).join(' ')} ${q.answerMarkdown.slice(0, 320)}`;
  for (const { term, pattern } of KNOWN_PHYSICS_TERMS) {
    if (pattern.test(combined)) return term;
  }
  const profile = classifyPhysQuestion(q);
  const firstLabel = profile.categoryLabels[0]?.split(/[、，,（(]/)[0]?.trim();
  if (firstLabel) return firstLabel.slice(0, 8);
  return '大学物理';
}

/**
 * Build a clean, ready-to-paste AI tutoring prompt for deep physics step-by-step walkthrough.
 */
export function buildAiTutorPrompt(q: MockQuestion): string {
  const lines: string[] = [];
  lines.push('请作为大学物理 A(2)（电磁学、狭义相对论、量子物理与激光能带）期末辅导老师，为我精讲下面这道题：');
  lines.push('');
  lines.push(`【题号与来源】${q.id}（${q.type} · ${q.score} · ${q.sourceLabel ?? q.chapterId.toUpperCase()}）`);
  lines.push('【题干】');
  lines.push(q.stemMarkdown.trim());
  if (q.options.length > 0) {
    lines.push('');
    lines.push('【选项】');
    for (const o of q.options) {
      lines.push(`${o.key}. ${o.text}`);
    }
  }
  if (q.answerKeys?.length) {
    lines.push('');
    lines.push(`【参考答案】${q.answerKeys.join('')}`);
  }
  if (q.answerMarkdown.trim()) {
    lines.push('');
    lines.push('【现有解析】');
    lines.push(q.answerMarkdown.trim());
  }
  lines.push('');
  lines.push('请按以下 4 步帮我讲透：');
  lines.push('1. 物理模型与切入信号（看到题干哪个关键词立刻想到对应定理/公式）；');
  lines.push('2. 完整推导过程（含矢量方向、正负号与积分上下限细节）；');
  lines.push('3. 逐项排错 / 考场常见坑点（为什么容易选错或算错）；');
  lines.push('4. 出一道同考点小变式题让我检验是否真懂。');
  return lines.join('\n');
}
