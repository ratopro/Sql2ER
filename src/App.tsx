import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  TableNode, 
  Relationship, 
  StickyNode, 
  FrameNode, 
  CanvasTool, 
  ERDSchema,
  HistoryState,
  SchemaStep,
  Column,
  DatabaseItem,
  SqlView,
  CanvasSelectionItem,
  GroupableNodeType
} from './types/erd';
import { TEMPLATES } from './data/templates';
import { TopBar } from './components/TopBar';
import { Toolbar } from './components/Toolbar';
import { TableCard } from './components/TableCard';
import { ConnectorLine } from './components/ConnectorLine';
import { StickyNote } from './components/StickyNote';
import { FrameCard } from './components/FrameCard';
import { ResizeHandle } from './components/ResizeHandles';
import { ZoomBar } from './components/ZoomBar';
import { Minimap } from './components/Minimap';
import { TimelineBar } from './components/TimelineBar';
import { AddStepModal } from './components/AddStepModal';
import { ExportModal } from './components/ExportModal';
import { SqlImportModal } from './components/SqlImportModal';
import { TemplatesModal } from './components/TemplatesModal';
import { CreateDatabaseModal } from './components/CreateDatabaseModal';
import { ConfirmNewProjectModal } from './components/ConfirmNewProjectModal';
import { CreateProjectModal, CreateProjectFormData } from './components/CreateProjectModal';
import { DatabaseSimulator } from './components/DatabaseSimulator';
import { ViewEditorModal } from './components/ViewEditorModal';
import { CanvasContextMenu, CanvasContextMenuState } from './components/CanvasContextMenu';
import { ProjectSidebarDrawer } from './components/ProjectSidebarDrawer';
import { ConfirmDeleteModal, PendingDeleteTarget } from './components/ConfirmDeleteModal';
import { RenameElementModal, PendingRenameTarget } from './components/RenameElementModal';
import { CanvasScrollbars } from './components/CanvasScrollbars';
import { EntityRelationModelView, ErModelViewConfig } from './components/EntityRelationModelView';
import { GlobalShortcutTooltip } from './components/GlobalShortcutTooltip';
import { ShortcutsHelpModal } from './components/ShortcutsHelpModal';
import { PrintModal } from './components/PrintModal';
import { CompleteScriptConfig } from './components/CompleteScriptModal';
import { ViewMutationEvent } from './utils/databaseSimulatorEngine';
import { Type, Group, FolderPlus, FolderOpen } from 'lucide-react';
import {
  computeFitToScreen,
  generateSmoothBezier,
  getColumnYOffset,
  TABLE_WIDTH,
  getTableHeight,
  createDatabasePanelFrame,
  ensureDatabasePanels,
  fitDatabasePanelsToTables,
  clampTablePositionInDatabasePanel,
  getDatabaseContentBounds,
  DB_PANEL_MIN_WIDTH,
  DB_PANEL_MIN_HEIGHT,
  cleanupSingletonGroups,
  collectLinkedMovingElements,
  getGroupBoundingBox,
  getItemsInsideFrame,
  MovingNodeSnapshot,
} from './utils/canvasMath';

// Helper to build initial evolution steps for the template
function createInitialSteps(baseTables: TableNode[], baseRels: Relationship[]): SchemaStep[] {
  // Step 0: Initial Schema creation
  const step0: SchemaStep = {
    id: 'step_0',
    stepNumber: 0,
    version: 'v1.0',
    title: 'Creación Inicial del Esquema',
    description: 'Tablas base con campos principales y claves primarias.',
    createdAt: '01 nov 2026',
    commands: [],
    schemaSnapshot: {
      tables: JSON.parse(JSON.stringify(baseTables)),
      relationships: JSON.parse(JSON.stringify(baseRels)),
    },
  };

  // Step 1: Users 2FA and phone verification
  const tablesV1 = JSON.parse(JSON.stringify(baseTables)) as TableNode[];
  const userTableV1 = tablesV1.find(t => t.name === 'users');
  if (userTableV1) {
    userTableV1.columns.push(
      { id: 'u_phone_ver', name: 'is_phone_verified', type: 'BOOLEAN', defaultValue: 'FALSE', isPK: false, isFK: false, isNullable: false, isUnique: false },
      { id: 'u_2fa', name: 'two_factor_enabled', type: 'BOOLEAN', defaultValue: 'FALSE', isPK: false, isFK: false, isNullable: false, isUnique: false }
    );
  }
  const step1: SchemaStep = {
    id: 'step_1',
    stepNumber: 1,
    version: 'v1.1',
    title: 'Seguridad: Verificación y 2FA',
    description: 'ALTER TABLE users ADD COLUMN para verificación telefónica y doble factor.',
    createdAt: '03 nov 2026',
    commands: [
      { id: 'cmd_1', type: 'ADD_COLUMN', tableName: 'users', columnName: 'is_phone_verified', columnType: 'BOOLEAN DEFAULT FALSE', description: 'Añadir estado de verificación de teléfono' },
      { id: 'cmd_2', type: 'ADD_COLUMN', tableName: 'users', columnName: 'two_factor_enabled', columnType: 'BOOLEAN DEFAULT FALSE', description: 'Añadir indicador de doble factor' },
    ],
    schemaSnapshot: {
      tables: tablesV1,
      relationships: JSON.parse(JSON.stringify(baseRels)),
    },
  };

  // Step 2: Constraints
  const tablesV2 = JSON.parse(JSON.stringify(tablesV1)) as TableNode[];
  const step2: SchemaStep = {
    id: 'step_2',
    stepNumber: 2,
    version: 'v1.2',
    title: 'Restricciones de Integridad y Check',
    description: 'Garantizar que stocks y montos nunca sean negativos.',
    createdAt: '06 nov 2026',
    commands: [
      { id: 'cmd_3', type: 'ADD_CONSTRAINT', tableName: 'products', constraintName: 'chk_stock_positive', constraintDefinition: 'CHECK (stock_quantity >= 0)', description: 'Impedir stock negativo' },
      { id: 'cmd_4', type: 'ADD_CONSTRAINT', tableName: 'orders', constraintName: 'chk_total_positive', constraintDefinition: 'CHECK (total_amount >= 0)', description: 'Impedir total negativo' },
    ],
    schemaSnapshot: {
      tables: tablesV2,
      relationships: JSON.parse(JSON.stringify(baseRels)),
    },
  };

  // Step 3: Query indexes
  const tablesV3 = JSON.parse(JSON.stringify(tablesV2)) as TableNode[];
  const step3: SchemaStep = {
    id: 'step_3',
    stepNumber: 3,
    version: 'v1.3',
    title: 'Optimización de Consultas e Índices',
    description: 'Índices para acelerar búsquedas de pedidos y productos.',
    createdAt: '09 nov 2026',
    commands: [
      { id: 'cmd_5', type: 'CREATE_INDEX', tableName: 'orders', constraintName: 'idx_orders_user_placed', columnName: 'user_id', description: 'Índice de pedidos por usuario' },
      { id: 'cmd_6', type: 'CREATE_INDEX', tableName: 'order_items', constraintName: 'idx_order_items_product', columnName: 'product_id', description: 'Índice de items por producto' },
    ],
    schemaSnapshot: {
      tables: tablesV3,
      relationships: JSON.parse(JSON.stringify(baseRels)),
    },
  };

  return [step0, step1, step2, step3];
}

export default function App() {
  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Diagram schema state initialized from default e-commerce template
  const initialTemplate = TEMPLATES[0].schema;
  const [title, setTitle] = useState(initialTemplate.title);
  const [projectDescription, setProjectDescription] = useState(initialTemplate.description || '');
  const [projectAuthor, setProjectAuthor] = useState('');

  // Databases state
  const initialDb: DatabaseItem = {
    id: 'db_ecommerce',
    name: 'ecommerce_store',
    color: 'indigo',
    description: 'Base de datos principal',
    createdAt: '01 nov 2026',
  };
  const [databases, setDatabases] = useState<DatabaseItem[]>([initialDb]);
  const [activeDatabaseId, setActiveDatabaseId] = useState<string | undefined>('db_ecommerce');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // New Project, Left Drawer Menu & Database Modals state
  const [isProjectMenuOpen, setIsProjectMenuOpen] = useState(false);
  const [isProjectClosed, setIsProjectClosed] = useState(false);
  const [confirmProjectAction, setConfirmProjectAction] = useState<'new' | 'close'>('new');
  const [savedProjectMeta, setSavedProjectMeta] = useState<{ title: string } | null>(() => {
    try {
      const raw = localStorage.getItem('relatia_saved_project');
      if (raw) {
        const parsed = JSON.parse(raw);
        return { title: parsed.title || 'Proyecto guardado' };
      }
    } catch (_) {}
    return null;
  });
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [createProjectInitialMode, setCreateProjectInitialMode] = useState<'blank' | 'template'>('blank');
  const [isCreateDbOpen, setIsCreateDbOpen] = useState(false);
  const [isFirstDbPrompt, setIsFirstDbPrompt] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteTarget | null>(null);
  const [pendingRename, setPendingRename] = useState<PendingRenameTarget | null>(null);
  const [isConfirmNewProjectOpen, setIsConfirmNewProjectOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [erModelConfig, setErModelConfig] = useState<ErModelViewConfig | undefined>(undefined);
  const [isFullScriptOpen, setIsFullScriptOpen] = useState(false);
  const [completeScriptConfig, setCompleteScriptConfig] = useState<CompleteScriptConfig | undefined>(undefined);
  
  // Active navigation tab ('erd' diagram or 'simulator' SQL)
  const [activeTab, setActiveTab] = useState<'erd' | 'er_model' | 'simulator'>('erd');
  const [simulationKey, setSimulationKey] = useState<number>(0);

  const handleRunSimulation = useCallback(() => {
    setSimulationKey(prev => prev + 1);
    setActiveTab('simulator');
  }, []);

  // Application text scale state (Ctrl + / Ctrl -)
  const [fontSizePercent, setFontSizePercent] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('miro_er_font_size');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 70 && parsed <= 160) return parsed;
      }
    } catch (_) {}
    return 100;
  });
  const [fontSizeToast, setFontSizeToast] = useState<{ message: string; visible: boolean } | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSizePercent}%`;
    try {
      localStorage.setItem('miro_er_font_size', fontSizePercent.toString());
    } catch (_) {}
  }, [fontSizePercent]);

  const showFontToast = useCallback((pct: number) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setFontSizeToast({ message: `Tamaño de texto: ${pct}%`, visible: true });
    toastTimeoutRef.current = setTimeout(() => {
      setFontSizeToast(prev => prev ? { ...prev, visible: false } : null);
    }, 1600);
  }, []);

  const handleIncreaseFontSize = useCallback(() => {
    setFontSizePercent(prev => {
      const next = Math.min(prev + 10, 160);
      showFontToast(next);
      return next;
    });
  }, [showFontToast]);

  const handleDecreaseFontSize = useCallback(() => {
    setFontSizePercent(prev => {
      const next = Math.max(prev - 10, 70);
      showFontToast(next);
      return next;
    });
  }, [showFontToast]);

  const handleResetFontSize = useCallback(() => {
    setFontSizePercent(100);
    showFontToast(100);
  }, [showFontToast]);

  const handleSetFontSize = useCallback((pct: number) => {
    const clamped = Math.max(70, Math.min(160, pct));
    setFontSizePercent(clamped);
    showFontToast(clamped);
  }, [showFontToast]);
  
  // Timeline steps state
  const initialStepsList = createInitialSteps(
    initialTemplate.tables.map(t => ({ ...t, databaseId: t.databaseId || 'db_ecommerce' })), 
    initialTemplate.relationships
  );
  const [steps, setSteps] = useState<SchemaStep[]>(initialStepsList);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(initialStepsList.length - 1);
  const [isTimelineOpen, setIsTimelineOpen] = useState(true);
  const [isAddStepOpen, setIsAddStepOpen] = useState(false);
  const [selectedTableForStep, setSelectedTableForStep] = useState<string | undefined>(undefined);

  // The active schema mirrors the snapshot of the selected step
  const initialTables = initialStepsList[initialStepsList.length - 1].schemaSnapshot.tables.map(t => ({
    ...t,
    databaseId: t.databaseId || 'db_ecommerce'
  }));
  const initialFramesWithDbPanels = ensureDatabasePanels(
    [initialDb],
    initialTemplate.frames || [],
    initialTables
  );
  const [tables, setTables] = useState<TableNode[]>(initialTables);
  const [relationships, setRelationships] = useState<Relationship[]>(initialStepsList[initialStepsList.length - 1].schemaSnapshot.relationships);
  const [views, setViews] = useState<SqlView[]>(initialTemplate.views || []);
  const [stickies, setStickies] = useState<StickyNode[]>(initialTemplate.stickies || []);
  const [frames, setFrames] = useState<FrameNode[]>(initialFramesWithDbPanels);

  // Views Modal & Simulator quick-query state
  const [viewModalState, setViewModalState] = useState<{
    isOpen: boolean;
    viewId: string | null;
    create: boolean;
    initialSql?: string;
  }>({ isOpen: false, viewId: null, create: false });
  const [pendingQueryViewName, setPendingQueryViewName] = useState<string | null>(null);

  // History stack for Undo / Redo
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const saveHistory = useCallback((newState: { 
    databases?: DatabaseItem[];
    activeDatabaseId?: string;
    tables: TableNode[]; 
    relationships: Relationship[]; 
    views?: SqlView[];
    stickies: StickyNode[]; 
    frames: FrameNode[]; 
    steps: SchemaStep[]; 
    title: string;
    description?: string;
    author?: string;
  }) => {
    const fullState: HistoryState = {
      databases: newState.databases || databases,
      activeDatabaseId: newState.activeDatabaseId || activeDatabaseId,
      tables: newState.tables,
      relationships: newState.relationships,
      views: newState.views !== undefined ? newState.views : views,
      stickies: newState.stickies,
      frames: newState.frames,
      steps: newState.steps,
      title: newState.title,
      description: newState.description !== undefined ? newState.description : projectDescription,
      author: newState.author !== undefined ? newState.author : projectAuthor,
    };
    setHistory(prev => {
      const upToCurrent = prev.slice(0, historyIndex + 1);
      return [...upToCurrent, fullState];
    });
    setHistoryIndex(prev => prev + 1);
    setHasUnsavedChanges(true);
  }, [historyIndex, databases, activeDatabaseId, views, projectDescription, projectAuthor]);

  // Record initial history
  useEffect(() => {
    if (history.length === 0) {
      setHistory([{
        databases: [initialDb],
        activeDatabaseId: 'db_ecommerce',
        tables: initialStepsList[initialStepsList.length - 1].schemaSnapshot.tables.map(t => ({
          ...t,
          databaseId: t.databaseId || 'db_ecommerce'
        })),
        relationships: initialStepsList[initialStepsList.length - 1].schemaSnapshot.relationships,
        views: initialTemplate.views || [],
        stickies: initialTemplate.stickies || [],
        frames: initialFramesWithDbPanels,
        steps: initialStepsList,
        title: initialTemplate.title,
        description: initialTemplate.description,
        author: '',
      }]);
      setHistoryIndex(0);
      setHasUnsavedChanges(false);
    }
  }, []);

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const targetState = history[historyIndex - 1];
      if (targetState.databases) setDatabases(targetState.databases);
      if (targetState.activeDatabaseId) setActiveDatabaseId(targetState.activeDatabaseId);
      setTables(targetState.tables);
      setRelationships(targetState.relationships);
      if (targetState.views) setViews(targetState.views);
      setStickies(targetState.stickies);
      setFrames(targetState.frames);
      setSteps(targetState.steps);
      setTitle(targetState.title);
      if (targetState.description !== undefined) setProjectDescription(targetState.description);
      if (targetState.author !== undefined) setProjectAuthor(targetState.author);
      setHistoryIndex(historyIndex - 1);
      setHasUnsavedChanges(true);
    }
  }, [historyIndex, history]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const targetState = history[historyIndex + 1];
      if (targetState.databases) setDatabases(targetState.databases);
      if (targetState.activeDatabaseId) setActiveDatabaseId(targetState.activeDatabaseId);
      setTables(targetState.tables);
      setRelationships(targetState.relationships);
      if (targetState.views) setViews(targetState.views);
      setStickies(targetState.stickies);
      setFrames(targetState.frames);
      setSteps(targetState.steps);
      setTitle(targetState.title);
      if (targetState.description !== undefined) setProjectDescription(targetState.description);
      if (targetState.author !== undefined) setProjectAuthor(targetState.author);
      setHistoryIndex(historyIndex + 1);
      setHasUnsavedChanges(true);
    }
  }, [historyIndex, history]);

  // Canvas viewport navigation
  const [pan, setPan] = useState({ x: 80, y: 40 });
  const [zoom, setZoom] = useState(0.85);
  const [activeTool, setActiveTool] = useState<CanvasTool>('select');
  const [showMinimap, setShowMinimap] = useState(true);

  // Selection state (primary element + multi-selection for grouping)
  const [selectedElement, setSelectedElement] = useState<{ id: string; type: 'table' | 'relation' | 'sticky' | 'frame' } | null>(null);
  const [selectedItems, setSelectedItems] = useState<CanvasSelectionItem[]>([]);

  // Right-click canvas context menu state
  const [contextMenu, setContextMenu] = useState<CanvasContextMenuState | null>(null);

  // Shift+Drag marquee box selection state (in world coordinates)
  const [marqueeBox, setMarqueeBox] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  // Modals state
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportInitialTab, setExportInitialTab] = useState<'sql' | 'timeline' | 'mermaid' | 'json'>('sql');
  const [isSqlImportOpen, setIsSqlImportOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);

  // Connection dragging state
  const [connectingSource, setConnectingSource] = useState<{ fromTableId: string; fromColumnId?: string } | null>(null);
  const [mouseWorldPos, setMouseWorldPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Node Dragging state (supports single item, multi-selection, grouped items, and DB panels)
  const [draggedNode, setDraggedNode] = useState<{
    id: string;
    type: GroupableNodeType;
    startX: number;
    startY: number;
    movingTables: MovingNodeSnapshot[];
    movingStickies: MovingNodeSnapshot[];
    movingFrames: MovingNodeSnapshot[];
    ctrlModuleTables: MovingNodeSnapshot[];
    ctrlModuleStickies: MovingNodeSnapshot[];
  } | null>(null);

  // Re-fit database panels whenever text scale changes so tables never exceed panel margins
  useEffect(() => {
    setFrames(prev => fitDatabasePanelsToTables(prev, tables, fontSizePercent / 100));
  }, [fontSizePercent]);

  // Resizing state for frames and stickies (border points)
  const [resizingNode, setResizingNode] = useState<{
    id: string;
    type: 'frame' | 'sticky';
    handle: ResizeHandle;
    startX: number;
    startY: number;
    elemX: number;
    elemY: number;
    elemWidth: number;
    elemHeight: number;
  } | null>(null);

  // Canvas Panning drag state
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  // Active Popup Tracker: ensures popups always render in front (z-100) and close when another object is clicked
  const [activePopup, setActivePopup] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const updateSize = () => {
      if (canvasRef.current) {
        setCanvasSize({
          width: canvasRef.current.clientWidth || window.innerWidth,
          height: canvasRef.current.clientHeight || window.innerHeight,
        });
      } else {
        setCanvasSize({ width: window.innerWidth, height: window.innerHeight });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (canvasRef.current) observer.observe(canvasRef.current);
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [activeTab, isProjectClosed]);

  // Screen to world coordinates helper
  const screenToWorld = useCallback((screenX: number, screenY: number) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    const relX = screenX - rect.left;
    const relY = screenY - rect.top;
    return {
      x: (relX - pan.x) / zoom,
      y: (relY - pan.y) / zoom,
    };
  }, [pan, zoom]);

  // Save current project state to local storage
  const handleSaveProject = () => {
    if (isProjectClosed) return;
    const projectData = {
      title,
      description: projectDescription,
      author: projectAuthor,
      databases,
      activeDatabaseId,
      tables,
      relationships,
      views,
      stickies,
      frames,
      steps,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem('relatia_saved_project', JSON.stringify(projectData));
      setSavedProjectMeta({ title });
      setHasUnsavedChanges(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      console.error('Error guardando proyecto:', err);
    }
  };

  // Close the currently open project and reset workspace cleanly
  const executeCloseProject = () => {
    setIsProjectClosed(true);
    setActiveTab('erd');
    setTitle('Sin proyecto');
    setProjectDescription('');
    setProjectAuthor('');
    setDatabases([]);
    setActiveDatabaseId(undefined);
    setTables([]);
    setRelationships([]);
    setViews([]);
    setStickies([]);
    setFrames([]);
    setSteps([]);
    setActiveStepIndex(0);
    setHistory([]);
    setHistoryIndex(-1);
    setSelectedElement(null);
    setSelectedItems([]);
    setConnectingSource(null);
    setActivePopup(null);
    setContextMenu(null);
    setHasUnsavedChanges(false);
    setIsConfirmNewProjectOpen(false);
    setIsProjectMenuOpen(false);
  };

  const handleCloseProject = () => {
    if (isProjectClosed) return;
    if (hasUnsavedChanges) {
      setConfirmProjectAction('close');
      setIsConfirmNewProjectOpen(true);
    } else {
      executeCloseProject();
    }
  };

  const handleOpenSavedProject = () => {
    try {
      const raw = localStorage.getItem('relatia_saved_project');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const loadedDbs: DatabaseItem[] = Array.isArray(parsed.databases) ? parsed.databases : [];
      const loadedTables: TableNode[] = Array.isArray(parsed.tables) ? parsed.tables : [];
      const loadedRels: Relationship[] = Array.isArray(parsed.relationships) ? parsed.relationships : [];
      const loadedViews: SqlView[] = Array.isArray(parsed.views) ? parsed.views : [];
      const loadedStickies: StickyNode[] = Array.isArray(parsed.stickies) ? parsed.stickies : [];
      const loadedFrames: FrameNode[] = ensureDatabasePanels(
        loadedDbs,
        Array.isArray(parsed.frames) ? parsed.frames : [],
        loadedTables,
        fontSizePercent / 100
      );
      const loadedSteps: SchemaStep[] =
        Array.isArray(parsed.steps) && parsed.steps.length > 0
          ? parsed.steps
          : createInitialSteps(loadedTables, loadedRels);

      const loadedTitle = parsed.title || 'Proyecto guardado';
      const loadedActiveDbId = parsed.activeDatabaseId || loadedDbs[0]?.id;

      setTitle(loadedTitle);
      setProjectDescription(parsed.description || '');
      setProjectAuthor(parsed.author || '');
      setDatabases(loadedDbs);
      setActiveDatabaseId(loadedActiveDbId);
      setTables(loadedTables);
      setRelationships(loadedRels);
      setViews(loadedViews);
      setStickies(loadedStickies);
      setFrames(loadedFrames);
      setSteps(loadedSteps);
      setActiveStepIndex(Math.max(0, loadedSteps.length - 1));
      setHistory([{
        databases: loadedDbs,
        activeDatabaseId: loadedActiveDbId,
        tables: loadedTables,
        relationships: loadedRels,
        views: loadedViews,
        stickies: loadedStickies,
        frames: loadedFrames,
        steps: loadedSteps,
        title: loadedTitle,
        description: parsed.description || '',
        author: parsed.author || '',
      }]);
      setHistoryIndex(0);
      setSelectedElement(null);
      setSelectedItems([]);
      setActiveTab('erd');
      setHasUnsavedChanges(false);
      setIsProjectClosed(false);
      setTimeout(() => handleFitToScreen(), 120);
    } catch (err) {
      console.error('Error abriendo proyecto guardado:', err);
    }
  };

  // Create Project handler: checks unsaved changes first, then opens CreateProjectModal
  const handleNewProject = () => {
    if (!isProjectClosed && hasUnsavedChanges) {
      setConfirmProjectAction('new');
      setIsConfirmNewProjectOpen(true);
    } else {
      setCreateProjectInitialMode('blank');
      setIsCreateProjectOpen(true);
    }
  };

  const handleOpenTemplates = () => {
    if (!isProjectClosed && hasUnsavedChanges) {
      setConfirmProjectAction('new');
      setIsConfirmNewProjectOpen(true);
    } else {
      setCreateProjectInitialMode('template');
      setIsCreateProjectOpen(true);
    }
  };

  const handleCreateProject = (data: CreateProjectFormData) => {
    if (data.mode === 'template') {
      const chosenTemplate = TEMPLATES.find(t => t.id === data.selectedTemplateId) || TEMPLATES[0];
      const templateDb: DatabaseItem = {
        id: 'db_' + (data.selectedTemplateId || 'template'),
        name: data.initialDatabaseName && data.initialDatabaseName !== 'principal_db'
          ? data.initialDatabaseName
          : chosenTemplate.id + '_db',
        color: data.initialDatabaseColor || 'indigo',
        description: data.description || chosenTemplate.description,
        createdAt: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
      const assignedTables = chosenTemplate.schema.tables.map(t => ({
        ...t,
        databaseId: templateDb.id,
      }));
      const templateSteps = createInitialSteps(assignedTables, chosenTemplate.schema.relationships);
      const templateFrames = ensureDatabasePanels(
        [templateDb],
        chosenTemplate.schema.frames || [],
        assignedTables,
        fontSizePercent / 100
      );

      setTitle(data.title || chosenTemplate.name);
      setProjectDescription(data.description || chosenTemplate.description || '');
      setProjectAuthor(data.author || '');
      setDatabases([templateDb]);
      setActiveDatabaseId(templateDb.id);
      setTables(assignedTables);
      setRelationships(chosenTemplate.schema.relationships);
      setViews(chosenTemplate.schema.views || []);
      setStickies(chosenTemplate.schema.stickies || []);
      setFrames(templateFrames);
      setSteps(templateSteps);
      setActiveStepIndex(templateSteps.length - 1);
      setHistory([{
        databases: [templateDb],
        activeDatabaseId: templateDb.id,
        tables: assignedTables,
        relationships: chosenTemplate.schema.relationships,
        views: chosenTemplate.schema.views || [],
        stickies: chosenTemplate.schema.stickies || [],
        frames: templateFrames,
        steps: templateSteps,
        title: data.title || chosenTemplate.name,
        description: data.description || chosenTemplate.description,
        author: data.author,
      }]);
      setHistoryIndex(0);
      setHasUnsavedChanges(false);
      setIsProjectClosed(false);
      setActiveTab('erd');
      setIsCreateProjectOpen(false);
      setIsConfirmNewProjectOpen(false);
      setTimeout(() => handleFitToScreen(), 150);
    } else {
      // Blank project: initializes with configured initial database and its container panel
      const firstDb: DatabaseItem = {
        id: 'db_' + Date.now().toString(36),
        name: data.initialDatabaseName.trim() || 'principal_db',
        color: data.initialDatabaseColor || 'indigo',
        description: data.initialDatabaseDescription || 'Base de datos principal',
        createdAt: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
      const newDbs = [firstDb];
      const emptySteps = createInitialSteps([], []);
      const initialDbFrames = ensureDatabasePanels(newDbs, [], [], fontSizePercent / 100);

      setTitle(data.title);
      setProjectDescription(data.description || '');
      setProjectAuthor(data.author || '');
      setDatabases(newDbs);
      setActiveDatabaseId(firstDb.id);
      setTables([]);
      setRelationships([]);
      setViews([]);
      setStickies([]);
      setFrames(initialDbFrames);
      setSteps(emptySteps);
      setActiveStepIndex(0);
      setHistory([{
        databases: newDbs,
        activeDatabaseId: firstDb.id,
        tables: [],
        relationships: [],
        views: [],
        stickies: [],
        frames: initialDbFrames,
        steps: emptySteps,
        title: data.title,
        description: data.description,
        author: data.author,
      }]);
      setHistoryIndex(0);
      setHasUnsavedChanges(false);
      setIsProjectClosed(false);
      setActiveTab('erd');
      setIsCreateProjectOpen(false);
      setIsConfirmNewProjectOpen(false);
      setPan({ x: 80, y: 60 });
      setZoom(1);
    }
  };

  const handleOpenCreateDatabase = () => {
    if (isProjectClosed) return;
    setIsFirstDbPrompt(false);
    setIsCreateDbOpen(true);
  };

  const handleCreateDatabase = (dbData: Omit<DatabaseItem, 'id' | 'createdAt'>) => {
    if (isProjectClosed) return;
    const newDb: DatabaseItem = {
      ...dbData,
      id: 'db_' + Date.now().toString(36),
      createdAt: new Date().toISOString(),
    };
    const updatedDbs = [...databases, newDb];
    const fontScale = fontSizePercent / 100;
    const baseFrames = ensureDatabasePanels(databases, frames, tables, fontScale);
    const newPanel = createDatabasePanelFrame(newDb, baseFrames, tables, fontScale);
    const updatedFrames = [newPanel, ...baseFrames];

    setDatabases(updatedDbs);
    setActiveDatabaseId(newDb.id);
    setFrames(updatedFrames);
    setSelectedElement({ id: newPanel.id, type: 'frame' });
    setSelectedItems([{ id: newPanel.id, type: 'frame' }]);
    setIsFirstDbPrompt(false);

    // Center viewport smoothly on the newly created database panel so user sees it immediately
    if (canvasRef.current) {
      const { clientWidth, clientHeight } = canvasRef.current;
      const centerX = newPanel.x + newPanel.width / 2;
      const centerY = newPanel.y + newPanel.height / 2;
      setPan({
        x: Math.round(clientWidth / 2 - centerX * zoom),
        y: Math.round(clientHeight / 2 - centerY * zoom),
      });
    }

    saveHistory({
      databases: updatedDbs,
      activeDatabaseId: newDb.id,
      tables,
      relationships,
      stickies,
      frames: updatedFrames,
      steps,
      title,
    });
  };

  // Safely delete a database along with its container panel, tables, relationships, and views
  const executeDeleteDatabase = (databaseId: string) => {
    const remainingDbs = databases.filter(d => d.id !== databaseId);
    const deletedTableIds = new Set(tables.filter(t => t.databaseId === databaseId).map(t => t.id));
    const remainingTables = tables.filter(t => t.databaseId !== databaseId);
    const remainingRels = relationships.filter(
      r => !deletedTableIds.has(r.fromTableId) && !deletedTableIds.has(r.toTableId)
    );
    const remainingViews = views.filter(v => v.databaseId !== databaseId);
    const deletedFrameIds = new Set(frames.filter(f => f.databaseId === databaseId).map(f => f.id));
    const remainingFramesRaw = frames.filter(f => f.databaseId !== databaseId);

    const cleaned = cleanupSingletonGroups(remainingTables, stickies, remainingFramesRaw);
    const fittedFrames = fitDatabasePanelsToTables(cleaned.frames, cleaned.tables, fontSizePercent / 100);
    const nextActiveDbId =
      activeDatabaseId === databaseId ? remainingDbs[0]?.id : activeDatabaseId;

    setDatabases(remainingDbs);
    setActiveDatabaseId(nextActiveDbId);
    setTables(cleaned.tables);
    setRelationships(remainingRels);
    setViews(remainingViews);
    setStickies(cleaned.stickies);
    setFrames(fittedFrames);

    setSelectedItems(prev =>
      prev.filter(item => {
        if (item.type === 'table' && deletedTableIds.has(item.id)) return false;
        if (item.type === 'frame' && deletedFrameIds.has(item.id)) return false;
        return true;
      })
    );
    setSelectedElement(prev => {
      if (!prev) return null;
      if (prev.type === 'table' && deletedTableIds.has(prev.id)) return null;
      if (prev.type === 'frame' && deletedFrameIds.has(prev.id)) return null;
      if (prev.type === 'relation' && !remainingRels.some(r => r.id === prev.id)) return null;
      return prev;
    });

    if (remainingDbs.length === 0 && activeTool === 'table') {
      setActiveTool('select');
    }

    saveHistory({
      databases: remainingDbs,
      activeDatabaseId: nextActiveDbId,
      tables: cleaned.tables,
      relationships: remainingRels,
      views: remainingViews,
      stickies: cleaned.stickies,
      frames: fittedFrames,
      steps,
      title,
    });
  };

  // Confirmation request helpers for every deletable canvas element
  const requestDeleteDatabase = (database: DatabaseItem) => {
    const dbTables = tables.filter(t => t.databaseId === database.id);
    const dbTableIds = new Set(dbTables.map(t => t.id));
    const dbRelationsCount = relationships.filter(
      r => dbTableIds.has(r.fromTableId) || dbTableIds.has(r.toTableId)
    ).length;
    const dbViewsCount = views.filter(v => v.databaseId === database.id).length;

    setPendingDelete({
      kind: 'database',
      database,
      tablesCount: dbTables.length,
      relationsCount: dbRelationsCount,
      viewsCount: dbViewsCount,
    });
  };

  const requestDeleteTable = (tableId: string) => {
    const table = tables.find(t => t.id === tableId);
    if (!table) return;
    const db = table.databaseId ? databases.find(d => d.id === table.databaseId) : undefined;
    const relCount = relationships.filter(
      r => r.fromTableId === table.id || r.toTableId === table.id
    ).length;

    setPendingDelete({
      kind: 'table',
      table,
      databaseName: db?.name,
      columnsCount: table.columns.length,
      relationsCount: relCount,
    });
  };

  const requestDeleteFrame = (frameId: string) => {
    const frame = frames.find(f => f.id === frameId);
    if (!frame) return;
    if (frame.databaseId) {
      const linkedDb = databases.find(d => d.id === frame.databaseId);
      if (linkedDb) {
        requestDeleteDatabase(linkedDb);
      }
      return;
    }
    setPendingDelete({ kind: 'frame', frame });
  };

  const requestDeleteSticky = (stickyId: string) => {
    const sticky = stickies.find(s => s.id === stickyId);
    if (!sticky) return;
    setPendingDelete({ kind: 'sticky', sticky });
  };

  const requestDeleteRelation = (relationId: string) => {
    const rel = relationships.find(r => r.id === relationId);
    if (!rel) return;
    const fromTable = tables.find(t => t.id === rel.fromTableId);
    const toTable = tables.find(t => t.id === rel.toTableId);
    setPendingDelete({
      kind: 'relation',
      relationship: rel,
      fromTableName: fromTable?.name || 'tabla_origen',
      toTableName: toTable?.name || 'tabla_destino',
    });
  };

  // Quick table creation from TopBar icon or Sidebar drawer (strictly requires open project & at least 1 database)
  const handleQuickCreateTable = () => {
    if (isProjectClosed || databases.length === 0) return;
    if (activeTab !== 'erd') {
      setActiveTab('erd');
    }

    const fontScale = fontSizePercent / 100;
    const ensuredFrames = ensureDatabasePanels(databases, frames, tables, fontScale);
    const targetDb = databases.find(d => d.id === activeDatabaseId) || databases[0];
    if (targetDb.id !== activeDatabaseId) {
      setActiveDatabaseId(targetDb.id);
    }

    const targetPanel = ensuredFrames.find(f => f.databaseId === targetDb.id);
    const existingDbTables = tables.filter(t => t.databaseId === targetDb.id);

    // Pick a unique friendly default table name
    const existingNames = new Set(tables.map(t => t.name.toLowerCase()));
    let tableName = 'nueva_tabla';
    let suffix = 2;
    while (existingNames.has(tableName.toLowerCase())) {
      tableName = `nueva_tabla_${suffix}`;
      suffix += 1;
    }

    // Choose a neat non-overlapping starting point inside the target database panel
    let desiredX = targetPanel ? targetPanel.x + 36 : 120;
    let desiredY = targetPanel ? targetPanel.y + 72 : 120;
    if (existingDbTables.length > 0) {
      const rightmost = existingDbTables.reduce((best, t) =>
        t.x + (t.width || TABLE_WIDTH) * fontScale > best.x + (best.width || TABLE_WIDTH) * fontScale
          ? t
          : best
      );
      desiredX = Math.round(rightmost.x + (rightmost.width || TABLE_WIDTH) * fontScale + 48);
      desiredY = Math.round(rightmost.y);
    }

    const draftTable: TableNode = {
      id: 'table_' + Date.now().toString(36),
      databaseId: targetDb.id,
      name: tableName,
      color: targetDb.color || 'indigo',
      x: desiredX,
      y: desiredY,
      columns: [
        { id: 'c1', name: 'id', type: 'INT', isPK: true, isFK: false, isNullable: false, isUnique: true, isAutoIncrement: true },
        { id: 'c2', name: 'name', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isNullable: false, isUnique: false },
        { id: 'c3', name: 'created_at', type: 'TIMESTAMP', isPK: false, isFK: false, isNullable: false, isUnique: false },
      ],
    };

    const clampedPos = targetPanel
      ? clampTablePositionInDatabasePanel(draftTable.x, draftTable.y, draftTable, targetPanel, existingDbTables, fontScale)
      : { x: draftTable.x, y: draftTable.y };

    const newTable: TableNode = {
      ...draftTable,
      x: clampedPos.x,
      y: clampedPos.y,
    };

    const updatedTables = [...tables, newTable];
    const updatedFrames = fitDatabasePanelsToTables(ensuredFrames, updatedTables, fontScale);

    setTables(updatedTables);
    setFrames(updatedFrames);
    selectSingleItem({ id: newTable.id, type: 'table' });
    setActiveTool('select');

    if (canvasRef.current) {
      const { clientWidth, clientHeight } = canvasRef.current;
      const centerX = newTable.x + ((newTable.width || TABLE_WIDTH) * fontScale) / 2;
      const centerY = newTable.y + getTableHeight(newTable, fontScale) / 2;
      setPan({
        x: Math.round(clientWidth / 2 - centerX * zoom),
        y: Math.round(clientHeight / 2 - centerY * zoom),
      });
    }

    saveHistory({ tables: updatedTables, relationships, stickies, frames: updatedFrames, steps, title });
  };

  const handleSelectTool = (tool: CanvasTool) => {
    if (isProjectClosed) return;
    if (tool === 'table' && databases.length === 0) {
      return;
    }
    setActiveTool(tool);
  };

  // Timeline step navigation (Time travel!)
  const handleSelectStep = (index: number) => {
    if (index >= 0 && index < steps.length) {
      setActiveStepIndex(index);
      const snapshot = steps[index].schemaSnapshot;
      const snapTables = JSON.parse(JSON.stringify(snapshot.tables)) as TableNode[];
      setTables(snapTables);
      setRelationships(JSON.parse(JSON.stringify(snapshot.relationships)));
      setFrames(prev => fitDatabasePanelsToTables(prev, snapTables, fontSizePercent / 100));
    }
  };

  // Add a new evolution step
  const handleSaveStep = (newStepData: Omit<SchemaStep, 'schemaSnapshot'>) => {
    // Start from current tables of the latest step
    const currentBaseTables = JSON.parse(JSON.stringify(steps[steps.length - 1].schemaSnapshot.tables)) as TableNode[];
    const currentBaseRels = JSON.parse(JSON.stringify(steps[steps.length - 1].schemaSnapshot.relationships)) as Relationship[];

    // Apply the commands to create the new step's snapshot
    newStepData.commands.forEach(cmd => {
      const targetTable = currentBaseTables.find(t => t.name.toLowerCase() === cmd.tableName.toLowerCase());
      if (targetTable) {
        if (cmd.type === 'ADD_COLUMN' && cmd.columnName) {
          const colExists = targetTable.columns.some(c => c.name.toLowerCase() === cmd.columnName?.toLowerCase());
          if (!colExists) {
            targetTable.columns.push({
              id: 'c_' + Math.random().toString(36).slice(2, 9),
              name: cmd.columnName,
              type: cmd.columnType || 'VARCHAR(255)',
              isPK: false,
              isFK: false,
              isNullable: !cmd.columnType?.toUpperCase().includes('NOT NULL'),
              isUnique: cmd.columnType?.toUpperCase().includes('UNIQUE') || false,
              comment: `Añadido en ${newStepData.version}`,
            });
          }
        } else if (cmd.type === 'DROP_COLUMN' && cmd.columnName) {
          targetTable.columns = targetTable.columns.filter(c => c.name.toLowerCase() !== cmd.columnName?.toLowerCase());
        } else if (cmd.type === 'MODIFY_COLUMN' && cmd.columnName) {
          const col = targetTable.columns.find(c => c.name.toLowerCase() === cmd.columnName?.toLowerCase());
          if (col && cmd.columnType) {
            col.type = cmd.columnType;
          }
        }
      }
    });

    const completeStep: SchemaStep = {
      ...newStepData,
      stepNumber: steps.length,
      schemaSnapshot: {
        tables: currentBaseTables,
        relationships: currentBaseRels,
      },
    };

    const newStepsList = [...steps, completeStep];
    const fittedFrames = fitDatabasePanelsToTables(frames, currentBaseTables, fontSizePercent / 100);
    setSteps(newStepsList);
    setActiveStepIndex(newStepsList.length - 1);
    setTables(currentBaseTables);
    setRelationships(currentBaseRels);
    setFrames(fittedFrames);

    saveHistory({
      tables: currentBaseTables,
      relationships: currentBaseRels,
      stickies,
      frames: fittedFrames,
      steps: newStepsList,
      title,
    });
  };

  // Keyboard shortcut listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const isTypingTarget =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetEl?.tagName || '') ||
        Boolean(targetEl?.isContentEditable);

      // F1 or Ctrl+/: Abrir/cerrar ayuda de atajos de teclado
      if (e.key === 'F1' || e.code === 'F1') {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.code === 'Slash')) {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
        return;
      }

      // Ctrl + P: Imprimir ventana activa ajustada al folio
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'p') {
        if (!isProjectClosed) {
          e.preventDefault();
          if (isPrintOpen) {
            window.print();
          } else {
            setIsPrintOpen(true);
          }
        }
        return;
      }

      // Global Text Size Scaling Shortcuts: Ctrl + + / Ctrl + - / Ctrl + 0
      const isPlusKey = e.key === '+' || e.key === '=' || e.code === 'NumpadAdd' || e.code === 'Equal' || e.key === 'Add';
      const isMinusKey = e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract' || e.code === 'Minus' || e.key === 'Subtract';
      const isZeroKey = e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0';

      if ((e.ctrlKey || e.metaKey) && isPlusKey) {
        e.preventDefault();
        handleIncreaseFontSize();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && isMinusKey) {
        e.preventDefault();
        handleDecreaseFontSize();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && isZeroKey) {
        e.preventDefault();
        handleResetFontSize();
        return;
      }

      // Ctrl + S: Guardar proyecto
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isProjectClosed) {
          handleSaveProject();
        }
        return;
      }

      // Ctrl + Shift + I: Importar SQL
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i') {
        if (!isProjectClosed) {
          e.preventDefault();
          setIsSqlImportOpen(true);
        }
        return;
      }

      // Ctrl + Shift + E: Exportar SQL / Esquema
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        if (!isProjectClosed) {
          e.preventDefault();
          setExportInitialTab('sql');
          setIsExportOpen(true);
        }
        return;
      }

      // F5: Ejecutar simulación de base de datos
      if (e.key === 'F5' || e.code === 'F5') {
        e.preventDefault();
        if (!isProjectClosed) {
          handleRunSimulation();
        }
        return;
      }

      // Alt + key global shortcuts (safe in browser & iframes)
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'n') {
          e.preventDefault();
          handleNewProject();
          return;
        }
        if (lower === 'o') {
          if (savedProjectMeta) {
            e.preventDefault();
            handleOpenSavedProject();
          }
          return;
        }
        if (lower === 'm') {
          e.preventDefault();
          setIsProjectMenuOpen(prev => !prev);
          return;
        }
        if (lower === 'd') {
          e.preventDefault();
          setIsDark(prev => !prev);
          return;
        }
        if (!isProjectClosed) {
          if (lower === 'w') {
            e.preventDefault();
            handleCloseProject();
            return;
          }
          if (lower === 'b') {
            e.preventDefault();
            handleOpenCreateDatabase();
            return;
          }
          if (lower === 't') {
            if (databases.length > 0) {
              e.preventDefault();
              handleQuickCreateTable();
            }
            return;
          }
          if (lower === 'p') {
            e.preventDefault();
            handleOpenTemplates();
            return;
          }
          if (e.key === '1' || e.code === 'Digit1') {
            e.preventDefault();
            setActiveTab('erd');
            return;
          }
          if (e.key === '2' || e.code === 'Digit2') {
            e.preventDefault();
            setActiveTab('er_model');
            return;
          }
          if (e.key === '3' || e.code === 'Digit3') {
            e.preventDefault();
            if (activeTab !== 'simulator') {
              handleRunSimulation();
            } else {
              setActiveTab('simulator');
            }
            return;
          }
          if (lower === 'l') {
            e.preventDefault();
            if (activeTab !== 'erd') {
              setActiveTab('erd');
              setIsTimelineOpen(true);
            } else {
              setIsTimelineOpen(prev => !prev);
            }
            return;
          }
          if (lower === 'v') {
            e.preventDefault();
            handleOpenViewModal({ create: views.length === 0 });
            return;
          }
        }
      }

      if (isTypingTarget) {
        return;
      }

      // '?' (Shift+/): Abrir/cerrar ayuda de atajos de teclado
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
        return;
      }

      // Activar opción de movimiento (mano) únicamente mientras se mantenga presionada la tecla Espacio
      if ((e.key === ' ' || e.code === 'Space') && !e.repeat) {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      if (isProjectClosed) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) {
          handleUngroupSelected();
        } else {
          handleGroupSelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        if (activeTab === 'erd') {
          e.preventDefault();
          handleSelectAll();
        }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 'v' || e.key === 'V')) {
        setActiveTool('select');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 'h' || e.key === 'H')) {
        setActiveTool('pan');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 't' || e.key === 'T')) {
        if (databases.length > 0) {
          setActiveTool('table');
        }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 'c' || e.key === 'C')) {
        setActiveTool('connector');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 'n' || e.key === 'N')) {
        setActiveTool('sticky');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 'f' || e.key === 'F')) {
        setActiveTool('frame');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        setShowMinimap(prev => !prev);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && isPlusKey) {
        e.preventDefault();
        setZoom(prev => Math.min(prev * 1.15, 2.5));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && isMinusKey) {
        e.preventDefault();
        setZoom(prev => Math.max(prev * 0.85, 0.2));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && isZeroKey) {
        e.preventDefault();
        setZoom(1);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && activeTab === 'erd' && ((e.shiftKey && e.code === 'Digit1') || e.key === '!')) {
        e.preventDefault();
        handleFitToScreen();
      } else if (e.key === 'F2' || e.code === 'F2') {
        if (activeTab === 'erd' && !pendingRename && !pendingDelete && selectedElement) {
          e.preventDefault();
          requestRenameElement(selectedElement.type, selectedElement.id);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!pendingDelete && !pendingRename && (selectedItems.length > 0 || selectedElement)) {
          e.preventDefault();
          requestDeleteSelected();
        }
      } else if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null);
          return;
        }
        if (activeTab === 'simulator') {
          setActiveTab('erd');
          return;
        }
        setConnectingSource(null);
        setSelectedElement(null);
        setSelectedItems([]);
        setActiveTool('select');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
    };

    const handleBlur = () => {
      setIsSpacePressed(false);
      setIsPanning(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isSpacePressed, isProjectClosed, isPrintOpen, savedProjectMeta, pendingDelete, pendingRename, selectedElement, selectedItems, contextMenu, handleUndo, handleRedo, databases, activeDatabaseId, tables, stickies, frames, relationships, views, steps, title, projectDescription, projectAuthor, fontSizePercent, handleIncreaseFontSize, handleDecreaseFontSize, handleResetFontSize, activeTab, handleRunSimulation]);

  // Selection & Grouping helpers
  const selectSingleItem = (item: CanvasSelectionItem) => {
    setSelectedElement(item);
    setSelectedItems([item]);
  };

  const toggleItemSelection = (item: CanvasSelectionItem) => {
    setSelectedItems(prev => {
      const exists = prev.some(i => i.id === item.id && i.type === item.type);
      if (exists) {
        const next = prev.filter(i => !(i.id === item.id && i.type === item.type));
        setSelectedElement(next.length > 0 ? next[next.length - 1] : null);
        return next;
      } else {
        const next = [...prev, item];
        setSelectedElement(item);
        return next;
      }
    });
  };

  const isItemSelected = (id: string, type: GroupableNodeType) =>
    selectedItems.some(i => i.id === id && i.type === type) ||
    (selectedElement?.id === id && selectedElement?.type === type);

  const getItemGroupId = (id: string, type: GroupableNodeType): string | undefined => {
    if (type === 'table') return tables.find(t => t.id === id)?.groupId;
    if (type === 'sticky') return stickies.find(s => s.id === id)?.groupId;
    return frames.find(f => f.id === id)?.groupId;
  };

  const handleGroupSelected = () => {
    if (selectedItems.length < 2) return;
    const newGroupId = 'grp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const tableSet = new Set(selectedItems.filter(i => i.type === 'table').map(i => i.id));
    const stickySet = new Set(selectedItems.filter(i => i.type === 'sticky').map(i => i.id));
    const frameSet = new Set(selectedItems.filter(i => i.type === 'frame').map(i => i.id));

    const nextTables = tables.map(t => (tableSet.has(t.id) ? { ...t, groupId: newGroupId } : t));
    const nextStickies = stickies.map(s => (stickySet.has(s.id) ? { ...s, groupId: newGroupId } : s));
    const nextFrames = frames.map(f => (frameSet.has(f.id) ? { ...f, groupId: newGroupId } : f));

    const cleaned = cleanupSingletonGroups(nextTables, nextStickies, nextFrames);
    setTables(cleaned.tables);
    setStickies(cleaned.stickies);
    setFrames(cleaned.frames);
    saveHistory({
      tables: cleaned.tables,
      relationships,
      stickies: cleaned.stickies,
      frames: cleaned.frames,
      steps,
      title,
    });
  };

  const handleUngroupSelected = () => {
    const groupIdsToClear = new Set<string>();
    selectedItems.forEach(item => {
      const gid = getItemGroupId(item.id, item.type);
      if (gid) groupIdsToClear.add(gid);
    });
    if (
      contextMenu &&
      contextMenu.targetType !== 'canvas' &&
      contextMenu.targetType !== 'relation' &&
      contextMenu.targetId
    ) {
      const gid = getItemGroupId(contextMenu.targetId, contextMenu.targetType);
      if (gid) groupIdsToClear.add(gid);
    }
    if (groupIdsToClear.size === 0) return;

    const nextTables = tables.map(t => (t.groupId && groupIdsToClear.has(t.groupId) ? { ...t, groupId: undefined } : t));
    const nextStickies = stickies.map(s => (s.groupId && groupIdsToClear.has(s.groupId) ? { ...s, groupId: undefined } : s));
    const nextFrames = frames.map(f => (f.groupId && groupIdsToClear.has(f.groupId) ? { ...f, groupId: undefined } : f));

    setTables(nextTables);
    setStickies(nextStickies);
    setFrames(nextFrames);
    saveHistory({
      tables: nextTables,
      relationships,
      stickies: nextStickies,
      frames: nextFrames,
      steps,
      title,
    });
  };

  const handleSelectGroup = (groupId: string) => {
    const members: CanvasSelectionItem[] = [
      ...tables.filter(t => t.groupId === groupId).map(t => ({ id: t.id, type: 'table' as const })),
      ...stickies.filter(s => s.groupId === groupId).map(s => ({ id: s.id, type: 'sticky' as const })),
      ...frames.filter(f => f.groupId === groupId).map(f => ({ id: f.id, type: 'frame' as const })),
    ];
    if (members.length > 0) {
      setSelectedItems(members);
      setSelectedElement(members[0]);
    }
  };

  const handleSelectFrameContents = (frameId: string) => {
    const frame = frames.find(f => f.id === frameId);
    if (!frame) return;
    const inner = getItemsInsideFrame(frame, tables, stickies, frames, fontSizePercent / 100);
    if (inner.length > 0) {
      setSelectedItems(inner);
      setSelectedElement(inner[0]);
    }
  };

  const handleSelectAll = () => {
    const allItems: CanvasSelectionItem[] = [
      ...tables.map(t => ({ id: t.id, type: 'table' as const })),
      ...stickies.map(s => ({ id: s.id, type: 'sticky' as const })),
      ...frames.filter(f => !f.databaseId).map(f => ({ id: f.id, type: 'frame' as const })),
    ];
    setSelectedItems(allItems);
    setSelectedElement(allItems.length > 0 ? allItems[0] : null);
  };

  const handleOpenContextMenu = (
    e: React.MouseEvent,
    targetType: 'canvas' | GroupableNodeType | 'relation',
    targetId?: string
  ) => {
    if (isProjectClosed) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      ((['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) && document.activeElement === target) ||
        target.isContentEditable)
    ) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    if (activePopup) {
      setActivePopup(null);
    }

    const world = screenToWorld(e.clientX, e.clientY);

    if (targetType === 'relation' && targetId) {
      setSelectedElement({ id: targetId, type: 'relation' });
      setSelectedItems([]);
    } else if (targetType !== 'canvas' && targetType !== 'relation' && targetId) {
      const alreadySelected = selectedItems.some(i => i.id === targetId && i.type === targetType);
      if (!alreadySelected) {
        selectSingleItem({ id: targetId, type: targetType });
      }
      if (targetType === 'frame') {
        const targetFrame = frames.find(f => f.id === targetId);
        if (targetFrame?.databaseId && targetFrame.databaseId !== activeDatabaseId) {
          setActiveDatabaseId(targetFrame.databaseId);
        }
      }
    }

    setContextMenu({
      screenX: e.clientX,
      screenY: e.clientY,
      worldX: world.x,
      worldY: world.y,
      targetType,
      targetId,
    });
  };

  const requestDeleteSelected = () => {
    if (selectedElement?.type === 'relation' && selectedItems.length === 0) {
      requestDeleteRelation(selectedElement.id);
      return;
    }

    const itemsToDelete: CanvasSelectionItem[] =
      selectedItems.length > 0
        ? selectedItems
        : selectedElement && selectedElement.type !== 'relation'
        ? [{ id: selectedElement.id, type: selectedElement.type }]
        : [];

    if (itemsToDelete.length === 0) return;

    if (itemsToDelete.length === 1) {
      const single = itemsToDelete[0];
      if (single.type === 'table') requestDeleteTable(single.id);
      else if (single.type === 'sticky') requestDeleteSticky(single.id);
      else if (single.type === 'frame') requestDeleteFrame(single.id);
      return;
    }

    const deleteTableIds = new Set(itemsToDelete.filter(i => i.type === 'table').map(i => i.id));
    const deleteStickyIds = new Set(itemsToDelete.filter(i => i.type === 'sticky').map(i => i.id));
    const deleteFrameIds = new Set(
      itemsToDelete
        .filter(i => i.type === 'frame')
        .filter(i => !frames.find(f => f.id === i.id)?.databaseId)
        .map(i => i.id)
    );

    const deletableItems = itemsToDelete.filter(item => {
      if (item.type === 'table') return deleteTableIds.has(item.id);
      if (item.type === 'sticky') return deleteStickyIds.has(item.id);
      return deleteFrameIds.has(item.id);
    });

    if (deletableItems.length === 0) return;

    if (deletableItems.length === 1) {
      const only = deletableItems[0];
      if (only.type === 'table') requestDeleteTable(only.id);
      else if (only.type === 'sticky') requestDeleteSticky(only.id);
      else if (only.type === 'frame') requestDeleteFrame(only.id);
      return;
    }

    const affectedRelationsCount = relationships.filter(
      r => deleteTableIds.has(r.fromTableId) || deleteTableIds.has(r.toTableId)
    ).length;

    setPendingDelete({
      kind: 'selection',
      items: deletableItems,
      tablesCount: deleteTableIds.size,
      stickiesCount: deleteStickyIds.size,
      framesCount: deleteFrameIds.size,
      relationsCount: affectedRelationsCount,
    });
  };

  const executeDeleteSelection = (itemsToDelete: CanvasSelectionItem[]) => {
    if (itemsToDelete.length === 0) return;

    const deleteTableIds = new Set(itemsToDelete.filter(i => i.type === 'table').map(i => i.id));
    const deleteStickyIds = new Set(itemsToDelete.filter(i => i.type === 'sticky').map(i => i.id));
    const deleteFrameIds = new Set(
      itemsToDelete
        .filter(i => i.type === 'frame')
        .filter(i => !frames.find(f => f.id === i.id)?.databaseId)
        .map(i => i.id)
    );

    if (deleteTableIds.size === 0 && deleteStickyIds.size === 0 && deleteFrameIds.size === 0) {
      return;
    }

    const remainingTables = tables.filter(t => !deleteTableIds.has(t.id));
    const remainingRels = relationships.filter(
      r => !deleteTableIds.has(r.fromTableId) && !deleteTableIds.has(r.toTableId)
    );
    const remainingStickies = stickies.filter(s => !deleteStickyIds.has(s.id));
    const remainingFrames = frames.filter(f => !deleteFrameIds.has(f.id));

    const cleaned = cleanupSingletonGroups(remainingTables, remainingStickies, remainingFrames);
    const fittedFrames = fitDatabasePanelsToTables(cleaned.frames, cleaned.tables, fontSizePercent / 100);

    setTables(cleaned.tables);
    setRelationships(remainingRels);
    setStickies(cleaned.stickies);
    setFrames(fittedFrames);
    setSelectedElement(null);
    setSelectedItems([]);

    saveHistory({
      tables: cleaned.tables,
      relationships: remainingRels,
      stickies: cleaned.stickies,
      frames: fittedFrames,
      steps,
      title,
    });
  };

  // Prevenir scroll o zoom por defecto del navegador al usar la rueda sobre el lienzo
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const handleNativeWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      // Si la rueda se usa dentro de un desplegable, menú o select con scroll,
      // permitimos el scroll natural de la lista
      const isInsideScrollable = !!target?.closest(
        '[data-dropdown="true"], select, [role="listbox"], [role="menu"], [role="dialog"], .overflow-y-auto, .overflow-auto'
      );
      if (isInsideScrollable) {
        return;
      }

      // Si hay un desplegable abierto en la pantalla, no hacer zoom ni scroll
      const isDropdownOpen = !!document.querySelector('[data-dropdown="true"]');
      if (isDropdownOpen) {
        return;
      }

      e.preventDefault();
    };

    canvasEl.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      canvasEl.removeEventListener('wheel', handleNativeWheel);
    };
  }, []);

  // Wheel handler:
  // - Rueda normal: Zoom centrado en la posición del puntero del ratón (desactivado si un select o menú está abierto)
  // - Shift + rueda: Desplazamiento en vertical (arriba / abajo)
  // - Ctrl + rueda: Desplazamiento en horizontal (derecha / izquierda)
  const handleWheel = (e: React.WheelEvent) => {
    if (!canvasRef.current) return;

    const target = e.target as HTMLElement | null;
    const isInsideScrollable = !!target?.closest(
      '[data-dropdown="true"], select, [role="listbox"], [role="menu"], [role="dialog"], .overflow-y-auto, .overflow-auto'
    );
    const isDropdownOpen = !!document.querySelector('[data-dropdown="true"]');

    // "Si se tiene abierto un select para seleccionar un tipo de datos u otra opción, la rueda del ratón no debe de hacer zoom"
    if (isInsideScrollable || isDropdownOpen) {
      return;
    }

    e.preventDefault();

    if (e.ctrlKey || e.metaKey) {
      // Desplazamiento horizontal (derecha / izquierda) con Ctrl + rueda
      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      setPan(prev => ({
        x: prev.x - delta,
        y: prev.y,
      }));
    } else if (e.shiftKey) {
      // Desplazamiento vertical (arriba / abajo) con Shift + rueda
      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      setPan(prev => ({
        x: prev.x,
        y: prev.y - delta,
      }));
    } else {
      // Rueda normal del ratón: Zoom centrado en el puntero del ratón
      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = Math.min(Math.max(zoom * zoomFactor, 0.2), 2.5);

      const newPanX = mouseX - (mouseX - pan.x) * (newZoom / zoom);
      const newPanY = mouseY - (mouseY - pan.y) * (newZoom / zoom);

      setZoom(newZoom);
      setPan({ x: newPanX, y: newPanY });
    }
  };

  // Helpers to create canvas nodes at a specific world position (shared by toolbar click & context menu)
  const createTableAtWorldPos = (worldX: number, worldY: number) => {
    if (isProjectClosed || databases.length === 0) {
      setActiveTool('select');
      return;
    }

    const fontScale = fontSizePercent / 100;
    const ensuredFrames = ensureDatabasePanels(databases, frames, tables, fontScale);

    // If the user clicked directly inside a database panel, target that database automatically
    const clickedDbPanel = ensuredFrames.find(
      f =>
        !!f.databaseId &&
        worldX >= f.x &&
        worldX <= f.x + f.width &&
        worldY >= f.y &&
        worldY <= f.y + f.height
    );

    const targetDb =
      (clickedDbPanel ? databases.find(d => d.id === clickedDbPanel.databaseId) : undefined) ||
      databases.find(d => d.id === activeDatabaseId) ||
      databases[0];

    if (targetDb.id !== activeDatabaseId) {
      setActiveDatabaseId(targetDb.id);
    }

    const targetPanel = ensuredFrames.find(f => f.databaseId === targetDb.id);
    const existingDbTables = tables.filter(t => t.databaseId === targetDb.id);

    const draftTable: TableNode = {
      id: 'table_' + Date.now().toString(36),
      databaseId: targetDb.id,
      name: 'new_entity',
      color: targetDb.color || 'indigo',
      x: Math.round(worldX),
      y: Math.round(worldY),
      columns: [
        { id: 'c1', name: 'id', type: 'INT', isPK: true, isFK: false, isNullable: false, isUnique: true, isAutoIncrement: true },
        { id: 'c2', name: 'name', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isNullable: false, isUnique: false },
        { id: 'c3', name: 'created_at', type: 'TIMESTAMP', isPK: false, isFK: false, isNullable: false, isUnique: false },
      ],
    };

    const clampedPos = targetPanel
      ? clampTablePositionInDatabasePanel(draftTable.x, draftTable.y, draftTable, targetPanel, existingDbTables, fontScale)
      : { x: draftTable.x, y: draftTable.y };

    const newTable: TableNode = {
      ...draftTable,
      x: clampedPos.x,
      y: clampedPos.y,
    };

    const updatedTables = [...tables, newTable];
    const updatedFrames = fitDatabasePanelsToTables(ensuredFrames, updatedTables, fontScale);

    setTables(updatedTables);
    setFrames(updatedFrames);
    saveHistory({ tables: updatedTables, relationships, stickies, frames: updatedFrames, steps, title });
    selectSingleItem({ id: newTable.id, type: 'table' });
    setActiveTool('select');
  };

  const createStickyAtWorldPos = (worldX: number, worldY: number) => {
    const newSticky: StickyNode = {
      id: 'st_' + Date.now().toString(36),
      text: 'Nota nueva',
      x: Math.round(worldX),
      y: Math.round(worldY),
      width: 220,
      height: 120,
      color: 'yellow',
    };
    const updated = [...stickies, newSticky];
    setStickies(updated);
    saveHistory({ tables, relationships, stickies: updated, frames, steps, title });
    selectSingleItem({ id: newSticky.id, type: 'sticky' });
    setActiveTool('select');
  };

  const createFrameAtWorldPos = (worldX: number, worldY: number) => {
    const newFrame: FrameNode = {
      id: 'fr_' + Date.now().toString(36),
      title: 'Nuevo Módulo',
      x: Math.round(worldX),
      y: Math.round(worldY),
      width: 500,
      height: 400,
      borderColor: '#f59e0b',
      bgColor: 'rgba(245, 158, 11, 0.08)',
      borderWidth: 2,
      borderStyle: 'dashed',
    };
    const updated = [...frames, newFrame];
    setFrames(updated);
    saveHistory({ tables, relationships, stickies, frames: updated, steps, title });
    selectSingleItem({ id: newFrame.id, type: 'frame' });
    setActiveTool('select');
  };

  // Canvas Mouse Down
  const handleMouseDown = (e: React.MouseEvent) => {
    if (contextMenu) {
      setContextMenu(null);
    }

    if (e.button === 1 || isSpacePressed || activeTool === 'pan') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    if (e.button !== 0) return;

    // Guard: ignore clicks that originated on SVG elements, popups, or connection line handles
    const target = e.target as HTMLElement | SVGElement | null;
    if (target && (target.closest('svg') || target.closest('[data-popup]') || target.closest('[data-dropdown]'))) {
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);

    if (activeTool === 'table') {
      createTableAtWorldPos(world.x, world.y);
      return;
    }

    if (activeTool === 'sticky') {
      createStickyAtWorldPos(world.x, world.y);
      return;
    }

    if (activeTool === 'frame') {
      createFrameAtWorldPos(world.x, world.y);
      return;
    }

    // Shift + Drag on canvas background draws a marquee selection box to select multiple objects
    if (e.shiftKey && activeTool === 'select') {
      setMarqueeBox({
        startX: world.x,
        startY: world.y,
        currentX: world.x,
        currentY: world.y,
      });
      return;
    }

    setSelectedElement(null);
    setSelectedItems([]);
    if (connectingSource) {
      setConnectingSource(null);
    }
    if (activePopup) {
      setActivePopup(null);
    }

    // Clicking and dragging on empty canvas background moves the screen (canvas pan)
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  // Global capture listener: closes any active popup when clicking on any other object or canvas area
  useEffect(() => {
    if (!activePopup) return;

    const handleGlobalCaptureMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // If clicked inside the currently active popup or dropdown, do not close
      if (target.closest('[data-popup="true"]') || target.closest('[data-dropdown="true"]')) {
        return;
      }

      // If clicked directly on the trigger button of this popup, leave toggle to the button handler
      if (target.closest('[data-popup-trigger="true"]')) {
        return;
      }

      // Otherwise: clicked on another table, sticky, frame, relation, canvas, etc. -> close popup!
      setActivePopup(null);
    };

    window.addEventListener('mousedown', handleGlobalCaptureMouseDown, true);
    return () => {
      window.removeEventListener('mousedown', handleGlobalCaptureMouseDown, true);
    };
  }, [activePopup]);

  // Global window listeners for smooth panning, coupled group/multi-node dragging, and marquee box selection
  useEffect(() => {
    if (!isPanning && !draggedNode && !marqueeBox) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        setPan({
          x: e.clientX - panStart.x,
          y: e.clientY - panStart.y,
        });
        return;
      }

      if (marqueeBox) {
        const world = screenToWorld(e.clientX, e.clientY);
        setMarqueeBox(prev => (prev ? { ...prev, currentX: world.x, currentY: world.y } : null));
        return;
      }

      if (draggedNode) {
        const dx = (e.clientX - draggedNode.startX) / zoom;
        const dy = (e.clientY - draggedNode.startY) / zoom;
        const fontScale = fontSizePercent / 100;
        const includeCtrlContents = e.ctrlKey || e.metaKey;

        const movingTableMap = new Map(draggedNode.movingTables.map(m => [m.id, m]));
        const ctrlTableMap = new Map(draggedNode.ctrlModuleTables.map(m => [m.id, m]));
        const movingStickyMap = new Map(draggedNode.movingStickies.map(m => [m.id, m]));
        const ctrlStickyMap = new Map(draggedNode.ctrlModuleStickies.map(m => [m.id, m]));
        const movingFrameMap = new Map(draggedNode.movingFrames.map(m => [m.id, m]));

        const hasTableMotion = movingTableMap.size > 0 || ctrlTableMap.size > 0;
        const nextTables = hasTableMotion
          ? tables.map(t => {
              const direct = movingTableMap.get(t.id);
              if (direct) {
                return { ...t, x: Math.round(direct.startX + dx), y: Math.round(direct.startY + dy) };
              }
              const ctrlChild = ctrlTableMap.get(t.id);
              if (ctrlChild) {
                return includeCtrlContents
                  ? { ...t, x: Math.round(ctrlChild.startX + dx), y: Math.round(ctrlChild.startY + dy) }
                  : { ...t, x: ctrlChild.startX, y: ctrlChild.startY };
              }
              return t;
            })
          : tables;

        if (hasTableMotion) {
          setTables(nextTables);
        }

        if (movingStickyMap.size > 0 || ctrlStickyMap.size > 0) {
          setStickies(prev =>
            prev.map(s => {
              const direct = movingStickyMap.get(s.id);
              if (direct) {
                return { ...s, x: Math.round(direct.startX + dx), y: Math.round(direct.startY + dy) };
              }
              const ctrlChild = ctrlStickyMap.get(s.id);
              if (ctrlChild) {
                return includeCtrlContents
                  ? { ...s, x: Math.round(ctrlChild.startX + dx), y: Math.round(ctrlChild.startY + dy) }
                  : { ...s, x: ctrlChild.startX, y: ctrlChild.startY };
              }
              return s;
            })
          );
        }

        if (movingFrameMap.size > 0 || hasTableMotion) {
          setFrames(prev => {
            const movedFrames =
              movingFrameMap.size > 0
                ? prev.map(f => {
                    const direct = movingFrameMap.get(f.id);
                    return direct
                      ? { ...f, x: Math.round(direct.startX + dx), y: Math.round(direct.startY + dy) }
                      : f;
                  })
                : prev;

            // Whenever any table moves (directly, via group, or via Ctrl+module),
            // every associated database panel dynamically adjusts its size to fit its tables
            return hasTableMotion ? fitDatabasePanelsToTables(movedFrames, nextTables, fontScale) : movedFrames;
          });
        }
      }
    };

    const handleGlobalMouseUp = () => {
      if (isPanning) {
        setIsPanning(false);
      }

      if (marqueeBox) {
        const minX = Math.min(marqueeBox.startX, marqueeBox.currentX);
        const maxX = Math.max(marqueeBox.startX, marqueeBox.currentX);
        const minY = Math.min(marqueeBox.startY, marqueeBox.currentY);
        const maxY = Math.max(marqueeBox.startY, marqueeBox.currentY);
        const fontScale = fontSizePercent / 100;

        if (maxX - minX > 4 || maxY - minY > 4) {
          const matched: CanvasSelectionItem[] = [];

          for (const t of tables) {
            const tw = (t.width || TABLE_WIDTH) * fontScale;
            const th = getTableHeight(t, fontScale);
            if (t.x <= maxX && t.x + tw >= minX && t.y <= maxY && t.y + th >= minY) {
              matched.push({ id: t.id, type: 'table' });
            }
          }

          for (const s of stickies) {
            if (s.x <= maxX && s.x + s.width >= minX && s.y <= maxY && s.y + s.height >= minY) {
              matched.push({ id: s.id, type: 'sticky' });
            }
          }

          for (const f of frames) {
            // Regular frames match on intersection; database panels match only when fully enclosed
            // so marquee-selecting tables inside a DB panel doesn't accidentally capture the DB panel itself
            const intersects = f.x <= maxX && f.x + f.width >= minX && f.y <= maxY && f.y + f.height >= minY;
            const enclosed = f.x >= minX && f.x + f.width <= maxX && f.y >= minY && f.y + f.height <= maxY;
            if (f.databaseId ? enclosed : intersects) {
              matched.push({ id: f.id, type: 'frame' });
            }
          }

          setSelectedItems(matched);
          setSelectedElement(matched.length > 0 ? matched[0] : null);
        }

        setMarqueeBox(null);
      }

      if (draggedNode) {
        saveHistory({ tables, relationships, stickies, frames, steps, title });
        setDraggedNode(null);
      }
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isPanning, panStart, draggedNode, marqueeBox, screenToWorld, zoom, fontSizePercent, tables, relationships, stickies, frames, steps, title]);

  // Canvas Mouse Move (tracks live world coordinates for connection preview line)
  const handleMouseMove = (e: React.MouseEvent) => {
    const world = screenToWorld(e.clientX, e.clientY);
    setMouseWorldPos(world);
  };

  // Canvas Mouse Up
  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }
  };

  // Start dragging a node (or toggle multi-selection when holding Shift)
  const handleStartDragNode = (
    id: string,
    type: GroupableNodeType,
    e: React.MouseEvent
  ) => {
    if (e.button !== 0 || activeTool === 'pan' || isSpacePressed) return;
    e.stopPropagation();

    if (contextMenu) {
      setContextMenu(null);
    }

    // Shift + Drag on a database panel starts a marquee box selection inside the panel
    if (e.shiftKey && type === 'frame' && frames.find(f => f.id === id)?.databaseId) {
      const alreadyInSelection = selectedItems.some(i => i.id === id && i.type === 'frame');
      if (!alreadyInSelection && selectedItems.length === 0) {
        const world = screenToWorld(e.clientX, e.clientY);
        setMarqueeBox({
          startX: world.x,
          startY: world.y,
          currentX: world.x,
          currentY: world.y,
        });
        return;
      }
    }

    // Shift + Click (or Ctrl/Cmd + Click on tables/stickies) toggles item in multi-selection
    if (e.shiftKey || ((e.ctrlKey || e.metaKey) && type !== 'frame')) {
      toggleItemSelection({ id, type });
      return;
    }

    const alreadyInMulti = selectedItems.length > 1 && selectedItems.some(i => i.id === id && i.type === type);
    const seedItems: CanvasSelectionItem[] = alreadyInMulti ? selectedItems : [{ id, type }];

    if (!alreadyInMulti) {
      selectSingleItem({ id, type });
    } else {
      setSelectedElement({ id, type });
    }

    const linked = collectLinkedMovingElements(seedItems, tables, stickies, frames, fontSizePercent / 100);

    setDraggedNode({
      id,
      type,
      startX: e.clientX,
      startY: e.clientY,
      ...linked,
    });
  };

  // Start resizing a frame or sticky note from one of the 8 border handles
  const handleStartResize = (
    id: string,
    type: 'frame' | 'sticky',
    handle: ResizeHandle,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    e.preventDefault();

    if (type === 'frame') {
      const f = frames.find(item => item.id === id);
      if (!f) return;
      setSelectedElement({ id, type: 'frame' });
      setResizingNode({
        id,
        type: 'frame',
        handle,
        startX: e.clientX,
        startY: e.clientY,
        elemX: f.x,
        elemY: f.y,
        elemWidth: f.width,
        elemHeight: f.height,
      });
    } else if (type === 'sticky') {
      const s = stickies.find(item => item.id === id);
      if (!s) return;
      setSelectedElement({ id, type: 'sticky' });
      setResizingNode({
        id,
        type: 'sticky',
        handle,
        startX: e.clientX,
        startY: e.clientY,
        elemX: s.x,
        elemY: s.y,
        elemWidth: s.width,
        elemHeight: s.height,
      });
    }
  };

  // Window listeners for smooth, uninterrupted resizing across the screen
  useEffect(() => {
    if (!resizingNode) return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      const dx = (e.clientX - resizingNode.startX) / zoom;
      const dy = (e.clientY - resizingNode.startY) / zoom;

      const targetFrame = resizingNode.type === 'frame' ? frames.find(f => f.id === resizingNode.id) : undefined;
      const isDbPanel = !!targetFrame?.databaseId;
      const minW = isDbPanel ? DB_PANEL_MIN_WIDTH : resizingNode.type === 'frame' ? 140 : 100;
      const minH = isDbPanel ? DB_PANEL_MIN_HEIGHT : resizingNode.type === 'frame' ? 80 : 80;

      let newX = resizingNode.elemX;
      let newY = resizingNode.elemY;
      let newW = resizingNode.elemWidth;
      let newH = resizingNode.elemHeight;

      // Horizontal resize calculation
      if (resizingNode.handle.includes('e')) {
        newW = Math.max(minW, Math.round(resizingNode.elemWidth + dx));
      } else if (resizingNode.handle.includes('w')) {
        const targetW = resizingNode.elemWidth - dx;
        const clampedW = Math.max(minW, Math.round(targetW));
        const deltaW = clampedW - resizingNode.elemWidth;
        newX = Math.round(resizingNode.elemX - deltaW);
        newW = clampedW;
      }

      // Vertical resize calculation
      if (resizingNode.handle.includes('s')) {
        newH = Math.max(minH, Math.round(resizingNode.elemHeight + dy));
      } else if (resizingNode.handle.includes('n')) {
        const targetH = resizingNode.elemHeight - dy;
        const clampedH = Math.max(minH, Math.round(targetH));
        const deltaH = clampedH - resizingNode.elemHeight;
        newY = Math.round(resizingNode.elemY - deltaH);
        newH = clampedH;
      }

      // Prevent manually shrinking a database panel past the margins of any of its tables
      if (isDbPanel && targetFrame?.databaseId) {
        const dbTables = tables.filter(t => t.databaseId === targetFrame.databaseId);
        const contentBounds = getDatabaseContentBounds(dbTables, fontSizePercent / 100);
        if (contentBounds) {
          if (newX > contentBounds.left) {
            const diff = newX - contentBounds.left;
            newX = contentBounds.left;
            newW += diff;
          }
          if (newX + newW < contentBounds.right) {
            newW = contentBounds.right - newX;
          }
          if (newY > contentBounds.top) {
            const diff = newY - contentBounds.top;
            newY = contentBounds.top;
            newH += diff;
          }
          if (newY + newH < contentBounds.bottom) {
            newH = contentBounds.bottom - newY;
          }
        }
      }

      if (resizingNode.type === 'frame') {
        setFrames(prev => prev.map(f => (f.id === resizingNode.id ? { ...f, x: newX, y: newY, width: newW, height: newH } : f)));
      } else if (resizingNode.type === 'sticky') {
        setStickies(prev => prev.map(s => (s.id === resizingNode.id ? { ...s, x: newX, y: newY, width: newW, height: newH } : s)));
      }
    };

    const handleWindowMouseUp = () => {
      saveHistory({ tables, relationships, stickies, frames, steps, title });
      setResizingNode(null);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [resizingNode, zoom, fontSizePercent, tables, relationships, stickies, frames, steps, title]);

  // Connection creation logic
  const handleStartConnection = (fromTableId: string, fromColumnId?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setConnectingSource({ fromTableId, fromColumnId });
  };

  const handleEndConnection = (toTableId: string, toColumnId?: string) => {
    if (!connectingSource) return;

    if (connectingSource.fromTableId !== toTableId) {
      const exists = relationships.some(
        r =>
          (r.fromTableId === connectingSource.fromTableId && r.toTableId === toTableId) ||
          (r.fromTableId === toTableId && r.toTableId === connectingSource.fromTableId)
      );

      if (!exists) {
        const newRel: Relationship = {
          id: 'rel_' + Date.now().toString(36),
          fromTableId: connectingSource.fromTableId,
          fromColumnId: connectingSource.fromColumnId,
          toTableId: toTableId,
          toColumnId: toColumnId,
          cardinality: '1:N',
          label: 'has_many',
        };

        const updated = [...relationships, newRel];
        setRelationships(updated);
        saveHistory({ tables, relationships: updated, stickies, frames, steps, title });
        setSelectedElement({ id: newRel.id, type: 'relation' });
      }
    }

    setConnectingSource(null);
  };

  // Node Mutations
  const handleUpdateTable = (updatedTable: TableNode) => {
    const fontScale = fontSizePercent / 100;
    const prevTable = tables.find(t => t.id === updatedTable.id);
    const ensuredFrames = ensureDatabasePanels(databases, frames, tables, fontScale);

    let finalTable = updatedTable;

    // If user moved this table to another database, place it inside the target database's panel
    if (prevTable && updatedTable.databaseId && prevTable.databaseId !== updatedTable.databaseId) {
      const targetPanel = ensuredFrames.find(f => f.databaseId === updatedTable.databaseId);
      if (targetPanel) {
        const targetDbTables = tables.filter(t => t.databaseId === updatedTable.databaseId && t.id !== updatedTable.id);
        const pos = clampTablePositionInDatabasePanel(
          targetPanel.x - 1,
          targetPanel.y - 1,
          updatedTable,
          targetPanel,
          targetDbTables,
          fontScale
        );
        finalTable = { ...updatedTable, x: pos.x, y: pos.y };
      }
    }

    const updatedTables = tables.map(t => (t.id === finalTable.id ? finalTable : t));
    const updatedFrames = fitDatabasePanelsToTables(ensuredFrames, updatedTables, fontScale);

    setTables(updatedTables);
    setFrames(updatedFrames);
    saveHistory({ tables: updatedTables, relationships, stickies, frames: updatedFrames, steps, title });
  };

  const executeDeleteTable = (id: string) => {
    const remainingTables = tables.filter(t => t.id !== id);
    const updatedRels = relationships.filter(r => r.fromTableId !== id && r.toTableId !== id);
    const cleaned = cleanupSingletonGroups(remainingTables, stickies, frames);
    const updatedFrames = fitDatabasePanelsToTables(cleaned.frames, cleaned.tables, fontSizePercent / 100);
    setTables(cleaned.tables);
    setRelationships(updatedRels);
    setStickies(cleaned.stickies);
    setFrames(updatedFrames);
    setSelectedItems(prev => prev.filter(i => !(i.id === id && i.type === 'table')));
    setSelectedElement(prev => (prev?.type === 'table' && prev.id === id ? null : prev));
    saveHistory({ tables: cleaned.tables, relationships: updatedRels, stickies: cleaned.stickies, frames: updatedFrames, steps, title });
  };

  const handleDuplicateTable = (table: TableNode) => {
    const newId = 'table_' + Date.now().toString(36);
    const duplicated: TableNode = {
      ...table,
      id: newId,
      groupId: undefined,
      name: `${table.name}_copy`,
      x: table.x + 40,
      y: table.y + 40,
      columns: table.columns.map(c => ({ ...c, id: 'c_' + Math.random().toString(36).slice(2, 8) })),
    };
    const updatedTables = [...tables, duplicated];
    const updatedFrames = fitDatabasePanelsToTables(frames, updatedTables, fontSizePercent / 100);
    setTables(updatedTables);
    setFrames(updatedFrames);
    saveHistory({ tables: updatedTables, relationships, stickies, frames: updatedFrames, steps, title });
    selectSingleItem({ id: newId, type: 'table' });
  };

  const handleDuplicateSticky = (sticky: StickyNode) => {
    const newId = 'st_' + Date.now().toString(36);
    const duplicated: StickyNode = {
      ...sticky,
      id: newId,
      groupId: undefined,
      x: sticky.x + 30,
      y: sticky.y + 30,
    };
    const updatedStickies = [...stickies, duplicated];
    setStickies(updatedStickies);
    saveHistory({ tables, relationships, stickies: updatedStickies, frames, steps, title });
    selectSingleItem({ id: newId, type: 'sticky' });
  };

  const handleUpdateRelation = (updatedRel: Relationship, saveToHistory: boolean = true) => {
    setRelationships(prev => {
      const updated = prev.map(r => (r.id === updatedRel.id ? updatedRel : r));
      if (saveToHistory) {
        saveHistory({ tables, relationships: updated, stickies, frames, steps, title });
      }
      return updated;
    });
  };

  const executeDeleteRelation = (id: string) => {
    const updated = relationships.filter(r => r.id !== id);
    setRelationships(updated);
    setSelectedElement(prev => (prev?.type === 'relation' && prev.id === id ? null : prev));
    saveHistory({ tables, relationships: updated, stickies, frames, steps, title });
  };

  const handleUpdateSticky = (updatedSticky: StickyNode) => {
    const updated = stickies.map(s => (s.id === updatedSticky.id ? updatedSticky : s));
    setStickies(updated);
    saveHistory({ tables, relationships, stickies: updated, frames, steps, title });
  };

  const executeDeleteSticky = (id: string) => {
    const remainingStickies = stickies.filter(s => s.id !== id);
    const cleaned = cleanupSingletonGroups(tables, remainingStickies, frames);
    setTables(cleaned.tables);
    setStickies(cleaned.stickies);
    setFrames(cleaned.frames);
    setSelectedItems(prev => prev.filter(i => !(i.id === id && i.type === 'sticky')));
    setSelectedElement(prev => (prev?.type === 'sticky' && prev.id === id ? null : prev));
    saveHistory({ tables: cleaned.tables, relationships, stickies: cleaned.stickies, frames: cleaned.frames, steps, title });
  };

  const handleUpdateFrame = (updatedFrame: FrameNode) => {
    const updatedFrames = frames.map(f => (f.id === updatedFrame.id ? updatedFrame : f));
    setFrames(updatedFrames);

    // If renaming a database panel, keep the linked DatabaseItem name synchronized
    let updatedDbs = databases;
    if (updatedFrame.databaseId) {
      const linkedDb = databases.find(d => d.id === updatedFrame.databaseId);
      if (linkedDb && linkedDb.name !== updatedFrame.title) {
        updatedDbs = databases.map(d => (d.id === updatedFrame.databaseId ? { ...d, name: updatedFrame.title } : d));
        setDatabases(updatedDbs);
      }
    }

    saveHistory({ databases: updatedDbs, tables, relationships, stickies, frames: updatedFrames, steps, title });
  };

  const executeDeleteFrame = (id: string) => {
    const target = frames.find(f => f.id === id);
    // Database container panels stay bound to their database
    if (target?.databaseId) return;
    const remainingFrames = frames.filter(f => f.id !== id);
    const cleaned = cleanupSingletonGroups(tables, stickies, remainingFrames);
    setTables(cleaned.tables);
    setStickies(cleaned.stickies);
    setFrames(cleaned.frames);
    setSelectedItems(prev => prev.filter(i => !(i.id === id && i.type === 'frame')));
    setSelectedElement(prev => (prev?.type === 'frame' && prev.id === id ? null : prev));
    saveHistory({ tables: cleaned.tables, relationships, stickies: cleaned.stickies, frames: cleaned.frames, steps, title });
  };

  const handleConfirmPendingDelete = () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);

    switch (target.kind) {
      case 'database':
        executeDeleteDatabase(target.database.id);
        break;
      case 'table':
        executeDeleteTable(target.table.id);
        break;
      case 'frame':
        executeDeleteFrame(target.frame.id);
        break;
      case 'sticky':
        executeDeleteSticky(target.sticky.id);
        break;
      case 'relation':
        executeDeleteRelation(target.relationship.id);
        break;
      case 'selection':
        executeDeleteSelection(target.items);
        break;
    }
  };

  const requestRenameElement = (type: GroupableNodeType | 'relation', id: string) => {
    if (type === 'table') {
      const table = tables.find(t => t.id === id);
      if (!table) return;
      setPendingRename({ kind: 'table', id: table.id, currentName: table.name });
      return;
    }
    if (type === 'frame') {
      const frame = frames.find(f => f.id === id);
      if (!frame) return;
      if (frame.databaseId) {
        const linkedDb = databases.find(d => d.id === frame.databaseId);
        setPendingRename({
          kind: 'database',
          frameId: frame.id,
          databaseId: frame.databaseId,
          currentName: linkedDb?.name || frame.title,
        });
      } else {
        setPendingRename({ kind: 'frame', id: frame.id, currentName: frame.title });
      }
      return;
    }
    if (type === 'sticky') {
      const sticky = stickies.find(s => s.id === id);
      if (!sticky) return;
      setPendingRename({
        kind: 'sticky',
        id: sticky.id,
        currentName: sticky.title || '',
      });
      return;
    }
    if (type === 'relation') {
      const rel = relationships.find(r => r.id === id);
      if (!rel) return;
      const fromName = tables.find(t => t.id === rel.fromTableId)?.name || 'origen';
      const toName = tables.find(t => t.id === rel.toTableId)?.name || 'destino';
      setPendingRename({
        kind: 'relation',
        id: rel.id,
        currentName: rel.label || '',
        subtitle: `${fromName} → ${toName}`,
      });
    }
  };

  const handleConfirmRename = (newName: string) => {
    if (!pendingRename) return;
    const target = pendingRename;
    setPendingRename(null);

    switch (target.kind) {
      case 'table': {
        const table = tables.find(t => t.id === target.id);
        if (table && newName && newName !== table.name) {
          handleUpdateTable({ ...table, name: newName });
        }
        break;
      }
      case 'database': {
        const frame = frames.find(f => f.id === target.frameId);
        if (frame && newName) {
          handleUpdateFrame({ ...frame, title: newName });
        }
        break;
      }
      case 'frame': {
        const frame = frames.find(f => f.id === target.id);
        if (frame && newName && newName !== frame.title) {
          handleUpdateFrame({ ...frame, title: newName });
        }
        break;
      }
      case 'sticky': {
        const sticky = stickies.find(s => s.id === target.id);
        if (sticky) {
          const nextTitle = newName || undefined;
          if (nextTitle !== sticky.title) {
            handleUpdateSticky({ ...sticky, title: nextTitle });
          }
        }
        break;
      }
      case 'relation': {
        const rel = relationships.find(r => r.id === target.id);
        if (rel) {
          const nextLabel = newName || undefined;
          if (nextLabel !== rel.label) {
            handleUpdateRelation({ ...rel, label: nextLabel }, true);
          }
        }
        break;
      }
    }
  };

  // Fit to screen helper
  const handleFitToScreen = () => {
    if (!canvasRef.current) return;
    const { clientWidth, clientHeight } = canvasRef.current;
    const result = computeFitToScreen(tables, stickies, clientWidth, clientHeight, frames);
    setPan(result.pan);
    setZoom(result.zoom);
  };

  // Full schema replacements
  const handleApplySchema = (newSchema: ERDSchema) => {
    setTitle(newSchema.title || 'Diagrama ER');
    const newDbs: DatabaseItem[] = newSchema.databases && newSchema.databases.length > 0
      ? newSchema.databases
      : [{
          id: 'db_' + Date.now().toString(36),
          name: newSchema.title ? newSchema.title.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20) : 'default_db',
          color: 'indigo',
          description: 'Base de datos principal',
          createdAt: new Date().toISOString(),
        }];
    const activeDbId = newSchema.activeDatabaseId || newDbs[0].id;
    setDatabases(newDbs);
    setActiveDatabaseId(activeDbId);

    const newBaseTables = (newSchema.tables || []).map(t => ({
      ...t,
      databaseId: t.databaseId || activeDbId,
    }));
    const newBaseRels = newSchema.relationships || [];
    const newSteps = createInitialSteps(newBaseTables, newBaseRels);
    const snapshotTables = newSteps[newSteps.length - 1].schemaSnapshot.tables;
    const ensuredFrames = ensureDatabasePanels(newDbs, newSchema.frames || [], snapshotTables, fontSizePercent / 100);

    setSteps(newSteps);
    setActiveStepIndex(newSteps.length - 1);
    setTables(snapshotTables);
    setRelationships(newSteps[newSteps.length - 1].schemaSnapshot.relationships);
    setViews(newSchema.views || []);
    setStickies(newSchema.stickies || []);
    setFrames(ensuredFrames);

    saveHistory({
      databases: newDbs,
      activeDatabaseId: activeDbId,
      tables: snapshotTables,
      relationships: newSteps[newSteps.length - 1].schemaSnapshot.relationships,
      views: newSchema.views || [],
      stickies: newSchema.stickies || [],
      frames: ensuredFrames,
      steps: newSteps,
      title: newSchema.title || 'Diagrama ER',
    });
    setIsProjectClosed(false);
    setActiveTab('erd');
    setTimeout(() => handleFitToScreen(), 100);
  };

  // Import SQL DDL tables, relationships, and views
  const handleImportSql = (importedTables: TableNode[], importedRels: Relationship[], mode: 'replace' | 'append', importedViews: SqlView[] = []) => {
    setIsProjectClosed(false);
    let currentDbs = databases;
    let actualDbId = activeDatabaseId || (databases.length > 0 ? databases[0].id : undefined);

    if (!actualDbId) {
      const newDb: DatabaseItem = {
        id: 'db_' + Date.now().toString(36),
        name: 'esquema_importado',
        color: 'emerald',
        description: 'Base de datos generada desde código SQL',
        createdAt: new Date().toISOString(),
      };
      currentDbs = [newDb];
      setDatabases(currentDbs);
      setActiveDatabaseId(newDb.id);
      actualDbId = newDb.id;
    }

    const assignedTables = importedTables.map(t => ({
      ...t,
      databaseId: t.databaseId || actualDbId,
    }));
    const assignedViews = importedViews.map(v => ({
      ...v,
      databaseId: v.databaseId || actualDbId,
    }));

    if (mode === 'replace') {
      const newSteps = createInitialSteps(assignedTables, importedRels);
      const snapshotTables = newSteps[newSteps.length - 1].schemaSnapshot.tables;
      const ensuredFrames = ensureDatabasePanels(currentDbs, [], snapshotTables, fontSizePercent / 100);
      setSteps(newSteps);
      setActiveStepIndex(newSteps.length - 1);
      setTables(snapshotTables);
      setRelationships(newSteps[newSteps.length - 1].schemaSnapshot.relationships);
      setViews(assignedViews);
      setStickies([]);
      setFrames(ensuredFrames);

      saveHistory({
        databases: currentDbs,
        activeDatabaseId: actualDbId,
        tables: snapshotTables,
        relationships: newSteps[newSteps.length - 1].schemaSnapshot.relationships,
        views: assignedViews,
        stickies: [],
        frames: ensuredFrames,
        steps: newSteps,
        title: title || 'Esquema SQL Importado',
      });
    } else {
      // Append mode: calculate maxX to place imported tables to the right of existing tables
      const maxX = tables.length > 0 ? Math.max(...tables.map(t => t.x + (t.width || TABLE_WIDTH))) + 120 : 100;
      const adjustedTables = assignedTables.map(t => ({
        ...t,
        x: t.x + maxX,
      }));

      const mergedTables = [...tables, ...adjustedTables];
      const mergedRels = [...relationships, ...importedRels];
      const existingViewNames = new Set(views.map(v => v.name.toLowerCase()));
      const mergedViews = [
        ...views,
        ...assignedViews.filter(v => !existingViewNames.has(v.name.toLowerCase())),
      ];
      const newSteps = createInitialSteps(mergedTables, mergedRels);
      const ensuredFrames = ensureDatabasePanels(currentDbs, frames, mergedTables, fontSizePercent / 100);

      setSteps(newSteps);
      setActiveStepIndex(newSteps.length - 1);
      setTables(mergedTables);
      setRelationships(mergedRels);
      setViews(mergedViews);
      setFrames(ensuredFrames);

      saveHistory({
        databases: currentDbs,
        activeDatabaseId: actualDbId,
        tables: mergedTables,
        relationships: mergedRels,
        views: mergedViews,
        stickies,
        frames: ensuredFrames,
        steps: newSteps,
        title,
      });
    }
    setTimeout(() => handleFitToScreen(), 150);
  };

  // SQL Views CRUD handlers
  const handleOpenViewModal = useCallback((options?: { viewId?: string; create?: boolean; initialSql?: string }) => {
    setViewModalState({
      isOpen: true,
      viewId: options?.viewId ?? null,
      create: !!options?.create,
      initialSql: options?.initialSql,
    });
  }, []);

  const handleSaveView = useCallback((
    viewData: { id?: string; name: string; sql: string; description?: string },
    _previousName?: string
  ): string => {
    const nowIso = new Date().toISOString();
    let savedId = viewData.id || `view_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    let updatedViews: SqlView[];
    if (viewData.id && views.some(v => v.id === viewData.id)) {
      updatedViews = views.map(v =>
        v.id === viewData.id
          ? {
              ...v,
              name: viewData.name,
              sql: viewData.sql,
              description: viewData.description,
              updatedAt: nowIso,
            }
          : v
      );
    } else {
      const existingByName = views.find(v => v.name.toLowerCase() === viewData.name.toLowerCase());
      if (existingByName) {
        savedId = existingByName.id;
        updatedViews = views.map(v =>
          v.id === existingByName.id
            ? {
                ...v,
                name: viewData.name,
                sql: viewData.sql,
                description: viewData.description,
                updatedAt: nowIso,
              }
            : v
        );
      } else {
        const newView: SqlView = {
          id: savedId,
          databaseId: activeDatabaseId,
          name: viewData.name,
          sql: viewData.sql,
          description: viewData.description,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        updatedViews = [...views, newView];
      }
    }

    setViews(updatedViews);
    saveHistory({
      tables,
      relationships,
      views: updatedViews,
      stickies,
      frames,
      steps,
      title,
    });
    return savedId;
  }, [views, activeDatabaseId, tables, relationships, stickies, frames, steps, title, saveHistory]);

  const handleDeleteView = useCallback((viewId: string) => {
    const updatedViews = views.filter(v => v.id !== viewId);
    setViews(updatedViews);
    saveHistory({
      tables,
      relationships,
      views: updatedViews,
      stickies,
      frames,
      steps,
      title,
    });
  }, [views, tables, relationships, stickies, frames, steps, title, saveHistory]);

  const handleSyncViewFromSql = useCallback((mutation: ViewMutationEvent) => {
    const nowIso = new Date().toISOString();
    if (mutation.action === 'drop') {
      setViews(prev => prev.filter(v => v.name.toLowerCase() !== mutation.name.toLowerCase()));
      setHasUnsavedChanges(true);
    } else if (mutation.action === 'upsert' && mutation.sql) {
      setViews(prev => {
        const existing = prev.find(v => v.name.toLowerCase() === mutation.name.toLowerCase());
        if (existing) {
          return prev.map(v =>
            v.id === existing.id
              ? { ...v, name: mutation.name, sql: mutation.sql!, updatedAt: nowIso }
              : v
          );
        }
        return [
          ...prev,
          {
            id: `view_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            databaseId: activeDatabaseId,
            name: mutation.name,
            sql: mutation.sql!,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        ];
      });
      setHasUnsavedChanges(true);
    }
  }, [activeDatabaseId]);

  const handleQueryViewInSimulator = useCallback((viewName: string) => {
    setPendingQueryViewName(viewName);
    if (activeTab !== 'simulator') {
      setSimulationKey(prev => prev + 1);
      setActiveTab('simulator');
    }
  }, [activeTab]);

  // Temporary live connector line when dragging from a port
  const renderTemporaryConnector = () => {
    if (!connectingSource) return null;
    const sourceTable = tables.find(t => t.id === connectingSource.fromTableId);
    if (!sourceTable) return null;

    const fontScale = fontSizePercent / 100;
    const sourceY = sourceTable.y + getColumnYOffset(sourceTable, connectingSource.fromColumnId, fontScale);
    const sourceX = sourceTable.x + (sourceTable.width || TABLE_WIDTH) * fontScale;

    const { path } = generateSmoothBezier(
      { x: sourceX, y: sourceY },
      mouseWorldPos,
      'right',
      'left'
    );

    return (
      <path
        d={path}
        fill="none"
        stroke="#f59e0b"
        strokeWidth={2.5}
        strokeDasharray="6 4"
        className="animate-pulse pointer-events-none"
      />
    );
  };

  const currentSchema: ERDSchema = {
    title,
    description: projectDescription,
    author: projectAuthor,
    databases,
    activeDatabaseId,
    tables,
    relationships,
    views,
    stickies,
    frames,
    steps,
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-100 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100">
      {/* Top Header Bar */}
      <TopBar
        title={title}
        onTitleChange={newTitle => {
          setTitle(newTitle);
          saveHistory({ tables, relationships, views, stickies, frames, steps, title: newTitle });
        }}
        onNewProject={handleNewProject}
        hasUnsavedChanges={hasUnsavedChanges}
        onSaveProject={handleSaveProject}
        saveSuccess={saveSuccess}
        databases={databases}
        activeDatabaseId={activeDatabaseId}
        onSelectDatabase={setActiveDatabaseId}
        onOpenCreateDatabase={handleOpenCreateDatabase}
        onQuickCreateTable={handleQuickCreateTable}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenTemplates={handleOpenTemplates}
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        tablesCount={tables.length}
        relationsCount={relationships.length}
        isTimelineOpen={isTimelineOpen}
        onToggleTimeline={() => setIsTimelineOpen(!isTimelineOpen)}
        stepsCount={steps.length}
        fontSizePercent={fontSizePercent}
        onIncreaseFontSize={handleIncreaseFontSize}
        onDecreaseFontSize={handleDecreaseFontSize}
        onResetFontSize={handleResetFontSize}
        onSetFontSize={handleSetFontSize}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRunSimulation={handleRunSimulation}
        viewsCount={views.length}
        onOpenViews={() => handleOpenViewModal({ create: views.length === 0 })}
        isProjectMenuOpen={isProjectMenuOpen}
        onToggleProjectMenu={() => setIsProjectMenuOpen(prev => !prev)}
        isProjectClosed={isProjectClosed}
        onOpenPrint={() => setIsPrintOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Full-Height Left Project Drawer Menu (slides left -> right) */}
      <ProjectSidebarDrawer
        isOpen={isProjectMenuOpen}
        onClose={() => setIsProjectMenuOpen(false)}
        isProjectClosed={isProjectClosed}
        projectTitle={title}
        projectDescription={projectDescription}
        hasUnsavedChanges={hasUnsavedChanges}
        saveSuccess={saveSuccess}
        hasSavedProjectInStorage={!!savedProjectMeta}
        savedProjectTitle={savedProjectMeta?.title}
        databases={databases}
        tables={tables}
        tableCountsByDb={databases.reduce<Record<string, number>>((acc, db) => {
          acc[db.id] = tables.filter(t => t.databaseId === db.id).length;
          return acc;
        }, {})}
        tablesCount={tables.length}
        viewsCount={views.length}
        stepsCount={steps.length}
        activeTab={activeTab}
        isTimelineOpen={isTimelineOpen}
        onCreateProject={handleNewProject}
        onSaveProject={handleSaveProject}
        onCloseProject={handleCloseProject}
        onOpenSavedProject={handleOpenSavedProject}
        onAddDatabase={handleOpenCreateDatabase}
        onRequestDeleteDatabase={requestDeleteDatabase}
        onAddTable={handleQuickCreateTable}
        onRequestDeleteTable={tbl => requestDeleteTable(tbl.id)}
        onSelectErdView={() => setActiveTab('erd')}
        onSelectErModelView={() => setActiveTab('er_model')}
        onSelectSimulatorView={() => {
          if (activeTab !== 'simulator') {
            handleRunSimulation();
          } else {
            setActiveTab('simulator');
          }
        }}
        onToggleTimeline={() => {
          if (activeTab !== 'erd') {
            setActiveTab('erd');
            setIsTimelineOpen(true);
          } else {
            setIsTimelineOpen(prev => !prev);
          }
        }}
        onOpenViews={() => handleOpenViewModal({ create: views.length === 0 })}
        onOpenSqlImport={() => setIsSqlImportOpen(true)}
        onOpenExport={() => {
          setExportInitialTab('sql');
          setIsExportOpen(true);
        }}
        onOpenPrint={() => setIsPrintOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Closed Project Workspace State */}
      {isProjectClosed && (
        <div className="absolute inset-0 top-14 z-20 flex items-center justify-center p-6 canvas-dots bg-slate-100/95 dark:bg-slate-950/95">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-black text-2xl shadow-md">
              R
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Proyecto cerrado
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No hay ningún proyecto abierto actualmente. Puedes crear un nuevo diagrama ER o abrir el último proyecto guardado.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleNewProject}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-sm transition-all cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Crear nuevo proyecto</span>
              </button>
              {savedProjectMeta && (
                <button
                  type="button"
                  onClick={handleOpenSavedProject}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4 text-amber-500" />
                  <span className="truncate">Abrir guardado: {savedProjectMeta.title}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Database Simulation Tab (In-Memory SQL Console & Created Tables Explorer) */}
      {!isProjectClosed && activeTab === 'simulator' && (
        <DatabaseSimulator
          key={simulationKey}
          schema={currentSchema}
          views={views}
          activeStepIndex={activeStepIndex}
          onBackToDiagram={() => setActiveTab('erd')}
          onReRunSimulation={handleRunSimulation}
          onOpenViewModal={handleOpenViewModal}
          onDeleteView={handleDeleteView}
          onSyncViewFromSql={handleSyncViewFromSql}
          pendingQueryViewName={pendingQueryViewName}
          onConsumedPendingQueryView={() => setPendingQueryViewName(null)}
          onFullScriptOpenChange={setIsFullScriptOpen}
          onScriptConfigChange={setCompleteScriptConfig}
          isDark={isDark}
        />
      )}

      {/* Conceptual Entity-Relationship Model View (Chen Notation) */}
      {!isProjectClosed && activeTab === 'er_model' && (
        <EntityRelationModelView
          title={title}
          databases={databases}
          tables={tables}
          relationships={relationships}
          views={views}
          isDark={isDark}
          onBackToDiagram={() => setActiveTab('erd')}
          initialConfig={erModelConfig}
          onConfigChange={setErModelConfig}
        />
      )}

      {/* Floating Left Toolbar, Zoom Bar & Minimap (only in ERD canvas view when a project is open) */}
      {!isProjectClosed && activeTab === 'erd' && (
        <>
          <Toolbar
            activeTool={isSpacePressed ? 'pan' : activeTool}
            onSelectTool={handleSelectTool}
            onOpenSqlImport={() => setIsSqlImportOpen(true)}
            onOpenTemplates={handleOpenTemplates}
            onOpenCreateDatabase={handleOpenCreateDatabase}
            onOpenViews={() => handleOpenViewModal({ create: views.length === 0 })}
            viewsCount={views.length}
            isTimelineOpen={isTimelineOpen}
            onToggleTimeline={() => setIsTimelineOpen(!isTimelineOpen)}
            canCreateTable={!isProjectClosed && databases.length > 0}
          />

          <ZoomBar
            zoom={zoom}
            onZoomIn={() => setZoom(prev => Math.min(prev * 1.15, 2.5))}
            onZoomOut={() => setZoom(prev => Math.max(prev * 0.85, 0.2))}
            onResetZoom={() => setZoom(1)}
            onFitToScreen={handleFitToScreen}
            showMinimap={showMinimap}
            onToggleMinimap={() => setShowMinimap(!showMinimap)}
            fontSizePercent={fontSizePercent}
            onIncreaseFontSize={handleIncreaseFontSize}
            onDecreaseFontSize={handleDecreaseFontSize}
            onResetFontSize={handleResetFontSize}
          />

          {showMinimap && (
            <Minimap
              tables={tables}
              stickies={stickies}
              frames={frames}
              pan={pan}
              zoom={zoom}
              canvasWidth={canvasSize.width}
              canvasHeight={canvasSize.height}
              onPanChange={setPan}
            />
          )}

          <CanvasScrollbars
            tables={tables}
            stickies={stickies}
            frames={frames}
            pan={pan}
            zoom={zoom}
            canvasWidth={canvasSize.width}
            canvasHeight={canvasSize.height}
            fontScale={fontSizePercent / 100}
            onPanChange={setPan}
          />
        </>
      )}

      {/* Interactive Whiteboard Canvas */}
      {(() => {
        const fontScale = fontSizePercent / 100;
        const activeSelectedGroupIds = new Set<string>();
        selectedItems.forEach(item => {
          const gid = getItemGroupId(item.id, item.type);
          if (gid) activeSelectedGroupIds.add(gid);
        });
        if (selectedElement && selectedElement.type !== 'relation') {
          const gid = getItemGroupId(selectedElement.id, selectedElement.type);
          if (gid) activeSelectedGroupIds.add(gid);
        }

        const activeGroupBoxes = Array.from(activeSelectedGroupIds)
          .map(gid => {
            const box = getGroupBoundingBox(gid, tables, stickies, frames, fontScale);
            return box ? { groupId: gid, ...box } : null;
          })
          .filter((b): b is { groupId: string; x: number; y: number; width: number; height: number; count: number } => b !== null);

        return (
          <div
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
            onContextMenu={e => handleOpenContextMenu(e, 'canvas')}
            className={`w-full h-full canvas-dots relative overflow-hidden select-none ${
              resizingNode
                ? (resizingNode.handle === 'nw' || resizingNode.handle === 'se'
                    ? 'cursor-nwse-resize'
                    : resizingNode.handle === 'ne' || resizingNode.handle === 'sw'
                    ? 'cursor-nesw-resize'
                    : resizingNode.handle === 'n' || resizingNode.handle === 's'
                    ? 'cursor-ns-resize'
                    : 'cursor-ew-resize')
                : marqueeBox
                ? 'cursor-crosshair'
                : isPanning || isSpacePressed || activeTool === 'pan'
                ? (isPanning ? 'cursor-grabbing' : 'cursor-grab')
                : activeTool === 'table'
                ? 'cursor-copy'
                : activeTool === 'sticky'
                ? 'cursor-crosshair'
                : 'cursor-default'
            }`}
          >
            {/* World Space Container */}
            <div
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
              className="absolute left-0 top-0 w-0 h-0 pointer-events-none"
            >
              {/* Layer 1: Frames (Database panels at z-0, module frames at z-[2], elevated to z-[100] when style menu is open) */}
              <div className="relative pointer-events-auto">
                {frames.map(frame => {
                  const isSelected = isItemSelected(frame.id, 'frame');
                  const isGroupHighlighted = !!frame.groupId && activeSelectedGroupIds.has(frame.groupId) && !isSelected;
                  const isStyleMenuOpen = activePopup === 'frame_style_' + frame.id;
                  const isDbPanel = !!frame.databaseId;
                  const dbTableCount = isDbPanel ? tables.filter(t => t.databaseId === frame.databaseId).length : undefined;
                  const baseZ = isStyleMenuOpen ? 100 : isDbPanel ? 0 : 2;
                  return (
                    <div
                      key={frame.id}
                      style={{ zIndex: baseZ }}
                      className={`relative ${isStyleMenuOpen ? 'z-[100]' : isDbPanel ? 'z-0' : 'z-[2]'}`}
                      onContextMenu={e => handleOpenContextMenu(e, 'frame', frame.id)}
                      onMouseDown={e => {
                        // Allow creation tools (table, sticky, frame) to pass through cleanly to canvas click handler
                        if (activeTool === 'table' || activeTool === 'sticky' || activeTool === 'frame') {
                          return;
                        }
                        if (e.button === 1 || isSpacePressed || activeTool === 'pan') {
                          setIsPanning(true);
                          setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
                          return;
                        }
                        if (e.button !== 0) return;
                        if (activePopup && activePopup !== 'frame_style_' + frame.id) {
                          setActivePopup(null);
                        }
                        if (frame.databaseId && frame.databaseId !== activeDatabaseId) {
                          setActiveDatabaseId(frame.databaseId);
                        }
                        // Keep database panels ordered behind regular module frames
                        if (!isDbPanel) {
                          setFrames(prev => {
                            const target = prev.find(f => f.id === frame.id);
                            if (!target) return prev;
                            return [...prev.filter(f => f.id !== frame.id), target];
                          });
                        }
                        handleStartDragNode(frame.id, 'frame', e);
                      }}
                    >
                      <FrameCard
                        frame={frame}
                        isSelected={isSelected}
                        isGroupHighlighted={isGroupHighlighted}
                        tableCount={dbTableCount}
                        isActiveDatabase={isDbPanel && frame.databaseId === activeDatabaseId}
                        isOpenStyleMenu={isStyleMenuOpen}
                        onToggleStyleMenu={open => setActivePopup(open ? 'frame_style_' + frame.id : null)}
                        onSelect={e => {
                          if (activeTool === 'table' || activeTool === 'sticky' || activeTool === 'frame') return;
                          if (isSpacePressed || isPanning || activeTool === 'pan') return;
                          e.stopPropagation();
                          if (e.shiftKey) return;
                          if (activePopup && activePopup !== 'frame_style_' + frame.id) {
                            setActivePopup(null);
                          }
                          if (frame.databaseId && frame.databaseId !== activeDatabaseId) {
                            setActiveDatabaseId(frame.databaseId);
                          }
                          if (!isItemSelected(frame.id, 'frame') || selectedItems.length <= 1) {
                            selectSingleItem({ id: frame.id, type: 'frame' });
                          }
                          if (!isDbPanel) {
                            setFrames(prev => {
                              const target = prev.find(f => f.id === frame.id);
                              if (!target) return prev;
                              return [...prev.filter(f => f.id !== frame.id), target];
                            });
                          }
                        }}
                        onUpdate={handleUpdateFrame}
                        onDelete={requestDeleteFrame}
                        onStartResize={(handle, e) => handleStartResize(frame.id, 'frame', handle, e)}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Layer 2: SVG Relationships & Connectors - elevated to z-[50]/[100] when selected or relation context menu is open */}
              {(() => {
                const hasAnyRelPopup = relationships.some(r => activePopup === 'rel_menu_' + r.id);
                const hasSelectedRel = selectedElement?.type === 'relation';
                return (
                  <svg 
                    style={{ zIndex: hasAnyRelPopup ? 100 : hasSelectedRel ? 50 : 10 }}
                    className={`absolute left-0 top-0 overflow-visible w-[1px] h-[1px] pointer-events-auto ${hasAnyRelPopup ? 'z-[100]' : hasSelectedRel ? 'z-[50]' : 'z-10'}`}
                  >
                    {relationships.map(rel => {
                      const fromT = tables.find(t => t.id === rel.fromTableId);
                      const toT = tables.find(t => t.id === rel.toTableId);
                      const isMenuOpen = activePopup === 'rel_menu_' + rel.id;
                      return (
                        <ConnectorLine
                          key={rel.id}
                          relationship={rel}
                          fromTable={fromT}
                          toTable={toT}
                          isSelected={selectedElement?.id === rel.id}
                          isOpenMenu={isMenuOpen}
                          onToggleMenu={open => setActivePopup(open ? 'rel_menu_' + rel.id : null)}
                          onSelect={e => {
                            if (isSpacePressed || isPanning || activeTool === 'pan') return;
                            e.stopPropagation();
                            if (activePopup && activePopup !== 'rel_menu_' + rel.id) {
                              setActivePopup(null);
                            }
                            setSelectedElement({ id: rel.id, type: 'relation' });
                            setSelectedItems([]);
                          }}
                          onContextMenu={e => handleOpenContextMenu(e, 'relation', rel.id)}
                          onUpdate={handleUpdateRelation}
                          onDelete={requestDeleteRelation}
                          fontScale={fontScale}
                          zoom={zoom}
                        />
                      );
                    })}

                    {/* Live temporary connection preview line */}
                    {renderTemporaryConnector()}
                  </svg>
                );
              })()}

              {/* Layer 3: Sticky Notes - elevated to z-[100] when color picker is open */}
              <div className="relative pointer-events-auto">
                {stickies.map(sticky => {
                  const isSelected = isItemSelected(sticky.id, 'sticky');
                  const isGroupHighlighted = !!sticky.groupId && activeSelectedGroupIds.has(sticky.groupId) && !isSelected;
                  const isColorOpen = activePopup === 'sticky_color_' + sticky.id;
                  return (
                    <div
                      key={sticky.id}
                      style={{ zIndex: isColorOpen ? 100 : 15 }}
                      className={`relative ${isColorOpen ? 'z-[100]' : 'z-15'}`}
                      onContextMenu={e => handleOpenContextMenu(e, 'sticky', sticky.id)}
                      onMouseDown={e => {
                        if (e.button === 1 || isSpacePressed || activeTool === 'pan') {
                          setIsPanning(true);
                          setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
                          return;
                        }
                        if (e.button !== 0) return;
                        if (activePopup && activePopup !== 'sticky_color_' + sticky.id) {
                          setActivePopup(null);
                        }
                        // Bring clicked sticky to top of stickies
                        setStickies(prev => {
                          const target = prev.find(s => s.id === sticky.id);
                          if (!target) return prev;
                          return [...prev.filter(s => s.id !== sticky.id), target];
                        });
                        handleStartDragNode(sticky.id, 'sticky', e);
                      }}
                    >
                      <StickyNote
                        sticky={sticky}
                        isSelected={isSelected}
                        isGroupHighlighted={isGroupHighlighted}
                        isOpenColorPicker={isColorOpen}
                        onToggleColorPicker={open => setActivePopup(open ? 'sticky_color_' + sticky.id : null)}
                        onSelect={e => {
                          if (isSpacePressed || isPanning || activeTool === 'pan') return;
                          e.stopPropagation();
                          if (e.shiftKey || e.ctrlKey || e.metaKey) return;
                          if (activePopup && activePopup !== 'sticky_color_' + sticky.id) {
                            setActivePopup(null);
                          }
                          if (!isItemSelected(sticky.id, 'sticky') || selectedItems.length <= 1) {
                            selectSingleItem({ id: sticky.id, type: 'sticky' });
                          }
                          setStickies(prev => {
                            const target = prev.find(s => s.id === sticky.id);
                            if (!target) return prev;
                            return [...prev.filter(s => s.id !== sticky.id), target];
                          });
                        }}
                        onUpdate={handleUpdateSticky}
                        onDelete={requestDeleteSticky}
                        onStartResize={(handle, e) => handleStartResize(sticky.id, 'sticky', handle, e)}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Layer 4: Entity Tables - elevated to z-[100] when any dropdown is open */}
              <div className="relative pointer-events-auto">
                {tables.map(table => {
                  const isSelected = isItemSelected(table.id, 'table');
                  const isGroupHighlighted = !!table.groupId && activeSelectedGroupIds.has(table.groupId) && !isSelected;
                  const hasTablePopup = !!activePopup && activePopup.startsWith('table_') && activePopup.includes(table.id);
                  return (
                    <div
                      key={table.id}
                      style={{ zIndex: hasTablePopup ? 100 : 20 }}
                      className={`relative ${hasTablePopup ? 'z-[100]' : 'z-20'}`}
                      onContextMenu={e => handleOpenContextMenu(e, 'table', table.id)}
                      onMouseDown={e => {
                        if (e.button === 1 || isSpacePressed || activeTool === 'pan') {
                          setIsPanning(true);
                          setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
                          return;
                        }
                        if (e.button !== 0) return;
                        if (activePopup && !activePopup.includes(table.id)) {
                          setActivePopup(null);
                        }
                        // Bring clicked table to top of tables
                        setTables(prev => {
                          const target = prev.find(t => t.id === table.id);
                          if (!target) return prev;
                          return [...prev.filter(t => t.id !== table.id), target];
                        });
                        handleStartDragNode(table.id, 'table', e);
                      }}
                    >
                      <TableCard
                        table={table}
                        databases={databases}
                        fontScale={fontScale}
                        isSelected={isSelected}
                        isGroupHighlighted={isGroupHighlighted}
                        activePopupId={activePopup}
                        onSetActivePopup={setActivePopup}
                        onSelect={e => {
                          if (isSpacePressed || isPanning || activeTool === 'pan') return;
                          e.stopPropagation();
                          if (e.shiftKey || e.ctrlKey || e.metaKey) return;
                          if (activePopup && !activePopup.includes(table.id)) {
                            setActivePopup(null);
                          }
                          if (!isItemSelected(table.id, 'table') || selectedItems.length <= 1) {
                            selectSingleItem({ id: table.id, type: 'table' });
                          }
                          setTables(prev => {
                            const target = prev.find(t => t.id === table.id);
                            if (!target) return prev;
                            return [...prev.filter(t => t.id !== table.id), target];
                          });
                        }}
                        onUpdateTable={handleUpdateTable}
                        onDeleteTable={requestDeleteTable}
                        onDuplicateTable={handleDuplicateTable}
                        onStartConnection={handleStartConnection}
                        onEndConnection={handleEndConnection}
                        connectingSource={connectingSource}
                        onAddStepForTable={tblName => {
                          setSelectedTableForStep(tblName);
                          setIsAddStepOpen(true);
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Layer 5: Visual dashed outline around active selected groups (non-interactive overlay) */}
              {activeGroupBoxes.map(box => (
                <div
                  key={box.groupId}
                  style={{
                    transform: `translate3d(${box.x}px, ${box.y}px, 0)`,
                    width: box.width,
                    height: box.height,
                  }}
                  className="absolute left-0 top-0 rounded-2xl border-2 border-dashed border-indigo-400/75 dark:border-indigo-400/60 bg-indigo-500/[0.03] pointer-events-none z-[25]"
                >
                  <div className="absolute -top-6 right-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-semibold shadow-sm">
                    <Group className="w-3 h-3" />
                    <span>Grupo ({box.count})</span>
                  </div>
                </div>
              ))}

              {/* Layer 6: Shift+Drag Marquee Selection Box */}
              {marqueeBox && (
                <div
                  style={{
                    transform: `translate3d(${Math.min(marqueeBox.startX, marqueeBox.currentX)}px, ${Math.min(marqueeBox.startY, marqueeBox.currentY)}px, 0)`,
                    width: Math.abs(marqueeBox.currentX - marqueeBox.startX),
                    height: Math.abs(marqueeBox.currentY - marqueeBox.startY),
                  }}
                  className="absolute left-0 top-0 border-2 border-amber-500 bg-amber-400/15 rounded-md pointer-events-none z-[30]"
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* Database Evolution Timeline Bar (only in ERD canvas view when a project is open) */}
      {!isProjectClosed && activeTab === 'erd' && (
        <TimelineBar
          steps={steps}
          activeStepIndex={activeStepIndex}
          onSelectStep={handleSelectStep}
          onOpenAddStep={() => {
            setSelectedTableForStep(undefined);
            setIsAddStepOpen(true);
          }}
          onOpenMigrationsSql={() => {
            setExportInitialTab('timeline');
            setIsExportOpen(true);
          }}
          isOpen={isTimelineOpen}
          onToggleOpen={() => setIsTimelineOpen(!isTimelineOpen)}
        />
      )}

      {/* Modal: New Evolution Step */}
      <AddStepModal
        isOpen={isAddStepOpen}
        onClose={() => setIsAddStepOpen(false)}
        tables={tables}
        currentStepCount={steps.length}
        initialTableName={selectedTableForStep}
        onSaveStep={handleSaveStep}
      />

      {/* Modal: Export & Migrations SQL */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        schema={currentSchema}
        steps={steps}
        initialTab={exportInitialTab}
        onImportJson={handleApplySchema}
      />

      {/* Modal: SQL DDL to ER Diagram Generator */}
      <SqlImportModal
        isOpen={isSqlImportOpen}
        onClose={() => setIsSqlImportOpen(false)}
        onImport={handleImportSql}
      />

      {/* Modal: Templates Gallery */}
      <TemplatesModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onSelectTemplate={handleApplySchema}
      />

      {/* Modal: Create Database */}
      <CreateDatabaseModal
        isOpen={isCreateDbOpen}
        onClose={() => {
          setIsCreateDbOpen(false);
          setIsFirstDbPrompt(false);
        }}
        onCreateDatabase={handleCreateDatabase}
        isFirstDatabase={isFirstDbPrompt}
      />

      {/* Modal: Confirm Unsaved Changes Warning (New Project or Close Project) */}
      <ConfirmNewProjectModal
        isOpen={isConfirmNewProjectOpen}
        actionType={confirmProjectAction}
        onClose={() => setIsConfirmNewProjectOpen(false)}
        onSaveAndCreateNew={() => {
          handleSaveProject();
          setIsConfirmNewProjectOpen(false);
          if (confirmProjectAction === 'close') {
            executeCloseProject();
          } else {
            setCreateProjectInitialMode('blank');
            setIsCreateProjectOpen(true);
          }
        }}
        onDiscardAndCreateNew={() => {
          setIsConfirmNewProjectOpen(false);
          if (confirmProjectAction === 'close') {
            executeCloseProject();
          } else {
            setCreateProjectInitialMode('blank');
            setIsCreateProjectOpen(true);
          }
        }}
      />

      {/* Modal: Create Project (Blank or Template) */}
      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onCreateProject={handleCreateProject}
        initialMode={createProjectInitialMode}
      />

      {/* Modal: Create / Modify SQL Views */}
      <ViewEditorModal
        isOpen={viewModalState.isOpen}
        onClose={() => setViewModalState(prev => ({ ...prev, isOpen: false }))}
        schema={currentSchema}
        views={views}
        initialViewId={viewModalState.viewId}
        initialCreate={viewModalState.create}
        initialSql={viewModalState.initialSql}
        onSaveView={handleSaveView}
        onDeleteView={handleDeleteView}
        onQueryViewInSimulator={handleQueryViewInSimulator}
      />
      {/* Modal: Unified Confirm Delete Warning (Database, Table, Panel, Note, Relation, Selection) */}
      <ConfirmDeleteModal
        target={pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmPendingDelete}
      />

      {/* Modal: Unified Rename Element (Table, Database, Panel, Sticky Note, Relationship) */}
      <RenameElementModal
        target={pendingRename}
        onClose={() => setPendingRename(null)}
        onConfirm={handleConfirmRename}
      />

      {/* Canvas Right-Click Context Menu */}
      {!isProjectClosed && contextMenu && activeTab === 'erd' && (() => {
        const targetGroupId =
          contextMenu.targetType !== 'canvas' &&
          contextMenu.targetType !== 'relation' &&
          contextMenu.targetId
            ? getItemGroupId(contextMenu.targetId, contextMenu.targetType)
            : undefined;

        const targetGroupSize = targetGroupId
          ? tables.filter(t => t.groupId === targetGroupId).length +
            stickies.filter(s => s.groupId === targetGroupId).length +
            frames.filter(f => f.groupId === targetGroupId).length
          : 0;

        const hasAnyGroupedSelected =
          !!targetGroupId ||
          selectedItems.some(item => !!getItemGroupId(item.id, item.type));

        const targetTable =
          contextMenu.targetType === 'table' && contextMenu.targetId
            ? tables.find(t => t.id === contextMenu.targetId)
            : undefined;

        const targetSticky =
          contextMenu.targetType === 'sticky' && contextMenu.targetId
            ? stickies.find(s => s.id === contextMenu.targetId)
            : undefined;

        const targetFrame =
          contextMenu.targetType === 'frame' && contextMenu.targetId
            ? frames.find(f => f.id === contextMenu.targetId)
            : undefined;

        const targetDatabase =
          targetFrame?.databaseId
            ? databases.find(d => d.id === targetFrame.databaseId)
            : undefined;

        const frameContainedCount = targetFrame
          ? getItemsInsideFrame(targetFrame, tables, stickies, frames, fontSizePercent / 100).length
          : 0;

        const targetLabel = targetTable?.name || targetFrame?.title;

        return (
          <CanvasContextMenu
            menu={contextMenu}
            selectedCount={selectedItems.length}
            canGroup={selectedItems.length >= 2}
            canUngroup={hasAnyGroupedSelected}
            canCreateTable={!isProjectClosed && databases.length > 0}
            targetGroupId={targetGroupId}
            targetGroupSize={targetGroupSize}
            isTargetDatabasePanel={!!targetFrame?.databaseId}
            targetDatabaseName={targetDatabase?.name}
            targetLabel={targetLabel}
            frameContainedCount={frameContainedCount}
            onClose={() => setContextMenu(null)}
            onGroup={handleGroupSelected}
            onUngroup={handleUngroupSelected}
            onSelectGroup={targetGroupId ? () => handleSelectGroup(targetGroupId) : undefined}
            onSelectFrameContents={targetFrame ? () => handleSelectFrameContents(targetFrame.id) : undefined}
            onRequestDeleteDatabase={
              targetDatabase ? () => requestDeleteDatabase(targetDatabase) : undefined
            }
            onRenameTarget={
              contextMenu.targetType !== 'canvas' && contextMenu.targetId
                ? () => requestRenameElement(contextMenu.targetType as GroupableNodeType | 'relation', contextMenu.targetId!)
                : undefined
            }
            onSelectAll={handleSelectAll}
            onDuplicateTarget={
              targetTable
                ? () => handleDuplicateTable(targetTable)
                : targetSticky
                ? () => handleDuplicateSticky(targetSticky)
                : undefined
            }
            onDeleteSelected={requestDeleteSelected}
            onAddStepForTable={
              targetTable
                ? () => {
                    setSelectedTableForStep(targetTable.name);
                    setIsAddStepOpen(true);
                  }
                : undefined
            }
            onCreateTableHere={() => createTableAtWorldPos(contextMenu.worldX, contextMenu.worldY)}
            onCreateStickyHere={() => createStickyAtWorldPos(contextMenu.worldX, contextMenu.worldY)}
            onCreateFrameHere={() => createFrameAtWorldPos(contextMenu.worldX, contextMenu.worldY)}
            onFitToScreen={handleFitToScreen}
          />
        );
      })()}

      {/* Floating Font Size Toast Feedback */}
      {fontSizeToast && fontSizeToast.visible && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300">
          <div className="bg-slate-900/90 dark:bg-slate-800/95 text-white backdrop-blur-md px-4 py-2 rounded-full shadow-2xl border border-slate-700/60 flex items-center gap-2.5 text-xs font-semibold">
            <Type className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{fontSizeToast.message}</span>
            <span className="text-[10px] text-slate-400 font-mono bg-slate-800 dark:bg-slate-700 px-1.5 py-0.5 rounded border border-slate-600/50">
              Ctrl + / Ctrl -
            </span>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Help Modal (F1 / ? / Ctrl+/) */}
      <ShortcutsHelpModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Print Active Window Modal (Ctrl+P) */}
      <PrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        activeTab={activeTab}
        isFullScriptActive={activeTab === 'simulator' && isFullScriptOpen}
        completeScriptConfig={completeScriptConfig}
        schema={currentSchema}
        activeStepIndex={activeStepIndex}
        isDark={isDark}
        erModelConfig={erModelConfig}
      />

      {/* Global Hover Shortcut Tooltip Portal */}
      <GlobalShortcutTooltip />
    </div>
  );
}
