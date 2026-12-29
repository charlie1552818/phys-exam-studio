import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type DevicePlatform = 'wechat' | 'ios' | 'android' | 'desktop';

export interface PwaInstallSnapshot {
  canNativePrompt: boolean;
  isStandalone: boolean;
  isInstalled: boolean;
  platform: DevicePlatform;
  isIosNonSafari: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    nav.standalone === true
  );
}

function detectDevice(): { platform: DevicePlatform; isIosNonSafari: boolean } {
  if (typeof navigator === 'undefined') {
    return { platform: 'desktop', isIosNonSafari: false };
  }
  const ua = navigator.userAgent || '';
  if (/MicroMessenger|QQ\/|DingTalk|Weibo/i.test(ua)) {
    return { platform: 'wechat', isIosNonSafari: false };
  }
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIos) {
    const nonSafari = /CriOS|FxiOS|EdgiOS|OPiOS|UCBrowser|Quark|baiduboxapp/i.test(ua);
    return { platform: 'ios', isIosNonSafari: nonSafari };
  }
  if (/Android|HarmonyOS|OpenHarmony/i.test(ua)) {
    return { platform: 'android', isIosNonSafari: false };
  }
  return { platform: 'desktop', isIosNonSafari: false };
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedFlag = false;
const listeners = new Set<() => void>();

function emitChange(): void {
  for (const fn of listeners) fn();
}

export function initPwaInstallCapture(): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & { __physStudioPwaReady?: boolean };
  if (win.__physStudioPwaReady) return;
  win.__physStudioPwaReady = true;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    emitChange();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedFlag = true;
    emitChange();
  });

  const mq = window.matchMedia('(display-mode: standalone)');
  const onDisplayChange = () => emitChange();
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onDisplayChange);
  }
}

initPwaInstallCapture();

export function getPwaInstallSnapshot(): PwaInstallSnapshot {
  const { platform, isIosNonSafari } = detectDevice();
  const standalone = detectStandalone();
  return {
    canNativePrompt: deferredPrompt !== null,
    isStandalone: standalone,
    isInstalled: standalone || installedFlag,
    platform,
    isIosNonSafari,
  };
}

export async function triggerNativeInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      deferredPrompt = null;
      installedFlag = true;
      emitChange();
      return 'accepted';
    }
    return 'dismissed';
  } catch {
    return 'unavailable';
  }
}

export function usePwaInstall(): PwaInstallSnapshot {
  const [snap, setSnap] = useState<PwaInstallSnapshot>(() => getPwaInstallSnapshot());
  useEffect(() => {
    const sync = () => setSnap(getPwaInstallSnapshot());
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);
  return snap;
}
