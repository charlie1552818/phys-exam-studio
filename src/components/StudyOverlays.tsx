import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Flame,
  Keyboard,
  Layers,
  Search,
  X,
} from 'lucide-react';
import type { MockPaper } from '../types';
import type { StudyCardSummary, StudyProblemSummary } from '../data/studyIndex.generated';
import { expandSearchQuery, scoreSmartText } from '../utils/smartSearch';
import { stripMarkdownPlain } from '../utils/markdownPlain';

const STATIC_PAPER_SHORTCUTS: Array<{ id: number; title: string }> = [
  { id: 1, title: '广工 2024–2025 秋《大学物理 A2》期末真题 A 卷（25 题全解）' },
  { id: 2, title: '广工 2024–2025 秋《大学物理 A2》期末真题 B 卷（25 题全解）' },
  { id: 3, title: '广工 2022 秋《大学物理 B(2)》期末真题 + 随堂实战题' },
  { id: 4, title: '雨课堂作业 · 第 11 章 真空中的静电场（26 题）' },
  { id: 5, title: '雨课堂作业 · 第 12 章 静电场中的导体与电介质（20 题）' },
  { id: 6, title: '雨课堂作业 · 第 13 章 稳恒电流的磁场（32 题）' },
  { id: 7, title: '雨课堂作业 · 第 14 章 电磁感应与电磁场（27 题）' },
  { id: 8, title: '雨课堂作业 · 第 15 章 狭义相对论基础（15 题）' },
  { id: 9, title: '雨课堂作业 · 第 16 章 量子物理基础（20 题）' },
  { id: 10, title: '雨课堂随堂测验 · 第 11–12 章 静电场与导体电介质' },
  { id: 11, title: '雨课堂随堂测验 · 第 13 章 稳恒磁场' },
  { id: 12, title: '雨课堂随堂测验 · 第 14 章 电磁感应与电磁波' },
  { id: 13, title: '雨课堂随堂测验 · 第 15–16 章 狭义相对论与量子物理' },
  { id: 14, title: 'PPT 课件例题专项 · 第 11–12 章 静电场、导体与电容' },
  { id: 15, title: 'PPT 课件例题专项 · 第 13–14 章 稳恒磁场与电磁感应' },
  { id: 16, title: 'PPT 课件例题专项 · 第 15–17 章 相对论、量子与激光能带' },
  { id: 17, title: '教材与清华题库精选 · 第 11–12 章 静电场与导体电介质' },
  { id: 18, title: '教材课后习题全量 · 第 13 章 稳恒电流的磁场（36 题）' },
  { id: 19, title: '教材课后习题全量 · 第 14 章 电磁感应与电磁场（37 题）' },
  { id: 20, title: '教材课后习题全量 · 第 15 章 狭义相对论基础（23 题）' },
  { id: 21, title: '教材课后习题全量 · 第 16 章 量子物理基础（50 题）' },
  { id: 22, title: '教材课后习题全量 · 第 17 章 激光与固体物理（13 题）' },
  { id: 23, title: '雨课堂 2026秋作业 · 第 16 章 波函数与一维定态（16.7–8，5 题）' },
  { id: 24, title: '雨课堂 2026秋随堂测验 · 第 16 章 量子2（波函数/势阱/算符/简并度，15 题）' },
];

type PaletteItem =
  | { kind: 'cheatsheet'; id: string; title: string; meta: string }
  | { kind: 'reader'; id: string; title: string; meta: string }
  | { kind: 'card'; id: string; title: string; meta: string }
  | { kind: 'problem'; id: string; title: string; meta: string }
  | { kind: 'paper'; id: number; title: string; meta: string };

export function CommandPaletteModal({
  open,
  cards,
  problems,
  papers,
  onClose,
  onSelectCard,
  onSelectProblem,
  onSelectPaper,
  onJumpToCheatsheet,
  onSearchReader,
}: {
  open: boolean;
  cards: StudyCardSummary[];
  problems: StudyProblemSummary[];
  papers?: MockPaper[];
  onClose: () => void;
  onSelectCard: (cardId: string) => void;
  onSelectProblem: (problemId: string) => void;
  onSelectPaper: (paperId: number) => void;
  onJumpToCheatsheet?: () => void;
  onSearchReader: (query: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [exactOnly, setExactOnly] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveIdx(0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const expanded = useMemo(() => expandSearchQuery(query, { exactOnly }), [query, exactOnly]);

  const items = useMemo<PaletteItem[]>(() => {
    const out: PaletteItem[] = [];
    const q = query.trim();
    if (
      onJumpToCheatsheet &&
      (!q || /必背|公式|常数|单位|换算|二级结论|结论|模板|套路|简答|避坑|速记/.test(q))
    ) {
      out.push({
        kind: 'cheatsheet',
        id: 'cheatsheet',
        title: '打开「考前必背 · 高回报速记宝典」（支持遮盖自测）',
        meta: '公式总表 · 常数单位换算 · 二级结论 · 大题模板 · 简答话术 · 审题套路',
      });
    }
    if (q) {
      out.push({
        kind: 'reader',
        id: q,
        title: `在全文检索中搜索「${q}」`,
        meta:
          expanded.expandedAliases.length > 0
            ? `已自动扩展：${expanded.expandedAliases.slice(0, 4).join(' / ')}`
            : '跨 3,107 段教材 Word、813 页教学/雨课堂 PPT 与真题笔记 PDF',
      });
    }

    const paperList = papers && papers.length > 0 ? papers : STATIC_PAPER_SHORTCUTS;

    cards
      .map((c) => ({ c, sc: scoreSmartText(c.searchText, expanded) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, q ? 5 : 4)
      .forEach(({ c }) => {
        out.push({
          kind: 'card',
          id: c.id,
          title: stripMarkdownPlain(c.title),
          meta: `考点精读 · ${c.syllabusTag}`,
        });
      });

    problems
      .map((p) => ({ p, sc: scoreSmartText(p.searchText, expanded) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, q ? 5 : 4)
      .forEach(({ p }) => {
        out.push({
          kind: 'problem',
          id: p.id,
          title: stripMarkdownPlain(p.title),
          meta: `真题精讲 · ${p.sourceBadge} · ${p.typeLabel}`,
        });
      });

    paperList
      .map((p) => ({ p, sc: scoreSmartText(`${p.id} ${p.title}`, expanded) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, q ? 4 : 3)
      .forEach(({ p }) => {
        out.push({ kind: 'paper', id: p.id, title: p.title, meta: `在线刷题 · 套卷 ${p.id}` });
      });

    return out;
  }, [query, expanded, cards, problems, papers]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, exactOnly]);

  const runItem = (item: PaletteItem) => {
    if (item.kind === 'cheatsheet') onJumpToCheatsheet?.();
    else if (item.kind === 'reader') onSearchReader(item.id);
    else if (item.kind === 'card') onSelectCard(item.id);
    else if (item.kind === 'problem') onSelectProblem(item.id);
    else onSelectPaper(item.id);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        runItem(items[activeIdx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全局快速检索与跳转"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="palette-modal">
        <div className="palette-modal__head">
          <Search size={17} className="search-field__icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="palette-modal__input"
            placeholder="搜考前必背、公式、真题、套卷或缩写（如 高斯定理、安培环路、光电效应、gsdl、gdyx）…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="icon-btn icon-btn--xs"
              aria-label="清空搜索"
              onClick={() => setQuery('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="btn btn--ghost btn--xs" onClick={onClose}>
            ESC
          </button>
        </div>

        {expanded.availableAliases.length > 0 && (
          <div className="palette-modal__alias">
            <span>
              {exactOnly
                ? '已开启「仅搜原词」（未展开同义词）'
                : `智能扩展同义词：${expanded.expandedAliases.slice(0, 5).join(' · ')}`}
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--xs"
              onClick={() => setExactOnly((v) => !v)}
            >
              {exactOnly ? '恢复同义词扩展' : '仅搜原词'}
            </button>
          </div>
        )}

        <div className="palette-modal__list" role="listbox" aria-label="快捷跳转结果">
          {items.length === 0 ? (
            <div className="combobox__empty">未找到匹配项，按 Enter 可尝试在全文检索中查找</div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={active ? 'palette-item palette-item--active' : 'palette-item'}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => runItem(item)}
                >
                  <span className="palette-item__icon" aria-hidden="true">
                    {item.kind === 'cheatsheet' ? (
                      <Flame size={15} />
                    ) : item.kind === 'reader' ? (
                      <Search size={15} />
                    ) : item.kind === 'card' ? (
                      <BookOpen size={15} />
                    ) : item.kind === 'problem' ? (
                      <ClipboardCheck size={15} />
                    ) : (
                      <Layers size={15} />
                    )}
                  </span>
                  <span className="palette-item__body">
                    <span className="palette-item__title">{item.title}</span>
                    <span className="palette-item__meta">{stripMarkdownPlain(item.meta)}</span>
                  </span>
                  <ArrowRight size={14} className="palette-item__go" aria-hidden="true" />
                </button>
              );
            })
          )}
        </div>

        <footer className="palette-modal__foot">
          <span>↑ ↓ 选择 · Enter 跳转 · 支持简称（高斯 / 毕萨 / 安培 / 光电）与拼音首字母（gsdl / aphl / gdyx）</span>
        </footer>
      </div>
    </div>
  );
}

export function ShortcutsHelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rows: Array<[string, string]> = [
    ['Ctrl / ⌘ + K', '打开全局快搜与直达面板（支持同义词与拼音首字母）'],
    ['?', '打开 / 关闭本快捷键速查弹窗'],
    ['A – D 或 1 – 4', '在线刷题视图中快速选择当前题选项'],
    ['← / →', '在线刷题切换上一题 / 下一题；文档预览弹窗内上下翻页'],
    ['Esc', '关闭当前弹窗、抽屉或退出全屏思维导图'],
    ['滚轮 / 双击 / 拖拽', '思维导图 60%–800% 原生矢量缩放、定点放大与平移'],
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="键盘快捷键速查"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shortcuts-modal">
        <header className="shortcuts-modal__head">
          <div className="btn-group">
            <Keyboard size={17} aria-hidden="true" />
            <strong>键盘快捷键速查</strong>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            aria-label="关闭快捷键弹窗"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="shortcuts-modal__body">
          {rows.map(([keys, desc]) => (
            <div key={keys} className="shortcut-row">
              <kbd className="kbd-hint shortcut-row__key">{keys}</kbd>
              <span className="shortcut-row__desc">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
