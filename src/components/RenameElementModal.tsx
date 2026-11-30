import React, { useEffect, useRef, useState } from 'react';
import {
  Pencil,
  X,
  Check,
  Database,
  Table2,
  SquareDashedBottom,
  StickyNote,
  GitBranch,
} from 'lucide-react';

export type PendingRenameTarget =
  | { kind: 'table'; id: string; currentName: string }
  | { kind: 'database'; frameId: string; databaseId: string; currentName: string }
  | { kind: 'frame'; id: string; currentName: string }
  | { kind: 'sticky'; id: string; currentName: string }
  | { kind: 'relation'; id: string; currentName: string; subtitle: string };

interface RenameElementModalProps {
  target: PendingRenameTarget | null;
  onClose: () => void;
  onConfirm: (newName: string) => void;
}

export const RenameElementModal: React.FC<RenameElementModalProps> = ({
  target,
  onClose,
  onConfirm,
}) => {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!target) return;
    setValue(target.currentName);
    const frameId = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [target, onClose]);

  if (!target) return null;

  const isOptionalName = target.kind === 'relation' || target.kind === 'sticky';
  const isSqlIdentifier = target.kind === 'table' || target.kind === 'database';

  const config = (() => {
    switch (target.kind) {
      case 'table':
        return {
          title: 'Renombrar tabla',
          label: 'Nombre de la tabla',
          placeholder: 'ej. usuarios, pedidos',
          hint: 'Los espacios se reemplazarán automáticamente por guiones bajos (_).',
          icon: <Table2 className="w-5 h-5" />,
          iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
        };
      case 'database':
        return {
          title: 'Renombrar base de datos',
          label: 'Nombre de la base de datos',
          placeholder: 'ej. tienda_online',
          hint: 'Se actualizará el nombre de la base de datos y su panel contenedor.',
          icon: <Database className="w-5 h-5" />,
          iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        };
      case 'frame':
        return {
          title: 'Renombrar panel',
          label: 'Título del panel',
          placeholder: 'ej. Módulo de Facturación',
          hint: 'Nombre visible en la cabecera del panel.',
          icon: <SquareDashedBottom className="w-5 h-5" />,
          iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        };
      case 'sticky':
        return {
          title: 'Renombrar nota',
          label: 'Título de la nota',
          placeholder: 'ej. Pendientes, Reglas de negocio',
          hint: 'Déjalo vacío para mostrar el título predeterminado "Nota".',
          icon: <StickyNote className="w-5 h-5" />,
          iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        };
      case 'relation':
        return {
          title: 'Renombrar relación',
          label: `Etiqueta (${target.subtitle})`,
          placeholder: 'ej. pertenece_a, tiene_muchos',
          hint: 'Déjalo vacío para ocultar la etiqueta de la relación.',
          icon: <GitBranch className="w-5 h-5" />,
          iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        };
    }
  })();

  const trimmed = value.trim();
  const canSubmit = isOptionalName || trimmed.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const normalized = isSqlIdentifier
      ? trimmed.replace(/\s+/g, '_')
      : trimmed;
    onConfirm(normalized);
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm select-none">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-element-modal-title"
        data-popup="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${config.iconBg}`}>
              {config.icon}
            </div>
            <div>
              <h2
                id="rename-element-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                {config.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Escribe el nuevo nombre para este objeto
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="rename-element-input"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5 text-amber-500" />
              <span>{config.label}</span>
            </label>
            <input
              ref={inputRef}
              id="rename-element-input"
              type="text"
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder={config.placeholder}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all ${
                isSqlIdentifier ? 'font-mono' : 'font-sans'
              }`}
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {config.hint}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Guardar nombre</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
