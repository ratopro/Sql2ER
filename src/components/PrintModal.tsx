import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  FileText,
  Maximize2,
  Layers,
  Shapes,
  Terminal,
  FileCode,
  Check,
  Sparkles,
  BookOpen,
  LayoutGrid,
  AlignJustify,
  History,
  CopyCheck,
} from 'lucide-react';
import { ERDSchema } from '../types/erd';
import {
  buildStandaloneErdSvg,
  getOrientedPageDimensions,
  PAPER_MARGINS_MM,
  PAPER_SIZES,
  PaperMarginKey,
  PaperOrientation,
  PaperSizeKey,
} from '../utils/printDiagramBuilder';
import { buildEntityRelationModel, buildStandaloneErSvg } from '../utils/erModelBuilder';
import { dbSimulator, SimulatedTableInfo, SimulatedViewInfo } from '../utils/databaseSimulatorEngine';
import {
  CompleteScriptSection,
  generateCompleteTimelineScript,
  SqlDialect,
} from '../utils/exportSql';
import {
  getSectionPrintColorTheme,
  getStepDotClassByIndex,
  PrintStepColorTheme,
  SQL_TOKEN_PRINT_CLASS_MAP,
  tokenizeSqlLine,
} from '../utils/sqlSyntaxHighlight';
import {
  buildDiagramPrintTiles,
  DiagramPrintTile,
  formatPagesToRangeString,
  paginateSqlLines,
  parsePageRangeInput,
  parseSvgViewBox,
  SqlPrintPage,
} from '../utils/printPagination';
import { ErModelViewConfig } from './EntityRelationModelView';
import { CompleteScriptConfig } from './CompleteScriptModal';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'erd' | 'er_model' | 'simulator';
  isFullScriptActive?: boolean;
  completeScriptConfig?: CompleteScriptConfig;
  schema: ERDSchema;
  activeStepIndex: number;
  isDark: boolean;
  erModelConfig?: ErModelViewConfig;
}

type PrintPageDescriptor =
  | {
      kind: 'diagram';
      pageNumber: number;
      subtitle: string;
      tile: DiagramPrintTile;
      showLegend: boolean;
    }
  | {
      kind: 'summary';
      pageNumber: number;
      subtitle: string;
      tablesInfo: SimulatedTableInfo[];
      viewsInfo: SimulatedViewInfo[];
    }
  | {
      kind: 'sql';
      pageNumber: number;
      subtitle: string;
      sqlPage: SqlPrintPage;
    };

export const PrintModal: React.FC<PrintModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  isFullScriptActive = false,
  completeScriptConfig,
  schema,
  activeStepIndex,
  erModelConfig,
}) => {
  const isScriptMode = activeTab === 'simulator';
  const steps = schema.steps || [];

  // Paper & Layout Settings
  const [paperSize, setPaperSize] = useState<PaperSizeKey>('A4');
  const [orientation, setOrientation] = useState<PaperOrientation>('landscape');
  const [marginKey, setMarginKey] = useState<PaperMarginKey>('normal');
  const [fitToPage, setFitToPage] = useState<boolean>(true);
  const [includeHeader, setIncludeHeader] = useState<boolean>(true);
  const [includeLegend, setIncludeLegend] = useState<boolean>(true);

  // Script & Step Selection Settings (for Simulator / Complete Script printing)
  const [scriptDialect, setScriptDialect] = useState<SqlDialect>('postgres');
  const [selectedStepIds, setSelectedStepIds] = useState<string[]>([]);
  const [includeScriptViews, setIncludeScriptViews] = useState<boolean>(true);
  const [includeScriptData, setIncludeScriptData] = useState<boolean>(false);
  const [includeSummaryPage, setIncludeSummaryPage] = useState<boolean>(false);

  // Multi-page Selection & Preview Layout State
  const [pageSelectionMode, setPageSelectionMode] = useState<'all' | 'custom'>('all');
  const [selectedPages, setSelectedPages] = useState<number[]>([1]);
  const [pageRangeInput, setPageRangeInput] = useState<string>('1');
  const [rangeWarning, setRangeWarning] = useState<string | null>(null);
  const [previewLayout, setPreviewLayout] = useState<'grid' | 'vertical'>('grid');
  const lastClickedPageRef = useRef<number | null>(null);

  const previewStageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState<number>(640);

  // Measure preview stage width for responsive scaled page cards
  useEffect(() => {
    if (!isOpen) return;
    const measure = () => {
      if (previewStageRef.current) {
        setStageWidth(Math.max(previewStageRef.current.clientWidth - 40, 260));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isOpen]);

  // Initialize script step selection & options whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setPageSelectionMode('all');
    setRangeWarning(null);
    lastClickedPageRef.current = null;

    if (isScriptMode) {
      setOrientation('portrait');
      setScriptDialect(completeScriptConfig?.dialect ?? 'postgres');
      setIncludeScriptViews(completeScriptConfig?.includeViews ?? true);
      setIncludeScriptData(completeScriptConfig?.includeData ?? isFullScriptActive);
      setIncludeSummaryPage(!isFullScriptActive);
      if (steps.length > 0) {
        const cutoff =
          completeScriptConfig !== undefined
            ? Math.min(completeScriptConfig.selectedStepIdx, steps.length - 1)
            : steps.length - 1;
        setSelectedStepIds(steps.slice(0, cutoff + 1).map(s => s.id));
      } else {
        setSelectedStepIds([]);
      }
    }
  }, [isOpen, isScriptMode, isFullScriptActive]);

  // Close with Escape (capture phase)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  const pageDims = getOrientedPageDimensions(paperSize, orientation);
  const marginMm = PAPER_MARGINS_MM[marginKey].mm;
  const printableWidthMm = Math.max(40, pageDims.widthMm - marginMm * 2);
  const printableHeightMm = Math.max(40, pageDims.heightMm - marginMm * 2);

  // Inject dynamic @page CSS so browser print dialog matches selected paper size & margins
  useEffect(() => {
    if (!isOpen) return;
    const styleId = 'relatia-print-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: ${pageDims.widthMm}mm ${pageDims.heightMm}mm; margin: ${marginMm}mm; } }`;
    return () => {
      const existing = document.getElementById(styleId);
      if (existing) existing.remove();
    };
  }, [isOpen, pageDims.widthMm, pageDims.heightMm, marginMm]);

  // Build diagram raw SVG (ERD or Chen E-R preserving exact live layout)
  const diagramSvgData = useMemo(() => {
    if (!isOpen || isScriptMode) return null;

    if (activeTab === 'erd') {
      const res = buildStandaloneErdSvg({
        databases: schema.databases || [],
        tables: schema.tables || [],
        relationships: schema.relationships || [],
        frames: schema.frames || [],
        stickies: schema.stickies || [],
        isDark: false,
      });
      return { rawSvg: res.svg, naturalWidth: res.width, naturalHeight: res.height };
    }

    const layoutMode = erModelConfig?.layoutMode ?? 'auto';
    const notation = erModelConfig?.notation ?? 'chen';
    const model = buildEntityRelationModel(
      schema.databases || [],
      schema.tables || [],
      schema.relationships || [],
      schema.views || [],
      {
        filterDatabaseId: erModelConfig?.filterDatabaseId ?? 'all',
        showAttributes: erModelConfig?.showAttributes ?? true,
        showFkAttributes: erModelConfig?.showFkAttributes ?? true,
        showViews: erModelConfig?.showViews ?? true,
        showDatabases: erModelConfig?.showDatabases ?? true,
        notation,
        layoutMode,
        entityOverrides: erModelConfig?.entityOverrides,
        relOverrides: erModelConfig?.relOverrides,
        attrOverrides: erModelConfig?.attrOverrides,
      }
    );
    const rawSvg = buildStandaloneErSvg(
      model.entities,
      model.attributes,
      model.relations,
      model.databaseGroups,
      { notation, isDark: false }
    );
    const vb = parseSvgViewBox(rawSvg);
    return { rawSvg, naturalWidth: vb.width, naturalHeight: vb.height };
  }, [isOpen, isScriptMode, activeTab, schema, erModelConfig]);

  // Smart default orientation for diagrams based on aspect ratio when opening
  useEffect(() => {
    if (!isOpen || !diagramSvgData) return;
    setOrientation(
      diagramSvgData.naturalWidth >= diagramSvgData.naturalHeight ? 'landscape' : 'portrait'
    );
  }, [isOpen, activeTab]);

  // Build SQL script & simulator metadata when in simulator / complete script mode
  const scriptPrintBundle = useMemo(() => {
    if (!isOpen || !isScriptMode) return null;

    const tablesInfo = dbSimulator.getTablesInfo(schema);
    const viewsInfo = dbSimulator.getViewsInfo(schema);
    const tableRows = includeScriptData ? dbSimulator.getAllTablesRows(schema) : undefined;

    const scriptResult = generateCompleteTimelineScript(schema, {
      dialect: scriptDialect,
      selectedStepIds: steps.length > 0 ? selectedStepIds : undefined,
      includeViews: includeScriptViews,
      includeData: includeScriptData,
      tableRows,
    });

    const codeLines = scriptResult.sql.split('\n');
    const tokenizedLines = codeLines.map(line => tokenizeSqlLine(line));

    const lineSectionMap = new Map<
      number,
      { section: CompleteScriptSection; theme: PrintStepColorTheme }
    >();
    scriptResult.sections.forEach((sec, idx) => {
      const theme = getSectionPrintColorTheme(sec, idx);
      const start = sec.lineNumber;
      const end = sec.endLineNumber ?? sec.lineNumber;
      for (let ln = start; ln <= end; ln++) {
        lineSectionMap.set(ln, { section: sec, theme });
      }
    });

    const sqlPages = paginateSqlLines(codeLines, scriptResult.sections, {
      printableWidthMm,
      printableHeightMm,
      includeHeader,
    });

    return {
      tablesInfo,
      viewsInfo,
      scriptResult,
      codeLines,
      tokenizedLines,
      lineSectionMap,
      sqlPages,
    };
  }, [
    isOpen,
    isScriptMode,
    schema,
    scriptDialect,
    selectedStepIds,
    steps.length,
    includeScriptViews,
    includeScriptData,
    printableWidthMm,
    printableHeightMm,
    includeHeader,
  ]);

  // Assemble the unified list of all printable pages
  const allPages = useMemo<PrintPageDescriptor[]>(() => {
    if (!isOpen) return [];

    if (!isScriptMode && diagramSvgData) {
      const tiles = buildDiagramPrintTiles(diagramSvgData.rawSvg, {
        printableWidthMm,
        printableHeightMm,
        includeHeader,
        includeLegend,
        fitToPage,
      });

      return tiles.map((tile, idx) => ({
        kind: 'diagram',
        pageNumber: idx + 1,
        subtitle:
          tiles.length === 1
            ? fitToPage
              ? 'Diagrama completo ajustado'
              : 'Escala real 100%'
            : `Sección Fila ${tile.row + 1} · Col ${tile.col + 1}`,
        tile,
        showLegend: includeLegend && idx === tiles.length - 1,
      }));
    }

    if (isScriptMode && scriptPrintBundle) {
      const pages: PrintPageDescriptor[] = [];
      let nextPageNum = 1;

      if (includeSummaryPage) {
        pages.push({
          kind: 'summary',
          pageNumber: nextPageNum++,
          subtitle: 'Resumen de esquema y tablas',
          tablesInfo: scriptPrintBundle.tablesInfo,
          viewsInfo: scriptPrintBundle.viewsInfo,
        });
      }

      scriptPrintBundle.sqlPages.forEach(sqlPage => {
        pages.push({
          kind: 'sql',
          pageNumber: nextPageNum++,
          subtitle: `Script SQL · Líneas ${sqlPage.startLine}–${sqlPage.endLine}`,
          sqlPage,
        });
      });

      return pages;
    }

    return [];
  }, [
    isOpen,
    isScriptMode,
    diagramSvgData,
    scriptPrintBundle,
    printableWidthMm,
    printableHeightMm,
    includeHeader,
    includeLegend,
    fitToPage,
    includeSummaryPage,
  ]);

  const totalPages = allPages.length;

  // Keep selectedPages valid whenever totalPages or pageSelectionMode changes
  useEffect(() => {
    if (!isOpen || totalPages === 0) return;
    if (pageSelectionMode === 'all') {
      const allNums = Array.from({ length: totalPages }, (_, i) => i + 1);
      setSelectedPages(allNums);
      setPageRangeInput(formatPagesToRangeString(allNums));
      setRangeWarning(null);
    } else {
      setSelectedPages(prev => {
        const clamped = prev.filter(p => p >= 1 && p <= totalPages);
        const next = clamped.length > 0 ? clamped : [1];
        setPageRangeInput(formatPagesToRangeString(next));
        return next;
      });
    }
  }, [isOpen, totalPages, pageSelectionMode]);

  if (!isOpen) return null;

  const selectedPageSet = new Set(selectedPages);
  const pagesToPrint = allPages.filter(p => selectedPageSet.has(p.pageNumber));

  // Page selection handlers
  const applySelectedPages = (nums: number[]) => {
    const clean = Array.from(new Set(nums.filter(p => p >= 1 && p <= totalPages))).sort(
      (a, b) => a - b
    );
    setSelectedPages(clean);
    setPageRangeInput(formatPagesToRangeString(clean));
    setRangeWarning(null);
    setPageSelectionMode(clean.length === totalPages && totalPages > 0 ? 'all' : 'custom');
  };

  const handleToggleSinglePage = (pageNum: number, shiftKey: boolean) => {
    if (shiftKey && lastClickedPageRef.current !== null) {
      const start = Math.min(lastClickedPageRef.current, pageNum);
      const end = Math.max(lastClickedPageRef.current, pageNum);
      const nextSet = new Set(selectedPages);
      for (let p = start; p <= end; p++) {
        nextSet.add(p);
      }
      applySelectedPages(Array.from(nextSet));
    } else {
      const next = selectedPageSet.has(pageNum)
        ? selectedPages.filter(p => p !== pageNum)
        : [...selectedPages, pageNum];
      applySelectedPages(next);
    }
    lastClickedPageRef.current = pageNum;
  };

  const handleRangeInputChange = (val: string) => {
    setPageRangeInput(val);
    setPageSelectionMode('custom');
    const parsed = parsePageRangeInput(val, totalPages);
    setSelectedPages(parsed.pages);
    if (parsed.invalidTokens.length > 0) {
      setRangeWarning(`Fuera de rango o inválido: ${parsed.invalidTokens.join(', ')}`);
    } else {
      setRangeWarning(null);
    }
  };

  const handleSelectQuickGroup = (group: 'all' | 'odd' | 'even' | 'none') => {
    if (group === 'all') {
      setPageSelectionMode('all');
      const allNums = Array.from({ length: totalPages }, (_, i) => i + 1);
      setSelectedPages(allNums);
      setPageRangeInput(formatPagesToRangeString(allNums));
      setRangeWarning(null);
      return;
    }
    if (group === 'none') {
      setPageSelectionMode('custom');
      setSelectedPages([]);
      setPageRangeInput('');
      setRangeWarning(null);
      return;
    }
    const nums = Array.from({ length: totalPages }, (_, i) => i + 1).filter(p =>
      group === 'odd' ? p % 2 === 1 : p % 2 === 0
    );
    setPageSelectionMode('custom');
    setSelectedPages(nums);
    setPageRangeInput(formatPagesToRangeString(nums));
    setRangeWarning(null);
  };

  // Step selection handlers (for SQL Script printing)
  const toggleStepId = (stepId: string) => {
    setSelectedStepIds(prev =>
      prev.includes(stepId) ? prev.filter(id => id !== stepId) : [...prev, stepId]
    );
  };

  // Compute scaled paper pixel dimensions for preview cards
  const pageAspect = pageDims.widthMm / pageDims.heightMm;
  const isGridView = totalPages > 1 && previewLayout === 'grid';
  const targetCardWidth =
    totalPages === 1
      ? Math.min(stageWidth - 20, orientation === 'landscape' ? 680 : 480)
      : isGridView
      ? Math.max(220, Math.min(340, Math.floor((stageWidth - 36) / 2)))
      : Math.min(stageWidth - 32, orientation === 'landscape' ? 680 : 520);

  const previewCardW = Math.round(targetCardWidth);
  const previewCardH = Math.round(previewCardW / pageAspect);
  const previewMarginPx = Math.round((marginMm / pageDims.widthMm) * previewCardW);

  // Fit scale percentage info for 1-page diagrams
  const headerReserveMm = includeHeader ? 16 : 0;
  const legendReserveMm = includeLegend && !isScriptMode ? 24 : 0;
  const availPxW = printableWidthMm * 3.7795;
  const availPxH = Math.max(40, printableHeightMm - headerReserveMm - legendReserveMm) * 3.7795;
  const fitScalePct =
    diagramSvgData
      ? Math.round(
          Math.min(
            availPxW / diagramSvgData.naturalWidth,
            availPxH / diagramSvgData.naturalHeight,
            1
          ) * 100
        )
      : 100;

  const viewMeta =
    activeTab === 'erd'
      ? {
          title: 'Diagrama ERD',
          subtitle: 'Tablas, columnas, relaciones y contenedores de bases de datos',
          badge: 'Diagrama ERD',
        }
      : activeTab === 'er_model'
      ? {
          title: 'Modelo Entidad-Relación (Chen)',
          subtitle: 'Entidades, óvalos de atributos, rombos y terminaciones de cardinalidad',
          badge: 'Modelo E-R',
        }
      : isFullScriptActive
      ? {
          title: 'Script SQL Completo',
          subtitle: 'Selecciona los pasos de la línea de tiempo y las páginas a imprimir',
          badge: 'Script Completo',
        }
      : {
          title: 'Simulación SQL',
          subtitle: 'Script SQL completo por pasos, vistas y resumen de tablas',
          badge: 'Simulación SQL',
        };

  const printedDate = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handlePrint = () => {
    if (pagesToPrint.length === 0) return;
    window.print();
  };

  // Vector legend strip rendered crisply in both preview and print output
  const renderSymbologyLegend = (isActualPrint: boolean) => {
    if (!includeLegend || isScriptMode) return null;

    const textClass = isActualPrint ? 'text-[8.5px]' : 'text-[6px]';
    const titleClass = isActualPrint ? 'text-[9px]' : 'text-[6.5px]';
    const svgScale = isActualPrint ? 1 : 0.65;

    if (activeTab === 'er_model') {
      return (
        <div
          className={`mt-1.5 pt-1.5 border-t border-slate-200 bg-slate-50/90 rounded-md px-2 py-1 shrink-0 text-slate-700 ${textClass}`}
        >
          <div className={`font-bold uppercase tracking-wider text-slate-600 mb-0.5 ${titleClass}`}>
            Simbología E-R (Chen)
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <div className="flex items-center gap-1">
              <svg width={24 * svgScale} height={12 * svgScale} viewBox="0 0 34 16" className="shrink-0">
                <rect x="3" y="2" width="28" height="12" rx="1.5" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.8" />
              </svg>
              <span>Entidad fuerte</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={24 * svgScale} height={12 * svgScale} viewBox="0 0 34 16" className="shrink-0">
                <rect x="2" y="1.5" width="30" height="13" rx="1.5" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.6" />
                <rect x="5" y="4" width="24" height="8" rx="1" fill="none" stroke="#4f46e5" strokeWidth="1.1" />
              </svg>
              <span>Entidad débil</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={24 * svgScale} height={12 * svgScale} viewBox="0 0 34 16" className="shrink-0">
                <polygon points="17,1.5 32,8 17,14.5 2,8" fill="#eff6ff" stroke="#0284c7" strokeWidth="1.6" />
              </svg>
              <span>Relación</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={24 * svgScale} height={12 * svgScale} viewBox="0 0 34 16" className="shrink-0">
                <ellipse cx="17" cy="8" rx="14" ry="6" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
                <line x1="11" y1="10" x2="23" y2="10" stroke="#d97706" strokeWidth="1.3" />
              </svg>
              <span>Atributo PK</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={24 * svgScale} height={12 * svgScale} viewBox="0 0 34 16" className="shrink-0">
                <ellipse cx="17" cy="8" rx="14" ry="6" fill="#ffffff" stroke="#475569" strokeWidth="1.4" />
              </svg>
              <span>Atributo</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={22 * svgScale} height={10 * svgScale} viewBox="0 0 34 12" className="shrink-0">
                <line x1="2" y1="4" x2="32" y2="4" stroke="#334155" strokeWidth="1.4" />
                <line x1="2" y1="8" x2="32" y2="8" stroke="#334155" strokeWidth="1.4" />
              </svg>
              <span>Part. total</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
                <line x1="2" y1="7" x2="26" y2="7" stroke="#334155" strokeWidth="1.5" />
                <line x1="6" y1="2" x2="6" y2="12" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="11" y1="2" x2="11" y2="12" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Uno</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
                <line x1="2" y1="7" x2="26" y2="7" stroke="#334155" strokeWidth="1.5" />
                <line x1="6" y1="2" x2="6" y2="12" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="14" cy="7" r="3.4" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
              </svg>
              <span>Cero o uno</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
                <line x1="2" y1="2" x2="11" y2="7" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="2" y1="7" x2="26" y2="7" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="2" y1="12" x2="11" y2="7" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="14" y1="2" x2="14" y2="12" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Uno o muchos</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
                <line x1="2" y1="2" x2="10" y2="7" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="2" y1="7" x2="26" y2="7" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="2" y1="12" x2="10" y2="7" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="15.5" cy="7" r="3.4" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
              </svg>
              <span>Cero o muchos</span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`mt-1.5 pt-1.5 border-t border-slate-200 bg-slate-50/90 rounded-md px-2 py-1 shrink-0 text-slate-700 ${textClass}`}
      >
        <div className={`font-bold uppercase tracking-wider text-slate-600 mb-0.5 ${titleClass}`}>
          Simbología ERD
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <div className="flex items-center gap-1">
            <span className="font-mono font-bold text-amber-600">PK</span>
            <span>Clave primaria</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-mono font-bold text-sky-600">FK</span>
            <span>Clave foránea</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-mono font-semibold text-slate-500">NN</span>
            <span>No nulo</span>
          </div>
          <div className="flex items-center gap-1">
            <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
              <line x1="2" y1="7" x2="26" y2="7" stroke="#475569" strokeWidth="1.5" />
              <line x1="6" y1="2" x2="6" y2="12" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="11" y1="2" x2="11" y2="12" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span>Uno (1)</span>
          </div>
          <div className="flex items-center gap-1">
            <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
              <line x1="2" y1="7" x2="26" y2="7" stroke="#475569" strokeWidth="1.5" />
              <line x1="6" y1="2" x2="6" y2="12" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="14" cy="7" r="3.4" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />
            </svg>
            <span>Cero o uno</span>
          </div>
          <div className="flex items-center gap-1">
            <svg width={20 * svgScale} height={11 * svgScale} viewBox="0 0 28 14" className="shrink-0">
              <line x1="2" y1="2" x2="11" y2="7" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="2" y1="7" x2="26" y2="7" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="2" y1="12" x2="11" y2="7" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="14" y1="2" x2="14" y2="12" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span>Muchos (N / M)</span>
          </div>
        </div>
      </div>
    );
  };

  // Render a single page sheet (used in both preview cards and actual @media print portal)
  const renderPageSheet = (page: PrintPageDescriptor, isActualPrint: boolean) => {
    const borderClass = 'border-slate-200';
    const mutedClass = 'text-slate-500';
    const previewFontScale = isGridView && totalPages > 1 ? 0.62 : 0.78;

    return (
      <div
        className={`w-full h-full flex flex-col overflow-hidden bg-white text-slate-900 ${
          isActualPrint ? 'relatia-print-page' : ''
        }`}
        style={
          isActualPrint
            ? {
                width: `${printableWidthMm}mm`,
                height: `${printableHeightMm}mm`,
              }
            : undefined
        }
      >
        {includeHeader && (
          <div
            className={`flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b shrink-0 ${borderClass}`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center justify-center rounded bg-amber-500 text-slate-950 font-black shrink-0 ${
                    isActualPrint ? 'w-4 h-4 text-[10px]' : 'w-3 h-3 text-[7px]'
                  }`}
                >
                  R
                </span>
                <span
                  className={`font-bold truncate ${
                    isActualPrint ? 'text-xs' : 'text-[8.5px]'
                  }`}
                >
                  {schema.title}
                </span>
                <span
                  className={`px-1 py-0.2 rounded font-semibold bg-slate-100 text-slate-700 shrink-0 ${
                    isActualPrint ? 'text-[9px]' : 'text-[6.5px]'
                  }`}
                >
                  {viewMeta.badge}
                </span>
              </div>
            </div>
            <div
              className={`shrink-0 font-mono text-right ${mutedClass} ${
                isActualPrint ? 'text-[8.5px]' : 'text-[6.5px]'
              }`}
            >
              {PAPER_SIZES[paperSize].key} · Pág. {page.pageNumber}/{totalPages} · {printedDate}
            </div>
          </div>
        )}

        {/* Page Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {page.kind === 'diagram' && (
            <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <img
                src={page.tile.svgUrl}
                alt={`${viewMeta.title} - Página ${page.pageNumber}`}
                className="w-full h-full object-contain select-none"
              />
            </div>
          )}

          {page.kind === 'summary' && (
            <div
              className={`w-full h-full flex flex-col gap-2 overflow-hidden ${
                isActualPrint ? 'text-[10px]' : 'text-[6.5px]'
              }`}
            >
              <div className="grid grid-cols-4 gap-1.5 shrink-0">
                {[
                  { label: 'Bases de datos', val: (schema.databases || []).length },
                  { label: 'Tablas', val: page.tablesInfo.length },
                  { label: 'Vistas SQL', val: page.viewsInfo.length },
                  { label: 'Relaciones', val: schema.relationships.length },
                ].map(item => (
                  <div
                    key={item.label}
                    className={`rounded border px-2 py-1 ${borderClass} bg-slate-50`}
                  >
                    <div
                      className={`uppercase tracking-wider font-semibold ${mutedClass}`}
                      style={{ fontSize: isActualPrint ? '8px' : '5.5px' }}
                    >
                      {item.label}
                    </div>
                    <div className="font-mono font-bold text-amber-600">{item.val}</div>
                  </div>
                ))}
              </div>

              <div className="font-bold uppercase tracking-wider text-slate-600 mt-1 shrink-0">
                Tablas del Esquema ({page.tablesInfo.length})
              </div>
              <div className="grid grid-cols-2 gap-1.5 overflow-hidden">
                {page.tablesInfo.map(tbl => (
                  <div
                    key={tbl.id}
                    className={`rounded border p-1.5 ${borderClass} bg-slate-50/70`}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono font-bold mb-0.5">
                      <span className="truncate">{tbl.name}</span>
                      <span className={mutedClass}>{tbl.rowCount} filas</span>
                    </div>
                    <div className={`font-mono truncate ${mutedClass}`}>
                      {tbl.columns
                        .slice(0, 6)
                        .map(c => `${c.isPK ? 'PK ' : c.isFK ? 'FK ' : ''}${c.name}`)
                        .join(', ')}
                      {tbl.columns.length > 6 ? ` (+${tbl.columns.length - 6})` : ''}
                    </div>
                  </div>
                ))}
              </div>

              {page.viewsInfo.length > 0 && (
                <div className="mt-1 space-y-1 shrink-0">
                  <div className="font-bold uppercase tracking-wider text-slate-600">
                    Vistas SQL ({page.viewsInfo.length})
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {page.viewsInfo.map(v => (
                      <div
                        key={v.id}
                        className="rounded border border-indigo-200 bg-indigo-50/50 px-2 py-1 font-mono"
                      >
                        <div className="font-bold text-indigo-900 truncate">{v.name}</div>
                        <div className="text-slate-500 truncate">{v.columns.join(', ')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {page.kind === 'sql' && scriptPrintBundle && (
            <div
              className="flex-1 min-h-0 overflow-hidden font-mono"
              style={{
                fontSize: isActualPrint ? '8.2px' : `${Math.max(4.5, 6.2 * previewFontScale)}px`,
                lineHeight: isActualPrint ? '12.2px' : `${Math.max(6.8, 9.2 * previewFontScale)}px`,
              }}
            >
              {page.sqlPage.lineIndices.map(idx => {
                const lineNum = idx + 1;
                const line = scriptPrintBundle.codeLines[idx] ?? '';
                const trimmed = line.trim();
                const secInfo = scriptPrintBundle.lineSectionMap.get(lineNum);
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
                const tokens = scriptPrintBundle.tokenizedLines[idx] || [];

                return (
                  <React.Fragment key={lineNum}>
                    {isSectionStart && section && theme && (
                      <div
                        className={`flex items-center justify-between gap-2 px-1.5 py-0.5 mt-0.5 ${theme.gutterBorder} ${theme.bannerBg}`}
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dot}`} />
                          <span className={`font-bold uppercase ${theme.bannerText}`}>
                            Inicio · {section.label}
                          </span>
                          {section.sublabel && (
                            <span className="text-slate-600 truncate">— {section.sublabel}</span>
                          )}
                        </div>
                        <span className={`shrink-0 ${theme.lineNumberText}`}>
                          L{section.lineNumber}–{section.endLineNumber}
                        </span>
                      </div>
                    )}

                    <div
                      className={`flex items-start px-1 ${
                        theme ? theme.gutterBorder : 'border-l-[3px] border-l-transparent'
                      } ${
                        isSectionEnd && theme
                          ? `${theme.bannerBg} ${theme.endBorder}`
                          : isBannerComment && theme
                          ? theme.bannerBg
                          : theme
                          ? theme.lineBg
                          : ''
                      }`}
                    >
                      <span
                        className={`pr-1.5 text-right select-none shrink-0 tabular-nums ${
                          isActualPrint ? 'w-7' : 'w-5'
                        } ${theme ? theme.lineNumberText : 'text-slate-400'}`}
                      >
                        {lineNum}
                      </span>
                      <span className="whitespace-pre-wrap break-all flex-1">
                        {line.length === 0 ? (
                          ' '
                        ) : isBannerComment ? (
                          <span className={theme ? theme.bannerText : 'text-amber-800 font-semibold'}>
                            {line}
                          </span>
                        ) : isFullLineComment ? (
                          <span className={theme ? theme.commentText : 'text-slate-500 italic'}>
                            {line}
                          </span>
                        ) : (
                          tokens.map((tok, tIdx) => {
                            if (tok.type === 'whitespace') {
                              return <React.Fragment key={tIdx}>{tok.value}</React.Fragment>;
                            }
                            const cls =
                              tok.type === 'comment' && theme
                                ? theme.commentText
                                : SQL_TOKEN_PRINT_CLASS_MAP[tok.type];
                            return (
                              <span key={tIdx} className={cls}>
                                {tok.value}
                              </span>
                            );
                          })
                        )}
                      </span>
                      {isSectionEnd && section && theme && (
                        <span
                          className={`ml-1 px-1 rounded border font-bold uppercase shrink-0 ${theme.badgeClass}`}
                          style={{ fontSize: isActualPrint ? '6.5px' : '4.5px' }}
                        >
                          Fin
                        </span>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {/* Symbology Legend (for diagrams) */}
        {page.kind === 'diagram' && page.showLegend && renderSymbologyLegend(isActualPrint)}

        {includeHeader && (
          <div
            className={`pt-1 mt-1 border-t flex items-center justify-between shrink-0 font-mono ${borderClass} ${mutedClass} ${
              isActualPrint ? 'text-[8px]' : 'text-[6px]'
            }`}
          >
            <span className="truncate">
              {isScriptMode
                ? `${scriptDialect.toUpperCase()} · ${page.subtitle}`
                : `${(schema.databases || []).length} BD · ${schema.tables.length} tablas · ${schema.relationships.length} relaciones`}
            </span>
            <span className="shrink-0">
              Página {page.pageNumber} de {totalPages}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Print Dialog (hidden during actual printing) */}
      <div
        className="fixed inset-0 z-[220] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 print:hidden"
        onClick={onClose}
      >
        <div
          onClick={e => e.stopPropagation()}
          data-popup="true"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] max-h-[840px] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        >
          {/* Modal Header */}
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Printer className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                  Imprimir — {viewMeta.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {viewMeta.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana de impresión"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Split Body */}
          <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
            {/* Left Settings Panel */}
            <div className="w-full md:w-84 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-4 overflow-y-auto space-y-4 shrink-0 bg-slate-50/70 dark:bg-slate-950/30">
              {/* Active Window Indicator */}
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 flex items-center gap-2.5">
                {activeTab === 'erd' ? (
                  <Layers className="w-4 h-4 text-amber-500 shrink-0" />
                ) : activeTab === 'er_model' ? (
                  <Shapes className="w-4 h-4 text-sky-500 shrink-0" />
                ) : isFullScriptActive ? (
                  <FileCode className="w-4 h-4 text-amber-500 shrink-0" />
                ) : (
                  <Terminal className="w-4 h-4 text-emerald-500 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Ventana activa
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate">
                    {viewMeta.title}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 shrink-0">
                  {totalPages} {totalPages === 1 ? 'pág.' : 'págs.'}
                </span>
              </div>

              {/* STEP SELECTOR FOR SQL SCRIPT PRINTING */}
              {isScriptMode && (
                <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-amber-500" />
                      <span>Pasos a incluir ({selectedStepIds.length}/{steps.length})</span>
                    </span>
                    {steps.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setSelectedStepIds(steps.map(s => s.id))}
                          className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          Todos
                        </button>
                        <span className="text-slate-300 dark:text-slate-700">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedStepIds([])}
                          className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:underline cursor-pointer"
                        >
                          Ninguno
                        </button>
                      </div>
                    )}
                  </div>

                  {steps.length > 0 ? (
                    <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                      {steps.map((st, idx) => {
                        const checked = selectedStepIds.includes(st.id);
                        const dotClass = getStepDotClassByIndex(idx);
                        return (
                          <label
                            key={st.id}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-white dark:bg-slate-900 border-amber-400/70 dark:border-amber-600/70 text-slate-900 dark:text-slate-100'
                                : 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStepId(st.id)}
                              className="accent-amber-500 rounded cursor-pointer shrink-0"
                            />
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-semibold truncate">
                                  Paso {st.stepNumber} · {st.version}
                                </span>
                                {idx === activeStepIndex && (
                                  <span className="text-[9px] font-mono px-1 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 shrink-0">
                                    Activo
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {st.title}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Se incluirá el esquema SQL actual.
                    </p>
                  )}

                  {/* Dialect & Extra Script Sections */}
                  <div className="grid grid-cols-3 gap-1 pt-1">
                    {(['postgres', 'mysql', 'sqlite'] as SqlDialect[]).map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setScriptDialect(d)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          scriptDialect === d
                            ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {d === 'postgres' ? 'Postgres' : d === 'mysql' ? 'MySQL' : 'SQLite'}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        Incluir vistas SQL ({(schema.views || []).length})
                      </span>
                      <input
                        type="checkbox"
                        checked={includeScriptViews}
                        onChange={e => setIncludeScriptViews(e.target.checked)}
                        className="accent-amber-500 w-3.5 h-3.5 rounded cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        Incluir datos INSERT
                      </span>
                      <input
                        type="checkbox"
                        checked={includeScriptData}
                        onChange={e => setIncludeScriptData(e.target.checked)}
                        className="accent-amber-500 w-3.5 h-3.5 rounded cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        Incluir portada resumen de tablas
                      </span>
                      <input
                        type="checkbox"
                        checked={includeSummaryPage}
                        onChange={e => setIncludeSummaryPage(e.target.checked)}
                        className="accent-amber-500 w-3.5 h-3.5 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* PAGE SELECTION (ALL, INDIVIDUAL, OR GROUPS/RANGES) */}
              <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <CopyCheck className="w-3.5 h-3.5 text-amber-500" />
                    <span>Páginas a imprimir</span>
                  </span>
                  <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 font-semibold">
                    {pagesToPrint.length} de {totalPages}
                  </span>
                </div>

                {/* All vs Custom Range Switch */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectQuickGroup('all')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      pageSelectionMode === 'all'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Todas ({totalPages})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageSelectionMode('custom')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      pageSelectionMode === 'custom'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Páginas / Rango
                  </button>
                </div>

                {/* Range input & Quick Group Selectors */}
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={pageRangeInput}
                    onChange={e => handleRangeInputChange(e.target.value)}
                    placeholder="Ej: 1, 3-5, 8"
                    aria-label="Rango o páginas individuales a imprimir"
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {rangeWarning && (
                    <p className="text-[10px] text-rose-500 font-medium">{rangeWarning}</p>
                  )}

                  {totalPages > 1 && (
                    <>
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleSelectQuickGroup('all')}
                          className="px-2 py-0.5 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          Todas
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectQuickGroup('odd')}
                          className="px-2 py-0.5 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          Impares
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectQuickGroup('even')}
                          className="px-2 py-0.5 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          Pares
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectQuickGroup('none')}
                          className="px-2 py-0.5 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-rose-400 text-slate-500 dark:text-slate-400 cursor-pointer"
                        >
                          Limpiar
                        </button>
                      </div>

                      {/* Interactive page chips (Click = individual, Shift+Click = group range) */}
                      <div className="flex flex-wrap gap-1 pt-0.5 max-h-24 overflow-y-auto">
                        {allPages.map(p => {
                          const isSelected = selectedPageSet.has(p.pageNumber);
                          return (
                            <button
                              key={p.pageNumber}
                              type="button"
                              onClick={e => handleToggleSinglePage(p.pageNumber, e.shiftKey)}
                              title={`Página ${p.pageNumber} (Clic: alternar · Shift+Clic: rango)`}
                              className={`min-w-[26px] h-6 px-1.5 rounded-md text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                                  : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                              }`}
                            >
                              {p.pageNumber}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Clic: página individual · Shift+Clic: seleccionar grupo
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Paper Size Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-500" />
                  <span>Tamaño papel</span>
                </label>
                <div className="grid grid-cols-1 gap-1">
                  {(Object.keys(PAPER_SIZES) as PaperSizeKey[]).map(key => {
                    const spec = PAPER_SIZES[key];
                    const selected = paperSize === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPaperSize(key)}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs border transition-all cursor-pointer ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300 font-bold'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <span>{spec.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Orientation Selector */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Orientación
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrientation('landscape')}
                    className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      orientation === 'landscape'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-4 h-3 rounded-[2px] border-2 border-current shrink-0" />
                    <span>Horizontal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation('portrait')}
                    className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      orientation === 'portrait'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-3 h-4 rounded-[2px] border-2 border-current shrink-0" />
                    <span>Vertical</span>
                  </button>
                </div>
              </div>

              {/* Margins Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Márgenes
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(PAPER_MARGINS_MM) as PaperMarginKey[]).map(key => {
                    const selected = marginKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setMarginKey(key)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300 font-bold'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {PAPER_MARGINS_MM[key].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fit & Content Toggles */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                {!isScriptMode && (
                  <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <Maximize2 className="w-3.5 h-3.5 text-amber-500" />
                      Ajustar a 1 página (sin dividir)
                    </span>
                    <input
                      type="checkbox"
                      checked={fitToPage}
                      onChange={e => setFitToPage(e.target.checked)}
                      className="accent-amber-500 w-4 h-4 rounded cursor-pointer"
                    />
                  </label>
                )}

                <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    Incluir cabecera y pie
                  </span>
                  <input
                    type="checkbox"
                    checked={includeHeader}
                    onChange={e => setIncludeHeader(e.target.checked)}
                    className="accent-amber-500 w-4 h-4 rounded cursor-pointer"
                  />
                </label>

                {!isScriptMode && (
                  <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                      Incluir simbología
                    </span>
                    <input
                      type="checkbox"
                      checked={includeLegend}
                      onChange={e => setIncludeLegend(e.target.checked)}
                      className="accent-amber-500 w-4 h-4 rounded cursor-pointer"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Right Multi-Page Live Preview Gallery */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-200/80 dark:bg-slate-950/90">
              <div className="px-4 py-2 border-b border-slate-300/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
                <span>
                  Vista previa:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {totalPages} {totalPages === 1 ? 'página' : 'páginas'}
                  </strong>{' '}
                  · {pageDims.widthMm.toFixed(0)} × {pageDims.heightMm.toFixed(0)} mm
                  {!isScriptMode && fitToPage && (
                    <span className="ml-1.5 font-mono text-amber-700 dark:text-amber-400 font-semibold">
                      ({fitScalePct}%)
                    </span>
                  )}
                </span>

                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                    {pagesToPrint.length} {pagesToPrint.length === 1 ? 'seleccionada' : 'seleccionadas'}
                  </span>
                  {totalPages > 1 && (
                    <div className="flex items-center bg-slate-300/70 dark:bg-slate-800 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setPreviewLayout('grid')}
                        title="Vista en cuadrícula (ver todas las páginas)"
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          previewLayout === 'grid'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLayout('vertical')}
                        title="Vista vertical ampliada"
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          previewLayout === 'vertical'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <AlignJustify className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div
                ref={previewStageRef}
                className="flex-1 overflow-y-auto p-5"
              >
                <div
                  className={
                    totalPages === 1
                      ? 'min-h-full flex items-center justify-center'
                      : isGridView
                      ? 'flex flex-wrap justify-center items-start gap-5'
                      : 'flex flex-col items-center gap-6'
                  }
                >
                  {allPages.map(page => {
                    const isSelected = selectedPageSet.has(page.pageNumber);
                    return (
                      <div
                        key={page.pageNumber}
                        className="flex flex-col items-center gap-1.5"
                      >
                        {/* Page Card Control Header */}
                        <div
                          style={{ width: `${previewCardW}px` }}
                          className="flex items-center justify-between gap-2 px-1"
                        >
                          <label
                            onClick={e => {
                              e.preventDefault();
                              handleToggleSinglePage(page.pageNumber, e.shiftKey);
                            }}
                            className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              readOnly
                              className="accent-amber-500 w-3.5 h-3.5 rounded cursor-pointer"
                            />
                            <span className="text-slate-800 dark:text-slate-100 font-bold">
                              Página {page.pageNumber}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[170px]">
                              · {page.subtitle}
                            </span>
                          </label>

                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
                              isSelected
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                : 'bg-slate-300/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {isSelected ? 'Incluida' : 'Excluida'}
                          </span>
                        </div>

                        {/* Simulated Paper Sheet */}
                        <div
                          onClick={e => handleToggleSinglePage(page.pageNumber, e.shiftKey)}
                          title="Clic para incluir/excluir esta página (Shift+Clic para seleccionar grupo)"
                          style={{
                            width: `${previewCardW}px`,
                            height: `${previewCardH}px`,
                            padding: `${previewMarginPx}px`,
                          }}
                          className={`bg-white transition-all duration-150 cursor-pointer ${
                            isSelected
                              ? 'shadow-xl ring-2 ring-amber-500'
                              : 'shadow-md ring-1 ring-slate-300 opacity-45 grayscale-[35%] hover:opacity-75'
                          }`}
                        >
                          <div
                            className={`w-full h-full overflow-hidden ${
                              marginMm > 0 ? 'border border-dashed border-slate-300/60' : ''
                            }`}
                          >
                            {renderPageSheet(page, false)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-between gap-3 shrink-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
              Solo se enviarán a impresión las páginas seleccionadas ({pagesToPrint.length} de {totalPages}).
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={pagesToPrint.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>
                  Imprimir ({pagesToPrint.length} {pagesToPrint.length === 1 ? 'pág.' : 'págs.'})
                </span>
                <kbd className="font-mono text-[10px] bg-amber-600/25 px-1.5 py-0.5 rounded">
                  Ctrl+P
                </kbd>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Actual Printable Multi-Page Portal (visible ONLY in @media print) */}
      {createPortal(
        <div id="relatia-print-portal" className="hidden print:block">
          {pagesToPrint.map(page => (
            <React.Fragment key={page.pageNumber}>{renderPageSheet(page, true)}</React.Fragment>
          ))}
        </div>,
        document.body
      )}
    </>
  );
};
