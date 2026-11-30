import React, { useState, useRef, useEffect } from 'react';
import { 
  Database, 
  Undo2, 
  Redo2, 
  Share2, 
  Check, 
  Clock, 
  Moon, 
  Sun, 
  Plus, 
  Save, 
  ChevronDown, 
  PlusCircle, 
  Type,
  Minus,
  RotateCcw,
  Layers,
  Eye,
  Menu,
  FolderPlus,
  Table2,
  Shapes,
  Printer,
  Keyboard
} from 'lucide-react';
import { DatabaseItem } from '../types/erd';

interface TopBarProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTemplates?: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  tablesCount: number;
  relationsCount: number;
  isTimelineOpen: boolean;
  onToggleTimeline: () => void;
  stepsCount: number;
  onNewProject: () => void;
  hasUnsavedChanges: boolean;
  onSaveProject: () => void;
  saveSuccess: boolean;
  databases: DatabaseItem[];
  activeDatabaseId?: string;
  onSelectDatabase: (id: string) => void;
  onOpenCreateDatabase: () => void;
  onQuickCreateTable: () => void;
  fontSizePercent: number;
  onIncreaseFontSize: () => void;
  onDecreaseFontSize: () => void;
  onResetFontSize: () => void;
  onSetFontSize: (pct: number) => void;
  activeTab?: 'erd' | 'er_model' | 'simulator';
  onTabChange?: (tab: 'erd' | 'er_model' | 'simulator') => void;
  onRunSimulation?: () => void;
  viewsCount?: number;
  onOpenViews?: () => void;
  isProjectMenuOpen?: boolean;
  onToggleProjectMenu?: () => void;
  isProjectClosed?: boolean;
  onOpenPrint?: () => void;
  onOpenShortcuts?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isDark,
  onToggleTheme,
  isTimelineOpen,
  onToggleTimeline,
  stepsCount,
  onNewProject,
  hasUnsavedChanges,
  onSaveProject,
  saveSuccess,
  databases,
  activeDatabaseId,
  onSelectDatabase,
  onOpenCreateDatabase,
  onQuickCreateTable,
  fontSizePercent,
  onIncreaseFontSize,
  onDecreaseFontSize,
  onResetFontSize,
  onSetFontSize,
  activeTab = 'erd',
  onTabChange,
  onRunSimulation,
  viewsCount = 0,
  onOpenViews,
  isProjectMenuOpen = false,
  onToggleProjectMenu,
  isProjectClosed = false,
  onOpenPrint,
  onOpenShortcuts,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showDbDropdown, setShowDbDropdown] = useState(false);
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
  
  const dbDropdownRef = useRef<HTMLDivElement>(null);
  const fontSizeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTempTitle(title);
  }, [title]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dbDropdownRef.current && !dbDropdownRef.current.contains(e.target as Node)) {
        setShowDbDropdown(false);
      }
      if (fontSizeMenuRef.current && !fontSizeMenuRef.current.contains(e.target as Node)) {
        setShowFontSizeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (tempTitle.trim()) {
      onTitleChange(tempTitle.trim());
    } else {
      setTempTitle(title);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const activeDb = databases.find(d => d.id === activeDatabaseId) || databases[0];
  const canCreateDatabase = !isProjectClosed;
  const canCreateTable = !isProjectClosed && databases.length > 0;

  return (
    <header className="absolute top-0 left-0 right-0 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-30 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 select-none">
      {/* Zone 1: Left Menu Toggle, Brand, 3 Quick Creation Icons, Save Icon & Board Title */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {onToggleProjectMenu && (
          <button
            type="button"
            onClick={onToggleProjectMenu}
            data-tooltip="Menú principal"
            data-shortcut="Alt+M"
            aria-label="Abrir menú de proyecto"
            aria-expanded={isProjectMenuOpen}
            className={`p-2 rounded-lg transition-colors border cursor-pointer ${
              isProjectMenuOpen
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2 pr-2.5 border-r border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-sm font-black text-base tracking-tight">
            R
          </div>
          <span className="font-bold tracking-tight text-slate-900 dark:text-slate-100 text-base hidden md:inline">
            Relatia<span className="text-amber-500">.</span>
          </span>
        </div>

        {/* 3 Quick Creation Icon Buttons (Project, Database, Table) + Save Icon */}
        <div className="flex items-center gap-1 pr-2 border-r border-slate-200 dark:border-slate-800">
          {/* 1. Crear proyecto */}
          <button
            type="button"
            onClick={onNewProject}
            data-tooltip="Crear proyecto"
            data-shortcut="Alt+N"
            aria-label="Crear proyecto"
            className="p-2 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 border border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700 transition-colors cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
          </button>

          {/* 2. Crear base de datos */}
          <button
            type="button"
            disabled={!canCreateDatabase}
            onClick={onOpenCreateDatabase}
            data-tooltip={
              canCreateDatabase
                ? 'Crear base de datos'
                : 'Crea o abre un proyecto primero'
            }
            data-shortcut={canCreateDatabase ? 'Alt+B' : undefined}
            aria-label="Crear base de datos"
            className={`relative p-2 rounded-lg border transition-colors ${
              canCreateDatabase
                ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 cursor-pointer'
                : 'text-slate-400 dark:text-slate-600 border-slate-200/70 dark:border-slate-800 opacity-45 cursor-not-allowed'
            }`}
          >
            <Database className="w-4 h-4" />
            <Plus className="w-2.5 h-2.5 absolute bottom-1 right-0.5 stroke-[3] bg-white dark:bg-slate-900 rounded-full" />
          </button>

          {/* 3. Crear tabla */}
          <button
            type="button"
            disabled={!canCreateTable}
            onClick={onQuickCreateTable}
            data-tooltip={
              isProjectClosed
                ? 'Crea o abre un proyecto primero'
                : databases.length === 0
                ? 'Crea primero una base de datos'
                : 'Crear tabla en la base de datos activa'
            }
            data-shortcut={canCreateTable ? 'Alt+T' : undefined}
            aria-label="Crear tabla"
            className={`relative p-2 rounded-lg border transition-colors ${
              canCreateTable
                ? 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 cursor-pointer'
                : 'text-slate-400 dark:text-slate-600 border-slate-200/70 dark:border-slate-800 opacity-45 cursor-not-allowed'
            }`}
          >
            <Table2 className="w-4 h-4" />
            <Plus className="w-2.5 h-2.5 absolute bottom-1 right-0.5 stroke-[3] bg-white dark:bg-slate-900 rounded-full" />
          </button>

          {/* Save Icon-Only Button & Dirty Indicator */}
          <button
            type="button"
            disabled={isProjectClosed}
            onClick={onSaveProject}
            data-tooltip={
              isProjectClosed
                ? 'No hay ningún proyecto abierto'
                : saveSuccess
                ? 'Proyecto guardado'
                : hasUnsavedChanges
                ? 'Guardar cambios del proyecto'
                : 'Guardar proyecto'
            }
            data-shortcut={!isProjectClosed ? 'Ctrl+S' : undefined}
            aria-label="Guardar proyecto"
            className={`relative p-2 rounded-lg transition-all border ${
              isProjectClosed
                ? 'text-slate-400 dark:text-slate-600 border-slate-200/70 dark:border-slate-800 opacity-45 cursor-not-allowed'
                : saveSuccess
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 cursor-pointer'
                : hasUnsavedChanges
                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-xs cursor-pointer'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 cursor-pointer'
            }`}
          >
            {saveSuccess && !isProjectClosed ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {!isProjectClosed && hasUnsavedChanges && !saveSuccess && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900 animate-pulse"
              />
            )}
          </button>
        </div>

        {/* Board Title */}
        {!isProjectClosed ? (
          <div className="flex items-center">
            {isEditingTitle ? (
              <input
                type="text"
                value={tempTitle}
                autoFocus
                onChange={e => setTempTitle(e.target.value)}
                onBlur={handleTitleSubmit}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleTitleSubmit();
                  if (e.key === 'Escape') {
                    setTempTitle(title);
                    setIsEditingTitle(false);
                  }
                }}
                className="text-xs sm:text-sm font-semibold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-amber-500 outline-none w-32 sm:w-44"
              />
            ) : (
              <button
                onClick={() => {
                  setTempTitle(title);
                  setIsEditingTitle(true);
                }}
                title="Haz clic para renombrar el proyecto"
                className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1 rounded transition-colors text-left max-w-[110px] sm:max-w-[180px] truncate"
              >
                {title}
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500 hidden sm:inline">
            Sin proyecto abierto
          </span>
        )}
      </div>

      {/* Zone 2: Databases Switcher & Navigation Tools (hidden when project is closed) */}
      {!isProjectClosed ? (
        <nav className="flex items-center gap-1.5 sm:gap-2">
          {/* Navigation Tabs (Icon-only): Diagrama ERD vs Simulación SQL */}
          {onTabChange && (
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onTabChange('erd')}
                data-tooltip="Diagrama ERD"
                data-shortcut="Alt+1"
                aria-label="Diagrama ERD"
                className={`p-1.5 rounded-md transition-all cursor-pointer ${
                  activeTab === 'erd'
                    ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onTabChange('er_model')}
                data-tooltip="Modelo Entidad-Relación (Chen)"
                data-shortcut="Alt+2"
                aria-label="Modelo Entidad-Relación"
                className={`p-1.5 rounded-md transition-all cursor-pointer ${
                  activeTab === 'er_model'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-sky-600 dark:text-sky-400 hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                <Shapes className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeTab !== 'simulator' && onRunSimulation) {
                    onRunSimulation();
                  } else {
                    onTabChange('simulator');
                  }
                }}
                data-tooltip="Simulación SQL"
                data-shortcut="Alt+3 / F5"
                aria-label="Simulación SQL"
                className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'simulator'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-emerald-700 dark:text-emerald-400 hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                Simulación SQL
              </button>
            </div>
          )}

          {/* Database Selector Dropdown */}
          <div className="relative" ref={dbDropdownRef}>
            {databases.length > 0 ? (
              <button
                onClick={() => setShowDbDropdown(!showDbDropdown)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
                title="Base de datos activa actual"
              >
                <Database className="w-3.5 h-3.5 text-amber-500" />
                <span className="max-w-[90px] sm:max-w-[130px] truncate font-mono text-[11px]">
                  {activeDb?.name || 'Base de datos'}
                </span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>
            ) : (
              <button
                onClick={onOpenCreateDatabase}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-sm transition-all animate-pulse"
                title="Crea una base de datos antes de añadir tablas"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Crear Base de Datos</span>
              </button>
            )}

            {showDbDropdown && (
              <div data-dropdown="true" className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 text-xs space-y-1.5 animate-in fade-in zoom-in-95 duration-100 max-h-80 overflow-y-auto">
                <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Bases de Datos ({databases.length})
                  </span>
                  <button
                    onClick={() => {
                      setShowDbDropdown(false);
                      onOpenCreateDatabase();
                    }}
                    className="flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Nueva</span>
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1">
                  {databases.map(db => {
                    const isActive = db.id === (activeDb?.id);
                    return (
                      <button
                        key={db.id}
                        onClick={() => {
                          onSelectDatabase(db.id);
                          setShowDbDropdown(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left font-mono text-xs transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{db.name}</span>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => {
                      setShowDbDropdown(false);
                      onOpenCreateDatabase();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-dashed border-amber-300 dark:border-amber-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Crear otra Base de Datos</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Timeline toggle button (Icon-only) */}
          <button
            type="button"
            onClick={onToggleTimeline}
            data-tooltip={`Línea de Tiempo (${stepsCount})`}
            data-shortcut="Alt+L"
            aria-label={`Línea de Tiempo (${stepsCount})`}
            className={`p-2 rounded-lg transition-colors border cursor-pointer ${
              isTimelineOpen
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-xs'
                : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700'
            }`}
          >
            <Clock className="w-4 h-4" />
          </button>

          {/* Views Manager button (Icon-only) */}
          {onOpenViews && (
            <button
              type="button"
              onClick={onOpenViews}
              data-tooltip={`Vistas SQL (${viewsCount})`}
              data-shortcut="Alt+V"
              aria-label={`Vistas SQL (${viewsCount})`}
              className="p-2 rounded-lg text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition-colors border border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-700 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
        </nav>
      ) : (
        <div className="flex-1" />
      )}

      {/* Zone 3: Actions & Tools */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Undo / Redo */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
          <button
            onClick={onUndo}
            disabled={!canUndo || isProjectClosed}
            data-tooltip="Deshacer"
            data-shortcut="Ctrl+Z"
            aria-label="Deshacer"
            className="p-1.5 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo || isProjectClosed}
            data-tooltip="Rehacer"
            data-shortcut="Ctrl+Y"
            aria-label="Rehacer"
            className="p-1.5 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Text Size Scale Dropdown (Ctrl + / Ctrl -) */}
        <div className="relative" ref={fontSizeMenuRef}>
          <button
            onClick={() => setShowFontSizeMenu(!showFontSizeMenu)}
            data-tooltip="Tamaño de texto global"
            data-shortcut="Ctrl++ / Ctrl+-"
            aria-label="Tamaño de texto global"
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors border cursor-pointer ${
              fontSizePercent !== 100
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
            }`}
          >
            <Type className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-mono text-[11px] tabular-nums">{fontSizePercent}%</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {showFontSizeMenu && (
            <div data-dropdown="true" className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 p-3 z-50 text-slate-800 dark:text-slate-200">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold block">Tamaño de Texto</span>
                  <span className="text-[10px] text-slate-400">Escala global de fuentes</span>
                </div>
                <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40">
                  {fontSizePercent}%
                </span>
              </div>

              {/* Stepper */}
              <div className="flex items-center justify-between gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-lg mb-2.5">
                <button
                  onClick={onDecreaseFontSize}
                  disabled={fontSizePercent <= 70}
                  title="Reducir texto (Ctrl -)"
                  className="p-1 rounded-md hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 transition-colors flex items-center justify-center w-7 h-7"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <div className="text-center">
                  <span className="text-xs font-mono font-bold">{fontSizePercent}%</span>
                  <span className="block text-[9px] text-slate-400">
                    {fontSizePercent === 100 ? 'Predeterminado' : fontSizePercent > 100 ? 'Ampliado' : 'Reducido'}
                  </span>
                </div>

                <button
                  onClick={onIncreaseFontSize}
                  disabled={fontSizePercent >= 160}
                  title="Aumentar texto (Ctrl +)"
                  className="p-1 rounded-md hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 transition-colors flex items-center justify-center w-7 h-7"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Preset buttons */}
              <div className="grid grid-cols-4 gap-1 mb-2.5">
                {[80, 90, 100, 110, 120, 130, 140, 150].map(pct => (
                  <button
                    key={pct}
                    onClick={() => onSetFontSize(pct)}
                    className={`py-1 text-[11px] font-mono rounded transition-colors ${
                      fontSizePercent === pct
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>

              {/* Reset button if not 100% */}
              {fontSizePercent !== 100 && (
                <button
                  onClick={onResetFontSize}
                  className="w-full flex items-center justify-center gap-1.5 py-1 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-md transition-colors font-medium mb-2"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restablecer al 100% (Ctrl + 0)</span>
                </button>
              )}

              {/* Keyboard Shortcuts Hint */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Aumentar texto:</span>
                  <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold">Ctrl + +</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span>Reducir texto:</span>
                  <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold">Ctrl + -</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span>Restablecer:</span>
                  <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold">Ctrl + 0</kbd>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Print Active Window button */}
        {onOpenPrint && (
          <button
            type="button"
            disabled={isProjectClosed}
            onClick={onOpenPrint}
            data-tooltip={isProjectClosed ? 'Abre un proyecto para imprimir' : 'Imprimir ventana activa'}
            data-shortcut={!isProjectClosed ? 'Ctrl+P' : undefined}
            aria-label="Imprimir ventana activa"
            className={`p-2 rounded-lg transition-colors ${
              isProjectClosed
                ? 'text-slate-400 dark:text-slate-600 opacity-45 cursor-not-allowed'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer'
            }`}
          >
            <Printer className="w-4 h-4" />
          </button>
        )}

        {/* Keyboard Shortcuts Help button */}
        {onOpenShortcuts && (
          <button
            type="button"
            onClick={onOpenShortcuts}
            data-tooltip="Atajos de teclado"
            data-shortcut="F1 / ?"
            aria-label="Atajos de teclado"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            <Keyboard className="w-4 h-4" />
          </button>
        )}

        {/* Dark/Light mode toggle */}
        <button
          onClick={onToggleTheme}
          data-tooltip={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          data-shortcut="Alt+D"
          aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Share / Copy link */}
        <button
          onClick={handleShare}
          data-tooltip="Copiar enlace del proyecto"
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copiedLink ? 'Copiado' : 'Compartir'}</span>
        </button>
      </div>
    </header>
  );
};
