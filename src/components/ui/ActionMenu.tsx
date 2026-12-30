import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ActionMenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  separatorBefore?: boolean;
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  label?: string;
  align?: 'left' | 'right';
  triggerClassName?: string;
}

const MENU_WIDTH = 208;

export function ActionMenu({ items, label = 'Open actions', align = 'right', triggerClassName }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setPos(null);
    setActiveIndex(-1);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  const position = useCallback(() => {
    const button = buttonRef.current;
    const menu = menuRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const menuHeight = menu?.offsetHeight ?? items.length * 40 + 12;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    let left = align === 'right' ? rect.right - MENU_WIDTH : rect.left;
    left = Math.max(8, Math.min(left, viewportW - MENU_WIDTH - 8));
    let top = rect.bottom + 6;
    if (top + menuHeight > viewportH - 8) top = Math.max(8, rect.top - menuHeight - 6);
    setPos({ top, left });
  }, [align, items.length]);

  useLayoutEffect(() => {
    if (!open) return;
    position();
    // Reposition once more after the menu has rendered so its real height is known.
    const raf = window.requestAnimationFrame(position);
    return () => window.cancelAnimationFrame(raf);
  }, [open, position]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close();
    };
    const onViewportChange = () => close();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, close]);

  // Focus the first item when opened via keyboard.
  const openWithFocus = useCallback(
    (index: number) => {
      setOpen(true);
      setActiveIndex(index);
    },
    [],
  );

  const focusItem = useCallback((index: number) => {
    const menu = menuRef.current;
    if (!menu) return;
    const nodes = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    const target = nodes[index];
    if (target) {
      setActiveIndex(index);
      target.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    focusItem(activeIndex);
  }, [open, activeIndex, focusItem, pos]);

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const count = items.length;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(activeIndex < 0 ? 0 : (activeIndex + 1) % count);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(activeIndex < 0 ? count - 1 : (activeIndex - 1 + count) % count);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusItem(count - 1);
    } else if (event.key === 'Tab') {
      close();
    }
  };

  const onButtonKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openWithFocus(0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openWithFocus(items.length - 1);
    }
  };

  if (items.length === 0) return null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={cn('btn btn-ghost btn-icon btn-sm', open && 'bg-slate-100 text-slate-950', triggerClassName)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={onButtonKeyDown}
      >
        <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      {open && pos && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label={label}
              onKeyDown={onMenuKeyDown}
              style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
              className="animate-fade-in fixed z-[80] rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_45px_-15px_rgba(15,23,42,0.35)]"
            >
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label}>
                    {item.separatorBefore ? <div className="my-1.5 border-t border-slate-100" role="separator" /> : null}
                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        close();
                        item.onSelect();
                      }}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium outline-none transition-colors',
                        item.tone === 'danger'
                          ? 'text-rose-600 hover:bg-rose-50 focus:bg-rose-50'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 focus:bg-slate-100 focus:text-slate-950',
                      )}
                    >
                      {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                      <span className="truncate">{item.label}</span>
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
