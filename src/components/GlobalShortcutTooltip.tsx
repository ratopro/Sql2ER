import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipState {
  label: string;
  shortcut?: string;
  x: number;
  y: number;
  placement: 'top' | 'bottom';
}

/**
 * Global non-clipping hover tooltip that displays action labels and keyboard
 * shortcut badges (`<kbd>`) immediately when hovering over any control with
 * `data-tooltip` or `data-shortcut`.
 */
export const GlobalShortcutTooltip: React.FC = () => {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    let activeEl: HTMLElement | null = null;
    let showTimer: number | null = null;

    const clearTimer = () => {
      if (showTimer !== null) {
        window.clearTimeout(showTimer);
        showTimer = null;
      }
    };

    const computeTooltipFor = (el: HTMLElement): TooltipState | null => {
      const label = el.getAttribute('data-tooltip')?.trim() || '';
      const shortcut = el.getAttribute('data-shortcut')?.trim() || undefined;
      if (!label && !shortcut) return null;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return null;

      const centerX = rect.left + rect.width / 2;
      const clampedX = Math.max(96, Math.min(window.innerWidth - 96, centerX));
      const spaceBelow = window.innerHeight - rect.bottom;
      const placement: 'top' | 'bottom' = spaceBelow < 52 && rect.top > 56 ? 'top' : 'bottom';
      const y = placement === 'bottom' ? rect.bottom + 8 : rect.top - 8;

      return {
        label,
        shortcut,
        x: clampedX,
        y,
        placement,
      };
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const host = target?.closest('[data-tooltip], [data-shortcut]') as HTMLElement | null;

      if (host === activeEl) return;

      clearTimer();
      activeEl = host;

      if (!host) {
        setTooltip(null);
        return;
      }

      showTimer = window.setTimeout(() => {
        if (activeEl === host && document.body.contains(host)) {
          setTooltip(computeTooltipFor(host));
        }
      }, 110);
    };

    const handleHide = () => {
      clearTimer();
      activeEl = null;
      setTooltip(null);
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mousedown', handleHide, true);
    document.addEventListener('scroll', handleHide, true);
    window.addEventListener('blur', handleHide);

    return () => {
      clearTimer();
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('mousedown', handleHide, true);
      document.removeEventListener('scroll', handleHide, true);
      window.removeEventListener('blur', handleHide);
    };
  }, []);

  if (!tooltip) return null;

  return createPortal(
    <div
      role="tooltip"
      style={{
        left: `${tooltip.x}px`,
        top: `${tooltip.y}px`,
        transform:
          tooltip.placement === 'bottom'
            ? 'translate(-50%, 0)'
            : 'translate(-50%, -100%)',
      }}
      className="fixed z-[260] pointer-events-none px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white border border-slate-700/80 shadow-xl flex items-center gap-2 whitespace-nowrap max-w-[320px] animate-in fade-in duration-100 print:hidden"
    >
      {tooltip.label && (
        <span className="text-[11px] font-medium leading-none truncate">
          {tooltip.label}
        </span>
      )}
      {tooltip.shortcut && (
        <kbd className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 dark:bg-slate-950 text-amber-300 border border-slate-600/80 leading-none shrink-0">
          {tooltip.shortcut}
        </kbd>
      )}
    </div>,
    document.body
  );
};
