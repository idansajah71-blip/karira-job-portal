import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useDB } from './store';
import { buildColorTokens } from './utils';
import type { RadiusStyle } from '../types';

export const RADIUS_TOKENS: Record<RadiusStyle, { card: string; control: string }> = {
  compact: { card: '10px', control: '8px' },
  balanced: { card: '18px', control: '10px' },
  rounded: { card: '26px', control: '14px' },
};

export const RADIUS_LABELS: Record<RadiusStyle, { title: string; description: string }> = {
  compact: { title: 'Compact', description: 'Crisp, efficient corners for dense interfaces.' },
  balanced: { title: 'Balanced', description: 'Friendly and modern — the Karira default.' },
  rounded: { title: 'Rounded', description: 'Soft, expressive shapes with a warmer feel.' },
};

/** Keeps runtime CSS variables in sync with the saved appearance settings. */
export function useAppearanceEffect(): void {
  const appearance = useDB((s) => s.appearance);

  useEffect(() => {
    const root = document.documentElement;
    const tokens = buildColorTokens(appearance.primaryColor, appearance.accentColor);
    const radius = RADIUS_TOKENS[appearance.radius] ?? RADIUS_TOKENS.balanced;
    for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value);
    root.style.setProperty('--app-radius-card', radius.card);
    root.style.setProperty('--app-radius-control', radius.control);
  }, [appearance.primaryColor, appearance.accentColor, appearance.radius]);
}

/** Sets the browser tab title as "Page · Brand". */
export function useDocumentTitle(title?: string): void {
  const brandName = useDB((s) => s.appearance.brandName);
  useEffect(() => {
    document.title = title ? `${title} · ${brandName}` : brandName;
  }, [title, brandName]);
}

let lockCount = 0;

/** Prevents the page behind an overlay from scrolling. Reference-counted for stacked overlays. */
export function useLockBodyScroll(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return undefined;
    lockCount += 1;
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      lockCount -= 1;
      if (lockCount <= 0) {
        lockCount = 0;
        body.style.overflow = previousOverflow;
        body.style.paddingRight = previousPaddingRight;
      }
    };
  }, [locked]);
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/** Calls `handler` on pointer down outside of `ref`, and on Escape. */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  handler: (reason: 'outside' | 'escape') => void,
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!active) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      if (event.target instanceof Node && !el.contains(event.target)) handlerRef.current('outside');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handlerRef.current('escape');
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [active, ref]);
}

/** Copies text to the clipboard. Returns true on success. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
