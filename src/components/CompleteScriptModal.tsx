import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Database,
  Download,
  Eye,
  FileCode,
  History,
  Layers,
  Table as TableIcon,
} from 'lucide-react';
import { ERDSchema } from '../types/erd';
import {
  CompleteScriptSection,
  generateCompleteTimelineScript,
  SqlDialect,
} from '../utils/exportSql';
import {
  getSectionColorTheme,
  SQL_TOKEN_CLASS_MAP,
  StepColorTheme,
  tokenizeSqlLine,
} from '../utils/sqlSyntaxHighlight';

export interface CompleteScriptConfig {
  dialect: SqlDialect;
  selectedStepIdx: number;
  includeViews: boolean;
  includeData: boolean;
}

interface CompleteScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  schema: ERDSchema;
  activeStepIndex?: number;
  tableRows: Record<string, Record<string, any>[]>;
  isDark: boolean;
  onConfigChange?: (config: CompleteScriptConfig) => void;
}

const SYNTAX_LEGEND = [
  { label: 'Palabras clave', dot: 'bg-sky-400', text: 'text-sky-400' },
  { label: 'Restricciones', dot: 'bg-purple-400', text: 'text-purple-400' },
  { label: 'Tipos', dot: 'bg-teal-300', text: 'text-teal-300' },
  { label: 'Tablas / Vistas', dot: 'bg-amber-200', text: 'text-amber-200' },
  { label: 'Textos', dot: 'bg-emerald-300', text: 'text-emerald-300' },
  { label: 'Números', dot: 'bg-orange-300', text: 'text-orange-300' },
  { label: 'NULL / Bool', dot: 'bg-rose-400', text: 'text-rose-400' },
];

export const CompleteScriptModal: React.FC<CompleteScriptModalProps> = ({
  isOpen,
  onClose,
  schema,
  activeStepIndex,
  tableRows,
  isDark,
  onConfigChange,
}) => {
  const steps = schema.steps || [];
  const defaultStepIdx =
    steps.length > 0
      ? Math.max(0, Math.min(activeStepIndex ?? steps.length - 1, steps.length - 1))
      : 0;

  const [dialect, setDialect] = useState<SqlDialect>('postgres');
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(defaultStepIdx);
  const [includeViews, setIncludeViews] = useState<boolean>(true);
  const [includeData, setIncludeData] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);

  const codeScrollRef = useRef<HTMLDivElement>(null);

  // Sync default timeline cutoff whenever view opens or step count changes
  useEffect(() => {
    if (isOpen) {
      setSelectedStepIdx(defaultStepIdx);
      setActiveSectionId(null);
      setHighlightedLine(null);
    }
  }, [isOpen, defaultStepIdx]);

  // Share live viewer settings upward so PrintModal starts with matching dialect/toggles
  useEffect(() => {
    if (isOpen && onConfigChange) {
      onConfigChange({ dialect, selectedStepIdx, includeViews, includeData });
    }
  }, [isOpen, dialect, selectedStepIdx, includeViews, includeData, onConfigChange]);

  // Close on Escape only when no higher-layer modal (like PrintModal) is open
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const hasHigherPopup = document.querySelector('[data-popup="true"]');
        if (hasHigherPopup) return;
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  const scriptResult = useMemo(() => {
    return generateCompleteTimelineScript(schema, {
      dialect,
      upToStepIndex: steps.length > 0 ? selectedStepIdx : undefined,
      includeViews,
      includeData,
      tableRows,
    });
  }, [schema, dialect, selectedStepIdx, steps.length, includeViews, includeData, tableRows]);

  const codeLines = useMemo(() => scriptResult.sql.split('\n'), [scriptResult.sql]);

  // Map every 1-based line number to its owning section & distinct color theme
  const { sectionThemes, lineSectionMap } = useMemo(() => {
    const themes = new Map<string, StepColorTheme>();
    const byLine = new Map<number, { section: CompleteScriptSection; theme: StepColorTheme }>();

    scriptResult.sections.forEach((sec, idx) => {
      const theme = getSectionColorTheme(sec, idx);
      themes.set(sec.id, theme);
      const start = sec.lineNumber;
      const end = sec.endLineNumber ?? sec.lineNumber;
      for (let ln = start; ln <= end; ln++) {
        byLine.set(ln, { section: sec, theme });
      }
    });

    return { sectionThemes: themes, lineSectionMap: byLine };
  }, [scriptResult.sections]);

  // Pre-tokenize all SQL lines once whenever script changes
  const tokenizedLines = useMemo(() => {
    return codeLines.map(line => tokenizeSqlLine(line));
  }, [codeLines]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(scriptResult.sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const safeTitle = (schema.title || 'base_de_datos').toLowerCase().replace(/\s+/g, '_');
    const safeVer = (scriptResult.targetVersion || 'v1').replace(/[^a-zA-Z0-9._-]/g, '');
    const blob = new Blob([scriptResult.sql], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}_script_completo_${safeVer}.sql`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleJumpToSection = (section: CompleteScriptSection) => {
    setActiveSectionId(section.id);
    setHighlightedLine(section.lineNumber);
    const container = codeScrollRef.current;
    if (container) {
      const targetBanner = container.querySelector(
        `[data-section-start="${section.id}"]`
      ) as HTMLElement | null;
      const targetRow =
        targetBanner ||
        (container.querySelector(
          `[data-script-line="${section.lineNumber}"]`
        ) as HTMLElement | null);
      if (targetRow) {
        targetRow.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        container.scrollTop = Math.max(0, (section.lineNumber - 1) * 20 - 12);
      }
    }
  };

  const getSectionIcon = (kind: CompleteScriptSection['kind'], colorClass: string) => {
    switch (kind) {
      case 'base':
        return <Database className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />;
      case 'step':
        return <History className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />;
      case 'canvas_sync':
        return <Layers className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />;
      case 'views':
        return <Eye className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />;
      case 'data':
        return <TableIcon className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />;
    }
  };

  const excludedFutureSteps =
    steps.length > 0 && selectedStepIdx < steps.length - 1
      ? steps.slice(selectedStepIdx + 1)
      : [];

  return (
    <div
      role="region"
      aria-label="Script SQL completo con línea de tiempo"
      className="absolute inset-0 z-30 bg-white dark:bg-slate-900 flex flex-col overflow-hidden select-none"
    >
      {/* Full-Screen Sub-Header */}
      <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            data-tooltip="Volver al simulador SQL"
            data-shortcut="Esc"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al Simulador</span>
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block shrink-0" />

          <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <FileCode className="w-4 h-4" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                Script SQL Completo (Línea de Tiempo)
              </h2>
              {steps.length > 0 && (
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
                  Paso 0 → Paso {steps[selectedStepIdx]?.stepNumber ?? 0} ({scriptResult.targetVersion})
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Secuencia completa ejecutable: creación inicial, migraciones cronológicas de la línea de tiempo, vistas y datos simulados.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copiar script</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Descargar .sql</span>
          </button>
        </div>
      </div>

      {/* Controls Bar: Dialect, Timeline Cutoff & Section Toggles */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {/* Dialect Switcher */}
            <div className="flex items-center bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              {(['postgres', 'mysql', 'sqlite'] as SqlDialect[]).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDialect(d)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    dialect === d
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {d === 'postgres' ? 'PostgreSQL' : d === 'mysql' ? 'MySQL' : 'SQLite'}
                </button>
              ))}
            </div>

            {/* Timeline Cutoff Selector */}
            {steps.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>Hasta:</span>
                </span>
                <select
                  value={selectedStepIdx}
                  onChange={e => setSelectedStepIdx(Number(e.target.value))}
                  aria-label="Seleccionar paso final de la línea de tiempo"
                  className="text-xs font-medium bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer max-w-[270px]"
                >
                  {steps.map((st, idx) => {
                    const isActiveTimelineStep = activeStepIndex === idx;
                    const isLast = idx === steps.length - 1;
                    return (
                      <option key={st.id} value={idx}>
                        Paso {st.stepNumber} ({st.version}) — {st.title}
                        {isActiveTimelineStep ? ' [Activo]' : isLast ? ' [Último]' : ''}
                      </option>
                    );
                  })}
                </select>
                {selectedStepIdx < steps.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedStepIdx(steps.length - 1)}
                    className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Ver todos ({steps.length})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Section Inclusion Toggles */}
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-violet-400 transition-colors">
              <input
                type="checkbox"
                checked={includeViews}
                onChange={e => setIncludeViews(e.target.checked)}
                className="accent-violet-600 rounded cursor-pointer"
              />
              <span>Vistas ({(schema.views || []).length})</span>
            </label>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-cyan-400 transition-colors">
              <input
                type="checkbox"
                checked={includeData}
                onChange={e => setIncludeData(e.target.checked)}
                className="accent-cyan-600 rounded cursor-pointer"
              />
              <span>Datos INSERT</span>
            </label>
          </div>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Timeline Index Sidebar */}
          <aside className="w-64 shrink-0 hidden md:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 min-h-0">
            <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Índice cronológico
              </span>
              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                {scriptResult.sections.length} bloques
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
              {scriptResult.sections.map((sec, idx) => {
                const isSelected = activeSectionId === sec.id;
                const theme = sectionThemes.get(sec.id) || getSectionColorTheme(sec, idx);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleJumpToSection(sec)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border border-l-[3px] transition-colors cursor-pointer flex items-start gap-2 ${
                      theme.sidebarAccentBorder
                    } ${
                      isSelected
                        ? theme.sidebarActive
                        : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="mt-0.5 flex flex-col items-center gap-1 shrink-0">
                      {getSectionIcon(sec.kind, theme.iconText)}
                      <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold truncate">{sec.label}</span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.2 rounded border shrink-0 tabular-nums ${theme.sidebarBadge}`}
                        >
                          L{sec.lineNumber}–{sec.endLineNumber}
                        </span>
                      </div>
                      {sec.sublabel && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {sec.sublabel}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}

              {/* Excluded Future Timeline Steps (click to include) */}
              {excludedFutureSteps.length > 0 && (
                <div className="pt-2 mt-2 border-t border-dashed border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Pasos posteriores excluidos
                  </div>
                  {excludedFutureSteps.map(st => {
                    const realIdx = steps.findIndex(s => s.id === st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => realIdx >= 0 && setSelectedStepIdx(realIdx)}
                        title={`Incluir hasta Paso ${st.stepNumber} (${st.version})`}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-amber-400 transition-colors cursor-pointer opacity-75 hover:opacity-100"
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className="truncate">
                            Paso {st.stepNumber} · {st.version}
                          </span>
                          <span className="text-[10px] text-amber-500 shrink-0">+ Incluir</span>
                        </div>
                        <p className="text-[10px] truncate">{st.title}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* Right Line-Numbered Scrollable SQL Viewer */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-slate-950">
            {/* Compact SQL Syntax Legend Bar */}
            <div className="px-3.5 py-1.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {SYNTAX_LEGEND.map(item => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-400"
                  >
                    <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                    <span className={item.text}>{item.label}</span>
                  </span>
                ))}
              </div>
              <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                Cada paso con color propio (Inicio / Fin)
              </span>
            </div>

            <div
              ref={codeScrollRef}
              className={`flex-1 min-h-0 overflow-scroll select-text font-mono text-xs leading-5 ${
                isDark ? 'code-scrollbar' : 'code-scrollbar'
              }`}
            >
              <div className="min-w-max py-2.5">
                {codeLines.map((line, idx) => {
                  const lineNum = idx + 1;
                  const trimmed = line.trim();
                  const secInfo = lineSectionMap.get(lineNum);
                  const theme = secInfo?.theme;
                  const section = secInfo?.section;
                  const isSectionStart = !!section && lineNum === section.lineNumber;
                  const isSectionEnd = !!section && lineNum === section.endLineNumber;

                  const isBannerComment =
                    trimmed.startsWith('-- ===') ||
                    trimmed.startsWith('-- ---') ||
                    trimmed.startsWith('-- ── FIN') ||
                    trimmed.startsWith('-- PASO ') ||
                    trimmed.startsWith('-- ESQUEMA INICIAL') ||
                    trimmed.startsWith('-- SCRIPT SQL') ||
                    trimmed.startsWith('-- VISTAS SQL') ||
                    trimmed.startsWith('-- DATOS DE LA SIMULACIÓN') ||
                    trimmed.startsWith('-- CAMBIOS DIRECTOS');
                  const isFullLineComment = trimmed.startsWith('--');
                  const isHighlighted = highlightedLine === lineNum;
                  const tokens = tokenizedLines[idx];

                  const rowClasses = [
                    'flex items-start px-2 transition-colors',
                    theme ? theme.gutterBorder : 'border-l-[3px] border-l-transparent',
                    isHighlighted
                      ? 'bg-amber-500/25'
                      : isSectionEnd && theme
                      ? `${theme.bannerBg} ${theme.endBorder}`
                      : isBannerComment && theme
                      ? theme.bannerBg
                      : theme
                      ? theme.lineBg
                      : 'hover:bg-slate-900/80',
                  ].join(' ');

                  return (
                    <React.Fragment key={lineNum}>
                      {/* Visual Step START Cap */}
                      {isSectionStart && section && theme && (
                        <div
                          data-section-start={section.id}
                          className={`select-none flex items-center justify-between gap-4 px-3 py-1.5 mt-1 ${theme.gutterBorder} ${theme.startCapBg} ${theme.startCapBorder}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dot}`} />
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${theme.startPillBg}`}
                            >
                              Inicio
                            </span>
                            <span className={`text-[11px] font-bold ${theme.startCapText}`}>
                              {section.label}
                            </span>
                            {section.sublabel && (
                              <span className="text-[11px] text-slate-300/85 truncate">
                                — {section.sublabel}
                              </span>
                            )}
                          </div>
                          <span className={`text-[10px] font-mono shrink-0 tabular-nums ${theme.lineNumberText}`}>
                            Líneas {section.lineNumber}–{section.endLineNumber}
                          </span>
                        </div>
                      )}

                      {/* Actual SQL Line */}
                      <div data-script-line={lineNum} className={rowClasses}>
                        <span
                          className={`w-11 pr-3 text-right select-none shrink-0 tabular-nums ${
                            theme ? theme.lineNumberText : 'text-slate-600'
                          }`}
                        >
                          {lineNum}
                        </span>

                        <span className="whitespace-pre pr-6 flex-1">
                          {line.length === 0 ? (
                            ' '
                          ) : isBannerComment ? (
                            <span className={theme ? theme.bannerText : 'text-amber-300 font-semibold'}>
                              {line}
                            </span>
                          ) : isFullLineComment ? (
                            <span className={theme ? theme.commentText : 'text-slate-400 italic'}>
                              {line}
                            </span>
                          ) : (
                            tokens.map((tok, tIdx) => {
                              if (tok.type === 'whitespace') {
                                return <React.Fragment key={tIdx}>{tok.value}</React.Fragment>;
                              }
                              const tokenClass =
                                tok.type === 'comment'
                                  ? theme
                                    ? theme.commentText
                                    : SQL_TOKEN_CLASS_MAP.comment
                                  : tok.type === 'identifier'
                                  ? theme
                                    ? theme.identifierText
                                    : SQL_TOKEN_CLASS_MAP.identifier
                                  : SQL_TOKEN_CLASS_MAP[tok.type];
                              return (
                                <span key={tIdx} className={tokenClass}>
                                  {tok.value}
                                </span>
                              );
                            })
                          )}
                        </span>

                        {/* Visual Step END Badge */}
                        {isSectionEnd && section && theme && (
                          <span
                            className={`select-none self-center mr-2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border shrink-0 ${theme.endBadge}`}
                          >
                            Fin · {section.label}
                          </span>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              <strong className="text-slate-700 dark:text-slate-200">{scriptResult.tablesCount}</strong> tablas
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-700 dark:text-slate-200">{scriptResult.migrationsCount}</strong> migraciones
            </span>
            {includeViews && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-700 dark:text-slate-200">{scriptResult.viewsCount}</strong> vistas
                </span>
              </>
            )}
            {includeData && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-700 dark:text-slate-200">{scriptResult.insertRowsCount}</strong> INSERT
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{scriptResult.totalLines} líneas</span>
          </div>
        </div>
    </div>
  );
};
