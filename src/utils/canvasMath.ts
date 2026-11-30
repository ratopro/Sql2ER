import { TableNode, DatabaseItem, FrameNode, TableThemeColor } from '../types/erd';

export const TABLE_WIDTH = 380;
export const HEADER_HEIGHT = 44;
export const COL_HEADER_HEIGHT = 22;
export const ROW_HEIGHT = 36;
export const FOOTER_HEIGHT = 36;

// Database container panel layout constants
export const DB_PANEL_PADDING_X = 48;
export const DB_PANEL_PADDING_TOP = 64;
export const DB_PANEL_PADDING_BOTTOM = 48;
export const DB_PANEL_MIN_WIDTH = 540;
export const DB_PANEL_MIN_HEIGHT = 400;
export const DB_PANEL_GAP = 100;

export const DB_THEME_PANEL_STYLES: Record<TableThemeColor, { borderColor: string; bgColor: string }> = {
  indigo: { borderColor: '#6366f1', bgColor: 'rgba(99, 102, 241, 0.05)' },
  purple: { borderColor: '#a855f7', bgColor: 'rgba(168, 85, 247, 0.05)' },
  emerald: { borderColor: '#10b981', bgColor: 'rgba(16, 185, 129, 0.05)' },
  amber: { borderColor: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.06)' },
  rose: { borderColor: '#f43f5e', bgColor: 'rgba(244, 63, 94, 0.05)' },
  cyan: { borderColor: '#06b6d4', bgColor: 'rgba(6, 182, 212, 0.05)' },
  slate: { borderColor: '#64748b', bgColor: 'rgba(100, 116, 139, 0.06)' },
  teal: { borderColor: '#14b8a6', bgColor: 'rgba(20, 184, 166, 0.05)' },
};

export function getTableHeight(table: TableNode, scaleMultiplier: number = 1): number {
  const header = Math.round(HEADER_HEIGHT * scaleMultiplier);
  const colHeader = Math.round(COL_HEADER_HEIGHT * scaleMultiplier);
  const row = Math.round(ROW_HEIGHT * scaleMultiplier);
  const footer = Math.round(FOOTER_HEIGHT * scaleMultiplier);
  return header + colHeader + table.columns.length * row + footer;
}

export function getColumnYOffset(table: TableNode, columnId?: string, scaleMultiplier: number = 1): number {
  if (!columnId) return getTableHeight(table, scaleMultiplier) / 2;
  const index = table.columns.findIndex(c => c.id === columnId);
  if (index === -1) return getTableHeight(table, scaleMultiplier) / 2;
  const header = Math.round(HEADER_HEIGHT * scaleMultiplier);
  const colHeader = Math.round(COL_HEADER_HEIGHT * scaleMultiplier);
  const row = Math.round(ROW_HEIGHT * scaleMultiplier);
  return header + colHeader + index * row + row / 2;
}

export interface Point {
  x: number;
  y: number;
}

export interface ConnectorEndpoints {
  start: Point;
  end: Point;
  startSide: 'left' | 'right' | 'top' | 'bottom';
  endSide: 'left' | 'right' | 'top' | 'bottom';
}

export function computeConnectorEndpoints(
  fromTable: TableNode,
  toTable: TableNode,
  fromColId?: string,
  toColId?: string,
  scaleMultiplier: number = 1
): ConnectorEndpoints {
  const fromWidth = (fromTable.width || TABLE_WIDTH) * scaleMultiplier;
  const toWidth = (toTable.width || TABLE_WIDTH) * scaleMultiplier;
  const fromHeight = getTableHeight(fromTable, scaleMultiplier);
  const toHeight = getTableHeight(toTable, scaleMultiplier);

  const fromCenter = { x: fromTable.x + fromWidth / 2, y: fromTable.y + fromHeight / 2 };
  const toCenter = { x: toTable.x + toWidth / 2, y: toTable.y + toHeight / 2 };

  const dx = toCenter.x - fromCenter.x;
  const dy = toCenter.y - fromCenter.y;

  const fromY = fromTable.y + getColumnYOffset(fromTable, fromColId, scaleMultiplier);
  const toY = toTable.y + getColumnYOffset(toTable, toColId, scaleMultiplier);

  // Determine optimal sides based on relative position
  if (Math.abs(dx) > Math.abs(dy) * 0.7) {
    if (dx > 0) {
      // from is to the left of to
      return {
        start: { x: fromTable.x + fromWidth, y: fromY },
        end: { x: toTable.x, y: toY },
        startSide: 'right',
        endSide: 'left',
      };
    } else {
      // from is to the right of to
      return {
        start: { x: fromTable.x, y: fromY },
        end: { x: toTable.x + toWidth, y: toY },
        startSide: 'left',
        endSide: 'right',
      };
    }
  } else {
    // Mostly vertical alignment
    if (dy > 0) {
      // from is above to
      return {
        start: { x: fromCenter.x, y: fromTable.y + fromHeight },
        end: { x: toCenter.x, y: toTable.y },
        startSide: 'bottom',
        endSide: 'top',
      };
    } else {
      // from is below to
      return {
        start: { x: fromCenter.x, y: fromTable.y },
        end: { x: toCenter.x, y: toTable.y + toHeight },
        startSide: 'top',
        endSide: 'bottom',
      };
    }
  }
}

export function generateSmoothBezier(
  start: Point,
  end: Point,
  startSide: 'left' | 'right' | 'top' | 'bottom',
  endSide: 'left' | 'right' | 'top' | 'bottom',
  customP1?: Point,
  customP2?: Point
): { path: string; mid: Point; p1: Point; p2: Point } {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  const curvature = Math.min(Math.max(distance * 0.4, 40), 160);

  let defaultCp1 = { ...start };
  let defaultCp2 = { ...end };

  if (startSide === 'right') defaultCp1.x += curvature;
  if (startSide === 'left') defaultCp1.x -= curvature;
  if (startSide === 'bottom') defaultCp1.y += curvature;
  if (startSide === 'top') defaultCp1.y -= curvature;

  if (endSide === 'right') defaultCp2.x += curvature;
  if (endSide === 'left') defaultCp2.x -= curvature;
  if (endSide === 'bottom') defaultCp2.y += curvature;
  if (endSide === 'top') defaultCp2.y -= curvature;

  // Compute final cubic Bezier control points (cp1, cp2) smoothly
  let cp1 = { ...defaultCp1 };
  let cp2 = { ...defaultCp2 };

  if (customP1 && customP2) {
    // Both handles customized: solve the 2x2 system so curve passes smoothly through customP1 at t=1/3 and customP2 at t=2/3
    const R1x = 27 * customP1.x - 8 * start.x - end.x;
    const R1y = 27 * customP1.y - 8 * start.y - end.y;
    const R2x = 27 * customP2.x - start.x - 8 * end.x;
    const R2y = 27 * customP2.y - start.y - 8 * end.y;

    cp1 = {
      x: Math.round((2 * R1x - R2x) / 18),
      y: Math.round((2 * R1y - R2y) / 18),
    };
    cp2 = {
      x: Math.round((2 * R2x - R1x) / 18),
      y: Math.round((2 * R2y - R1y) / 18),
    };
  } else if (customP1) {
    // Only handle 1 customized: curve passes through customP1 at t=1/3 with default cp2
    cp1 = {
      x: Math.round((27 * customP1.x - 8 * start.x - 6 * defaultCp2.x - end.x) / 12),
      y: Math.round((27 * customP1.y - 8 * start.y - 6 * defaultCp2.y - end.y) / 12),
    };
  } else if (customP2) {
    // Only handle 2 customized: curve passes through customP2 at t=2/3 with default cp1
    cp2 = {
      x: Math.round((27 * customP2.x - start.x - 6 * defaultCp1.x - 8 * end.x) / 12),
      y: Math.round((27 * customP2.y - start.y - 6 * defaultCp1.y - 8 * end.y) / 12),
    };
  }

  // Consistent cubic Bezier evaluator
  const evalBezier = (t: number): Point => {
    const t1 = 1 - t;
    return {
      x: Math.round(t1 * t1 * t1 * start.x + 3 * t1 * t1 * t * cp1.x + 3 * t1 * t * t * cp2.x + t * t * t * end.x),
      y: Math.round(t1 * t1 * t1 * start.y + 3 * t1 * t1 * t * cp1.y + 3 * t1 * t * t * cp2.y + t * t * t * end.y),
    };
  };

  const p1 = customP1 ? { ...customP1 } : evalBezier(0.33);
  const p2 = customP2 ? { ...customP2 } : evalBezier(0.67);
  const mid = evalBezier(0.5);

  const path = `M ${start.x} ${start.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${end.x} ${end.y}`;

  return { path, mid, p1, p2 };
}

export function computeFitToScreen(
  tables: TableNode[],
  stickies: { x: number; y: number; width: number; height: number }[],
  containerWidth: number,
  containerHeight: number,
  frames: { x: number; y: number; width: number; height: number }[] = []
): { pan: Point; zoom: number } {
  const allElements = [
    ...tables.map(t => ({ x: t.x, y: t.y, width: t.width || TABLE_WIDTH, height: getTableHeight(t) })),
    ...stickies.map(s => ({ x: s.x, y: s.y, width: s.width, height: s.height })),
    ...frames.map(f => ({ x: f.x, y: f.y, width: f.width, height: f.height })),
  ];

  if (allElements.length === 0) {
    return { pan: { x: 100, y: 100 }, zoom: 1 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  allElements.forEach(el => {
    minX = Math.min(minX, el.x);
    minY = Math.min(minY, el.y);
    maxX = Math.max(maxX, el.x + el.width);
    maxY = Math.max(maxY, el.y + el.height);
  });

  const padding = 120;
  const contentWidth = maxX - minX + padding * 2;
  const contentHeight = maxY - minY + padding * 2;

  const zoomX = containerWidth / contentWidth;
  const zoomY = containerHeight / contentHeight;
  const zoom = Math.min(Math.max(Math.min(zoomX, zoomY), 0.3), 1.4);

  const centerX = minX + (maxX - minX) / 2;
  const centerY = minY + (maxY - minY) / 2;

  const panX = containerWidth / 2 - centerX * zoom;
  const panY = containerHeight / 2 - centerY * zoom;

  return { pan: { x: panX, y: panY }, zoom };
}

/**
 * Computes exact bounding box required to wrap all tables belonging to a database with panel margins.
 */
export function getDatabaseContentBounds(
  dbTables: TableNode[],
  scaleMultiplier: number = 1
): { left: number; top: number; right: number; bottom: number } | null {
  if (dbTables.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const t of dbTables) {
    const tw = (t.width || TABLE_WIDTH) * scaleMultiplier;
    const th = getTableHeight(t, scaleMultiplier);
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + tw);
    maxY = Math.max(maxY, t.y + th);
  }

  return {
    left: Math.round(minX - DB_PANEL_PADDING_X),
    top: Math.round(minY - DB_PANEL_PADDING_TOP),
    right: Math.round(maxX + DB_PANEL_PADDING_X),
    bottom: Math.round(maxY + DB_PANEL_PADDING_BOTTOM),
  };
}

/**
 * Creates a dedicated canvas panel (FrameNode) for a DatabaseItem,
 * wrapping its tables if present or placing it cleanly to the right of existing panels.
 */
export function createDatabasePanelFrame(
  db: DatabaseItem,
  existingFrames: FrameNode[],
  existingTables: TableNode[],
  scaleMultiplier: number = 1
): FrameNode {
  const style = DB_THEME_PANEL_STYLES[db.color] || DB_THEME_PANEL_STYLES.indigo;
  const dbTables = existingTables.filter(t => t.databaseId === db.id);
  const contentBounds = getDatabaseContentBounds(dbTables, scaleMultiplier);

  let x = 80;
  let y = 80;
  let width = DB_PANEL_MIN_WIDTH;
  let height = DB_PANEL_MIN_HEIGHT;

  if (contentBounds) {
    x = contentBounds.left;
    y = contentBounds.top;
    width = Math.max(DB_PANEL_MIN_WIDTH, contentBounds.right - contentBounds.left);
    height = Math.max(DB_PANEL_MIN_HEIGHT, contentBounds.bottom - contentBounds.top);
  } else {
    // Place neatly to the right of all existing frames and tables without overlapping
    let maxRight = -Infinity;
    let alignedTop = Infinity;

    for (const f of existingFrames) {
      maxRight = Math.max(maxRight, f.x + f.width);
      alignedTop = Math.min(alignedTop, f.y);
    }
    for (const t of existingTables) {
      const tw = (t.width || TABLE_WIDTH) * scaleMultiplier;
      maxRight = Math.max(maxRight, t.x + tw);
      alignedTop = Math.min(alignedTop, t.y - DB_PANEL_PADDING_TOP);
    }

    if (maxRight !== -Infinity) {
      x = Math.round(maxRight + DB_PANEL_GAP);
      y = Math.round(alignedTop !== Infinity ? alignedTop : 80);
    }
  }

  return {
    id: `db_panel_${db.id}`,
    databaseId: db.id,
    title: db.name,
    x,
    y,
    width,
    height,
    color: db.color,
    borderColor: style.borderColor,
    bgColor: style.bgColor,
    borderWidth: 2,
    borderStyle: 'solid',
  };
}

/**
 * Adjusts every database panel so that:
 * 1. No table belonging to that database can ever sit outside the panel's margins.
 * 2. The panel dynamically expands and contracts to fit its contained tables smoothly.
 */
export function fitDatabasePanelsToTables(
  frames: FrameNode[],
  tables: TableNode[],
  scaleMultiplier: number = 1
): FrameNode[] {
  let changed = false;

  const nextFrames = frames.map(frame => {
    if (!frame.databaseId) return frame;

    const dbTables = tables.filter(t => t.databaseId === frame.databaseId);
    const bounds = getDatabaseContentBounds(dbTables, scaleMultiplier);

    if (!bounds) {
      const nextW = Math.max(DB_PANEL_MIN_WIDTH, frame.width);
      const nextH = Math.max(DB_PANEL_MIN_HEIGHT, frame.height);
      if (nextW === frame.width && nextH === frame.height) return frame;
      changed = true;
      return { ...frame, width: nextW, height: nextH };
    }

    const contentW = bounds.right - bounds.left;
    const contentH = bounds.bottom - bounds.top;

    let nextX: number;
    let nextW: number;
    if (contentW >= DB_PANEL_MIN_WIDTH) {
      nextX = bounds.left;
      nextW = contentW;
    } else {
      // Keep minimum panel width while smoothly following only when table reaches margin
      nextX = Math.round(Math.min(Math.max(frame.x, bounds.right - DB_PANEL_MIN_WIDTH), bounds.left));
      nextW = DB_PANEL_MIN_WIDTH;
    }

    let nextY: number;
    let nextH: number;
    if (contentH >= DB_PANEL_MIN_HEIGHT) {
      nextY = bounds.top;
      nextH = contentH;
    } else {
      nextY = Math.round(Math.min(Math.max(frame.y, bounds.bottom - DB_PANEL_MIN_HEIGHT), bounds.top));
      nextH = DB_PANEL_MIN_HEIGHT;
    }

    if (
      nextX === frame.x &&
      nextY === frame.y &&
      nextW === frame.width &&
      nextH === frame.height
    ) {
      return frame;
    }

    changed = true;
    return {
      ...frame,
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
    };
  });

  return changed ? nextFrames : frames;
}

/**
 * Ensures every DatabaseItem has a linked database panel frame and fits all panels to their tables.
 */
export function ensureDatabasePanels(
  databases: DatabaseItem[],
  frames: FrameNode[],
  tables: TableNode[],
  scaleMultiplier: number = 1
): FrameNode[] {
  const result = [...frames];

  for (const db of databases) {
    const exists = result.some(f => f.databaseId === db.id);
    if (!exists) {
      const newPanel = createDatabasePanelFrame(db, result, tables, scaleMultiplier);
      // Place database panels before regular module frames so module frames stay on top
      result.unshift(newPanel);
    }
  }

  return fitDatabasePanelsToTables(result, tables, scaleMultiplier);
}

/**
 * Computes a valid position strictly inside a database panel's margins for a newly created
 * or newly reassigned table.
 */
export function clampTablePositionInDatabasePanel(
  desiredX: number,
  desiredY: number,
  table: TableNode,
  panel: FrameNode,
  existingDbTables: TableNode[],
  scaleMultiplier: number = 1
): { x: number; y: number } {
  const tw = (table.width || TABLE_WIDTH) * scaleMultiplier;
  const th = getTableHeight(table, scaleMultiplier);

  const minX = panel.x + DB_PANEL_PADDING_X;
  const minY = panel.y + DB_PANEL_PADDING_TOP;
  const maxX = Math.max(minX, panel.x + panel.width - DB_PANEL_PADDING_X - tw);
  const maxY = Math.max(minY, panel.y + panel.height - DB_PANEL_PADDING_BOTTOM - th);

  const isInsidePanel =
    desiredX >= panel.x &&
    desiredX <= panel.x + panel.width &&
    desiredY >= panel.y &&
    desiredY <= panel.y + panel.height;

  if (isInsidePanel) {
    return {
      x: Math.round(Math.min(Math.max(desiredX, minX), maxX)),
      y: Math.round(Math.min(Math.max(desiredY, minY), maxY)),
    };
  }

  // User clicked outside the panel (or moved table to another DB): place neatly inside the panel without overlapping
  if (existingDbTables.length === 0) {
    return { x: Math.round(minX), y: Math.round(minY) };
  }

  let rightMost = minX;
  let alignedY = minY;
  for (const t of existingDbTables) {
    const tRight = t.x + (t.width || TABLE_WIDTH) * scaleMultiplier;
    if (tRight > rightMost) {
      rightMost = tRight;
      alignedY = t.y;
    }
  }
  return {
    x: Math.round(rightMost + 40),
    y: Math.round(Math.max(minY, alignedY)),
  };
}

export interface MovingNodeSnapshot {
  id: string;
  startX: number;
  startY: number;
}

/**
 * Strips groupId from any group that ends up with fewer than 2 elements across tables, stickies, and frames.
 */
export function cleanupSingletonGroups(
  tables: TableNode[],
  stickies: import('../types/erd').StickyNode[],
  frames: FrameNode[]
): {
  tables: TableNode[];
  stickies: import('../types/erd').StickyNode[];
  frames: FrameNode[];
} {
  const counts = new Map<string, number>();
  const bump = (gid?: string) => {
    if (!gid) return;
    counts.set(gid, (counts.get(gid) || 0) + 1);
  };

  tables.forEach(t => bump(t.groupId));
  stickies.forEach(s => bump(s.groupId));
  frames.forEach(f => bump(f.groupId));

  const validGroup = (gid?: string) => (gid && (counts.get(gid) || 0) >= 2 ? gid : undefined);

  return {
    tables: tables.map(t => (t.groupId !== validGroup(t.groupId) ? { ...t, groupId: undefined } : t)),
    stickies: stickies.map(s => (s.groupId !== validGroup(s.groupId) ? { ...s, groupId: undefined } : s)),
    frames: frames.map(f => (f.groupId !== validGroup(f.groupId) ? { ...f, groupId: undefined } : f)),
  };
}

/**
 * Finds all tables, stickies, and regular module frames spatially/logically inside a given frame.
 */
export function getItemsInsideFrame(
  frame: FrameNode,
  tables: TableNode[],
  stickies: import('../types/erd').StickyNode[],
  frames: FrameNode[],
  scaleMultiplier: number = 1
): import('../types/erd').CanvasSelectionItem[] {
  const fx1 = frame.x;
  const fy1 = frame.y;
  const fx2 = frame.x + frame.width;
  const fy2 = frame.y + frame.height;
  const items: import('../types/erd').CanvasSelectionItem[] = [];

  if (frame.databaseId) {
    tables
      .filter(t => t.databaseId === frame.databaseId)
      .forEach(t => items.push({ id: t.id, type: 'table' }));

    frames
      .filter(other => {
        if (other.id === frame.id || other.databaseId) return false;
        const cx = other.x + other.width / 2;
        const cy = other.y + other.height / 2;
        return cx >= fx1 && cx <= fx2 && cy >= fy1 && cy <= fy2;
      })
      .forEach(other => items.push({ id: other.id, type: 'frame' }));
  } else {
    tables
      .filter(t => {
        const tw = (t.width || TABLE_WIDTH) * scaleMultiplier;
        const th = getTableHeight(t, scaleMultiplier);
        const cx = t.x + tw / 2;
        const cy = t.y + th / 2;
        const centerInside = cx >= fx1 && cx <= fx2 && cy >= fy1 && cy <= fy2;
        const originInside = t.x >= fx1 - 10 && t.x <= fx2 && t.y >= fy1 - 10 && t.y <= fy2;
        return centerInside || originInside;
      })
      .forEach(t => items.push({ id: t.id, type: 'table' }));
  }

  stickies
    .filter(s => {
      const cx = s.x + s.width / 2;
      const cy = s.y + s.height / 2;
      const centerInside = cx >= fx1 && cx <= fx2 && cy >= fy1 && cy <= fy2;
      const originInside = s.x >= fx1 - 10 && s.x <= fx2 && s.y >= fy1 - 10 && s.y <= fy2;
      return centerInside || originInside;
    })
    .forEach(s => items.push({ id: s.id, type: 'sticky' }));

  return items;
}

/**
 * Resolves the complete set of tables, stickies, and frames that must move together when dragging
 * any element (or multi-selection):
 * - Includes all multi-selected items if the dragged item is part of the selection.
 * - Propagates transitively across shared `groupId` memberships.
 * - Any moving Database Panel always carries all its database tables, inner module frames, and inner stickies.
 * - Also computes optional Ctrl/Cmd module frame contents separately so toggling Ctrl mid-drag still works.
 */
export function collectLinkedMovingElements(
  seedItems: import('../types/erd').CanvasSelectionItem[],
  tables: TableNode[],
  stickies: import('../types/erd').StickyNode[],
  frames: FrameNode[],
  scaleMultiplier: number = 1
): {
  movingTables: MovingNodeSnapshot[];
  movingStickies: MovingNodeSnapshot[];
  movingFrames: MovingNodeSnapshot[];
  ctrlModuleTables: MovingNodeSnapshot[];
  ctrlModuleStickies: MovingNodeSnapshot[];
} {
  const tableIds = new Set<string>();
  const stickyIds = new Set<string>();
  const frameIds = new Set<string>();

  for (const item of seedItems) {
    if (item.type === 'table') tableIds.add(item.id);
    else if (item.type === 'sticky') stickyIds.add(item.id);
    else if (item.type === 'frame') frameIds.add(item.id);
  }

  // Fixed-point propagation across groups and database panels
  let changed = true;
  while (changed) {
    changed = false;

    // 1. Collect all groupIds referenced by currently moving nodes
    const activeGroups = new Set<string>();
    for (const t of tables) {
      if (tableIds.has(t.id) && t.groupId) activeGroups.add(t.groupId);
    }
    for (const s of stickies) {
      if (stickyIds.has(s.id) && s.groupId) activeGroups.add(s.groupId);
    }
    for (const f of frames) {
      if (frameIds.has(f.id) && f.groupId) activeGroups.add(f.groupId);
    }

    // 2. Pull every member of those groups into the moving set
    if (activeGroups.size > 0) {
      for (const t of tables) {
        if (t.groupId && activeGroups.has(t.groupId) && !tableIds.has(t.id)) {
          tableIds.add(t.id);
          changed = true;
        }
      }
      for (const s of stickies) {
        if (s.groupId && activeGroups.has(s.groupId) && !stickyIds.has(s.id)) {
          stickyIds.add(s.id);
          changed = true;
        }
      }
      for (const f of frames) {
        if (f.groupId && activeGroups.has(f.groupId) && !frameIds.has(f.id)) {
          frameIds.add(f.id);
          changed = true;
        }
      }
    }

    // 3. For every moving Database Panel, pull in all its database tables, inner module frames, and inner stickies
    for (const f of frames) {
      if (!frameIds.has(f.id) || !f.databaseId) continue;
      const inner = getItemsInsideFrame(f, tables, stickies, frames, scaleMultiplier);
      for (const child of inner) {
        if (child.type === 'table' && !tableIds.has(child.id)) {
          tableIds.add(child.id);
          changed = true;
        } else if (child.type === 'sticky' && !stickyIds.has(child.id)) {
          stickyIds.add(child.id);
          changed = true;
        } else if (child.type === 'frame' && !frameIds.has(child.id)) {
          frameIds.add(child.id);
          changed = true;
        }
      }
    }
  }

  // Optional Ctrl/Cmd contents for regular (non-DB) module frames being moved
  const ctrlTableIds = new Set<string>();
  const ctrlStickyIds = new Set<string>();
  for (const f of frames) {
    if (!frameIds.has(f.id) || f.databaseId) continue;
    const inner = getItemsInsideFrame(f, tables, stickies, frames, scaleMultiplier);
    for (const child of inner) {
      if (child.type === 'table' && !tableIds.has(child.id)) ctrlTableIds.add(child.id);
      if (child.type === 'sticky' && !stickyIds.has(child.id)) ctrlStickyIds.add(child.id);
    }
  }

  return {
    movingTables: tables.filter(t => tableIds.has(t.id)).map(t => ({ id: t.id, startX: t.x, startY: t.y })),
    movingStickies: stickies.filter(s => stickyIds.has(s.id)).map(s => ({ id: s.id, startX: s.x, startY: s.y })),
    movingFrames: frames.filter(f => frameIds.has(f.id)).map(f => ({ id: f.id, startX: f.x, startY: f.y })),
    ctrlModuleTables: tables.filter(t => ctrlTableIds.has(t.id)).map(t => ({ id: t.id, startX: t.x, startY: t.y })),
    ctrlModuleStickies: stickies.filter(s => ctrlStickyIds.has(s.id)).map(s => ({ id: s.id, startX: s.x, startY: s.y })),
  };
}

/**
 * Computes the visual bounding box wrapping all members of a given groupId.
 */
export function getGroupBoundingBox(
  groupId: string,
  tables: TableNode[],
  stickies: import('../types/erd').StickyNode[],
  frames: FrameNode[],
  scaleMultiplier: number = 1
): { x: number; y: number; width: number; height: number; count: number } | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let count = 0;

  for (const t of tables) {
    if (t.groupId !== groupId) continue;
    const tw = (t.width || TABLE_WIDTH) * scaleMultiplier;
    const th = getTableHeight(t, scaleMultiplier);
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + tw);
    maxY = Math.max(maxY, t.y + th);
    count++;
  }

  for (const s of stickies) {
    if (s.groupId !== groupId) continue;
    minX = Math.min(minX, s.x);
    minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x + s.width);
    maxY = Math.max(maxY, s.y + s.height);
    count++;
  }

  for (const f of frames) {
    if (f.groupId !== groupId) continue;
    minX = Math.min(minX, f.x);
    minY = Math.min(minY, f.y);
    maxX = Math.max(maxX, f.x + f.width);
    maxY = Math.max(maxY, f.y + f.height);
    count++;
  }

  if (count < 2) return null;

  const pad = 16;
  return {
    x: Math.round(minX - pad),
    y: Math.round(minY - pad),
    width: Math.round(maxX - minX + pad * 2),
    height: Math.round(maxY - minY + pad * 2),
    count,
  };
}


