import React from 'react';
import { Minus, Plus, Maximize2, Map, Type } from 'lucide-react';

interface ZoomBarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitToScreen: () => void;
  showMinimap: boolean;
  onToggleMinimap: () => void;
  fontSizePercent: number;
  onIncreaseFontSize: () => void;
  onDecreaseFontSize: () => void;
  onResetFontSize: () => void;
}

export const ZoomBar: React.FC<ZoomBarProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToScreen,
  showMinimap,
  onToggleMinimap,
  fontSizePercent,
  onIncreaseFontSize,
  onDecreaseFontSize,
  onResetFontSize,
}) => {
  const percentage = Math.round(zoom * 100);

  return (
    <div className="absolute right-6 bottom-6 z-20 flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-lg select-none text-slate-700 dark:text-slate-300">
      {/* Canvas Zoom Section */}
      <button
        onClick={onZoomOut}
        data-tooltip="Alejar lienzo"
        data-shortcut="-"
        aria-label="Alejar lienzo"
        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>

      {/* Percentage click to 100% */}
      <button
        onClick={onResetZoom}
        data-tooltip="Restablecer zoom al 100%"
        data-shortcut="0"
        aria-label="Restablecer zoom al 100%"
        className="px-2 py-1 text-xs font-mono font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors tabular-nums min-w-[50px] text-center cursor-pointer"
      >
        {percentage}%
      </button>

      {/* Zoom in */}
      <button
        onClick={onZoomIn}
        data-tooltip="Acercar lienzo"
        data-shortcut="+"
        aria-label="Acercar lienzo"
        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>

      <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 my-auto mx-0.5" />

      {/* Text Size Scale Section (Ctrl + / Ctrl -) */}
      <button
        onClick={onDecreaseFontSize}
        data-tooltip="Reducir texto global"
        data-shortcut="Ctrl+-"
        aria-label="Reducir texto global"
        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
      >
        <span className="text-[10px] font-mono font-bold">A-</span>
      </button>

      <button
        onClick={onResetFontSize}
        data-tooltip="Restablecer texto al 100%"
        data-shortcut="Ctrl+0"
        aria-label="Restablecer texto al 100%"
        className={`px-1.5 py-1 text-xs font-mono font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors tabular-nums flex items-center gap-1 cursor-pointer ${
          fontSizePercent !== 100 ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
        }`}
      >
        <Type className="w-3 h-3 text-slate-400" />
        <span>{fontSizePercent}%</span>
      </button>

      <button
        onClick={onIncreaseFontSize}
        data-tooltip="Aumentar texto global"
        data-shortcut="Ctrl++"
        aria-label="Aumentar texto global"
        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
      >
        <span className="text-[10px] font-mono font-bold">A+</span>
      </button>

      <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 my-auto mx-0.5" />

      {/* Fit to content */}
      <button
        onClick={onFitToScreen}
        data-tooltip="Ajustar diagrama a la pantalla"
        data-shortcut="Shift+1"
        aria-label="Ajustar diagrama a la pantalla"
        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>

      {/* Minimap toggle */}
      <button
        onClick={onToggleMinimap}
        data-tooltip={showMinimap ? 'Ocultar minimapa' : 'Mostrar minimapa'}
        data-shortcut="M"
        aria-label={showMinimap ? 'Ocultar minimapa' : 'Mostrar minimapa'}
        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
          showMinimap
            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
        }`}
      >
        <Map className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
