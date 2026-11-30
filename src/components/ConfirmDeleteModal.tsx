import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Trash2,
  X,
  Database,
  Table2,
  Eye,
  GitBranch,
  SquareDashedBottom,
  StickyNote,
  Columns3,
  Layers,
} from 'lucide-react';
import {
  DatabaseItem,
  TableNode,
  FrameNode,
  StickyNode,
  Relationship,
  CanvasSelectionItem,
} from '../types/erd';

export type PendingDeleteTarget =
  | {
      kind: 'database';
      database: DatabaseItem;
      tablesCount: number;
      relationsCount: number;
      viewsCount: number;
    }
  | {
      kind: 'table';
      table: TableNode;
      databaseName?: string;
      columnsCount: number;
      relationsCount: number;
    }
  | {
      kind: 'frame';
      frame: FrameNode;
    }
  | {
      kind: 'sticky';
      sticky: StickyNode;
    }
  | {
      kind: 'relation';
      relationship: Relationship;
      fromTableName: string;
      toTableName: string;
    }
  | {
      kind: 'selection';
      items: CanvasSelectionItem[];
      tablesCount: number;
      stickiesCount: number;
      framesCount: number;
      relationsCount: number;
    };

interface ConfirmDeleteModalProps {
  target: PendingDeleteTarget | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  target,
  onClose,
  onConfirm,
}) => {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!target) return;
    // Focus Cancel button by default so accidental Enter never deletes elements
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const headerTitle = (() => {
    switch (target.kind) {
      case 'database':
        return 'Eliminar base de datos';
      case 'table':
        return 'Eliminar tabla';
      case 'frame':
        return 'Eliminar panel';
      case 'sticky':
        return 'Eliminar nota adhesiva';
      case 'relation':
        return 'Eliminar relación';
      case 'selection':
        return `Eliminar selección (${target.tablesCount + target.stickiesCount + target.framesCount})`;
    }
  })();

  const confirmLabel = (() => {
    switch (target.kind) {
      case 'database':
        return 'Sí, eliminar base de datos';
      case 'table':
        return 'Sí, eliminar tabla';
      case 'frame':
        return 'Sí, eliminar panel';
      case 'sticky':
        return 'Sí, eliminar nota';
      case 'relation':
        return 'Sí, eliminar relación';
      case 'selection':
        return 'Sí, eliminar elementos';
    }
  })();

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-modal-title"
        data-popup="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-rose-50/60 dark:bg-rose-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="confirm-delete-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                {headerTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Confirma esta acción antes de continuar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {target.kind === 'database' && (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                ¿Estás seguro de que deseas eliminar la base de datos{' '}
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                  <Database className="w-3 h-3 text-rose-500" />
                  {target.database.name}
                </span>
                ? Se eliminará su panel contenedor y todo el contenido asociado a ella.
              </p>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3 grid grid-cols-3 gap-2 text-center">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <Table2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{target.tablesCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.tablesCount === 1 ? 'Tabla' : 'Tablas'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5 border-x border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <GitBranch className="w-3.5 h-3.5 text-amber-500" />
                    <span>{target.relationsCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.relationsCount === 1 ? 'Relación' : 'Relaciones'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <Eye className="w-3.5 h-3.5 text-violet-500" />
                    <span>{target.viewsCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.viewsCount === 1 ? 'Vista' : 'Vistas'}
                  </span>
                </div>
              </div>
            </>
          )}

          {target.kind === 'table' && (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                ¿Estás seguro de que deseas eliminar la tabla{' '}
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                  <Table2 className="w-3 h-3 text-rose-500" />
                  {target.table.name}
                </span>
                {target.databaseName ? (
                  <>
                    {' '}de la base de datos{' '}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {target.databaseName}
                    </span>
                  </>
                ) : null}
                ? También se eliminarán sus relaciones conectadas.
              </p>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3 grid grid-cols-2 gap-2 text-center">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <Columns3 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{target.columnsCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.columnsCount === 1 ? 'Columna' : 'Columnas'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5 border-l border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <GitBranch className="w-3.5 h-3.5 text-amber-500" />
                    <span>{target.relationsCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.relationsCount === 1 ? 'Relación afectada' : 'Relaciones afectadas'}
                  </span>
                </div>
              </div>
            </>
          )}

          {target.kind === 'frame' && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              ¿Estás seguro de que deseas eliminar el panel{' '}
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                <SquareDashedBottom className="w-3 h-3 text-rose-500" />
                {target.frame.title || 'Sin título'}
              </span>
              ? Los elementos situados en su interior permanecerán en el lienzo.
            </p>
          )}

          {target.kind === 'sticky' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                ¿Estás seguro de que deseas eliminar esta nota adhesiva del lienzo?
              </p>
              {target.sticky.text?.trim() && (
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2">
                  <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className="line-clamp-2 italic">"{target.sticky.text.trim()}"</span>
                </div>
              )}
            </div>
          )}

          {target.kind === 'relation' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                ¿Estás seguro de que deseas eliminar la relación entre las tablas indicadas?
              </p>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-mono">
                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {target.fromTableName}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                  {target.relationship.cardinality}
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {target.toTableName}
                </span>
              </div>
            </div>
          )}

          {target.kind === 'selection' && (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                ¿Estás seguro de que deseas eliminar los elementos seleccionados del diagrama?
              </p>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <Table2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{target.tablesCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.tablesCount === 1 ? 'Tabla' : 'Tablas'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <Layers className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{target.framesCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.framesCount === 1 ? 'Panel' : 'Paneles'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                    <span>{target.stickiesCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.stickiesCount === 1 ? 'Nota' : 'Notas'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="flex items-center gap-1 text-slate-800 dark:text-slate-100 font-mono font-bold text-sm">
                    <GitBranch className="w-3.5 h-3.5 text-rose-500" />
                    <span>{target.relationsCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {target.relationsCount === 1 ? 'Relación' : 'Relaciones'}
                  </span>
                </div>
              </div>
            </>
          )}

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Consejo: si borras algo por accidente, podrás recuperarlo con{' '}
            <kbd className="font-mono px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              Ctrl+Z
            </kbd>
            .
          </p>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
