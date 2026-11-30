import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Eye,
  Plus,
  Trash2,
  Play,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Crosshair,
  Table as TableIcon,
  Save,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { ERDSchema, SqlView } from '../types/erd';
import {
  dbSimulator,
  SqlDiagnostic,
  QueryExecutionResult,
  escapeIdent,
} from '../utils/databaseSimulatorEngine';

interface ViewEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  schema: ERDSchema;
  views: SqlView[];
  initialViewId?: string | null;
  initialCreate?: boolean;
  initialSql?: string;
  onSaveView: (viewData: { id?: string; name: string; sql: string; description?: string }, previousName?: string) => string | void;
  onDeleteView: (viewId: string) => void;
  onQueryViewInSimulator?: (viewName: string) => void;
}

export const ViewEditorModal: React.FC<ViewEditorModalProps> = ({
  isOpen,
  onClose,
  schema,
  views,
  initialViewId = null,
  initialCreate = false,
  initialSql,
  onSaveView,
  onDeleteView,
  onQueryViewInSimulator,
}) => {
  const [editingViewId, setEditingViewId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sql, setSql] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<QueryExecutionResult | null>(null);
  const [copiedDdl, setCopiedDdl] = useState(false);
  const [expandedHelperTable, setExpandedHelperTable] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const cursorPosRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const defaultSelectSql = useMemo(() => {
    if (schema.tables.length === 0) return 'SELECT 1 AS ejemplo;';
    const first = schema.tables[0];
    const cols = first.columns.slice(0, 5).map(c => escapeIdent(c.name)).join(', ');
    return `SELECT ${cols || '*'}\nFROM ${escapeIdent(first.name)}`;
  }, [schema.tables]);

  const suggestNewViewName = () => {
    const base = schema.tables[0] ? `v_${schema.tables[0].name}` : 'v_consulta';
    const existing = new Set(views.map(v => v.name.toLowerCase()));
    if (!existing.has(base.toLowerCase())) return base;
    let idx = 2;
    while (existing.has(`${base}_${idx}`.toLowerCase())) idx++;
    return `${base}_${idx}`;
  };

  const loadViewIntoEditor = (view: SqlView) => {
    setEditingViewId(view.id);
    setName(view.name);
    setDescription(view.description || '');
    setSql(view.sql);
    setNameError(null);
    setSaveError(null);
    setSaveFeedback(null);
    setConfirmDeleteId(null);
    setPreviewResult(null);
    cursorPosRef.current = { start: view.sql.length, end: view.sql.length };
  };

  const startNewView = (prefillSql?: string) => {
    const starterSql = prefillSql && prefillSql.trim() ? prefillSql.trim().replace(/;+\s*$/, '') : defaultSelectSql;
    setEditingViewId(null);
    setName(suggestNewViewName());
    setDescription('');
    setSql(starterSql);
    setNameError(null);
    setSaveError(null);
    setSaveFeedback(null);
    setConfirmDeleteId(null);
    setPreviewResult(null);
    cursorPosRef.current = { start: starterSql.length, end: starterSql.length };
  };

  useEffect(() => {
    if (!isOpen) return;
    // Ensure in-memory simulator has current tables & views ready for validation/preview
    dbSimulator.ensureInitialized(schema);

    if (initialCreate || initialSql) {
      startNewView(initialSql);
    } else if (initialViewId) {
      const target = views.find(v => v.id === initialViewId);
      if (target) {
        loadViewIntoEditor(target);
      } else {
        startNewView();
      }
    } else if (views.length > 0) {
      loadViewIntoEditor(views[0]);
    } else {
      startNewView();
    }

    if (schema.tables.length > 0) {
      setExpandedHelperTable(schema.tables[0].id);
    }
  }, [isOpen, initialViewId, initialCreate, initialSql]);

  // Real-time syntax & schema validation of the SELECT query
  const liveDiagnostic = useMemo<SqlDiagnostic>(() => {
    const trimmed = sql.trim();
    if (!trimmed) {
      return {
        valid: false,
        severity: 'error',
        line: 1,
        column: 1,
        offset: 0,
        length: 0,
        lineText: '',
        message: 'Escribe una consulta SELECT para definir la vista.',
      };
    }
    if (!/^(?:--[^\n]*\n|\s|\/\*[\s\S]*?\*\/)*SELECT\b/i.test(trimmed)) {
      return {
        valid: false,
        severity: 'error',
        line: 1,
        column: 1,
        offset: 0,
        length: Math.min(10, trimmed.length),
        lineText: trimmed.split('\n')[0] || '',
        message: 'La definición de una vista debe comenzar con una consulta SELECT.',
        hint: 'Escribe únicamente la sentencia SELECT (sin CREATE VIEW); el encabezado CREATE OR REPLACE VIEW se añade automáticamente.',
      };
    }
    return dbSimulator.validateSql(sql, schema);
  }, [sql, schema]);

  const validateViewName = (rawName: string): string | null => {
    const clean = rawName.trim();
    if (!clean) return 'El nombre de la vista es obligatorio.';
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(clean)) {
      return 'Usa solo letras, números y guiones bajos, empezando por una letra o "_".';
    }
    const lower = clean.toLowerCase();
    const conflictTable = schema.tables.find(t => t.name.toLowerCase() === lower);
    if (conflictTable) {
      return `Ya existe una tabla llamada '${conflictTable.name}'. Elige otro nombre (ej. v_${clean}).`;
    }
    const conflictView = views.find(v => v.name.toLowerCase() === lower && v.id !== editingViewId);
    if (conflictView) {
      return `Ya existe otra vista con el nombre '${conflictView.name}'.`;
    }
    return null;
  };

  useEffect(() => {
    if (!isOpen) return;
    setNameError(name.trim() ? validateViewName(name) : null);
  }, [name, editingViewId, views, schema.tables, isOpen]);

  if (!isOpen) return null;

  const editingView = editingViewId ? views.find(v => v.id === editingViewId) || null : null;

  const updateCursorPosition = () => {
    const el = textareaRef.current;
    if (!el) return;
    cursorPosRef.current = {
      start: el.selectionStart ?? sql.length,
      end: el.selectionEnd ?? sql.length,
    };
  };

  const insertTokenAtCursor = (token: string) => {
    const el = textareaRef.current;
    const isFocused = !!el && document.activeElement === el;
    const start = isFocused ? (el.selectionStart ?? cursorPosRef.current.start) : cursorPosRef.current.start;
    const end = isFocused ? (el.selectionEnd ?? cursorPosRef.current.end) : cursorPosRef.current.end;

    const safeStart = Math.max(0, Math.min(start, sql.length));
    const safeEnd = Math.max(safeStart, Math.min(end, sql.length));

    const charBefore = safeStart > 0 ? sql[safeStart - 1] : '';
    const charAfter = safeEnd < sql.length ? sql[safeEnd] : '';
    const needsLeadingSpace = safeStart > 0 && !/[\s,(.]/.test(charBefore);
    const needsTrailingSpace = safeEnd < sql.length && !/[\s,);.]/.test(charAfter);

    const insertion = `${needsLeadingSpace ? ' ' : ''}${token}${needsTrailingSpace ? ' ' : ''}`;
    const updated = sql.slice(0, safeStart) + insertion + sql.slice(safeEnd);
    const nextPos = safeStart + insertion.length;

    setSql(updated);
    cursorPosRef.current = { start: nextPos, end: nextPos };
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const jumpToError = (diag: SqlDiagnostic) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = Math.max(0, Math.min(diag.offset, sql.length));
    const end = Math.max(start, Math.min(diag.offset + Math.max(1, diag.length), sql.length));
    el.focus();
    el.setSelectionRange(start, end);
    cursorPosRef.current = { start, end };
    const targetScroll = Math.max(0, (diag.line - 2) * 20);
    el.scrollTop = targetScroll;
    if (gutterRef.current) gutterRef.current.scrollTop = targetScroll;
  };

  const formatPointerLine = (lineText: string, column: number, length: number) => {
    const maxWidth = 80;
    const zeroCol = Math.max(0, column - 1);
    let displayLine = lineText;
    let displayCol = zeroCol;

    if (lineText.length > maxWidth) {
      const start = Math.max(0, zeroCol - 30);
      const end = Math.min(lineText.length, start + maxWidth);
      const prefix = start > 0 ? '...' : '';
      const suffix = end < lineText.length ? '...' : '';
      displayLine = prefix + lineText.slice(start, end) + suffix;
      displayCol = prefix.length + (zeroCol - start);
    }

    const pointerLen = Math.max(1, Math.min(length, Math.max(1, displayLine.length - displayCol)));
    return {
      displayLine,
      spaces: ' '.repeat(Math.max(0, displayCol)),
      carets: '^'.repeat(pointerLen),
    };
  };

  const handleTestQuery = () => {
    setSaveError(null);
    const cleanBody = sql.trim().replace(/;+\s*$/, '');
    if (!cleanBody) return;
    const res = dbSimulator.previewViewQuery(cleanBody, schema);
    setPreviewResult(res);
  };

  const handleSave = () => {
    setSaveError(null);
    setSaveFeedback(null);

    const cleanName = name.trim();
    const nErr = validateViewName(cleanName);
    if (nErr) {
      setNameError(nErr);
      return;
    }

    if (!liveDiagnostic.valid && liveDiagnostic.severity === 'error') {
      setSaveError(`Corrige el error de sintaxis en Línea ${liveDiagnostic.line}, Columna ${liveDiagnostic.column} antes de guardar.`);
      jumpToError(liveDiagnostic);
      return;
    }

    const cleanBody = sql.trim().replace(/;+\s*$/, '');
    const previousName = editingView?.name;

    // Validate & materialize in in-memory database simulator
    const simRes = dbSimulator.createOrUpdateView(cleanName, cleanBody, previousName, schema);
    if (!simRes.success) {
      setSaveError(simRes.error || 'No se pudo crear la vista en el motor SQL.');
      if (simRes.diagnostic) jumpToError(simRes.diagnostic);
      return;
    }

    const savedId = onSaveView(
      {
        id: editingViewId || undefined,
        name: cleanName,
        sql: cleanBody,
        description: description.trim() || undefined,
      },
      previousName
    );
    if (!editingViewId && typeof savedId === 'string') {
      setEditingViewId(savedId);
    }

    setSaveFeedback(
      editingViewId
        ? `Vista '${cleanName}' modificada correctamente (${simRes.rowCount} fila${simRes.rowCount === 1 ? '' : 's'}).`
        : `Vista '${cleanName}' creada correctamente (${simRes.rowCount} fila${simRes.rowCount === 1 ? '' : 's'}).`
    );

    // Refresh preview with actual view output
    const viewCheck = dbSimulator.previewViewQuery(`SELECT * FROM ${escapeIdent(cleanName)};`, schema);
    setPreviewResult(viewCheck);

    setTimeout(() => setSaveFeedback(null), 3500);
  };

  const handleConfirmDelete = (viewId: string) => {
    const target = views.find(v => v.id === viewId);
    if (target) {
      dbSimulator.dropView(target.name);
    }
    onDeleteView(viewId);
    setConfirmDeleteId(null);

    const remaining = views.filter(v => v.id !== viewId);
    if (editingViewId === viewId) {
      if (remaining.length > 0) {
        loadViewIntoEditor(remaining[0]);
      } else {
        startNewView();
      }
    }
  };

  const generatedDdl = `CREATE OR REPLACE VIEW ${name.trim() || 'nombre_vista'} AS\n${sql.trim().replace(/;+\s*$/, '') || 'SELECT ...'};`;

  const handleCopyDdl = () => {
    navigator.clipboard.writeText(generatedDdl);
    setCopiedDdl(true);
    setTimeout(() => setCopiedDdl(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/70 dark:bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-600 dark:text-violet-400">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <span>Vistas SQL (Views)</span>
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                  {views.length} definida{views.length === 1 ? '' : 's'}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Crea, modifica y prueba vistas SQL basadas en las tablas de tu esquema
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Split Layout */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Left Sidebar: Existing Views & Schema Fields Helper */}
          <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col shrink-0 max-h-48 md:max-h-none overflow-hidden">
            {/* Views List Section */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Vistas ({views.length})
              </span>
              <button
                type="button"
                onClick={() => startNewView()}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-violet-600 hover:bg-violet-500 text-white transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Nueva</span>
              </button>
            </div>

            <div className="overflow-y-auto p-2 space-y-1 max-h-48 md:max-h-60 border-b border-slate-200 dark:border-slate-800">
              {views.length === 0 ? (
                <div className="text-center py-5 px-2 text-[11px] text-slate-400">
                  Aún no hay vistas creadas. Define tu primera vista a la derecha.
                </div>
              ) : (
                views.map(v => {
                  const isActive = editingViewId === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => loadViewIntoEditor(v)}
                      className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-violet-100 dark:bg-violet-950/70 text-violet-900 dark:text-violet-200 border border-violet-300 dark:border-violet-800 font-semibold'
                          : 'hover:bg-slate-200/60 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Eye className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'}`} />
                        <div className="min-w-0">
                          <div className="font-mono text-xs truncate">{v.name}</div>
                          {v.description && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {v.description}
                            </div>
                          )}
                        </div>
                      </div>
                      {confirmDeleteId === v.id ? (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleConfirmDelete(v.id);
                          }}
                          className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-600 text-white rounded shrink-0"
                        >
                          Borrar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setConfirmDeleteId(v.id);
                          }}
                          title={`Eliminar vista ${v.name}`}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Tables & Columns Quick Picker */}
            <div className="flex-1 flex flex-col overflow-hidden min-h-0">
              <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Insertar Tablas / Campos
                </span>
                <span className="text-[9px] text-slate-400">Clic para insertar</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {schema.tables.map(tbl => {
                  const isExp = expandedHelperTable === tbl.id;
                  return (
                    <div key={tbl.id} className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60">
                      <div className="flex items-center justify-between px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedHelperTable(isExp ? null : tbl.id)}
                          className="flex items-center gap-1.5 text-left min-w-0 flex-1"
                        >
                          {isExp ? (
                            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                          )}
                          <TableIcon className="w-3 h-3 text-amber-500 shrink-0" />
                          <span className="font-mono text-[11px] font-semibold truncate">{tbl.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTokenAtCursor(tbl.name)}
                          title={`Insertar tabla '${tbl.name}'`}
                          className="px-1.5 py-0.5 text-[9px] font-mono rounded bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                        >
                          +
                        </button>
                      </div>
                      {isExp && (
                        <div className="px-2 pb-1.5 pt-0.5 flex flex-wrap gap-1 border-t border-slate-100 dark:border-slate-800/70">
                          {tbl.columns.map(c => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => insertTokenAtCursor(c.name)}
                              title={`Insertar campo '${c.name}' (${c.type})`}
                              className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-violet-100 dark:hover:bg-violet-950/70 hover:text-violet-700 dark:hover:text-violet-300 font-mono text-[10px] text-slate-700 dark:text-slate-300 transition-colors"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Pane: Create / Modify View Form */}
          <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Mode Badge & Title */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    editingView
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                      : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  }`}
                >
                  {editingView ? 'Modificando vista' : 'Nueva vista'}
                </span>
                {editingView && (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {editingView.name}
                  </span>
                )}
              </div>

              {editingView && onQueryViewInSimulator && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryViewInSimulator(editingView.name);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/60 transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Abrir en Simulación SQL</span>
                </button>
              )}
            </div>

            {/* Name & Description Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Nombre de la vista *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => {
                    setName(e.target.value);
                    setSaveError(null);
                  }}
                  placeholder="ej. v_pedidos_activos"
                  className={`w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border outline-none transition-colors ${
                    nameError
                      ? 'border-rose-400 dark:border-rose-600 focus:border-rose-500'
                      : 'border-slate-200 dark:border-slate-700 focus:border-violet-500'
                  }`}
                />
                {nameError && (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{nameError}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Descripción (opcional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="ej. Resumen de usuarios con sus pedidos"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:border-violet-500 outline-none transition-colors"
                />
              </div>
            </div>

            {/* SQL SELECT Definition Editor */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Consulta SQL de la vista (SELECT) *
                  </label>
                  {sql.trim() !== '' && (
                    liveDiagnostic.valid ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Sintaxis correcta</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => jumpToError(liveDiagnostic)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          liveDiagnostic.severity === 'error'
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                        }`}
                      >
                        {liveDiagnostic.severity === 'error' ? (
                          <AlertCircle className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        <span>Línea {liveDiagnostic.line}, Col {liveDiagnostic.column}</span>
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyDdl}
                    title="Copiar sentencia CREATE OR REPLACE VIEW completa"
                    className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
                  >
                    {copiedDdl ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedDdl ? 'DDL copiado' : 'Copiar DDL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTestQuery}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current text-emerald-400" />
                    <span>Probar vista</span>
                  </button>
                </div>
              </div>

              {/* Header preview line */}
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                <div className="px-3 py-1.5 bg-slate-950 border-b border-slate-800 font-mono text-[11px] text-violet-300 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-violet-400 shrink-0" />
                  <span>CREATE OR REPLACE VIEW</span>
                  <span className="text-amber-300 font-bold">{name.trim() || 'nombre_vista'}</span>
                  <span>AS</span>
                </div>

                {/* Editor with line numbers */}
                <div className="h-40 relative flex overflow-hidden">
                  <div
                    ref={gutterRef}
                    aria-hidden="true"
                    className="w-9 bg-slate-950/70 border-r border-slate-800 py-2.5 px-1.5 font-mono text-xs leading-5 text-right text-slate-500 select-none overflow-hidden shrink-0"
                  >
                    {sql.split('\n').map((_, idx) => {
                      const lineNum = idx + 1;
                      const isErrLine = sql.trim() !== '' && !liveDiagnostic.valid && liveDiagnostic.line === lineNum;
                      return (
                        <div
                          key={lineNum}
                          className={`pr-1 rounded-l ${
                            isErrLine
                              ? liveDiagnostic.severity === 'error'
                                ? 'bg-rose-500/25 text-rose-400 font-bold'
                                : 'bg-amber-500/25 text-amber-300 font-bold'
                              : ''
                          }`}
                        >
                          {lineNum}
                        </div>
                      );
                    })}
                  </div>
                  <textarea
                    ref={textareaRef}
                    value={sql}
                    onChange={e => {
                      setSql(e.target.value);
                      setSaveError(null);
                      updateCursorPosition();
                    }}
                    onScroll={() => {
                      if (gutterRef.current && textareaRef.current) {
                        gutterRef.current.scrollTop = textareaRef.current.scrollTop;
                      }
                    }}
                    onClick={updateCursorPosition}
                    onKeyUp={updateCursorPosition}
                    onSelect={updateCursorPosition}
                    onKeyDown={e => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handleTestQuery();
                      }
                    }}
                    placeholder="SELECT columna1, columna2 FROM tabla WHERE ..."
                    spellCheck={false}
                    className="w-full h-full px-3 py-2.5 font-mono text-xs leading-5 text-amber-200 bg-transparent resize-none outline-none selection:bg-violet-500 selection:text-white"
                  />
                </div>
              </div>

              {/* Inline Diagnostic Box */}
              {sql.trim() !== '' && !liveDiagnostic.valid && (() => {
                const ptr = formatPointerLine(liveDiagnostic.lineText, liveDiagnostic.column, liveDiagnostic.length);
                const isErr = liveDiagnostic.severity === 'error';
                return (
                  <div
                    className={`p-2.5 rounded-lg border text-xs space-y-1.5 ${
                      isErr
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200'
                        : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isErr ? (
                          <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        )}
                        <span className="font-bold shrink-0">
                          Línea {liveDiagnostic.line}, Columna {liveDiagnostic.column}:
                        </span>
                        <span className="truncate">{liveDiagnostic.message}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => jumpToError(liveDiagnostic)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                          isErr
                            ? 'bg-rose-600 hover:bg-rose-500 text-white'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }`}
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>Ir al fallo</span>
                      </button>
                    </div>
                    {ptr.displayLine && (
                      <pre className="font-mono text-[11px] leading-tight bg-slate-950 text-slate-200 px-2.5 py-1.5 rounded border border-slate-800 overflow-x-auto">
                        <div>{ptr.displayLine}</div>
                        <div className={isErr ? 'text-rose-400 font-bold' : 'text-amber-400 font-bold'}>
                          {ptr.spaces}{ptr.carets}
                        </div>
                      </pre>
                    )}
                    {liveDiagnostic.hint && (
                      <p className="text-[11px] opacity-90">{liveDiagnostic.hint}</p>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Save feedback / error alerts */}
            {saveError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveFeedback && (
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{saveFeedback}</span>
              </div>
            )}

            {/* Live Preview Results */}
            {previewResult && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    Vista previa de datos
                    {previewResult.success ? (
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        ({previewResult.rowCount} fila{previewResult.rowCount === 1 ? '' : 's'})
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-rose-500">(Error)</span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {previewResult.executionTimeMs} ms
                  </span>
                </div>

                {!previewResult.success ? (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs font-mono text-rose-700 dark:text-rose-300">
                    {previewResult.error}
                  </div>
                ) : previewResult.rows.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    La consulta es válida pero no devolvió filas con los datos actuales.
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-auto max-h-40 bg-white dark:bg-slate-950">
                    <table className="w-full text-left text-[11px] border-collapse font-mono">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
                          {previewResult.columns.map(col => (
                            <th key={col} className="py-1.5 px-2.5 font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {previewResult.rows.slice(0, 8).map((row, idx) => (
                          <tr key={idx} className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20">
                            {previewResult.columns.map(col => (
                              <td key={col} className="py-1 px-2.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {row[col] === null || row[col] === undefined ? (
                                  <span className="text-slate-400 italic">NULL</span>
                                ) : (
                                  String(row[col])
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center justify-between gap-3 shrink-0">
          <div>
            {editingView && (
              confirmDeleteId === editingView.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                    ¿Eliminar '{editingView.name}'?
                  </span>
                  <button
                    type="button"
                    onClick={() => handleConfirmDelete(editingView.id)}
                    className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                  >
                    Sí, eliminar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1 text-xs rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(editingView.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar vista</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!!nameError || !name.trim() || (!liveDiagnostic.valid && liveDiagnostic.severity === 'error')}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg bg-violet-600 hover:bg-violet-500 text-white shadow-sm transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingView ? 'Guardar cambios' : 'Crear Vista'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
