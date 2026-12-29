import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { triggerNativeInstall, usePwaInstall } from '../utils/pwaInstall';

interface PwaInstallActionProps {
  appName?: string;
  shortName?: string;
  canonicalUrl?: string;
  variant: 'minimal' | 'classic';
}

export function PwaInstallAction({
  appName = '大学物理 A(2) 工作台',
  shortName = '大物 A2 工作台',
  canonicalUrl = 'https://charlie1552818.github.io/phys-exam-studio/',
  variant,
}: PwaInstallActionProps) {
  const pwa = usePwaInstall();
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  if (pwa.isStandalone) {
    return null;
  }

  const shareUrl =
    typeof window !== 'undefined' && window.location.protocol.startsWith('http')
      ? `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}`
      : canonicalUrl;

  const handlePrimaryClick = async () => {
    setInstallNotice(null);
    if (pwa.canNativePrompt) {
      const outcome = await triggerNativeInstall();
      if (outcome === 'accepted') {
        setInstallNotice('应用安装请求已提交，稍后可在手机桌面看到图标。');
        return;
      }
    }
    setModalOpen(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const getGuideContent = () => {
    if (pwa.platform === 'wechat') {
      return {
        lead: '当前处于微信或 QQ 内置浏览页面，需改用手机系统浏览器打开后再创建桌面图标。',
        steps: [
          '点击页面右上角三个点菜单，选择「在默认浏览器打开」或「在 Safari 中打开」。',
          '也可以点击下方「复制安装网址」，再打开手机系统浏览器粘贴访问。',
          `在系统浏览器打开页面后，点击顶部「安装应用」按钮，按提示即可将「${shortName}」安装到桌面。`,
        ],
      };
    }
    if (pwa.platform === 'ios') {
      return {
        lead: '苹果手机通过 Safari 浏览器添加到主屏幕后，点击桌面图标即可以全屏应用界面启动，刷题进度与作答记录自动保存在当前设备缓存中。',
        steps: pwa.isIosNonSafari
          ? [
              '点击下方「复制安装网址」，切换到苹果系统自带的 Safari 浏览器并粘贴访问。',
              '点击 Safari 底部工具栏中间的「分享」按钮，即方框带向上箭头的图标。',
              `在弹出菜单中向下滑动，点击「添加到主屏幕」，确认名称为「${shortName}」后点击右上角「添加」。`,
            ]
          : [
              '点击 Safari 底部工具栏中间的「分享」按钮，即方框带向上箭头的图标。',
              '在弹出菜单中向下滑动，点击「添加到主屏幕」。',
              `确认图标与名称「${shortName}」，点击右上角「添加」，回到手机主屏幕即可点击图标全屏使用。`,
            ],
      };
    }
    if (pwa.platform === 'android') {
      return {
        lead: '安卓手机推荐使用 Chrome 或 Microsoft Edge 打开当前网址一键安装；其余手机浏览器可通过菜单添加到桌面，随后即可全屏启动并支持离线打开。',
        steps: [
          '使用 Chrome 或 Microsoft Edge 打开当前网址后，点击页面顶部「安装应用」即可呼出系统安装弹窗。',
          '若使用华为、小米、OPPO、vivo、三星或夸克浏览器，请点击浏览器菜单，选择「添加到桌面」、「添加到主屏幕」或「安装应用」。',
          `安装完成后，从手机桌面点击「${shortName}」图标即可全屏独立运行，已访问题库与作答记录会自动保留。`,
        ],
      };
    }
    return {
      lead: '可在电脑端 Chrome 或 Edge 安装为桌面快捷应用，也可复制下方网址在手机浏览器中打开并安装到手机桌面。',
      steps: [
        '点击下方「复制安装网址」发送到手机，在安卓 Chrome、Edge 或苹果 Safari 中打开即可安装到手机桌面。',
        '在电脑端 Chrome 或 Edge 中，点击地址栏右侧的安装图标，也可以将该网站安装为独立窗口应用。',
      ],
    };
  };

  const guide = getGuideContent();

  const modalNode =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="pwa-modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <div
              className="pwa-modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="studio-pwa-modal-title"
            >
              <div className="pwa-modal-head">
                <h2 id="studio-pwa-modal-title" className="pwa-modal-title">
                  安装「{appName}」到手机桌面
                </h2>
                <button
                  type="button"
                  className="pwa-modal-close"
                  aria-label="关闭安装说明"
                  onClick={() => setModalOpen(false)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <p className="pwa-modal-lead">{guide.lead}</p>

              <ol className="pwa-modal-steps">
                {guide.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>

              <div className="pwa-modal-urlbox">
                <span className="pwa-modal-urllabel">安装网址</span>
                <code className="pwa-modal-url">{shareUrl}</code>
              </div>

              {installNotice && (
                <p className="pwa-modal-notice" role="status">
                  {installNotice}
                </p>
              )}

              <div className="pwa-modal-actions">
                {pwa.canNativePrompt && (
                  <button
                    type="button"
                    className="pwa-modal-btn pwa-modal-btn--primary"
                    onClick={() => void handlePrimaryClick()}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>立即安装到桌面</span>
                  </button>
                )}
                <button
                  type="button"
                  className={
                    pwa.canNativePrompt
                      ? 'pwa-modal-btn pwa-modal-btn--secondary'
                      : 'pwa-modal-btn pwa-modal-btn--primary'
                  }
                  onClick={() => void handleCopyUrl()}
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                  <span>{copied ? '已复制安装网址' : '复制安装网址'}</span>
                </button>
                <button
                  type="button"
                  className="pwa-modal-btn pwa-modal-btn--secondary"
                  onClick={() => setModalOpen(false)}
                >
                  关闭
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  if (variant === 'minimal') {
    return (
      <>
        <button
          type="button"
          className="min-ghost-btn min-install-btn"
          aria-label="将大学物理工作台安装到手机桌面"
          title="将大学物理工作台安装为手机应用"
          onClick={() => void handlePrimaryClick()}
        >
          <Smartphone size={14} aria-hidden="true" />
          <span className="min-install-btn__label">
            {pwa.canNativePrompt ? '安装应用' : '安装'}
          </span>
        </button>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className="topbar-install-btn"
        aria-label="将大学物理工作台安装到手机桌面"
        title="将大学物理工作台安装为手机应用"
        onClick={() => void handlePrimaryClick()}
      >
        <Smartphone size={15} aria-hidden="true" />
        <span className="topbar-install-btn__label">安装应用</span>
      </button>
      {modalNode}
    </>
  );
}
