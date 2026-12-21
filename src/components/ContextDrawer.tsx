import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  PanelRightClose,
  PanelRightOpen,
  Presentation,
  X,
} from 'lucide-react';
import type {
  ContextDrawerTarget,
  CorpusRecord,
  NotesCorpusRecord,
  PptCorpusRecord,
} from '../types';
import { HighlightedText } from './VerbatimLocatorBar';
import { PdfSlideCanvas } from './PdfSlideCanvas';
import { SkeletonCards } from './UiPrimitives';

interface Props {
  target: ContextDrawerTarget | null;
  corpus: CorpusRecord[] | null;
  corpusLoading: boolean;
  corpusError: string | null;
  onRetryCorpus: () => void;
  pptCorpus: PptCorpusRecord[] | null;
  pptLoading: boolean;
  pptError: string | null;
  onRetryPpt: () => void;
  notesCorpus: NotesCorpusRecord[] | null;
  onClose: () => void;
}

export const PPT_PDF_MAP: Record<string, { pdfUrl: string; totalSlides: number; displayName: string }> = {
  'Electrostatic_Field_1.pdf': { pdfUrl: 'materials/ppt-pdf/Electrostatic_Field_1.pdf', totalSlides: 22, displayName: '第11章 静电场(1)：库仑定律与电场强度' },
  'jingdianchang2.pdf': { pdfUrl: 'materials/ppt-pdf/jingdianchang2.pdf', totalSlides: 21, displayName: '第11章 静电场(2)：电通量与高斯定理' },
  'jingdianchang3.pdf': { pdfUrl: 'materials/ppt-pdf/jingdianchang3.pdf', totalSlides: 23, displayName: '第11章 静电场(3)：环路定理与电势梯度' },
  'RC_01_JingDianChang_Summary_Part1_20260921.pdf': { pdfUrl: 'materials/ppt-pdf/RC_01_JingDianChang_Summary_Part1_20260921.pdf', totalSlides: 16, displayName: '雨课堂补录 · 静电场小结(上) (2026-09-21)' },
  'RC_02_JingDianChang_Summary_Part2_20260924.pdf': { pdfUrl: 'materials/ppt-pdf/RC_02_JingDianChang_Summary_Part2_20260924.pdf', totalSlides: 19, displayName: '雨课堂补录 · 静电场小结(下) (2026-09-24)' },
  'daotidianjiezhi1.pdf': { pdfUrl: 'materials/ppt-pdf/daotidianjiezhi1.pdf', totalSlides: 17, displayName: '第12章 导体与电介质(1)：静电平衡与屏蔽' },
  'daotidianjiezhi2.pdf': { pdfUrl: 'materials/ppt-pdf/daotidianjiezhi2.pdf', totalSlides: 14, displayName: '第12章 导体与电介质(2)：电介质极化与D矢量' },
  'daotidianjiezhi3.pdf': { pdfUrl: 'materials/ppt-pdf/daotidianjiezhi3.pdf', totalSlides: 17, displayName: '第12章 导体与电介质(3)：电容与静电场能量' },
  'RC_03_Ch13_1_Current_Density_20260924.pdf': { pdfUrl: 'materials/ppt-pdf/RC_03_Ch13_1_Current_Density_20260924.pdf', totalSlides: 10, displayName: '雨课堂补录 · CH13-1 电流与电流密度 (2026-09-24)' },
  'cichang1.pdf': { pdfUrl: 'materials/ppt-pdf/cichang1.pdf', totalSlides: 21, displayName: '第13章 稳恒磁场(1)：毕奥-萨伐尔定律' },
  'cichang2.pdf': { pdfUrl: 'materials/ppt-pdf/cichang2.pdf', totalSlides: 19, displayName: '第13章 稳恒磁场(2)：磁场高斯与安培环路定理' },
  'cichang3.pdf': { pdfUrl: 'materials/ppt-pdf/cichang3.pdf', totalSlides: 18, displayName: '第13章 稳恒磁场(3)：洛伦兹力、安培力与磁力矩' },
  'cichang4cijiezhi.pdf': { pdfUrl: 'materials/ppt-pdf/cichang4cijiezhi.pdf', totalSlides: 17, displayName: '第13章 稳恒磁场(4)：磁介质与磁场强度H' },
  'cichangxiaojiexitike.pdf': { pdfUrl: 'materials/ppt-pdf/cichangxiaojiexitike.pdf', totalSlides: 15, displayName: '第13章 稳恒磁场小结与习题课' },
  'dianciganying1.pdf': { pdfUrl: 'materials/ppt-pdf/dianciganying1.pdf', totalSlides: 39, displayName: '第14章 电磁感应(1)：感应定律、动生与感生电动势' },
  'dianciganying2.pdf': { pdfUrl: 'materials/ppt-pdf/dianciganying2.pdf', totalSlides: 26, displayName: '第14章 电磁感应(2)：自感、互感与磁场能量' },
  'dianciganying3.pdf': { pdfUrl: 'materials/ppt-pdf/dianciganying3.pdf', totalSlides: 25, displayName: '第14章 电磁感应(3)：位移电流与麦克斯韦方程组' },
  'RC_04_Ch14_4_Magnetic_Energy_20261029.pdf': { pdfUrl: 'materials/ppt-pdf/RC_04_Ch14_4_Magnetic_Energy_20261029.pdf', totalSlides: 14, displayName: '雨课堂补录 · 14-4 磁场能量 (2026-10-29)' },
  'RC_05_Ch14_5_Displacement_Current_Maxwell_20261102.pdf': { pdfUrl: 'materials/ppt-pdf/RC_05_Ch14_5_Displacement_Current_Maxwell_20261102.pdf', totalSlides: 11, displayName: '雨课堂补录 · 14-5 位移电流与麦克斯韦理论 (2026-11-02)' },
  'RC_06_Ch14_6_EM_Waves_20261102.pdf': { pdfUrl: 'materials/ppt-pdf/RC_06_Ch14_6_EM_Waves_20261102.pdf', totalSlides: 16, displayName: '雨课堂补录 · 14-6 电磁波 (2026-11-02)' },
  'RC_07_Ch13_14_Magnetic_Induction_Summary_20261102.pdf': { pdfUrl: 'materials/ppt-pdf/RC_07_Ch13_14_Magnetic_Induction_Summary_20261102.pdf', totalSlides: 33, displayName: '雨课堂补录 · 磁场与电磁感应小结 (2026-11-02)' },
  'xiangduilun1.pdf': { pdfUrl: 'materials/ppt-pdf/xiangduilun1.pdf', totalSlides: 28, displayName: '第15章 狭义相对论(1)：基本假设与时空观' },
  'xiangduilun2.pdf': { pdfUrl: 'materials/ppt-pdf/xiangduilun2.pdf', totalSlides: 23, displayName: '第15章 狭义相对论(2)：洛伦兹变换' },
  'xiangduilun3.pdf': { pdfUrl: 'materials/ppt-pdf/xiangduilun3.pdf', totalSlides: 24, displayName: '第15章 狭义相对论(3)：相对论动力学与质能关系' },
  'liangzi1.pdf': { pdfUrl: 'materials/ppt-pdf/liangzi1.pdf', totalSlides: 29, displayName: '第16章 量子物理(1)：黑体辐射与光电效应' },
  'liangzi2.pdf': { pdfUrl: 'materials/ppt-pdf/liangzi2.pdf', totalSlides: 25, displayName: '第16章 量子物理(2)：康普顿散射与玻尔理论' },
  'liangzi3.pdf': { pdfUrl: 'materials/ppt-pdf/liangzi3.pdf', totalSlides: 23, displayName: '第16章 量子物理(3)：德布罗意波与不确定关系' },
  'liangzi4.pdf': { pdfUrl: 'materials/ppt-pdf/liangzi4.pdf', totalSlides: 43, displayName: '第16章 量子物理(4)：波函数与薛定谔方程' },
  'liangzi5.pdf': { pdfUrl: 'materials/ppt-pdf/liangzi5.pdf', totalSlides: 22, displayName: '第16章 量子物理(5)：氢原子量子数与电子自旋' },
  'RC_08_Ch16_Quantum1_2026_20261129.pdf': { pdfUrl: 'materials/ppt-pdf/RC_08_Ch16_Quantum1_2026_20261129.pdf', totalSlides: 16, displayName: '雨课堂补录 · 量子1(2026新版) (2026-11-29)' },
  'RC_09_Ch16_Quantum2_2026_20261129.pdf': { pdfUrl: 'materials/ppt-pdf/RC_09_Ch16_Quantum2_2026_20261129.pdf', totalSlides: 19, displayName: '雨课堂补录 · 量子2(2026新版) (2026-11-29)' },
  'RC_10_Ch16_Quantum2_WaveFunc_20261206.pdf': { pdfUrl: 'materials/ppt-pdf/RC_10_Ch16_Quantum2_WaveFunc_20261206.pdf', totalSlides: 35, displayName: '雨课堂补录 · 量子2(不确定关系与波函数) (2026-12-06)' },
  'RC_11_Ch16_Quantum2_Schrodinger_Well_Harmonic_20261213.pdf': { pdfUrl: 'materials/ppt-pdf/RC_11_Ch16_Quantum2_Schrodinger_Well_Harmonic_20261213.pdf', totalSlides: 32, displayName: '雨课堂补录 · 量子2(势阱、隧道效应与谐振子) (2026-12-13)' },
  'RC_12_Ch16_Quantum2_Operators_Degeneracy_20261220.pdf': { pdfUrl: 'materials/ppt-pdf/RC_12_Ch16_Quantum2_Operators_Degeneracy_20261220.pdf', totalSlides: 31, displayName: '雨课堂补录 · 量子2(算符对易与简并度) (2026-12-20)' },
  'jiguang.pdf': { pdfUrl: 'materials/ppt-pdf/jiguang.pdf', totalSlides: 19, displayName: '第17章 激光原理与特性' },
  'gutidenengdaijiegou.pdf': { pdfUrl: 'materials/ppt-pdf/gutidenengdaijiegou.pdf', totalSlides: 31, displayName: '第17章 固体的能带结构与半导体' },
};

export function ContextDrawer({
  target,
  corpus,
  corpusLoading,
  corpusError,
  onRetryCorpus,
  pptCorpus,
  pptLoading,
  pptError,
  onRetryPpt,
  notesCorpus,
  onClose,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [stepOffset, setStepOffset] = useState(0);
  const [activeSlideNum, setActiveSlideNum] = useState<number>(1);
  const [loadedPdfPages, setLoadedPdfPages] = useState<number | null>(null);
  const [slideJumpInput, setSlideJumpInput] = useState<string>('1');
  const [pdfZoom, setPdfZoom] = useState<number>(1);
  const [textPanelOpen, setTextPanelOpen] = useState<boolean>(true);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const baseUrl = import.meta.env.BASE_URL;

  const resolvedPptBase = useMemo(() => {
    if (!target || target.kind !== 'ppt') return null;
    if (target.docFile && target.slideNum !== undefined) {
      return {
        docFile: target.docFile,
        slideNum: target.slideNum,
        materialUrl: `materials/ppt/${target.docFile}`,
      };
    }
    if (target.pptId && pptCorpus) {
      const rec = pptCorpus.find((r) => r.id === target.pptId);
      if (rec) {
        return {
          docFile: rec.docFile,
          slideNum: rec.slideNum,
          materialUrl: rec.materialUrl,
        };
      }
    }
    if (target.docFile) {
      return {
        docFile: target.docFile,
        slideNum: target.slideNum ?? 1,
        materialUrl: `materials/ppt/${target.docFile}`,
      };
    }
    return null;
  }, [target, pptCorpus]);

  useEffect(() => {
    setStepOffset(0);
    setCopied(false);
    setLoadedPdfPages(null);
    setPdfZoom(1);
    if (resolvedPptBase) {
      setActiveSlideNum(resolvedPptBase.slideNum);
      setSlideJumpInput(String(resolvedPptBase.slideNum));
    } else if (target && target.kind === 'pdf') {
      setActiveSlideNum(target.pageNum);
      setSlideJumpInput(String(target.pageNum));
    }
  }, [target, resolvedPptBase?.docFile, resolvedPptBase?.slideNum]);

  const isTextbook = target?.kind === 'textbook';
  const isPpt = target?.kind === 'ppt';
  const isPdf = target?.kind === 'pdf';
  const pptPdfInfo = resolvedPptBase ? PPT_PDF_MAP[resolvedPptBase.docFile] : undefined;
  const totalSlides = isPdf
    ? loadedPdfPages ?? target?.totalPages ?? 1
    : loadedPdfPages ?? pptPdfInfo?.totalSlides ?? 1;

  // Lock body scroll, trap focus inside modal, support Esc / ArrowLeft / ArrowRight
  useEffect(() => {
    if (!target) return;
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => modalRef.current?.focus(), 20);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if ((isPpt || isPdf) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        setActiveSlideNum((prev) => {
          const next = Math.max(1, Math.min(totalSlides, prev + (e.key === 'ArrowRight' ? 1 : -1)));
          setSlideJumpInput(String(next));
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevActive?.focus?.();
    };
  }, [target, onClose, isPpt, isPdf, totalSlides]);

  const textbookSlice = useMemo(() => {
    if (!target || target.kind !== 'textbook' || !corpus) return null;
    const baseIdx = corpus.findIndex((r) => r.id === target.corpusId);
    if (baseIdx === -1) return null;
    const baseDoc = corpus[baseIdx].docFile;
    const docRecords = corpus.filter((r) => r.docFile === baseDoc);
    const baseLocalIdx = docRecords.findIndex((r) => r.id === target.corpusId);
    if (baseLocalIdx === -1) return null;

    const curIdx = Math.max(0, Math.min(docRecords.length - 1, baseLocalIdx + stepOffset));
    const current = docRecords[curIdx];
    const start = Math.max(0, curIdx - 4);
    const end = Math.min(docRecords.length, curIdx + 5);
    return {
      current,
      neighbors: docRecords.slice(start, end),
      canPrev: curIdx > 0,
      canNext: curIdx < docRecords.length - 1,
    };
  }, [target, corpus, stepOffset]);

  const activeSlideTextRec = useMemo(() => {
    if (!resolvedPptBase || !pptCorpus) return null;
    return (
      pptCorpus.find(
        (r) => r.docFile === resolvedPptBase.docFile && r.slideNum === activeSlideNum,
      ) ?? null
    );
  }, [resolvedPptBase, pptCorpus, activeSlideNum]);

  const activeNotePageRec = useMemo(() => {
    if (!target || target.kind !== 'pdf' || !target.docKey || !notesCorpus) return null;
    return (
      notesCorpus.find((r) => r.docKey === target.docKey && r.pageNum === activeSlideNum) ?? null
    );
  }, [target, notesCorpus, activeSlideNum]);

  if (!target) return null;

  const setSlideSafe = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalSlides, nextPage));
    setActiveSlideNum(clamped);
    setSlideJumpInput(String(clamped));
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const pageTextContent = isPpt
    ? activeSlideTextRec?.text ?? ''
    : isPdf
      ? activeNotePageRec?.text ?? ''
      : '';

  const pageTextMeta = isPpt && activeSlideTextRec
    ? `${activeSlideTextRec.docFile} · 第 ${activeSlideTextRec.slideNum} 页`
    : isPdf && activeNotePageRec
      ? `${activeNotePageRec.docLabel} · 第 ${activeNotePageRec.pageNum} 页`
      : '';

  const openNewTabHref = isPpt && pptPdfInfo
    ? `${baseUrl}${pptPdfInfo.pdfUrl}#page=${activeSlideNum}`
    : isPdf
      ? `${baseUrl}${target.pdfUrl}#page=${activeSlideNum}`
      : undefined;

  const downloadHref = isPpt && resolvedPptBase
    ? `${baseUrl}${resolvedPptBase.materialUrl}`
    : isPdf
      ? `${baseUrl}${target.downloadUrl ?? target.pdfUrl}`
      : isTextbook && textbookSlice
        ? `${baseUrl}materials/textbook/${textbookSlice.current.docFile}`
        : undefined;

  const downloadFileName = isPpt && resolvedPptBase
    ? resolvedPptBase.docFile
    : isPdf
      ? target.downloadName ?? `${target.title}.pdf`
      : isTextbook && textbookSlice
        ? textbookSlice.current.docFile
        : undefined;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={
        isPpt
          ? 'PPT 原版幻灯片预览'
          : isPdf
            ? `${target.title} 预览`
            : '教材 Word 原文上下文'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="viewer-modal" ref={modalRef} tabIndex={-1}>
        <header className="viewer-modal__head">
          <div className="viewer-modal__title-wrap">
            {isPpt ? (
              <Presentation size={18} className="viewer-modal__icon" aria-hidden="true" />
            ) : isPdf ? (
              <FileText size={18} className="viewer-modal__icon" aria-hidden="true" />
            ) : (
              <BookOpen size={18} className="viewer-modal__icon" aria-hidden="true" />
            )}
            <div className="viewer-modal__title-block">
              <strong className="viewer-modal__title">
                {isPpt
                  ? pptPdfInfo?.displayName ?? 'PPT 原版幻灯片'
                  : isPdf
                    ? target.title
                    : '教材原文上下文'}
              </strong>
              {isTextbook && textbookSlice && (
                <span className="viewer-modal__sub">
                  {textbookSlice.current.docFile} · {textbookSlice.current.chapter} ·{' '}
                  {textbookSlice.current.page}
                </span>
              )}
              {(isPpt || isPdf) && (
                <span className="viewer-modal__sub num">
                  {isPpt ? resolvedPptBase?.docFile : target.subtitle} · ← / → 翻页
                </span>
              )}
            </div>
          </div>

          <div className="viewer-modal__controls">
            {(isPpt || isPdf) && (
              <>
                <div className="viewer-pager">
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    disabled={activeSlideNum <= 1}
                    aria-label="上一页"
                    title="上一页 (←)"
                    onClick={() => setSlideSafe(activeSlideNum - 1)}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                  </button>
                  <form
                    className="slide-jump-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const n = parseInt(slideJumpInput, 10);
                      if (!Number.isNaN(n)) setSlideSafe(n);
                    }}
                  >
                    <input
                      type="number"
                      min={1}
                      max={totalSlides}
                      className="slide-jump-input num"
                      aria-label="输入页码跳转"
                      value={slideJumpInput}
                      onChange={(e) => setSlideJumpInput(e.target.value)}
                    />
                    <span className="slide-jump-total num">/ {totalSlides}</span>
                  </form>
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    disabled={activeSlideNum >= totalSlides}
                    aria-label="下一页"
                    title="下一页 (→)"
                    onClick={() => setSlideSafe(activeSlideNum + 1)}
                  >
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>

                <div className="segmented segmented--sm" role="group" aria-label="页面缩放">
                  {[1, 1.5, 2].map((z) => (
                    <button
                      key={z}
                      type="button"
                      className="segmented__btn"
                      aria-pressed={pdfZoom === z}
                      onClick={() => setPdfZoom(z)}
                    >
                      {z === 1 ? '适宽' : `${z}×`}
                    </button>
                  ))}
                </div>
              </>
            )}

            {pageTextContent && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                aria-pressed={textPanelOpen}
                onClick={() => setTextPanelOpen((v) => !v)}
                title={textPanelOpen ? '收起本页文字侧栏' : '展开本页文字侧栏'}
              >
                {textPanelOpen ? (
                  <PanelRightClose size={15} aria-hidden="true" />
                ) : (
                  <PanelRightOpen size={15} aria-hidden="true" />
                )}
                <span>本页文字</span>
              </button>
            )}

            {openNewTabHref && (
              <a
                className="icon-btn icon-btn--sm"
                href={openNewTabHref}
                target="_blank"
                rel="noreferrer"
                aria-label="新窗口打开"
                title="新窗口打开"
              >
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}

            {downloadHref && (
              <a
                className="btn btn--primary btn--sm"
                href={downloadHref}
                download={downloadFileName}
              >
                <Download size={14} aria-hidden="true" />
                <span>下载原件</span>
              </a>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="关闭文档预览 (Esc)"
              title="关闭 (Esc)"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Body */}
        {isTextbook ? (
          <div className="viewer-modal__textbook">
            {corpusLoading && <SkeletonCards count={4} label="正在加载教材原文上下文" />}

            {!corpusLoading && corpusError && (
              <div className="callout callout--error">
                <div className="callout__body">
                  <p>无法加载教材原文语料：{corpusError}</p>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    style={{ marginTop: '8px' }}
                    onClick={onRetryCorpus}
                  >
                    重新加载
                  </button>
                </div>
              </div>
            )}

            {!corpusLoading && !corpusError && !textbookSlice && (
              <p className="section-hint">未在教材语料库中找到定位标识 {target.corpusId}。</p>
            )}

            {!corpusLoading && !corpusError && textbookSlice && (
              <>
                <div className="viewer-textbook-bar">
                  <div className="btn-group">
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      disabled={!textbookSlice.canPrev}
                      onClick={() => setStepOffset((s) => s - 3)}
                    >
                      <ArrowLeft size={14} aria-hidden="true" />
                      <span>向上翻段</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      disabled={!textbookSlice.canNext}
                      onClick={() => setStepOffset((s) => s + 3)}
                    >
                      <span>向下翻段</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                    {stepOffset !== 0 && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setStepOffset(0)}
                      >
                        回到定位段
                      </button>
                    )}
                  </div>

                  <div className="btn-group">
                    <code className="inline-code">{textbookSlice.current.searchPrefix}</code>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => handleCopy(textbookSlice.current.searchPrefix)}
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copied ? '已复制段首' : '复制段首'}</span>
                    </button>
                  </div>
                </div>

                <div className="context-para-list">
                  {textbookSlice.neighbors.map((rec) => {
                    const isTarget = rec.id === textbookSlice.current.id;
                    return (
                      <div
                        key={rec.id}
                        className={isTarget ? 'context-para context-para--target' : 'context-para'}
                      >
                        <div className="context-para__meta num">
                          第 {rec.paraIndex} 段 · {rec.page} · {rec.section || rec.chapter}
                          {isTarget ? ' · 当前定位段' : ''}
                        </div>
                        <div className="textbook-quote-body">
                          <HighlightedText
                            text={rec.text}
                            highlight={isTarget ? target.highlight : undefined}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className={textPanelOpen && pageTextContent ? 'viewer-modal__split' : 'viewer-modal__single'}>
            <div className="viewer-modal__canvas">
              {isPpt && pptLoading && !resolvedPptBase && (
                <SkeletonCards count={2} label="正在加载 PPT 索引" />
              )}
              {isPpt && !pptLoading && pptError && !resolvedPptBase && (
                <div className="callout callout--error">
                  <div className="callout__body">
                    <p>无法加载 PPT 定位索引：{pptError}</p>
                    <button type="button" className="btn btn--secondary btn--sm" onClick={onRetryPpt}>
                      重新加载
                    </button>
                  </div>
                </div>
              )}
              {isPpt && pptPdfInfo && (
                <PdfSlideCanvas
                  pdfUrl={`${baseUrl}${pptPdfInfo.pdfUrl}`}
                  pageNum={activeSlideNum}
                  zoom={pdfZoom}
                  onLoadedPageCount={setLoadedPdfPages}
                />
              )}
              {isPdf && (
                <PdfSlideCanvas
                  pdfUrl={`${baseUrl}${target.pdfUrl}`}
                  pageNum={activeSlideNum}
                  zoom={pdfZoom}
                  onLoadedPageCount={setLoadedPdfPages}
                />
              )}
            </div>

            {textPanelOpen && pageTextContent && (
              <aside className="viewer-modal__side" aria-label="本页可复制文字">
                <div className="viewer-modal__side-head">
                  <div>
                    <strong>本页文字</strong>
                    {pageTextMeta && <span className="viewer-modal__side-meta">{pageTextMeta}</span>}
                  </div>
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => handleCopy(pageTextContent)}
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? '已复制' : '复制'}</span>
                  </button>
                </div>
                <p className="viewer-modal__side-text">
                  <HighlightedText text={pageTextContent} highlight={target.highlight} />
                </p>
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
