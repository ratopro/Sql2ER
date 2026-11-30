import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Group,
  Ungroup,
  Copy,
  Trash2,
  Table2,
  StickyNote,
  SquareDashedBottom,
  Maximize2,
  CheckSquare,
  Clock,
  Layers,
  BoxSelect,
  Database,
  Pencil,
} from 'lucide-react';
import { GroupableNodeType } from '../types/erd';

export interface CanvasContextMenuState {
  screenX: number;
  screenY: number;
  worldX: number;
  worldY: number;
  targetType: 'canvas' | GroupableNodeType | 'relation';
  targetId?: string;
}

interface CanvasContextMenuProps {
  menu: CanvasContextMenuState;
  selectedCount: number;
  canGroup: boolean;
  canUngroup: boolean;
  canCreateTable?: boolean;
  targetGroupId?: string;
  targetGroupSize?: number;
  isTargetDatabasePanel?: boolean;
  targetDatabaseName?: string;
  targetLabel?: string;
  frameContainedCount?: number;
  onClose: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onSelectGroup?: () => void;
  onSelectFrameContents?: () => void;
  onRequestDeleteDatabase?: () => void;
  onRenameTarget?: () => void;
  onSelectAll: () => void;
  onDuplicateTarget?: () => void;
  onDeleteSelected: () => void;
  onAddStepForTable?: () => void;
  onCreateTableHere: () => void;
  onCreateStickyHere: () => void;
  onCreateFrameHere: () => void;
  onFitToScreen: () => void;
}

export const CanvasContextMenu: React.FC<CanvasContextMenuProps> = ({
  menu,
  selectedCount,
  canGroup,
  canUngroup,
  canCreateTable = true,
  targetGroupId,
  targetGroupSize = 0,
  isTargetDatabasePanel = false,
  targetDatabaseName,
  targetLabel,
  frameContainedCount = 0,
  onClose,
  onGroup,
  onUngroup,
  onSelectGroup,
  onSelectFrameContents,
  onRequestDeleteDatabase,
  onRenameTarget,
  onSelectAll,
  onDuplicateTarget,
  onDeleteSelected,
  onAddStepForTable,
  onCreateTableHere,
  onCreateStickyHere,
  onCreateFrameHere,
  onFitToScreen,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: menu.screenX, y: menu.screenY });

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const margin = 10;
    const nextX = Math.min(menu.screenX, window.innerWidth - rect.width - margin);
    const nextY = Math.min(menu.screenY, window.innerHeight - rect.height - margin);
    setPos({
      x: Math.max(margin, nextX),
      y: Math.max(margin, nextY),
    });
  }, [menu.screenX, menu.screenY]);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleWheel = () => onClose();

    window.addEventListener('mousedown', handleMouseDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      window.removeEventListener('mousedown', handleMouseDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [onClose]);

  const runAndClose = (action?: () => void) => {
    if (action) action();
    onClose();
  };

  const isSingleDbPanel = menu.targetType === 'frame' && isTargetDatabasePanel && selectedCount <= 1;
  const canDelete =
    menu.targetType === 'relation' ||
    (selectedCount > 0 && !isSingleDbPanel);

  const deleteLabel = (() => {
    if (menu.targetType === 'relation') return 'Borrar relación';
    if (selectedCount > 1) return `Borrar selección (${selectedCount})`;
    if (menu.targetType === 'table') {
      return targetLabel ? `Borrar tabla "${targetLabel}"` : 'Borrar tabla';
    }
    if (menu.targetType === 'frame') {
      return targetLabel ? `Borrar panel "${targetLabel}"` : 'Borrar panel';
    }
    if (menu.targetType === 'sticky') return 'Borrar nota';
    return 'Borrar elemento';
  })();

  const renameLabel = (() => {
    if (menu.targetType === 'table') return 'Renombrar tabla';
    if (menu.targetType === 'frame') {
      return isTargetDatabasePanel ? 'Renombrar base de datos' : 'Renombrar panel';
    }
    if (menu.targetType === 'sticky') return 'Renombrar nota';
    if (menu.targetType === 'relation') return 'Renombrar relación';
    return 'Renombrar';
  })();

  return (
    <div
      ref={menuRef}
      role="menu"
      data-popup="true"
      data-dropdown="true"
      onContextMenu={e => e.preventDefault()}
      style={{ left: pos.x, top: pos.y }}
      className="fixed z-[250] min-w-[252px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700/80 py-1.5 text-slate-800 dark:text-slate-100 select-none animate-in fade-in zoom-in-95 duration-100"
    >
      {/* 1. Primary Option: Agrupar objetos */}
      <button
        type="button"
        disabled={!canGroup}
        onClick={() => runAndClose(onGroup)}
        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-3 text-xs transition-colors ${
          canGroup
            ? 'hover:bg-amber-50 dark:hover:bg-amber-950/50 text-slate-900 dark:text-slate-100 font-semibold cursor-pointer'
            : 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Group className={`w-4 h-4 shrink-0 ${canGroup ? 'text-amber-600 dark:text-amber-400' : 'opacity-60'}`} />
          <div className="flex flex-col min-w-0">
            <span className="leading-tight">Agrupar objetos</span>
            {!canGroup && (
              <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500 truncate mt-0.5">
                Shift+Clic o Shift+Arrastrar (2+)
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {canGroup && (
            <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[10px] font-mono font-bold">
              {selectedCount}
            </span>
          )}
          <kbd className="text-[10px] font-mono text-slate-400 dark:text-slate-500">Ctrl+G</kbd>
        </div>
      </button>

      {/* Ungroup option when any targeted/selected item belongs to a group */}
      {canUngroup && (
        <button
          type="button"
          onClick={() => runAndClose(onUngroup)}
          className="w-full px-3 py-2 text-left flex items-center justify-between gap-3 text-xs text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Ungroup className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
            <span className="font-medium">Desagrupar objetos</span>
          </div>
          <kbd className="text-[10px] font-mono text-slate-400 dark:text-slate-500">Ctrl+Shift+G</kbd>
        </button>
      )}

      {/* Select entire group */}
      {targetGroupId && targetGroupSize >= 2 && onSelectGroup && (
        <button
          type="button"
          onClick={() => runAndClose(onSelectGroup)}
          className="w-full px-3 py-1.5 text-left flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>Seleccionar grupo completo</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">{targetGroupSize}</span>
        </button>
      )}

      {/* Rename option for every canvas object (Table, Database panel, Frame, Sticky Note, Relationship) */}
      {menu.targetType !== 'canvas' && onRenameTarget && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => runAndClose(onRenameTarget)}
            className="w-full px-3 py-1.5 text-left flex items-center justify-between gap-3 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Pencil className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{renameLabel}</span>
            </div>
            <kbd className="text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0">F2</kbd>
          </button>
        </>
      )}

      {/* Frame-specific helper: select contained elements */}
      {menu.targetType === 'frame' && frameContainedCount > 0 && onSelectFrameContents && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => runAndClose(onSelectFrameContents)}
            className="w-full px-3 py-1.5 text-left flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <BoxSelect className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Seleccionar contenido del panel</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">{frameContainedCount}</span>
          </button>
        </>
      )}

      {/* Target-specific actions (Table / Sticky) */}
      {(menu.targetType === 'table' || menu.targetType === 'sticky') && selectedCount === 1 && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          {onDuplicateTarget && (
            <button
              type="button"
              onClick={() => runAndClose(onDuplicateTarget)}
              className="w-full px-3 py-1.5 text-left flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{menu.targetType === 'table' ? 'Duplicar tabla' : 'Duplicar nota'}</span>
            </button>
          )}
          {menu.targetType === 'table' && onAddStepForTable && (
            <button
              type="button"
              onClick={() => runAndClose(onAddStepForTable)}
              className="w-full px-3 py-1.5 text-left flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Añadir paso de evolución</span>
            </button>
          )}
        </>
      )}

      {/* Empty canvas creation actions */}
      {menu.targetType === 'canvas' && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <button
            type="button"
            disabled={!canCreateTable}
            onClick={() => {
              if (canCreateTable) runAndClose(onCreateTableHere);
            }}
            className={`w-full px-3 py-1.5 text-left flex items-center gap-2.5 text-xs transition-colors ${
              canCreateTable
                ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                : 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <Table2 className={`w-3.5 h-3.5 shrink-0 ${canCreateTable ? 'text-indigo-500' : 'opacity-60'}`} />
            <div className="min-w-0">
              <span className="block leading-tight">Nueva tabla aquí</span>
              {!canCreateTable && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                  Crea primero una base de datos
                </span>
              )}
            </div>
          </button>
          <button
            type="button"
            onClick={() => runAndClose(onCreateStickyHere)}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Nueva nota aquí</span>
          </button>
          <button
            type="button"
            onClick={() => runAndClose(onCreateFrameHere)}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <SquareDashedBottom className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Nuevo panel aquí</span>
          </button>
        </>
      )}

      {/* General canvas selection / viewport actions */}
      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
      <button
        type="button"
        onClick={() => runAndClose(onSelectAll)}
        className="w-full px-3 py-1.5 text-left flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <CheckSquare className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>Seleccionar todo</span>
        </div>
        <kbd className="text-[10px] font-mono text-slate-400 dark:text-slate-500">Ctrl+A</kbd>
      </button>

      {menu.targetType === 'canvas' && (
        <button
          type="button"
          onClick={() => runAndClose(onFitToScreen)}
          className="w-full px-3 py-1.5 text-left flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>Ajustar diagrama a pantalla</span>
        </button>
      )}

      {/* Delete Database action when right-clicking a database panel */}
      {menu.targetType === 'frame' && isTargetDatabasePanel && onRequestDeleteDatabase && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => runAndClose(onRequestDeleteDatabase)}
            className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <div className="relative shrink-0">
              <Database className="w-3.5 h-3.5" />
            </div>
            <span className="truncate">
              {targetDatabaseName ? `Borrar base de datos "${targetDatabaseName}"` : 'Borrar base de datos'}
            </span>
          </button>
        </>
      )}

      {/* Delete action for tables, panels, notes, relationships, and multi-selection */}
      {canDelete && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => runAndClose(onDeleteSelected)}
            className="w-full px-3 py-2 text-left flex items-center justify-between gap-3 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{deleteLabel}</span>
            </div>
            <kbd className="text-[10px] font-mono opacity-70 shrink-0">Supr</kbd>
          </button>
        </>
      )}
    </div>
  );
};
