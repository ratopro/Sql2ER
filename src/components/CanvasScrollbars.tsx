import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { FrameNode, StickyNode, TableNode } from '../types/erd';
import { TABLE_WIDTH, getTableHeight } from '../utils/canvasMath';

interface CanvasScrollbarsProps {
  tables: TableNode[];
  stickies: StickyNode[];
  frames: FrameNode[];
  pan: { x: number; y: number };
  zoom: number;
  canvasWidth: number;
  canvasHeight: number;
  fontScale?: number;
  onPanChange: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
}

interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const SCROLL_STEP_PX = 180;
const MIN_THUMB_PX = 36;
const BAR_SIZE = 14;
const TOP_OFFSET = 56; // Matches TopBar height (h-14)

export const CanvasScrollbars: React.FC<CanvasScrollbarsProps> = ({
  tables,
  stickies,
  frames,
  pan,
  zoom,
  canvasWidth,
  canvasHeight,
  fontScale = 1,
  onPanChange,
}) => {
  const hTrackRef = useRef<HTMLDivElement>(null);
  const vTrackRef = useRef<HTMLDivElement>(null);
  const [hTrackLen, setHTrackLen] = useState(Math.max(canvasWidth - BAR_SIZE - 28, 100));
  const [vTrackLen, setVTrackLen] = useState(Math.max(canvasHeight - TOP_OFFSET - BAR_SIZE - 28, 100));
  const [draggingAxis, setDraggingAxis] = useState<'x' | 'y' | null>(null);
  const lockedBoundsRef = useRef<WorldBounds | null>(null);

  // Keep track pixel dimensions synchronized on resize
  useEffect(() => {
    const updateTrackSizes = () => {
      if (hTrackRef.current) {
        setHTrackLen(Math.max(hTrackRef.current.clientWidth, 40));
      }
      if (vTrackRef.current) {
        setVTrackLen(Math.max(vTrackRef.current.clientHeight, 40));
      }
    };
    updateTrackSizes();

    const observer = new ResizeObserver(updateTrackSizes);
    if (hTrackRef.current) observer.observe(hTrackRef.current);
    if (vTrackRef.current) observer.observe(vTrackRef.current);
    window.addEventListener('resize', updateTrackSizes);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateTrackSizes);
    };
  }, [canvasWidth, canvasHeight]);

  const safeZoom = Math.max(zoom, 0.05);
  const vpWorldX = -pan.x / safeZoom;
  const vpWorldY = -pan.y / safeZoom;
  const vpWorldW = Math.max(canvasWidth, 300) / safeZoom;
  const vpWorldH = Math.max(canvasHeight - TOP_OFFSET, 200) / safeZoom;

  // Dynamic world bounds encompassing all diagram elements + current viewport with comfortable margin
  const dynamicBounds = useMemo<WorldBounds>(() => {
    let minX = -500;
    let minY = -350;
    let maxX = 2400;
    let maxY = 1600;

    const pad = 500;

    tables.forEach(t => {
      const w = (t.width || TABLE_WIDTH) * fontScale;
      const h = getTableHeight(t, fontScale);
      minX = Math.min(minX, t.x - pad);
      minY = Math.min(minY, t.y - pad);
      maxX = Math.max(maxX, t.x + w + pad);
      maxY = Math.max(maxY, t.y + h + pad);
    });

    stickies.forEach(s => {
      minX = Math.min(minX, s.x - pad);
      minY = Math.min(minY, s.y - pad);
      maxX = Math.max(maxX, s.x + s.width + pad);
      maxY = Math.max(maxY, s.y + s.height + pad);
    });

    frames.forEach(f => {
      minX = Math.min(minX, f.x - pad);
      minY = Math.min(minY, f.y - pad);
      maxX = Math.max(maxX, f.x + f.width + pad);
      maxY = Math.max(maxY, f.y + f.height + pad);
    });

    // Always allow smooth scrolling slightly beyond current viewport in every direction
    const vpMargin = 220;
    minX = Math.min(minX, vpWorldX - vpMargin);
    minY = Math.min(minY, vpWorldY - vpMargin);
    maxX = Math.max(maxX, vpWorldX + vpWorldW + vpMargin);
    maxY = Math.max(maxY, vpWorldY + vpWorldH + vpMargin);

    return { minX, maxX, minY, maxY };
  }, [tables, stickies, frames, fontScale, vpWorldX, vpWorldY, vpWorldW, vpWorldH]);

  const bounds = draggingAxis && lockedBoundsRef.current ? lockedBoundsRef.current : dynamicBounds;

  // Horizontal thumb geometry
  const worldW = Math.max(bounds.maxX - bounds.minX, vpWorldW + 1);
  const scrollableWorldW = Math.max(worldW - vpWorldW, 1);
  const rawThumbRatioX = Math.min(Math.max(vpWorldW / worldW, 0.08), 0.92);
  const thumbW = Math.max(MIN_THUMB_PX, Math.min(hTrackLen - 4, rawThumbRatioX * hTrackLen));
  const maxThumbLeft = Math.max(hTrackLen - thumbW, 1);
  const progressX = Math.min(Math.max((vpWorldX - bounds.minX) / scrollableWorldW, 0), 1);
  const thumbLeft = progressX * maxThumbLeft;

  // Vertical thumb geometry
  const worldH = Math.max(bounds.maxY - bounds.minY, vpWorldH + 1);
  const scrollableWorldH = Math.max(worldH - vpWorldH, 1);
  const rawThumbRatioY = Math.min(Math.max(vpWorldH / worldH, 0.08), 0.92);
  const thumbH = Math.max(MIN_THUMB_PX, Math.min(vTrackLen - 4, rawThumbRatioY * vTrackLen));
  const maxThumbTop = Math.max(vTrackLen - thumbH, 1);
  const progressY = Math.min(Math.max((vpWorldY - bounds.minY) / scrollableWorldH, 0), 1);
  const thumbTop = progressY * maxThumbTop;

  const startDrag = (axis: 'x' | 'y', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const frozenBounds = { ...dynamicBounds };
    lockedBoundsRef.current = frozenBounds;
    setDraggingAxis(axis);

    const startClientPos = axis === 'x' ? e.clientX : e.clientY;
    const startThumbOffset = axis === 'x' ? thumbLeft : thumbTop;
    const maxOffset = axis === 'x' ? maxThumbLeft : maxThumbTop;
    const frozenScrollable =
      axis === 'x'
        ? Math.max(frozenBounds.maxX - frozenBounds.minX - vpWorldW, 1)
        : Math.max(frozenBounds.maxY - frozenBounds.minY - vpWorldH, 1);
    const frozenMin = axis === 'x' ? frozenBounds.minX : frozenBounds.minY;

    const handleMove = (moveEvent: MouseEvent) => {
      const currentClientPos = axis === 'x' ? moveEvent.clientX : moveEvent.clientY;
      const delta = currentClientPos - startClientPos;
      const nextOffset = Math.min(Math.max(startThumbOffset + delta, 0), maxOffset);
      const nextProgress = nextOffset / maxOffset;
      const nextWorldCoord = frozenMin + nextProgress * frozenScrollable;
      const nextPanCoord = -nextWorldCoord * safeZoom;

      onPanChange(prev =>
        axis === 'x'
          ? { x: nextPanCoord, y: prev.y }
          : { x: prev.x, y: nextPanCoord }
      );
    };

    const handleUp = () => {
      lockedBoundsRef.current = null;
      setDraggingAxis(null);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  const handleTrackMouseDown = (axis: 'x' | 'y', e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    if (axis === 'x') {
      const clickX = e.clientX - rect.left;
      const targetOffset = Math.min(Math.max(clickX - thumbW / 2, 0), maxThumbLeft);
      const nextProgress = targetOffset / maxThumbLeft;
      const nextWorldX = bounds.minX + nextProgress * scrollableWorldW;
      onPanChange(prev => ({ x: -nextWorldX * safeZoom, y: prev.y }));
    } else {
      const clickY = e.clientY - rect.top;
      const targetOffset = Math.min(Math.max(clickY - thumbH / 2, 0), maxThumbTop);
      const nextProgress = targetOffset / maxThumbTop;
      const nextWorldY = bounds.minY + nextProgress * scrollableWorldH;
      onPanChange(prev => ({ x: prev.x, y: -nextWorldY * safeZoom }));
    }
  };

  const stepScroll = (dx: number, dy: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onPanChange(prev => ({ x: prev.x + dx, y: prev.y + dy }));
  };

  return (
    <>
      {/* Vertical Scrollbar (Right Edge) */}
      <div
        data-popup="true"
        onMouseDown={e => e.stopPropagation()}
        onWheel={e => e.stopPropagation()}
        aria-label="Barra de desplazamiento vertical del lienzo"
        className="absolute top-14 right-0 bottom-3.5 w-3.5 z-[25] bg-slate-100/95 dark:bg-slate-900/95 border-l border-slate-200/90 dark:border-slate-800/90 flex flex-col select-none"
      >
        <button
          type="button"
          onMouseDown={e => stepScroll(0, SCROLL_STEP_PX, e)}
          title="Desplazar hacia arriba"
          aria-label="Desplazar hacia arriba"
          className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ChevronUp className="w-3 h-3" />
        </button>

        <div
          ref={vTrackRef}
          onMouseDown={e => handleTrackMouseDown('y', e)}
          className="flex-1 relative cursor-pointer"
        >
          <div
            onMouseDown={e => startDrag('y', e)}
            style={{ top: thumbTop, height: thumbH }}
            title="Arrastra para desplazarte verticalmente"
            className={`absolute left-[3px] right-[3px] rounded-full transition-colors ${
              draggingAxis === 'y'
                ? 'bg-amber-500 dark:bg-amber-400 cursor-grabbing'
                : 'bg-slate-400/80 hover:bg-slate-500 dark:bg-slate-600/85 dark:hover:bg-slate-500 cursor-grab'
            }`}
          />
        </div>

        <button
          type="button"
          onMouseDown={e => stepScroll(0, -SCROLL_STEP_PX, e)}
          title="Desplazar hacia abajo"
          aria-label="Desplazar hacia abajo"
          className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Horizontal Scrollbar (Bottom Edge) */}
      <div
        data-popup="true"
        onMouseDown={e => e.stopPropagation()}
        onWheel={e => e.stopPropagation()}
        aria-label="Barra de desplazamiento horizontal del lienzo"
        className="absolute bottom-0 left-0 right-3.5 h-3.5 z-[25] bg-slate-100/95 dark:bg-slate-900/95 border-t border-slate-200/90 dark:border-slate-800/90 flex flex-row select-none"
      >
        <button
          type="button"
          onMouseDown={e => stepScroll(SCROLL_STEP_PX, 0, e)}
          title="Desplazar hacia la izquierda"
          aria-label="Desplazar hacia la izquierda"
          className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3 h-3" />
        </button>

        <div
          ref={hTrackRef}
          onMouseDown={e => handleTrackMouseDown('x', e)}
          className="flex-1 relative cursor-pointer"
        >
          <div
            onMouseDown={e => startDrag('x', e)}
            style={{ left: thumbLeft, width: thumbW }}
            title="Arrastra para desplazarte horizontalmente"
            className={`absolute top-[3px] bottom-[3px] rounded-full transition-colors ${
              draggingAxis === 'x'
                ? 'bg-amber-500 dark:bg-amber-400 cursor-grabbing'
                : 'bg-slate-400/80 hover:bg-slate-500 dark:bg-slate-600/85 dark:hover:bg-slate-500 cursor-grab'
            }`}
          />
        </div>

        <button
          type="button"
          onMouseDown={e => stepScroll(-SCROLL_STEP_PX, 0, e)}
          title="Desplazar hacia la derecha"
          aria-label="Desplazar hacia la derecha"
          className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>

      {/* Bottom-Right Scrollbar Corner Cap */}
      <div
        data-popup="true"
        onMouseDown={e => e.stopPropagation()}
        className="absolute bottom-0 right-0 w-3.5 h-3.5 z-[25] bg-slate-100/95 dark:bg-slate-900/95 border-t border-l border-slate-200/90 dark:border-slate-800/90 select-none"
      />
    </>
  );
};
