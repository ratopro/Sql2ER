import React, { useEffect, useState } from 'react';
import { StickyNode } from '../types/erd';
import { Trash2, Palette, Check, Group, Pipette } from 'lucide-react';
import { ResizeHandles, ResizeHandle } from './ResizeHandles';
import {
  STICKY_COLOR_PRESETS,
  isHexColorDark,
  normalizeHexColor,
  resolveStickyColors,
} from '../utils/stickyColors';

interface StickyNoteProps {
  sticky: StickyNode;
  isSelected: boolean;
  onSelect: (e: React.MouseEvent) => void;
  onUpdate: (updated: StickyNode) => void;
  onDelete: (id: string) => void;
  onStartResize?: (handle: ResizeHandle, e: React.MouseEvent) => void;
  isOpenColorPicker?: boolean;
  onToggleColorPicker?: (open: boolean) => void;
  isGroupHighlighted?: boolean;
}

export const StickyNote: React.FC<StickyNoteProps> = ({
  sticky,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onStartResize,
  isOpenColorPicker,
  onToggleColorPicker,
  isGroupHighlighted = false,
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Sync automatically with app dark/light theme changes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDarkTheme(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const resolved = resolveStickyColors(sticky.color, isDarkTheme);
  const [hexDraft, setHexDraft] = useState<string>(resolved.swatchHex.toUpperCase());

  useEffect(() => {
    setHexDraft(resolved.swatchHex.toUpperCase());
  }, [resolved.swatchHex]);

  const isColorOpen = isOpenColorPicker !== undefined ? isOpenColorPicker : showColorPicker;
  const toggleColorPicker = (next?: boolean) => {
    const target = next !== undefined ? next : !isColorOpen;
    if (onToggleColorPicker) {
      onToggleColorPicker(target);
    } else {
      setShowColorPicker(target);
    }
  };

  const handleHexInputChange = (val: string) => {
    const cleaned = val.startsWith('#') ? val : `#${val}`;
    setHexDraft(cleaned.toUpperCase());
    const normalized = normalizeHexColor(cleaned);
    if (normalized) {
      onUpdate({ ...sticky, color: normalized });
    }
  };

  const handleNativeColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const hex = e.target.value.toLowerCase();
    setHexDraft(hex.toUpperCase());
    onUpdate({ ...sticky, color: hex });
  };

  return (
    <div
      onClick={onSelect}
      style={{
        transform: `translate3d(${sticky.x}px, ${sticky.y}px, 0)`,
        width: sticky.width,
        height: sticky.height,
        minHeight: 80,
        backgroundColor: resolved.fill,
        borderColor: isSelected ? '#f59e0b' : isGroupHighlighted ? '#818cf8' : resolved.border,
        color: resolved.text,
      }}
      className={`absolute left-0 top-0 rounded-lg p-3 shadow-md flex flex-col justify-between border select-none group/resizable group transition-shadow ${
        isSelected
          ? 'ring-2 ring-amber-500 shadow-xl z-10'
          : isGroupHighlighted
          ? 'ring-2 ring-indigo-400/80 shadow-lg z-[5]'
          : 'hover:shadow-lg'
      }`}
    >
      {/* 8 resize handle points on border */}
      {onStartResize && (
        <ResizeHandles
          isSelected={isSelected}
          onStartResize={onStartResize}
        />
      )}

      {/* Sticky top toolbar */}
      <div className="flex items-center justify-between gap-1 opacity-75 group-hover:opacity-100 transition-opacity mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            title={sticky.title?.trim() || 'Nota'}
            className="text-[10px] font-mono tracking-wide uppercase font-semibold opacity-80 truncate"
          >
            {sticky.title?.trim() || 'Nota'}
          </span>
          {sticky.groupId && (
            <span
              title="Nota agrupada (se mueve junto con el resto del grupo)"
              className="inline-flex items-center px-1 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/30"
            >
              <Group className="w-2.5 h-2.5" />
            </span>
          )}
        </div>

        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
          {/* Expanded Color Palette & Custom Color Picker */}
          <div className="relative">
            <button
              type="button"
              data-popup-trigger="true"
              data-tooltip="Cambiar color de la nota"
              aria-label="Cambiar color de la nota"
              onClick={() => toggleColorPicker()}
              className={`p-1 rounded transition-colors cursor-pointer ${
                resolved.isDarkSurface ? 'hover:bg-white/15' : 'hover:bg-black/10'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
            </button>

            {isColorOpen && (
              <div
                data-popup="true"
                data-dropdown="true"
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                className="absolute right-0 top-full mt-1.5 w-60 p-2.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 z-[150] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Paleta de colores
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {resolved.isCustom ? 'Personalizado' : STICKY_COLOR_PRESETS.find(p => p.id === sticky.color)?.name || 'Amarillo'}
                  </span>
                </div>

                {/* 18-Color Preset Grid (3 rows x 6 columns) */}
                <div className="grid grid-cols-6 gap-1.5">
                  {STICKY_COLOR_PRESETS.map(preset => {
                    const isActive = sticky.color === preset.id;
                    const darkSwatch = isHexColorDark(preset.fill);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-tooltip={preset.name}
                        aria-label={preset.name}
                        onClick={() => {
                          onUpdate({ ...sticky, color: preset.id });
                          toggleColorPicker(false);
                        }}
                        style={{
                          backgroundColor: preset.fill,
                          borderColor: isActive ? '#f59e0b' : preset.border,
                        }}
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                          isActive ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                        }`}
                      >
                        {isActive && (
                          <Check
                            className={`w-3.5 h-3.5 stroke-[3] ${
                              darkSwatch ? 'text-white' : 'text-slate-900'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Picker + HEX Input */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Pipette className="w-3 h-3 text-amber-500" />
                    Color personalizado
                  </span>

                  <div className="flex items-center gap-2">
                    <label
                      data-tooltip="Elegir cualquier color personalizado"
                      className="relative w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden shrink-0 cursor-pointer shadow-xs hover:ring-2 hover:ring-amber-500 transition-all"
                      style={{ backgroundColor: resolved.swatchHex }}
                    >
                      <input
                        type="color"
                        value={resolved.swatchHex}
                        onChange={handleNativeColorChange}
                        aria-label="Selector de color personalizado"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </label>

                    <input
                      type="text"
                      value={hexDraft}
                      maxLength={7}
                      spellCheck={false}
                      onChange={e => handleHexInputChange(e.target.value)}
                      onBlur={() => setHexDraft(resolved.swatchHex.toUpperCase())}
                      placeholder="#FEF3C7"
                      aria-label="Código hexadecimal de color"
                      className="flex-1 min-w-0 px-2 py-1.5 rounded-lg text-xs font-mono font-semibold uppercase bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Delete note */}
          <button
            type="button"
            data-tooltip="Eliminar nota"
            aria-label="Eliminar nota"
            onClick={e => {
              e.stopPropagation();
              onDelete(sticky.id);
            }}
            className="p-1 rounded hover:bg-rose-500/25 text-rose-500 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editable multiline note body */}
      <textarea
        value={sticky.text}
        onChange={e => onUpdate({ ...sticky, text: e.target.value })}
        onClick={e => e.stopPropagation()}
        placeholder="Escribe una nota aquí..."
        style={{ color: resolved.text }}
        className="flex-1 w-full bg-transparent resize-none outline-none text-xs leading-relaxed font-sans placeholder:opacity-50"
      />
    </div>
  );
};
