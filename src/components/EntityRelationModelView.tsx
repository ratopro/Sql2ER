import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Database,
  Download,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Shapes,
} from 'lucide-react';
import { DatabaseItem, Relationship, SqlView, TableNode } from '../types/erd';
import {
  buildEntityRelationModel,
  buildStandaloneErSvg,
  clipLineToDiamondEdge,
  clipLineToRectEdge,
  computeEndpointGeometry,
  ER_COLOR_PALETTES,
  ErAttributeNode,
  ErEndpointGeometry,
  ErEndpointSymbol,
  ErEntityNode,
  ErRelationshipNode,
  getDoubleLineSegments,
} from '../utils/erModelBuilder';

export interface ErModelViewConfig {
  filterDatabaseId: string;
  layoutMode: 'auto' | 'erd';
  notation: 'chen' | 'minmax';
  showAttributes: boolean;
  showFkAttributes: boolean;
  showViews: boolean;
  showDatabases: boolean;
  showLegend: boolean;
  entityOverrides: Record<string, { x: number; y: number }>;
  relOverrides: Record<string, { x: number; y: number }>;
  attrOverrides: Record<string, { offsetX: number; offsetY: number }>;
}

interface EntityRelationModelViewProps {
  title: string;
  databases: DatabaseItem[];
  tables: TableNode[];
  relationships: Relationship[];
  views: SqlView[];
  isDark: boolean;
  onBackToDiagram: () => void;
  initialConfig?: ErModelViewConfig;
  onConfigChange?: (config: ErModelViewConfig) => void;
}

const SCROLL_STEP = 180;
const MIN_THUMB = 36;

type DragTarget =
  | { kind: 'entity'; id: string; startClientX: number; startClientY: number; originX: number; originY: number }
  | { kind: 'relation'; id: string; startClientX: number; startClientY: number; originX: number; originY: number }
  | { kind: 'attr'; id: string; startClientX: number; startClientY: number; originOx: number; originOy: number };

export const EntityRelationModelView: React.FC<EntityRelationModelViewProps> = ({
  title,
  databases,
  tables,
  relationships,
  views,
  isDark,
  onBackToDiagram,
  initialConfig,
  onConfigChange,
}) => {
  const [filterDatabaseId, setFilterDatabaseId] = useState<string>(initialConfig?.filterDatabaseId ?? 'all');
  const [layoutMode, setLayoutMode] = useState<'auto' | 'erd'>(initialConfig?.layoutMode ?? 'auto');
  const [notation, setNotation] = useState<'chen' | 'minmax'>(initialConfig?.notation ?? 'chen');
  const [showAttributes, setShowAttributes] = useState<boolean>(initialConfig?.showAttributes ?? true);
  const [showFkAttributes, setShowFkAttributes] = useState<boolean>(initialConfig?.showFkAttributes ?? true);
  const [showViews, setShowViews] = useState<boolean>(initialConfig?.showViews ?? true);
  const [showDatabases, setShowDatabases] = useState<boolean>(initialConfig?.showDatabases ?? true);
  const [showLegend, setShowLegend] = useState<boolean>(initialConfig?.showLegend ?? true);

  const [entityOverrides, setEntityOverrides] = useState<Record<string, { x: number; y: number }>>(
    initialConfig?.entityOverrides ?? {}
  );
  const [relOverrides, setRelOverrides] = useState<Record<string, { x: number; y: number }>>(
    initialConfig?.relOverrides ?? {}
  );
  const [attrOverrides, setAttrOverrides] = useState<Record<string, { offsetX: number; offsetY: number }>>(
    initialConfig?.attrOverrides ?? {}
  );

  // Keep parent synchronized with the live E-R Model layout & options (e.g. for printing)
  useEffect(() => {
    onConfigChange?.({
      filterDatabaseId,
      layoutMode,
      notation,
      showAttributes,
      showFkAttributes,
      showViews,
      showDatabases,
      showLegend,
      entityOverrides,
      relOverrides,
      attrOverrides,
    });
  }, [
    filterDatabaseId,
    layoutMode,
    notation,
    showAttributes,
    showFkAttributes,
    showViews,
    showDatabases,
    showLegend,
    entityOverrides,
    relOverrides,
    attrOverrides,
    onConfigChange,
  ]);

  const [selectedItem, setSelectedItem] = useState<
    { kind: 'entity' | 'relation' | 'attr'; id: string } | null
  >(null);

  // Canvas viewport state
  const canvasRef = useRef<HTMLDivElement>(null);
  const hTrackRef = useRef<HTMLDivElement>(null);
  const vTrackRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 1200, height: 720 });
  const [hTrackLen, setHTrackLen] = useState(900);
  const [vTrackLen, setVTrackLen] = useState(600);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(0.85);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [dragTarget, setDragTarget] = useState<DragTarget | null>(null);
  const [draggingScrollAxis, setDraggingScrollAxis] = useState<'x' | 'y' | null>(null);
  const lockedScrollBoundsRef = useRef<{ minX: number; maxX: number; minY: number; maxY: number } | null>(null);
  const hasAutoFittedRef = useRef(false);

  useEffect(() => {
    if (filterDatabaseId !== 'all' && !databases.some(d => d.id === filterDatabaseId)) {
      setFilterDatabaseId('all');
    }
  }, [databases, filterDatabaseId]);

  const { entities, attributes, relations, databaseGroups } = useMemo(
    () =>
      buildEntityRelationModel(databases, tables, relationships, views, {
        filterDatabaseId,
        showAttributes,
        showFkAttributes,
        showViews,
        showDatabases,
        notation,
        layoutMode,
        entityOverrides,
        relOverrides,
        attrOverrides,
      }),
    [
      databases,
      tables,
      relationships,
      views,
      filterDatabaseId,
      showAttributes,
      showFkAttributes,
      showViews,
      showDatabases,
      notation,
      layoutMode,
      entityOverrides,
      relOverrides,
      attrOverrides,
    ]
  );

  const entityMap = useMemo(() => new Map(entities.map(e => [e.id, e])), [entities]);
  const relationMap = useMemo(() => new Map(relations.map(r => [r.id, r])), [relations]);
  const attrMap = useMemo(() => new Map(attributes.map(a => [a.id, a])), [attributes]);

  // Track canvas & scrollbar sizes
  useEffect(() => {
    const updateDims = () => {
      if (canvasRef.current) {
        setCanvasSize({
          width: Math.max(canvasRef.current.clientWidth, 300),
          height: Math.max(canvasRef.current.clientHeight, 240),
        });
      }
      if (hTrackRef.current) {
        setHTrackLen(Math.max(hTrackRef.current.clientWidth, 40));
      }
      if (vTrackRef.current) {
        setVTrackLen(Math.max(vTrackRef.current.clientHeight, 40));
      }
    };
    updateDims();
    const obs = new ResizeObserver(updateDims);
    if (canvasRef.current) obs.observe(canvasRef.current);
    if (hTrackRef.current) obs.observe(hTrackRef.current);
    if (vTrackRef.current) obs.observe(vTrackRef.current);
    window.addEventListener('resize', updateDims);
    return () => {
      obs.disconnect();
      window.removeEventListener('resize', updateDims);
    };
  }, []);

  const handleFitToScreen = useCallback(() => {
    if (entities.length === 0) {
      setPan({ x: 40, y: 40 });
      setZoom(1);
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    entities.forEach(e => {
      minX = Math.min(minX, e.x - e.width / 2);
      minY = Math.min(minY, e.y - e.height / 2);
      maxX = Math.max(maxX, e.x + e.width / 2);
      maxY = Math.max(maxY, e.y + e.height / 2);
    });
    attributes.forEach(a => {
      const ent = entityMap.get(a.entityId);
      if (!ent) return;
      minX = Math.min(minX, ent.x + a.offsetX - a.rx);
      minY = Math.min(minY, ent.y + a.offsetY - a.ry);
      maxX = Math.max(maxX, ent.x + a.offsetX + a.rx);
      maxY = Math.max(maxY, ent.y + a.offsetY + a.ry);
    });
    relations.forEach(r => {
      minX = Math.min(minX, r.x - r.width / 2);
      minY = Math.min(minY, r.y - r.height / 2);
      maxX = Math.max(maxX, r.x + r.width / 2);
      maxY = Math.max(maxY, r.y + r.height / 2);
    });
    databaseGroups.forEach(g => {
      minX = Math.min(minX, g.x);
      minY = Math.min(minY, g.y);
      maxX = Math.max(maxX, g.x + g.width);
      maxY = Math.max(maxY, g.y + g.height);
    });

    const pad = 64;
    const contentW = Math.max(maxX - minX + pad * 2, 240);
    const contentH = Math.max(maxY - minY + pad * 2, 240);
    const availW = Math.max(canvasSize.width - 24, 300);
    const availH = Math.max(canvasSize.height - 24, 240);

    const fitZoom = Math.min(Math.max(Math.min(availW / contentW, availH / contentH), 0.2), 1.1);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    setZoom(fitZoom);
    setPan({
      x: availW / 2 - cx * fitZoom,
      y: availH / 2 - cy * fitZoom,
    });
  }, [entities, attributes, relations, databaseGroups, entityMap, canvasSize.width, canvasSize.height]);

  useEffect(() => {
    if (!hasAutoFittedRef.current && entities.length > 0 && canvasSize.width > 300) {
      hasAutoFittedRef.current = true;
      handleFitToScreen();
    }
  }, [entities.length, canvasSize.width, handleFitToScreen]);

  // Keyboard shortcuts for zoom & fit in E-R Model view (+, -, 0, Shift+1)
  useEffect(() => {
    const onErKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
        e.preventDefault();
        setZoom(z => Math.min(z * 1.15, 2.2));
      } else if (e.key === '-' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        setZoom(z => Math.max(z * 0.85, 0.18));
      } else if (e.key === '0' || e.code === 'Numpad0') {
        e.preventDefault();
        setZoom(1);
      } else if ((e.shiftKey && e.code === 'Digit1') || e.key === '!') {
        e.preventDefault();
        handleFitToScreen();
      }
    };
    window.addEventListener('keydown', onErKeyDown);
    return () => window.removeEventListener('keydown', onErKeyDown);
  }, [handleFitToScreen]);

  // Mouse dragging for entities, diamonds, ovals, and background panning
  useEffect(() => {
    if (!isPanning && !dragTarget) return;

    const handleMove = (e: MouseEvent) => {
      if (isPanning) {
        setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
        return;
      }
      if (!dragTarget) return;
      const dx = (e.clientX - dragTarget.startClientX) / zoom;
      const dy = (e.clientY - dragTarget.startClientY) / zoom;

      if (dragTarget.kind === 'entity') {
        setEntityOverrides(prev => ({
          ...prev,
          [dragTarget.id]: {
            x: Math.round(dragTarget.originX + dx),
            y: Math.round(dragTarget.originY + dy),
          },
        }));
      } else if (dragTarget.kind === 'relation') {
        setRelOverrides(prev => ({
          ...prev,
          [dragTarget.id]: {
            x: Math.round(dragTarget.originX + dx),
            y: Math.round(dragTarget.originY + dy),
          },
        }));
      } else {
        setAttrOverrides(prev => ({
          ...prev,
          [dragTarget.id]: {
            offsetX: Math.round(dragTarget.originOx + dx),
            offsetY: Math.round(dragTarget.originOy + dy),
          },
        }));
      }
    };

    const handleUp = () => {
      setIsPanning(false);
      setDragTarget(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isPanning, panStart, dragTarget, zoom]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    const target = e.target as HTMLElement | SVGElement | null;
    if (
      target &&
      (target.closest('[data-er-node="true"]') || target.closest('[data-er-hud="true"]'))
    ) {
      return;
    }
    setSelectedItem(null);
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    if (e.altKey) {
      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      setPan(prev => ({ x: prev.x - delta, y: prev.y }));
      return;
    }
    if (e.shiftKey) {
      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      setPan(prev => ({ x: prev.x, y: prev.y - delta }));
      return;
    }
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.min(Math.max(zoom * factor, 0.18), 2.2);
    setPan({
      x: mx - (mx - pan.x) * (nextZoom / zoom),
      y: my - (my - pan.y) * (nextZoom / zoom),
    });
    setZoom(nextZoom);
  };

  // Scrollbar geometry
  const safeZoom = Math.max(zoom, 0.05);
  const vpWorldX = -pan.x / safeZoom;
  const vpWorldY = -pan.y / safeZoom;
  const vpWorldW = Math.max(canvasSize.width - 14, 240) / safeZoom;
  const vpWorldH = Math.max(canvasSize.height - 14, 200) / safeZoom;

  const dynamicScrollBounds = useMemo(() => {
    let minX = -200;
    let minY = -150;
    let maxX = 1800;
    let maxY = 1200;
    const pad = 380;

    entities.forEach(e => {
      minX = Math.min(minX, e.x - e.width / 2 - pad);
      minY = Math.min(minY, e.y - e.height / 2 - pad);
      maxX = Math.max(maxX, e.x + e.width / 2 + pad);
      maxY = Math.max(maxY, e.y + e.height / 2 + pad);
    });
    databaseGroups.forEach(g => {
      minX = Math.min(minX, g.x - pad);
      minY = Math.min(minY, g.y - pad);
      maxX = Math.max(maxX, g.x + g.width + pad);
      maxY = Math.max(maxY, g.y + g.height + pad);
    });

    const vpMargin = 180;
    minX = Math.min(minX, vpWorldX - vpMargin);
    minY = Math.min(minY, vpWorldY - vpMargin);
    maxX = Math.max(maxX, vpWorldX + vpWorldW + vpMargin);
    maxY = Math.max(maxY, vpWorldY + vpWorldH + vpMargin);
    return { minX, maxX, minY, maxY };
  }, [entities, databaseGroups, vpWorldX, vpWorldY, vpWorldW, vpWorldH]);

  const scrollBounds =
    draggingScrollAxis && lockedScrollBoundsRef.current
      ? lockedScrollBoundsRef.current
      : dynamicScrollBounds;

  const worldW = Math.max(scrollBounds.maxX - scrollBounds.minX, vpWorldW + 1);
  const scrollableW = Math.max(worldW - vpWorldW, 1);
  const thumbW = Math.max(
    MIN_THUMB,
    Math.min(hTrackLen - 4, Math.min(Math.max(vpWorldW / worldW, 0.08), 0.92) * hTrackLen)
  );
  const maxThumbLeft = Math.max(hTrackLen - thumbW, 1);
  const thumbLeft = Math.min(Math.max((vpWorldX - scrollBounds.minX) / scrollableW, 0), 1) * maxThumbLeft;

  const worldH = Math.max(scrollBounds.maxY - scrollBounds.minY, vpWorldH + 1);
  const scrollableH = Math.max(worldH - vpWorldH, 1);
  const thumbH = Math.max(
    MIN_THUMB,
    Math.min(vTrackLen - 4, Math.min(Math.max(vpWorldH / worldH, 0.08), 0.92) * vTrackLen)
  );
  const maxThumbTop = Math.max(vTrackLen - thumbH, 1);
  const thumbTop = Math.min(Math.max((vpWorldY - scrollBounds.minY) / scrollableH, 0), 1) * maxThumbTop;

  const startScrollDrag = (axis: 'x' | 'y', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const frozen = { ...dynamicScrollBounds };
    lockedScrollBoundsRef.current = frozen;
    setDraggingScrollAxis(axis);

    const startClient = axis === 'x' ? e.clientX : e.clientY;
    const startOffset = axis === 'x' ? thumbLeft : thumbTop;
    const maxOffset = axis === 'x' ? maxThumbLeft : maxThumbTop;
    const frozenScrollable =
      axis === 'x'
        ? Math.max(frozen.maxX - frozen.minX - vpWorldW, 1)
        : Math.max(frozen.maxY - frozen.minY - vpWorldH, 1);
    const frozenMin = axis === 'x' ? frozen.minX : frozen.minY;

    const onMove = (ev: MouseEvent) => {
      const cur = axis === 'x' ? ev.clientX : ev.clientY;
      const nextOffset = Math.min(Math.max(startOffset + (cur - startClient), 0), maxOffset);
      const nextWorld = frozenMin + (nextOffset / maxOffset) * frozenScrollable;
      const nextPan = -nextWorld * safeZoom;
      setPan(prev => (axis === 'x' ? { x: nextPan, y: prev.y } : { x: prev.x, y: nextPan }));
    };

    const onUp = () => {
      lockedScrollBoundsRef.current = null;
      setDraggingScrollAxis(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleTrackJump = (axis: 'x' | 'y', e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    if (axis === 'x') {
      const target = Math.min(Math.max(e.clientX - rect.left - thumbW / 2, 0), maxThumbLeft);
      const worldX = scrollBounds.minX + (target / maxThumbLeft) * scrollableW;
      setPan(prev => ({ x: -worldX * safeZoom, y: prev.y }));
    } else {
      const target = Math.min(Math.max(e.clientY - rect.top - thumbH / 2, 0), maxThumbTop);
      const worldY = scrollBounds.minY + (target / maxThumbTop) * scrollableH;
      setPan(prev => ({ x: prev.x, y: -worldY * safeZoom }));
    }
  };

  const handleResetManualLayout = () => {
    setEntityOverrides({});
    setRelOverrides({});
    setAttrOverrides({});
    hasAutoFittedRef.current = false;
  };

  const hasOverrides =
    Object.keys(entityOverrides).length > 0 ||
    Object.keys(relOverrides).length > 0 ||
    Object.keys(attrOverrides).length > 0;

  // Export SVG / PNG
  const handleDownloadSvg = () => {
    const svg = buildStandaloneErSvg(entities, attributes, relations, databaseGroups, {
      notation,
      isDark,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'modelo').toLowerCase().replace(/\s+/g, '_')}_entidad_relacion.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const svg = buildStandaloneErSvg(entities, attributes, relations, databaseGroups, {
      notation,
      isDark,
    });
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(pngBlob => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${(title || 'modelo').toLowerCase().replace(/\s+/g, '_')}_entidad_relacion.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(pngUrl);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  // Highlighting helper
  const isEntityHighlighted = (ent: ErEntityNode): boolean => {
    if (!selectedItem) return true;
    if (selectedItem.kind === 'entity') {
      if (selectedItem.id === ent.id) return true;
      return relations.some(
        r =>
          (r.fromEntityId === selectedItem.id && r.toEntityId === ent.id) ||
          (r.toEntityId === selectedItem.id && r.fromEntityId === ent.id)
      );
    }
    if (selectedItem.kind === 'relation') {
      const r = relationMap.get(selectedItem.id);
      return Boolean(r && (r.fromEntityId === ent.id || r.toEntityId === ent.id));
    }
    if (selectedItem.kind === 'attr') {
      const a = attrMap.get(selectedItem.id);
      return Boolean(a && a.entityId === ent.id);
    }
    return true;
  };

  const isRelationHighlighted = (rel: ErRelationshipNode): boolean => {
    if (!selectedItem) return true;
    if (selectedItem.kind === 'relation') return selectedItem.id === rel.id;
    if (selectedItem.kind === 'entity') {
      return rel.fromEntityId === selectedItem.id || rel.toEntityId === selectedItem.id;
    }
    return false;
  };

  const isAttrHighlighted = (attr: ErAttributeNode): boolean => {
    if (!selectedItem) return true;
    if (selectedItem.kind === 'attr') return selectedItem.id === attr.id;
    if (selectedItem.kind === 'entity') return selectedItem.id === attr.entityId;
    return false;
  };

  const entityCount = entities.filter(e => !e.isView).length;
  const relCount = relations.filter(r => !r.isViewDependency).length;
  const attrCount = attributes.length;

  const lineStroke = isDark ? '#94a3b8' : '#334155';
  const attrStroke = isDark ? '#64748b' : '#475569';
  const surfaceFill = isDark ? '#0f172a' : '#ffffff';
  const textPrimary = isDark ? '#f1f5f9' : '#0f172a';
  const textSecondary = isDark ? '#cbd5e1' : '#334155';
  const cardBgLabel = isDark ? '#020617' : '#f1f5f9';

  const selectedRelObj = selectedItem?.kind === 'relation' ? relationMap.get(selectedItem.id) : undefined;
  const selectedAttrObj = selectedItem?.kind === 'attr' ? attrMap.get(selectedItem.id) : undefined;
  const selectedEntObj = selectedItem?.kind === 'entity' ? entityMap.get(selectedItem.id) : undefined;

  return (
    <div className="absolute inset-0 top-14 bg-slate-100 dark:bg-slate-950 flex flex-col z-20 overflow-hidden font-sans select-none">
      {/* Control Strip */}
      <div className="px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        {/* Left: Database Filter & Clean Metadata */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <select
              value={filterDatabaseId}
              onChange={e => {
                setFilterDatabaseId(e.target.value);
                handleResetManualLayout();
              }}
              aria-label="Filtrar por base de datos"
              className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
            >
              <option value="all">Todas las bases de datos ({databases.length})</option>
              {databases.map(db => (
                <option key={db.id} value={db.id}>
                  {db.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            <span>{entityCount} {entityCount === 1 ? 'entidad' : 'entidades'}</span>
            <span aria-hidden="true">·</span>
            <span>{relCount} {relCount === 1 ? 'relación' : 'relaciones'}</span>
            {showAttributes && (
              <>
                <span aria-hidden="true">·</span>
                <span>{attrCount} atributos</span>
              </>
            )}
          </div>
        </div>

        {/* Center: Layout, Cardinality Notation & Visibility Toggles */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Layout switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setLayoutMode('auto');
                handleResetManualLayout();
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                layoutMode === 'auto'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Auto E-R
            </button>
            <button
              type="button"
              onClick={() => {
                setLayoutMode('erd');
                handleResetManualLayout();
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                layoutMode === 'erd'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Posición tablas
            </button>
          </div>

          {/* Cardinality notation */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setNotation('chen')}
              title="Notación Chen clásica (1, N, M)"
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                notation === 'chen'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              1 : N
            </button>
            <button
              type="button"
              onClick={() => setNotation('minmax')}
              title="Notación de cardinalidad mínima y máxima (min, max)"
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                notation === 'minmax'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              (min, max)
            </button>
          </div>

          {/* Visibility toggles */}
          <div className="hidden lg:flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-2">
            <button
              type="button"
              onClick={() => {
                setShowAttributes(v => !v);
                hasAutoFittedRef.current = false;
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                showAttributes
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                  : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Atributos
            </button>
            {showAttributes && (
              <button
                type="button"
                onClick={() => setShowFkAttributes(v => !v)}
                title="Mostrar u ocultar atributos de clave foránea como óvalos"
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  showFkAttributes
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                    : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Óvalos FK
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDatabases(v => !v)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                showDatabases
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                  : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Bases de datos
            </button>
            <button
              type="button"
              onClick={() => setShowViews(v => !v)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                showViews
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                  : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Vistas
            </button>
          </div>
        </div>

        {/* Right: Export & Return */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hasOverrides && (
            <button
              type="button"
              onClick={handleResetManualLayout}
              title="Restablecer posiciones movidas manualmente"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reorganizar</span>
            </button>
          )}

          <button
            type="button"
            disabled={entities.length === 0}
            onClick={handleDownloadSvg}
            title="Descargar modelo Entidad-Relación en formato vectorial SVG"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>SVG</span>
          </button>

          <button
            type="button"
            disabled={entities.length === 0}
            onClick={handleDownloadPng}
            title="Descargar modelo Entidad-Relación como imagen PNG"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-40 rounded-lg shadow-xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={onBackToDiagram}
            data-tooltip="Volver al Diagrama ERD"
            data-shortcut="Alt+1"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden md:inline">Tablas</span>
          </button>
        </div>
      </div>

      {/* Interactive Chen Entity-Relationship Canvas */}
      <div
        ref={canvasRef}
        onMouseDown={handleCanvasMouseDown}
        onWheel={handleWheel}
        className={`flex-1 relative overflow-hidden canvas-dots ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {entities.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-8 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Shapes className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Sin entidades para generar el Modelo Entidad-Relación
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Crea tablas y relaciones en tu base de datos para visualizar automáticamente las entidades en rectángulos, los atributos en óvalos y las relaciones en rombos con sus cardinalidades.
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToDiagram}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Volver al lienzo de tablas</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* World Space SVG Canvas */}
            <div
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
              className="absolute left-0 top-0 w-0 h-0"
            >
              <svg className="overflow-visible absolute left-0 top-0" style={{ width: 1, height: 1 }}>
                {/* Layer 1: Database Groups */}
                {databaseGroups.map(g => {
                  const pal = ER_COLOR_PALETTES[g.color] || ER_COLOR_PALETTES.indigo;
                  return (
                    <g key={g.id} pointerEvents="none">
                      <rect
                        x={g.x}
                        y={g.y}
                        width={g.width}
                        height={g.height}
                        rx={12}
                        fill={isDark ? pal.groupBgDark : pal.groupBgLight}
                        stroke={pal.stroke}
                        strokeWidth={1.4}
                        strokeDasharray="7 5"
                      />
                      <text
                        x={g.x + 16}
                        y={g.y + 24}
                        fontSize={12}
                        fontWeight={700}
                        fill={pal.stroke}
                        className="font-mono"
                      >
                        Base de datos: {g.name}
                      </text>
                    </g>
                  );
                })}

                {/* Layer 2: Attribute Connecting Lines */}
                {attributes.map(a => {
                  const ent = entityMap.get(a.entityId);
                  if (!ent) return null;
                  const ax = ent.x + a.offsetX;
                  const ay = ent.y + a.offsetY;
                  const start = clipLineToRectEdge(ent.x, ent.y, ent.width, ent.height, ax, ay);
                  const highlighted = isAttrHighlighted(a);
                  return (
                    <line
                      key={`line_${a.id}`}
                      x1={start.x}
                      y1={start.y}
                      x2={ax}
                      y2={ay}
                      stroke={highlighted ? attrStroke : isDark ? '#334155' : '#cbd5e1'}
                      strokeWidth={a.isPK ? 1.5 : 1.2}
                      strokeDasharray={a.kind === 'derived' ? '4 3' : undefined}
                      opacity={highlighted ? 1 : 0.25}
                      pointerEvents="none"
                    />
                  );
                })}

                {/* Layer 3: Relationship Legs & Cardinality Labels */}
                {relations.map(r => {
                  const fromEnt = entityMap.get(r.fromEntityId);
                  const toEnt = entityMap.get(r.toEntityId);
                  if (!fromEnt || !toEnt) return null;

                  const highlighted = isRelationHighlighted(r);
                  const isSel = selectedItem?.kind === 'relation' && selectedItem.id === r.id;
                  const stroke = isSel
                    ? '#0284c7'
                    : r.isViewDependency
                    ? isDark
                      ? '#a78bfa'
                      : '#7c3aed'
                    : lineStroke;

                  const fromCard = notation === 'chen' ? r.fromChenLabel : r.fromMinMaxLabel;
                  const toCard = notation === 'chen' ? r.toChenLabel : r.toMinMaxLabel;

                  const renderEndpoint = (
                    geom: ErEndpointGeometry,
                    keyPrefix: string
                  ) => (
                    <g key={keyPrefix} pointerEvents="none">
                      {geom.lines.map((seg, idx) => (
                        <line
                          key={`${keyPrefix}_l_${idx}`}
                          x1={seg.x1}
                          y1={seg.y1}
                          x2={seg.x2}
                          y2={seg.y2}
                          stroke={stroke}
                          strokeWidth={isSel ? 2.25 : 1.75}
                          strokeLinecap="round"
                        />
                      ))}
                      {geom.circle && (
                        <circle
                          cx={geom.circle.cx}
                          cy={geom.circle.cy}
                          r={geom.circle.r}
                          fill={cardBgLabel}
                          stroke={stroke}
                          strokeWidth={isSel ? 2.1 : 1.75}
                        />
                      )}
                    </g>
                  );

                  const renderLeg = (
                    ent: ErEntityNode,
                    total: boolean,
                    cardLabel: string,
                    endpoint: ErEndpointSymbol,
                    offsetSign: number,
                    legKey: string
                  ) => {
                    const pEnt = clipLineToRectEdge(ent.x, ent.y, ent.width, ent.height, r.x, r.y);
                    const pDia = clipLineToDiamondEdge(r.x, r.y, r.width, r.height, ent.x, ent.y);
                    const dx = pDia.x - pEnt.x;
                    const dy = pDia.y - pEnt.y;
                    const len = Math.max(Math.hypot(dx, dy), 1);
                    const ux = dx / len;
                    const uy = dy / len;

                    const epGeom = computeEndpointGeometry(ent, pEnt, pDia, endpoint);
                    const trim = Math.min(epGeom.trimDistance, Math.max(0, len - 4));
                    const pStart = { x: pEnt.x + ux * trim, y: pEnt.y + uy * trim };

                    const mx = (pStart.x + pDia.x) / 2;
                    const my = (pStart.y + pDia.y) / 2;
                    const lx = mx + (-uy) * 16 * offsetSign;
                    const ly = my + ux * 16 * offsetSign;

                    return (
                      <>
                        {total && !r.isViewDependency ? (
                          (() => {
                            const [s1, s2] = getDoubleLineSegments(pStart.x, pStart.y, pDia.x, pDia.y);
                            return (
                              <>
                                <line
                                  x1={s1.x1}
                                  y1={s1.y1}
                                  x2={s1.x2}
                                  y2={s1.y2}
                                  stroke={stroke}
                                  strokeWidth={isSel ? 2 : 1.55}
                                />
                                <line
                                  x1={s2.x1}
                                  y1={s2.y1}
                                  x2={s2.x2}
                                  y2={s2.y2}
                                  stroke={stroke}
                                  strokeWidth={isSel ? 2 : 1.55}
                                />
                              </>
                            );
                          })()
                        ) : (
                          <line
                            x1={pStart.x}
                            y1={pStart.y}
                            x2={pDia.x}
                            y2={pDia.y}
                            stroke={stroke}
                            strokeWidth={isSel ? 2.2 : 1.65}
                            strokeDasharray={r.isViewDependency ? '6 4' : undefined}
                          />
                        )}

                        {renderEndpoint(epGeom, `${r.id}_${legKey}_ep`)}

                        {cardLabel && (
                          <g pointerEvents="none">
                            <rect
                              x={lx - 20}
                              y={ly - 10}
                              width={40}
                              height={18}
                              rx={4}
                              fill={cardBgLabel}
                              fillOpacity={0.92}
                            />
                            <text
                              x={lx}
                              y={ly + 3}
                              textAnchor="middle"
                              fontSize={11.5}
                              fontWeight={700}
                              fill={isSel ? (isDark ? '#38bdf8' : '#0369a1') : textPrimary}
                              className="font-mono"
                            >
                              {cardLabel}
                            </text>
                          </g>
                        )}
                      </>
                    );
                  };

                  return (
                    <g
                      key={`legs_${r.id}`}
                      style={{ opacity: highlighted ? 1 : 0.25 }}
                      className="transition-opacity duration-150"
                    >
                      {r.isSelfLoop ? (
                        (() => {
                          const pTop = {
                            x: fromEnt.x + fromEnt.width / 4,
                            y: fromEnt.y - fromEnt.height / 2,
                          };
                          const pRight = {
                            x: fromEnt.x + fromEnt.width / 2,
                            y: fromEnt.y,
                          };
                          const epTop = computeEndpointGeometry(
                            fromEnt,
                            pTop,
                            { x: pTop.x, y: pTop.y - 40 },
                            r.fromEndpoint
                          );
                          const epRight = computeEndpointGeometry(
                            fromEnt,
                            pRight,
                            { x: pRight.x + 40, y: pRight.y },
                            r.toEndpoint
                          );
                          return (
                            <>
                              <path
                                d={`M ${pTop.x} ${pTop.y} Q ${pTop.x} ${r.y} ${r.x - r.width / 2} ${r.y}`}
                                fill="none"
                                stroke={stroke}
                                strokeWidth={isSel ? 2.2 : 1.65}
                              />
                              <path
                                d={`M ${pRight.x} ${pRight.y} Q ${r.x} ${pRight.y} ${r.x} ${r.y + r.height / 2}`}
                                fill="none"
                                stroke={stroke}
                                strokeWidth={isSel ? 2.2 : 1.65}
                              />
                              {renderEndpoint(epTop, `${r.id}_loop_top`)}
                              {renderEndpoint(epRight, `${r.id}_loop_right`)}
                              {fromCard && (
                                <text
                                  x={pTop.x + 14}
                                  y={r.y - 8}
                                  fontSize={11}
                                  fontWeight={700}
                                  fill={textPrimary}
                                  className="font-mono"
                                >
                                  {fromCard}
                                </text>
                              )}
                              {toCard && (
                                <text
                                  x={r.x + 12}
                                  y={pRight.y - 6}
                                  fontSize={11}
                                  fontWeight={700}
                                  fill={textPrimary}
                                  className="font-mono"
                                >
                                  {toCard}
                                </text>
                              )}
                            </>
                          );
                        })()
                      ) : (
                        <>
                          {renderLeg(fromEnt, r.fromTotalParticipation, fromCard, r.fromEndpoint, 1, 'from')}
                          {renderLeg(toEnt, r.toTotalParticipation, toCard, r.toEndpoint, -1, 'to')}
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Layer 4: Relationship Diamonds (Draggable) */}
                {relations.map(r => {
                  const hw = r.width / 2;
                  const hh = r.height / 2;
                  const outerPts = `${r.x},${r.y - hh} ${r.x + hw},${r.y} ${r.x},${r.y + hh} ${r.x - hw},${r.y}`;
                  const innerPts = `${r.x},${r.y - (hh - 5.5)} ${r.x + (hw - 8)},${r.y} ${r.x},${r.y + (hh - 5.5)} ${r.x - (hw - 8)},${r.y}`;
                  const highlighted = isRelationHighlighted(r);
                  const isSel = selectedItem?.kind === 'relation' && selectedItem.id === r.id;

                  const fill = r.isViewDependency
                    ? isDark
                      ? '#2e1065'
                      : '#f5f3ff'
                    : isDark
                    ? '#172554'
                    : '#eff6ff';
                  const stroke = isSel
                    ? '#0284c7'
                    : r.isViewDependency
                    ? '#8b5cf6'
                    : isDark
                    ? '#38bdf8'
                    : '#0284c7';
                  const label = r.label.length > 18 ? r.label.slice(0, 17) + '…' : r.label;

                  return (
                    <g
                      key={r.id}
                      data-er-node="true"
                      onMouseDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        setSelectedItem({ kind: 'relation', id: r.id });
                        setDragTarget({
                          kind: 'relation',
                          id: r.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          originX: r.x,
                          originY: r.y,
                        });
                      }}
                      style={{ opacity: highlighted ? 1 : 0.3 }}
                      className="cursor-move transition-opacity duration-150"
                    >
                      <polygon
                        points={outerPts}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSel ? 2.6 : 1.8}
                        strokeDasharray={r.isViewDependency ? '6 4' : undefined}
                      />
                      {r.isIdentifying && (
                        <polygon
                          points={innerPts}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={1.3}
                        />
                      )}
                      <text
                        x={r.x}
                        y={r.y + 4}
                        textAnchor="middle"
                        fontSize={11.5}
                        fontWeight={700}
                        fill={textPrimary}
                        pointerEvents="none"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

                {/* Layer 5: Attribute Ovals (Draggable) */}
                {attributes.map(a => {
                  const ent = entityMap.get(a.entityId);
                  if (!ent) return null;
                  const cx = ent.x + a.offsetX;
                  const cy = ent.y + a.offsetY;
                  const highlighted = isAttrHighlighted(a);
                  const isSel = selectedItem?.kind === 'attr' && selectedItem.id === a.id;

                  const isPk = a.kind === 'pk';
                  const isFk = a.kind === 'fk';
                  const isUq = a.kind === 'unique';
                  const isDerived = a.kind === 'derived';
                  const isOptional = a.kind === 'optional';

                  const stroke = isSel
                    ? '#0284c7'
                    : isPk
                    ? '#d97706'
                    : isFk
                    ? '#0284c7'
                    : isUq
                    ? '#059669'
                    : isDerived
                    ? '#7c3aed'
                    : attrStroke;
                  const fill = isPk
                    ? isDark
                      ? '#451a03'
                      : '#fffbeb'
                    : isFk
                    ? isDark
                      ? '#082f49'
                      : '#f0f9ff'
                    : surfaceFill;

                  const label = a.name.length > 17 ? a.name.slice(0, 16) + '…' : a.name;

                  return (
                    <g
                      key={a.id}
                      data-er-node="true"
                      onMouseDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        setSelectedItem({ kind: 'attr', id: a.id });
                        setDragTarget({
                          kind: 'attr',
                          id: a.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          originOx: a.offsetX,
                          originOy: a.offsetY,
                        });
                      }}
                      style={{ opacity: highlighted ? 1 : 0.28 }}
                      className="cursor-move transition-opacity duration-150"
                    >
                      <ellipse
                        cx={cx}
                        cy={cy}
                        rx={a.rx}
                        ry={a.ry}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSel ? 2.4 : isPk ? 1.85 : 1.35}
                        strokeDasharray={
                          isDerived ? '5 3' : isOptional ? '2.5 2.5' : undefined
                        }
                      />
                      {isUq && !isPk && (
                        <ellipse
                          cx={cx}
                          cy={cy}
                          rx={Math.max(a.rx - 4, 12)}
                          ry={Math.max(a.ry - 3.5, 8)}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={1}
                        />
                      )}
                      <text
                        x={cx}
                        y={cy + 3.5}
                        textAnchor="middle"
                        fontSize={10.5}
                        fontWeight={isPk ? 700 : 500}
                        textDecoration={isPk ? 'underline' : undefined}
                        fill={isPk ? textPrimary : textSecondary}
                        className="font-mono"
                        pointerEvents="none"
                      >
                        {label}
                      </text>
                      {/* Dashed underline for Foreign Key attribute */}
                      {isFk && !isPk && (
                        <line
                          x1={cx - Math.min(label.length * 3.1, a.rx - 10)}
                          y1={cy + 7}
                          x2={cx + Math.min(label.length * 3.1, a.rx - 10)}
                          y2={cy + 7}
                          stroke="#0284c7"
                          strokeWidth={1.2}
                          strokeDasharray="3 2"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}

                {/* Layer 6: Entity Rectangles (Draggable) */}
                {entities.map(ent => {
                  const pal = ER_COLOR_PALETTES[ent.color] || ER_COLOR_PALETTES.indigo;
                  const x = ent.x - ent.width / 2;
                  const y = ent.y - ent.height / 2;
                  const highlighted = isEntityHighlighted(ent);
                  const isSel = selectedItem?.kind === 'entity' && selectedItem.id === ent.id;
                  const fill = isDark ? pal.entityBgDark : pal.entityBgLight;
                  const txt = isDark ? pal.entityTextDark : pal.entityTextLight;
                  const stroke = isSel ? '#0284c7' : pal.stroke;

                  return (
                    <g
                      key={ent.id}
                      data-er-node="true"
                      onMouseDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        setSelectedItem({ kind: 'entity', id: ent.id });
                        setDragTarget({
                          kind: 'entity',
                          id: ent.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          originX: ent.x,
                          originY: ent.y,
                        });
                      }}
                      style={{ opacity: highlighted ? 1 : 0.35 }}
                      className="cursor-move transition-opacity duration-150"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={ent.width}
                        height={ent.height}
                        rx={3}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSel ? 2.8 : 2}
                        strokeDasharray={ent.isView ? '6 4' : undefined}
                      />
                      {/* Double Rectangle for Weak Entities */}
                      {ent.isWeak && (
                        <rect
                          x={x + 5}
                          y={y + 5}
                          width={ent.width - 10}
                          height={ent.height - 10}
                          rx={2}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={1.3}
                          pointerEvents="none"
                        />
                      )}
                      {ent.isView ? (
                        <>
                          <text
                            x={ent.x}
                            y={ent.y - 6}
                            textAnchor="middle"
                            fontSize={9.5}
                            fill={txt}
                            opacity={0.8}
                            className="font-mono"
                            pointerEvents="none"
                          >
                            «Vista»
                          </text>
                          <text
                            x={ent.x}
                            y={ent.y + 11}
                            textAnchor="middle"
                            fontSize={13}
                            fontWeight={700}
                            fill={txt}
                            pointerEvents="none"
                          >
                            {ent.name}
                          </text>
                        </>
                      ) : (
                        <text
                          x={ent.x}
                          y={ent.y + 5}
                          textAnchor="middle"
                          fontSize={13.5}
                          fontWeight={700}
                          fill={txt}
                          pointerEvents="none"
                        >
                          {ent.name}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected Element Inspector Strip (Top-Left) */}
            {(selectedRelObj || selectedAttrObj || selectedEntObj) && (
              <div
                data-er-hud="true"
                className="absolute top-3 left-3 z-20 max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg px-3.5 py-2.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {selectedRelObj
                      ? selectedRelObj.isViewDependency
                        ? `Dependencia de vista: ${selectedRelObj.label}`
                        : selectedRelObj.isIdentifying
                        ? `Relación identificadora: ${selectedRelObj.label}`
                        : `Relación: ${selectedRelObj.label}`
                      : selectedAttrObj
                      ? `Atributo: ${selectedAttrObj.name}`
                      : selectedEntObj
                      ? selectedEntObj.isView
                        ? `Vista: ${selectedEntObj.name}`
                        : selectedEntObj.isWeak
                        ? `Entidad débil: ${selectedEntObj.name}`
                        : `Entidad fuerte: ${selectedEntObj.name}`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>

                {selectedRelObj && (
                  <>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {entityMap.get(selectedRelObj.fromEntityId)?.name}
                      {selectedRelObj.fromColumnName ? `.${selectedRelObj.fromColumnName}` : ''}{' '}
                      ({selectedRelObj.fromChenLabel || '1'}) — ({selectedRelObj.toChenLabel || '1'}){' '}
                      {entityMap.get(selectedRelObj.toEntityId)?.name}
                      {selectedRelObj.toColumnName ? `.${selectedRelObj.toColumnName}` : ''}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Cardinalidad {selectedRelObj.cardinality} · Participación{' '}
                      {selectedRelObj.fromTotalParticipation || selectedRelObj.toTotalParticipation
                        ? 'total (doble línea)'
                        : 'parcial (línea simple)'}
                      {selectedRelObj.onDelete ? ` · ON DELETE ${selectedRelObj.onDelete}` : ''}
                    </div>
                  </>
                )}

                {selectedAttrObj && (
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {selectedAttrObj.typeText}
                    {selectedAttrObj.isPK ? ' · Clave primaria (PK)' : ''}
                    {selectedAttrObj.isFK ? ' · Clave foránea (FK)' : ''}
                    {selectedAttrObj.isUnique && !selectedAttrObj.isPK ? ' · Único' : ''}
                    {selectedAttrObj.isNullable ? ' · Opcional (NULL)' : ' · Obligatorio (NOT NULL)'}
                  </div>
                )}

                {selectedEntObj && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedEntObj.columnCount} {selectedEntObj.columnCount === 1 ? 'atributo' : 'atributos'}
                    {selectedEntObj.databaseName ? ` · Base de datos: ${selectedEntObj.databaseName}` : ''}
                  </div>
                )}
              </div>
            )}

            {/* Collapsible Chen E-R Notation Legend (Bottom-Left) */}
            <div
              data-er-hud="true"
              className="absolute left-4 bottom-6 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg text-xs overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setShowLegend(v => !v)}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Simbología E-R (Chen)</span>
                </span>
                {showLegend ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {showLegend && (
                <div className="px-3 pb-2.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2.5">
                    <svg width="34" height="16" className="shrink-0">
                      <rect x="3" y="2" width="28" height="12" rx="1.5" fill="none" stroke="#4f46e5" strokeWidth="1.6" />
                    </svg>
                    <span>Entidad fuerte</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <svg width="34" height="16" className="shrink-0">
                      <rect x="2" y="1.5" width="30" height="13" rx="1.5" fill="none" stroke="#4f46e5" strokeWidth="1.5" />
                      <rect x="5" y="4" width="24" height="8" rx="1" fill="none" stroke="#4f46e5" strokeWidth="1" />
                    </svg>
                    <span>Entidad débil</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <svg width="34" height="16" className="shrink-0">
                      <polygon points="17,1.5 32,8 17,14.5 2,8" fill="none" stroke="#0284c7" strokeWidth="1.5" />
                    </svg>
                    <span>Relación (doble = identificadora)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <svg width="34" height="16" className="shrink-0">
                      <ellipse cx="17" cy="8" rx="14" ry="6" fill="none" stroke="#d97706" strokeWidth="1.5" />
                      <line x1="11" y1="10" x2="23" y2="10" stroke="#d97706" strokeWidth="1.2" />
                    </svg>
                    <span>Atributo clave primaria (PK)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <svg width="34" height="16" className="shrink-0">
                      <ellipse cx="17" cy="8" rx="14" ry="6" fill="none" stroke="currentColor" strokeWidth="1.3" />
                    </svg>
                    <span>Atributo (punteado = opcional/derivado)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <svg width="34" height="12" className="shrink-0">
                      <line x1="2" y1="4" x2="32" y2="4" stroke="currentColor" strokeWidth="1.3" />
                      <line x1="2" y1="8" x2="32" y2="8" stroke="currentColor" strokeWidth="1.3" />
                    </svg>
                    <span>Participación total (obligatoria)</span>
                  </div>
                  <div className="pt-1.5 mt-1.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-x-3 gap-y-1.5">
                    <div className="flex items-center gap-2">
                      <svg width="28" height="14" className="shrink-0">
                        <line x1="2" y1="7" x2="26" y2="7" stroke="currentColor" strokeWidth="1.4" />
                        <line x1="6" y1="2" x2="6" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <line x1="11" y1="2" x2="11" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                      <span>Uno (1)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg width="28" height="14" className="shrink-0">
                        <line x1="2" y1="7" x2="26" y2="7" stroke="currentColor" strokeWidth="1.4" />
                        <line x1="6" y1="2" x2="6" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <circle cx="14" cy="7" r="3.4" fill={surfaceFill} stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                      <span>Cero o uno</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg width="28" height="14" className="shrink-0">
                        <line x1="2" y1="2" x2="11" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <line x1="2" y1="7" x2="26" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <line x1="2" y1="12" x2="11" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <line x1="14" y1="2" x2="14" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                      <span>Uno o muchos</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg width="28" height="14" className="shrink-0">
                        <line x1="2" y1="2" x2="10" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <line x1="2" y1="7" x2="26" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <line x1="2" y1="12" x2="10" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        <circle cx="15.5" cy="7" r="3.4" fill={surfaceFill} stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                      <span>Cero o muchos</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Zoom Controls (Bottom-Right) */}
            <div
              data-er-hud="true"
              className="absolute right-6 bottom-6 z-20 flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-lg text-slate-700 dark:text-slate-300"
            >
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(z * 0.85, 0.18))}
                data-tooltip="Alejar modelo E-R"
                data-shortcut="-"
                aria-label="Alejar modelo E-R"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                data-tooltip="Restablecer zoom al 100%"
                data-shortcut="0"
                aria-label="Restablecer zoom al 100%"
                className="px-2 py-1 text-xs font-mono font-semibold tabular-nums hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md min-w-[48px] text-center cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(z * 1.15, 2.2))}
                data-tooltip="Acercar modelo E-R"
                data-shortcut="+"
                aria-label="Acercar modelo E-R"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 mx-0.5" />
              <button
                type="button"
                onClick={handleFitToScreen}
                data-tooltip="Ajustar modelo E-R a la pantalla"
                data-shortcut="Shift+1"
                aria-label="Ajustar modelo E-R a la pantalla"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Vertical Scrollbar (Right Edge) */}
            <div
              data-er-hud="true"
              onMouseDown={e => e.stopPropagation()}
              onWheel={e => e.stopPropagation()}
              className="absolute top-0 right-0 bottom-3.5 w-3.5 z-[25] bg-slate-100/95 dark:bg-slate-900/95 border-l border-slate-200/90 dark:border-slate-800/90 flex flex-col"
            >
              <button
                type="button"
                onMouseDown={e => {
                  e.stopPropagation();
                  setPan(p => ({ x: p.x, y: p.y + SCROLL_STEP }));
                }}
                aria-label="Desplazar arriba"
                className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
              <div
                ref={vTrackRef}
                onMouseDown={e => handleTrackJump('y', e)}
                className="flex-1 relative cursor-pointer"
              >
                <div
                  onMouseDown={e => startScrollDrag('y', e)}
                  style={{ top: thumbTop, height: thumbH }}
                  className={`absolute left-[3px] right-[3px] rounded-full transition-colors ${
                    draggingScrollAxis === 'y'
                      ? 'bg-sky-500 cursor-grabbing'
                      : 'bg-slate-400/80 hover:bg-slate-500 dark:bg-slate-600/85 dark:hover:bg-slate-500 cursor-grab'
                  }`}
                />
              </div>
              <button
                type="button"
                onMouseDown={e => {
                  e.stopPropagation();
                  setPan(p => ({ x: p.x, y: p.y - SCROLL_STEP }));
                }}
                aria-label="Desplazar abajo"
                className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>

            {/* Horizontal Scrollbar (Bottom Edge) */}
            <div
              data-er-hud="true"
              onMouseDown={e => e.stopPropagation()}
              onWheel={e => e.stopPropagation()}
              className="absolute bottom-0 left-0 right-3.5 h-3.5 z-[25] bg-slate-100/95 dark:bg-slate-900/95 border-t border-slate-200/90 dark:border-slate-800/90 flex flex-row"
            >
              <button
                type="button"
                onMouseDown={e => {
                  e.stopPropagation();
                  setPan(p => ({ x: p.x + SCROLL_STEP, y: p.y }));
                }}
                aria-label="Desplazar izquierda"
                className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <div
                ref={hTrackRef}
                onMouseDown={e => handleTrackJump('x', e)}
                className="flex-1 relative cursor-pointer"
              >
                <div
                  onMouseDown={e => startScrollDrag('x', e)}
                  style={{ left: thumbLeft, width: thumbW }}
                  className={`absolute top-[3px] bottom-[3px] rounded-full transition-colors ${
                    draggingScrollAxis === 'x'
                      ? 'bg-sky-500 cursor-grabbing'
                      : 'bg-slate-400/80 hover:bg-slate-500 dark:bg-slate-600/85 dark:hover:bg-slate-500 cursor-grab'
                  }`}
                />
              </div>
              <button
                type="button"
                onMouseDown={e => {
                  e.stopPropagation();
                  setPan(p => ({ x: p.x - SCROLL_STEP, y: p.y }));
                }}
                aria-label="Desplazar derecha"
                className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom-Right Scrollbar Corner */}
            <div
              data-er-hud="true"
              className="absolute bottom-0 right-0 w-3.5 h-3.5 z-[25] bg-slate-100/95 dark:bg-slate-900/95 border-t border-l border-slate-200/90 dark:border-slate-800/90"
            />
          </>
        )}
      </div>
    </div>
  );
};
