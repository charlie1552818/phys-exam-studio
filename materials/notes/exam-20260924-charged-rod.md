# 大学物理静电场考试题：带电细棒电势 + 均匀电场线积分

日期：2026-09-24

原题图：\`静电场_考试题_带电细棒电势与均匀场线积分_20260924.jpg\`

## 题 1：异号均匀带电细棒的电势

### 题意整理

- 细棒 \(AC\) 长度为 \(2l\)，中点为 \(B\)。
- 左半段 \(AB\) 线电荷密度为 \(-\lambda\)，右半段 \(BC\) 为 \(+\lambda\)，其中 \(\lambda>0\)。
- \(O\) 在细棒左侧延长线上，且 \(OA=l\)。
- \(P\) 在细棒中点 \(B\) 的垂直平分线上，且 \(PB=l\)。
- 规定 \(B\) 点电势为零，求 \(U_P\)，并比较 \(U_O\) 与 \(U_P\)。

### 1. 求 \(P\) 点电势

取 \(B\) 为坐标原点，棒沿 \(x\) 轴：

\[
A=-l,\qquad B=0,\qquad C=l,\qquad P=(0,l).
\]

把左、右两半棒上关于 \(B\) 对称的一对微元取出来：

- 左边微元电荷为 \(-\lambda\,dx\)；
- 右边对应微元电荷为 \(+\lambda\,dx\)；
- 两个微元到 \(P\) 的距离完全相同，均为

\[
r=\sqrt{x^2+l^2}.
\]

因此这一对微元在 \(P\) 点产生的电势大小相等、符号相反：

\[
dU_P=
\frac{1}{4\pi\varepsilon_0}
\left(
\frac{+\lambda\,dx}{r}
+
\frac{-\lambda\,dx}{r}
\right)=0.
\]

整根棒逐对相消，所以

\[
\boxed{U_P=0}.
\]

实际上 \(B\) 点也因为同样的左右反对称关系而电势为零，所以题目把 \(B\) 规定为零点与这个结果相容。

### 2. 比较 \(O\) 点与 \(P\) 点电势

仍取 \(B=0\)，则

\[
O=-2l.
\]

对左半段 \(AB\)，距离 \(O\) 为 \(x+2l\)，于是

\[
U_{O,-}
=
\frac{1}{4\pi\varepsilon_0}
\int_{-l}^{0}
\frac{-\lambda\,dx}{x+2l}
=
-\frac{\lambda}{4\pi\varepsilon_0}\ln 2.
\]

对右半段 \(BC\)：

\[
U_{O,+}
=
\frac{1}{4\pi\varepsilon_0}
\int_{0}^{l}
\frac{\lambda\,dx}{x+2l}
=
\frac{\lambda}{4\pi\varepsilon_0}\ln\frac{3}{2}.
\]

所以

\[
U_O
=
\frac{\lambda}{4\pi\varepsilon_0}
\left(
\ln\frac32-\ln2
\right)
=
\frac{\lambda}{4\pi\varepsilon_0}\ln\frac34
<0.
\]

而 \(U_P=0\)，故

\[
\boxed{U_O<U_P}.
\]

### 这一题的考试抓手

1. **电势是标量**，左右异号电荷若到观察点等距，可以直接代数相消。
2. \(P\) 在垂直平分线上，对称电荷微元到 \(P\) 等距，所以最适合用“成对相消”。
3. \(O\) 不在这种等距对称位置，不能说正负电荷总量相等就电势为零；距离不同，必须积分。
4. \(O\) 更靠近左侧负电荷，所以直觉上应有负贡献占优，最终 \(U_O<0\)。这个直觉可用于检查积分结果符号。

---

## 题 2：均匀电场中的场强线积分

### 题意整理

- 匀强电场场强为 \(\vec E\)。
- \(AB=d\)。
- 从 \(A\) 指向 \(B\) 的方向与 \(\vec E\) 成 \(60^\circ\)。
- 求从 \(A\) 经任意路径到 \(B\) 的

\[
\int_A^B\vec E\cdot d\vec l.
\]

### 解法

匀强电场中 \(\vec E\) 是常矢量，因此

\[
\int_A^B\vec E\cdot d\vec l
=
\vec E\cdot\int_A^B d\vec l.
\]

而位移元沿任意路径积分后只剩端点位移：

\[
\int_A^B d\vec l
=
\vec r_B-\vec r_A
=
\overrightarrow{AB}.
\]

因此

\[
\int_A^B\vec E\cdot d\vec l
=
\vec E\cdot\overrightarrow{AB}
=
Ed\cos60^\circ
=
\boxed{\frac12Ed}.
\]

若题目进一步问电势差，则注意负号：

\[
U_B-U_A
=
-\int_A^B\vec E\cdot d\vec l
=
-\frac12Ed.
\]

### 这一题的考试抓手

1. **任意路径**不是让你去算弯曲路径的弧长。
2. 静电场是保守场，线积分只由起点和终点决定。
3. 对匀强场更直接：

\[
\int_A^B\vec E\cdot d\vec l
=
\vec E\cdot\overrightarrow{AB}.
\]

4. 最常见易错点是把“场强线积分”与“电势差”混为一谈：

\[
\int_A^B\vec E\cdot d\vec l=U_A-U_B,
\]

而不是 \(U_B-U_A\)。

## 最终答案

\[
\boxed{U_P=0},\qquad
\boxed{U_O<U_P},
\]

\[
\boxed{\displaystyle\int_A^B\vec E\cdot d\vec l=\frac12Ed}.
\]
