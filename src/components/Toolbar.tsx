import React from 'react';
import { 
  MousePointer, 
  Hand, 
  Table2, 
  Network, 
  StickyNote as StickyIcon, 
  SquareDashed, 
  FileCode,
  LayoutTemplate,
  Clock,
  Database,
  Eye
} from 'lucide-react';
import { CanvasTool } from '../types/erd';

interface ToolbarProps {
  activeTool: CanvasTool;
  onSelectTool: (tool: CanvasTool) => void;
  onOpenSqlImport: () => void;
  onOpenTemplates: () => void;
  onOpenCreateDatabase: () => void;
  onOpenViews?: () => void;
  viewsCount?: number;
  isTimelineOpen: boolean;
  onToggleTimeline: () => void;
  canCreateTable?: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  onSelectTool,
  onOpenSqlImport,
  onOpenTemplates,
  onOpenCreateDatabase,
  onOpenViews,
  viewsCount = 0,
  isTimelineOpen,
  onToggleTimeline,
  canCreateTable = true,
}) => {
  const tools: { id: CanvasTool; label: string; shortcut: string; icon: React.ReactNode }[] = [
    { id: 'select', label: 'Seleccionar', shortcut: 'V', icon: <MousePointer className="w-4 h-4" /> },
    { id: 'pan', label: 'Mover lienzo (Mano)', shortcut: 'Espacio / H', icon: <Hand className="w-4 h-4" /> },
    { id: 'table', label: 'Nueva Tabla / Entidad', shortcut: 'T', icon: <Table2 className="w-4 h-4" /> },
    { id: 'connector', label: 'Conector de Relación', shortcut: 'C', icon: <Network className="w-4 h-4" /> },
    { id: 'sticky', label: 'Nota Adhesiva', shortcut: 'N', icon: <StickyIcon className="w-4 h-4" /> },
    { id: 'frame', label: 'Marco de Módulo', shortcut: 'F', icon: <SquareDashed className="w-4 h-4" /> },
  ];

  return (
    <div className="absolute left-4 top-20 z-20 flex flex-col items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1.5 shadow-lg select-none gap-1">
      {tools.map(tool => {
        const isDisabled = tool.id === 'table' && !canCreateTable;
        const isActive = !isDisabled && activeTool === tool.id;
        return (
          <button
            key={tool.id}
            disabled={isDisabled}
            onClick={() => {
              if (!isDisabled) onSelectTool(tool.id);
            }}
            data-tooltip={
              isDisabled
                ? 'Crea primero una base de datos para crear una tabla'
                : tool.label
            }
            data-shortcut={isDisabled ? undefined : tool.shortcut}
            aria-label={tool.label}
            className={`relative p-2.5 rounded-lg transition-all flex items-center justify-center ${
              isDisabled
                ? 'text-slate-400 dark:text-slate-600 opacity-40 cursor-not-allowed'
                : isActive 
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm cursor-pointer' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
            }`}
          >
            {tool.icon}
          </button>
        );
      })}

      <div className="w-full h-px bg-slate-200 dark:bg-slate-800 my-1" />

      {/* Database Management button */}
      <button
        onClick={onOpenCreateDatabase}
        data-tooltip="Nueva Base de Datos"
        data-shortcut="Alt+B"
        aria-label="Nueva Base de Datos"
        className="relative p-2.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
      >
        <Database className="w-4 h-4" />
      </button>

      {/* Views quick button */}
      {onOpenViews && (
        <button
          onClick={onOpenViews}
          data-tooltip={`Vistas SQL (${viewsCount})`}
          data-shortcut="Alt+V"
          aria-label="Vistas SQL"
          className="relative p-2.5 rounded-lg text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          {viewsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-violet-600 text-white text-[9px] font-bold flex items-center justify-center">
              {viewsCount}
            </span>
          )}
        </button>
      )}

      {/* SQL Import quick button */}
      <button
        onClick={onOpenSqlImport}
        data-tooltip="Importar SQL"
        data-shortcut="Ctrl+Shift+I"
        aria-label="Importar SQL"
        className="relative p-2.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
      >
        <FileCode className="w-4 h-4" />
      </button>

      {/* Timeline quick button */}
      <button
        onClick={onToggleTimeline}
        data-tooltip="Línea de Tiempo"
        data-shortcut="Alt+L"
        aria-label="Línea de Tiempo"
        className={`relative p-2.5 rounded-lg transition-colors cursor-pointer ${
          isTimelineOpen
            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
        }`}
      >
        <Clock className="w-4 h-4" />
      </button>

      {/* Templates quick button */}
      <button
        onClick={onOpenTemplates}
        data-tooltip="Galería de Plantillas"
        data-shortcut="Alt+P"
        aria-label="Galería de Plantillas"
        className="relative p-2.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
      >
        <LayoutTemplate className="w-4 h-4" />
      </button>
    </div>
  );
};
