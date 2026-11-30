import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Folder,
  FolderPlus,
  Save,
  FolderX,
  FolderOpen,
  Check,
  Database,
  Table2,
  Eye,
  Clock,
  PlusCircle,
  Trash2,
  ChevronRight,
  ChevronDown,
  FileCode,
  Layers,
  Play,
  Upload,
  Download,
  Shapes,
  Printer,
  Keyboard,
} from 'lucide-react';
import { DatabaseItem, TableNode } from '../types/erd';
import { DB_THEME_PANEL_STYLES } from '../utils/canvasMath';

type SidebarSectionKey = 'project' | 'database' | 'tables' | 'sql';

interface ProjectSidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isProjectClosed: boolean;
  projectTitle: string;
  projectDescription?: string;
  hasUnsavedChanges: boolean;
  saveSuccess: boolean;
  hasSavedProjectInStorage: boolean;
  savedProjectTitle?: string;
  databases: DatabaseItem[];
  tables: TableNode[];
  tableCountsByDb: Record<string, number>;
  tablesCount: number;
  viewsCount: number;
  stepsCount: number;
  activeTab: 'erd' | 'er_model' | 'simulator';
  isTimelineOpen: boolean;
  onCreateProject: () => void;
  onSaveProject: () => void;
  onCloseProject: () => void;
  onOpenSavedProject: () => void;
  onAddDatabase: () => void;
  onRequestDeleteDatabase: (database: DatabaseItem) => void;
  onAddTable: () => void;
  onRequestDeleteTable: (table: TableNode) => void;
  onSelectErdView: () => void;
  onSelectErModelView: () => void;
  onSelectSimulatorView: () => void;
  onToggleTimeline: () => void;
  onOpenViews: () => void;
  onOpenSqlImport: () => void;
  onOpenExport: () => void;
  onOpenPrint: () => void;
  onOpenShortcuts: () => void;
}

export const ProjectSidebarDrawer: React.FC<ProjectSidebarDrawerProps> = ({
  isOpen,
  onClose,
  isProjectClosed,
  projectTitle,
  projectDescription,
  hasUnsavedChanges,
  saveSuccess,
  hasSavedProjectInStorage,
  savedProjectTitle,
  databases,
  tables,
  tableCountsByDb,
  tablesCount,
  viewsCount,
  stepsCount,
  activeTab,
  isTimelineOpen,
  onCreateProject,
  onSaveProject,
  onCloseProject,
  onOpenSavedProject,
  onAddDatabase,
  onRequestDeleteDatabase,
  onAddTable,
  onRequestDeleteTable,
  onSelectErdView,
  onSelectErModelView,
  onSelectSimulatorView,
  onToggleTimeline,
  onOpenViews,
  onOpenSqlImport,
  onOpenExport,
  onOpenPrint,
  onOpenShortcuts,
}) => {
  const [expandedSection, setExpandedSection] = useState<SidebarSectionKey | null>(null);
  const [activeSubmenu, setActiveSubmenu] = useState<'delete_db' | 'delete_table' | null>(null);
  const [submenuTop, setSubmenuTop] = useState<number>(220);

  const asideRef = useRef<HTMLElement>(null);
  const closeSubmenuTimerRef = useRef<number | null>(null);

  const clearSubmenuTimer = () => {
    if (closeSubmenuTimerRef.current !== null) {
      window.clearTimeout(closeSubmenuTimerRef.current);
      closeSubmenuTimerRef.current = null;
    }
  };

  const scheduleCloseSubmenu = () => {
    clearSubmenuTimer();
    closeSubmenuTimerRef.current = window.setTimeout(() => {
      setActiveSubmenu(null);
    }, 140);
  };

  const openSubmenuAt = (type: 'delete_db' | 'delete_table', triggerEl: HTMLElement | null) => {
    clearSubmenuTimer();
    if (triggerEl && asideRef.current) {
      const asideRect = asideRef.current.getBoundingClientRect();
      const triggerRect = triggerEl.getBoundingClientRect();
      const rawTop = triggerRect.top - asideRect.top;
      const maxTop = Math.max(asideRect.height - 320, 64);
      setSubmenuTop(Math.min(Math.max(rawTop, 64), maxTop));
    }
    setActiveSubmenu(type);
  };

  useEffect(() => {
    if (!isOpen) {
      clearSubmenuTimer();
      setActiveSubmenu(null);
      setExpandedSection(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearSubmenuTimer();
    };
  }, [isOpen, onClose]);

  const toggleSection = (key: SidebarSectionKey) => {
    clearSubmenuTimer();
    setActiveSubmenu(null);
    setExpandedSection(prev => (prev === key ? null : key));
  };

  const handleAction = (fn: () => void, shouldClose: boolean = true) => {
    clearSubmenuTimer();
    setActiveSubmenu(null);
    fn();
    if (shouldClose) onClose();
  };

  const canAddDatabase = !isProjectClosed;
  const canDeleteDatabase = !isProjectClosed && databases.length > 0;
  const canAddTable = !isProjectClosed && databases.length > 0;
  const canDeleteTable = !isProjectClosed && tables.length > 0;

  const dbNameById = databases.reduce<Record<string, string>>((acc, db) => {
    acc[db.id] = db.name;
    return acc;
  }, {});

  return (
    <div
      className={`fixed inset-0 z-[120] transition-opacity duration-200 select-none ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/35 dark:bg-slate-950/60 backdrop-blur-[2px]"
      />

      {/* Full-height Left Drawer (slides left -> right) */}
      <aside
        ref={asideRef}
        role="dialog"
        aria-label="Menú principal"
        data-popup="true"
        data-dropdown="true"
        className={`absolute inset-y-0 left-0 w-80 max-w-[86vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transition-transform duration-200 ease-out overflow-visible ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Brand & Close Header */}
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-sm font-black text-base tracking-tight">
              R
            </div>
            <div>
              <span className="font-bold tracking-tight text-slate-900 dark:text-slate-100 text-base leading-none block">
                Relatia<span className="text-amber-500">.</span>
              </span>
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Menú Principal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-tooltip="Cerrar menú"
            data-shortcut="Esc"
            aria-label="Cerrar menú"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Project Summary Card */}
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          {!isProjectClosed ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                    Proyecto actual
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                    {projectTitle}
                  </h3>
                  {projectDescription && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {projectDescription}
                    </p>
                  )}
                </div>
                {hasUnsavedChanges ? (
                  <span
                    title="Cambios sin guardar"
                    className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[10px] font-semibold border border-amber-300/70 dark:border-amber-800"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Sin guardar
                  </span>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold border border-emerald-200 dark:border-emerald-800">
                    <Check className="w-3 h-3" />
                    Guardado
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/60 text-[11px]">
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <Database className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="font-mono font-bold">{databases.length}</span>
                  <span className="text-[10px] text-slate-400 truncate">BD</span>
                </div>
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <Table2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="font-mono font-bold">{tablesCount}</span>
                  <span className="text-[10px] text-slate-400 truncate">Tablas</span>
                </div>
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <Eye className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  <span className="font-mono font-bold">{viewsCount}</span>
                  <span className="text-[10px] text-slate-400 truncate">Vistas</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 p-2.5 text-center">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ningún proyecto abierto
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                Abre Proyecto para crear uno nuevo o cargar el guardado.
              </p>
            </div>
          )}
        </div>

        {/* Scrollable Root Navigation */}
        <nav
          onScroll={() => setActiveSubmenu(null)}
          className="flex-1 p-3 space-y-1.5 overflow-y-auto"
        >
          <div className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Gestión
          </div>

          {/* 1. ACCESO A PROYECTO */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => toggleSection('project')}
              aria-expanded={expandedSection === 'project'}
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer group ${
                expandedSection === 'project'
                  ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Folder className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                  Proyecto
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Crear, guardar y cerrar proyecto
                </span>
              </div>
              {expandedSection === 'project' ? (
                <ChevronDown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {expandedSection === 'project' && (
              <div className="ml-4 pl-3 border-l-2 border-amber-300/70 dark:border-amber-800/70 space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Crear proyecto */}
                <button
                  type="button"
                  onClick={() => handleAction(onCreateProject)}
                  data-tooltip="Crear proyecto"
                  data-shortcut="Alt+N"
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                        Crear proyecto
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                        Alt+N
                      </kbd>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                      Nuevo diagrama o plantilla
                    </span>
                  </div>
                </button>

                {/* Guardar proyecto */}
                <button
                  type="button"
                  disabled={isProjectClosed}
                  onClick={() => handleAction(onSaveProject, false)}
                  data-tooltip="Guardar proyecto"
                  data-shortcut="Ctrl+S"
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    isProjectClosed
                      ? 'opacity-45 cursor-not-allowed'
                      : saveSuccess
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 cursor-pointer'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  {saveSuccess ? (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Save className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                        {saveSuccess ? 'Proyecto guardado' : 'Guardar proyecto'}
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                        Ctrl+S
                      </kbd>
                    </div>
                  </div>
                </button>

                {/* Imprimir proyecto / ventana activa */}
                <button
                  type="button"
                  disabled={isProjectClosed}
                  onClick={() => handleAction(onOpenPrint)}
                  data-tooltip="Imprimir ventana activa ajustada al folio"
                  data-shortcut="Ctrl+P"
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    isProjectClosed
                      ? 'opacity-45 cursor-not-allowed'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  <Printer className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                        Imprimir
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                        Ctrl+P
                      </kbd>
                    </div>
                  </div>
                </button>

                {/* Cerrar proyecto */}
                <button
                  type="button"
                  disabled={isProjectClosed}
                  onClick={() => handleAction(onCloseProject)}
                  data-tooltip="Cerrar proyecto actual"
                  data-shortcut="Alt+W"
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    isProjectClosed
                      ? 'opacity-45 cursor-not-allowed'
                      : 'hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer'
                  }`}
                >
                  <FolderX className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                      Cerrar proyecto
                    </span>
                    <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                      Alt+W
                    </kbd>
                  </div>
                </button>

                {/* Abrir proyecto guardado */}
                {hasSavedProjectInStorage && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenSavedProject)}
                    data-tooltip="Abrir proyecto guardado"
                    data-shortcut="Alt+O"
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border-t border-slate-100 dark:border-slate-800 mt-1 pt-2"
                  >
                    <FolderOpen className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block leading-tight truncate">
                          Abrir proyecto guardado
                        </span>
                        <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                          Alt+O
                        </kbd>
                      </div>
                      {savedProjectTitle && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                          {savedProjectTitle}
                        </span>
                      )}
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. ACCESO A BASE DE DATOS */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => toggleSection('database')}
              aria-expanded={expandedSection === 'database'}
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer group ${
                expandedSection === 'database'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Base de datos
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {databases.length}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Añadir o borrar bases de datos
                </span>
              </div>
              {expandedSection === 'database' ? (
                <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {expandedSection === 'database' && (
              <div className="ml-4 pl-3 border-l-2 border-emerald-300/70 dark:border-emerald-800/70 space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Añadir base de datos */}
                <button
                  type="button"
                  disabled={!canAddDatabase}
                  onClick={() => handleAction(onAddDatabase)}
                  onMouseEnter={() => setActiveSubmenu(null)}
                  data-tooltip="Añadir base de datos"
                  data-shortcut="Alt+B"
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    !canAddDatabase
                      ? 'opacity-45 cursor-not-allowed'
                      : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer'
                  }`}
                >
                  <PlusCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                        Añadir base de datos
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                        Alt+B
                      </kbd>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                      {canAddDatabase ? 'Nuevo panel contenedor de BD' : 'Crea primero un proyecto'}
                    </span>
                  </div>
                </button>

                {/* Borrar base de datos (side flyout + mobile inline) */}
                <div>
                  <button
                    type="button"
                    disabled={!canDeleteDatabase}
                    onMouseEnter={e => {
                      if (canDeleteDatabase) openSubmenuAt('delete_db', e.currentTarget);
                    }}
                    onMouseLeave={scheduleCloseSubmenu}
                    onClick={e => {
                      if (!canDeleteDatabase) return;
                      if (activeSubmenu === 'delete_db') {
                        setActiveSubmenu(null);
                      } else {
                        openSubmenuAt('delete_db', e.currentTarget);
                      }
                    }}
                    aria-expanded={activeSubmenu === 'delete_db'}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                      !canDeleteDatabase
                        ? 'opacity-45 cursor-not-allowed'
                        : activeSubmenu === 'delete_db'
                        ? 'bg-rose-50 dark:bg-rose-950/40 cursor-pointer'
                        : 'hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer'
                    }`}
                  >
                    <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block leading-tight">
                          Borrar base de datos
                        </span>
                        {canDeleteDatabase && (
                          <ChevronRight className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                        {canDeleteDatabase
                          ? 'Selecciona al lado la BD a eliminar'
                          : 'No hay bases de datos creadas'}
                      </span>
                    </div>
                  </button>

                  {/* Mobile inline fallback */}
                  {canDeleteDatabase && activeSubmenu === 'delete_db' && (
                    <div className="sm:hidden mt-1 ml-2 pl-2 border-l border-rose-200 dark:border-rose-900 space-y-1">
                      {databases.map(db => {
                        const count = tableCountsByDb[db.id] || 0;
                        return (
                          <button
                            key={db.id}
                            type="button"
                            onClick={() => handleAction(() => onRequestDeleteDatabase(db))}
                            className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {db.name} ({count})
                            </span>
                            <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3. ACCESO A TABLAS */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => toggleSection('tables')}
              aria-expanded={expandedSection === 'tables'}
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer group ${
                expandedSection === 'tables'
                  ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/70'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Table2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Tablas
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {tables.length}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Añadir o borrar tablas
                </span>
              </div>
              {expandedSection === 'tables' ? (
                <ChevronDown className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {expandedSection === 'tables' && (
              <div className="ml-4 pl-3 border-l-2 border-indigo-300/70 dark:border-indigo-800/70 space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Añadir tabla */}
                <button
                  type="button"
                  disabled={!canAddTable}
                  onClick={() => handleAction(onAddTable)}
                  onMouseEnter={() => setActiveSubmenu(null)}
                  data-tooltip="Añadir tabla en la BD activa"
                  data-shortcut="Alt+T"
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    !canAddTable
                      ? 'opacity-45 cursor-not-allowed'
                      : 'hover:bg-indigo-50 dark:hover:bg-indigo-950/30 cursor-pointer'
                  }`}
                >
                  <PlusCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                        Añadir tabla
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                        Alt+T
                      </kbd>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                      {isProjectClosed
                        ? 'Crea primero un proyecto'
                        : databases.length === 0
                        ? 'Crea primero una base de datos'
                        : 'Crea una tabla en la BD activa'}
                    </span>
                  </div>
                </button>

                {/* Borrar tabla (side flyout + mobile inline) */}
                <div>
                  <button
                    type="button"
                    disabled={!canDeleteTable}
                    onMouseEnter={e => {
                      if (canDeleteTable) openSubmenuAt('delete_table', e.currentTarget);
                    }}
                    onMouseLeave={scheduleCloseSubmenu}
                    onClick={e => {
                      if (!canDeleteTable) return;
                      if (activeSubmenu === 'delete_table') {
                        setActiveSubmenu(null);
                      } else {
                        openSubmenuAt('delete_table', e.currentTarget);
                      }
                    }}
                    aria-expanded={activeSubmenu === 'delete_table'}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                      !canDeleteTable
                        ? 'opacity-45 cursor-not-allowed'
                        : activeSubmenu === 'delete_table'
                        ? 'bg-rose-50 dark:bg-rose-950/40 cursor-pointer'
                        : 'hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer'
                    }`}
                  >
                    <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block leading-tight">
                          Borrar tabla
                        </span>
                        {canDeleteTable && (
                          <ChevronRight className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                        {canDeleteTable
                          ? 'Selecciona al lado la tabla a eliminar'
                          : 'No hay tablas creadas'}
                      </span>
                    </div>
                  </button>

                  {/* Mobile inline fallback */}
                  {canDeleteTable && activeSubmenu === 'delete_table' && (
                    <div className="sm:hidden mt-1 ml-2 pl-2 border-l border-rose-200 dark:border-rose-900 space-y-1 max-h-48 overflow-y-auto">
                      {tables.map(table => (
                        <button
                          key={table.id}
                          type="button"
                          onClick={() => handleAction(() => onRequestDeleteTable(table))}
                          className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        >
                          <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {table.name}
                          </span>
                          <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ROOT WORKSPACE & TOOLS OPTIONS */}
          <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <div className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Espacio de trabajo
            </div>

            {/* 4. Diagrama ERD */}
            <button
              type="button"
              disabled={isProjectClosed}
              onClick={() => handleAction(onSelectErdView)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Cambiar a Diagrama ERD"
              data-shortcut="Alt+1"
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all group ${
                isProjectClosed
                  ? 'opacity-45 cursor-not-allowed border-transparent'
                  : activeTab === 'erd'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-800/80 cursor-pointer'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Diagrama ERD
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    Alt+1
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Lienzo visual de entidades y relaciones
                </span>
              </div>
            </button>

            {/* 4b. Modelo Entidad-Relación (Chen) */}
            <button
              type="button"
              disabled={isProjectClosed}
              onClick={() => handleAction(onSelectErModelView)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Cambiar a Modelo Entidad-Relación"
              data-shortcut="Alt+2"
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all group ${
                isProjectClosed
                  ? 'opacity-45 cursor-not-allowed border-transparent'
                  : activeTab === 'er_model'
                  ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300/80 dark:border-sky-800/80 cursor-pointer'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Shapes className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight truncate">
                    Modelo Entidad-Relación
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    Alt+2
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Entidades, óvalos de atributos y rombos
                </span>
              </div>
            </button>

            {/* 5. Simulación SQL */}
            <button
              type="button"
              disabled={isProjectClosed}
              onClick={() => handleAction(onSelectSimulatorView)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Abrir Simulación SQL"
              data-shortcut="Alt+3 / F5"
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all group ${
                isProjectClosed
                  ? 'opacity-45 cursor-not-allowed border-transparent'
                  : activeTab === 'simulator'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300/80 dark:border-emerald-800/80 cursor-pointer'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 fill-current" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Simulación SQL
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    F5
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Consola SQL en memoria y explorador
                </span>
              </div>
            </button>

            {/* 6. Líneas de tiempo */}
            <button
              type="button"
              disabled={isProjectClosed}
              onClick={() => handleAction(onToggleTimeline)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Mostrar u ocultar Línea de Tiempo"
              data-shortcut="Alt+L"
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all group ${
                isProjectClosed
                  ? 'opacity-45 cursor-not-allowed border-transparent'
                  : isTimelineOpen
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-800/80 cursor-pointer'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Líneas de tiempo ({stepsCount})
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    Alt+L
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Historial de versiones y migraciones
                </span>
              </div>
            </button>

            {/* 7. Vistas */}
            <button
              type="button"
              disabled={isProjectClosed}
              onClick={() => handleAction(onOpenViews)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Abrir Gestor de Vistas SQL"
              data-shortcut="Alt+V"
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border border-transparent transition-all group ${
                isProjectClosed
                  ? 'opacity-45 cursor-not-allowed'
                  : 'hover:bg-violet-50 dark:hover:bg-violet-950/30 hover:border-violet-200 dark:hover:border-violet-900/60 cursor-pointer'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Vistas ({viewsCount})
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    Alt+V
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Crear y modificar vistas SQL
                </span>
              </div>
            </button>

            {/* 8. SQL (Importar SQL + Exportar SQL) */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => toggleSection('sql')}
                aria-expanded={expandedSection === 'sql'}
                className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer group ${
                  expandedSection === 'sql'
                    ? 'bg-sky-50/90 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/70'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileCode className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    SQL
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                    Importar SQL y exportar SQL
                  </span>
                </div>
                {expandedSection === 'sql' ? (
                  <ChevronDown className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {expandedSection === 'sql' && (
                <div className="ml-4 pl-3 border-l-2 border-sky-300/70 dark:border-sky-800/70 space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Importar SQL */}
                  <button
                    type="button"
                    disabled={isProjectClosed}
                    onClick={() => handleAction(onOpenSqlImport)}
                    data-tooltip="Importar SQL DDL"
                    data-shortcut="Ctrl+Shift+I"
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                      isProjectClosed
                        ? 'opacity-45 cursor-not-allowed'
                        : 'hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer'
                    }`}
                  >
                    <Upload className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                          Importar SQL
                        </span>
                        <kbd className="text-[8.5px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                          Ctrl+Shift+I
                        </kbd>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                        Generar tablas desde código DDL
                      </span>
                    </div>
                  </button>

                  {/* Exportar SQL */}
                  <button
                    type="button"
                    disabled={isProjectClosed}
                    onClick={() => handleAction(onOpenExport)}
                    data-tooltip="Exportar SQL y esquema"
                    data-shortcut="Ctrl+Shift+E"
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                      isProjectClosed
                        ? 'opacity-45 cursor-not-allowed'
                        : 'hover:bg-sky-50 dark:hover:bg-sky-950/30 cursor-pointer'
                    }`}
                  >
                    <Download className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block leading-tight">
                          Exportar SQL
                        </span>
                        <kbd className="text-[8.5px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                          Ctrl+Shift+E
                        </kbd>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                        SQL DDL, migraciones, Mermaid o JSON
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* UTILITIES & HELP SECTION */}
          <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <div className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Impresión y Ayuda
            </div>

            {/* 9. Imprimir ventana activa */}
            <button
              type="button"
              disabled={isProjectClosed}
              onClick={() => handleAction(onOpenPrint)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Imprimir ventana activa ajustada al folio"
              data-shortcut="Ctrl+P"
              className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border border-transparent transition-all group ${
                isProjectClosed
                  ? 'opacity-45 cursor-not-allowed'
                  : 'hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:border-amber-200 dark:hover:border-amber-900/60 cursor-pointer'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Printer className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Imprimir ventana activa
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    Ctrl+P
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Ajustar diagrama o simulación al folio
                </span>
              </div>
            </button>

            {/* 10. Atajos de teclado */}
            <button
              type="button"
              onClick={() => handleAction(onOpenShortcuts)}
              onMouseEnter={() => setActiveSubmenu(null)}
              data-tooltip="Ver todos los atajos de teclado"
              data-shortcut="F1 / ?"
              className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:border-slate-200 dark:hover:border-slate-700 transition-all group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-500/15 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Keyboard className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                    Atajos de teclado
                  </span>
                  <kbd className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    F1
                  </kbd>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Guía rápida de todas las teclas rápidas
                </span>
              </div>
            </button>
          </div>
        </nav>

        {/* Side Flyout Panel for Deleting a Database (Desktop, never clipped by nav scroll) */}
        {canDeleteDatabase && activeSubmenu === 'delete_db' && (
          <div
            role="menu"
            aria-label="Seleccionar base de datos a eliminar"
            style={{ top: submenuTop }}
            onMouseEnter={clearSubmenuTimer}
            onMouseLeave={scheduleCloseSubmenu}
            className="hidden sm:block absolute left-full pl-2 z-[130] w-72"
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl p-2 space-y-1 animate-in fade-in slide-in-from-left-2 duration-150">
              <div className="px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Selecciona BD a eliminar
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {databases.length} {databases.length === 1 ? 'BD' : 'BDs'}
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-1 py-0.5">
                {databases.map(db => {
                  const style = DB_THEME_PANEL_STYLES[db.color] || DB_THEME_PANEL_STYLES.indigo;
                  const count = tableCountsByDb[db.id] || 0;
                  return (
                    <button
                      key={db.id}
                      type="button"
                      onClick={() => handleAction(() => onRequestDeleteDatabase(db))}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-colors group/db cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: style.borderColor }}
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100 group-hover/db:text-rose-700 dark:group-hover/db:text-rose-300 block truncate">
                            {db.name}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                            {count} {count === 1 ? 'tabla' : 'tablas'}
                          </span>
                        </div>
                      </div>
                      <Trash2 className="w-3.5 h-3.5 text-slate-400 group-hover/db:text-rose-600 dark:group-hover/db:text-rose-400 shrink-0 transition-colors" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Side Flyout Panel for Deleting a Table (Desktop, never clipped by nav scroll) */}
        {canDeleteTable && activeSubmenu === 'delete_table' && (
          <div
            role="menu"
            aria-label="Seleccionar tabla a eliminar"
            style={{ top: submenuTop }}
            onMouseEnter={clearSubmenuTimer}
            onMouseLeave={scheduleCloseSubmenu}
            className="hidden sm:block absolute left-full pl-2 z-[130] w-72"
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl p-2 space-y-1 animate-in fade-in slide-in-from-left-2 duration-150">
              <div className="px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Selecciona tabla a eliminar
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {tables.length} {tables.length === 1 ? 'tabla' : 'tablas'}
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-1 py-0.5">
                {tables.map(table => {
                  const style = DB_THEME_PANEL_STYLES[table.color] || DB_THEME_PANEL_STYLES.indigo;
                  const dbLabel = table.databaseId ? dbNameById[table.databaseId] : undefined;
                  return (
                    <button
                      key={table.id}
                      type="button"
                      onClick={() => handleAction(() => onRequestDeleteTable(table))}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-colors group/tbl cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: style.borderColor }}
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100 group-hover/tbl:text-rose-700 dark:group-hover/tbl:text-rose-300 block truncate">
                            {table.name}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 block truncate">
                            {dbLabel ? `${dbLabel} · ` : ''}
                            {table.columns.length} {table.columns.length === 1 ? 'col' : 'cols'}
                          </span>
                        </div>
                      </div>
                      <Trash2 className="w-3.5 h-3.5 text-slate-400 group-hover/tbl:text-rose-600 dark:group-hover/tbl:text-rose-400 shrink-0 transition-colors" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Guardado local rápido</span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">Esc cerrar</span>
        </div>
      </aside>
    </div>
  );
};
