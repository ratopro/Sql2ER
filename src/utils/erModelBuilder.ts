import {
  Cardinality,
  Column,
  DatabaseItem,
  OnDeleteAction,
  Relationship,
  SqlView,
  TableNode,
  TableThemeColor,
} from '../types/erd';

export type ErAttributeKind = 'pk' | 'fk' | 'unique' | 'derived' | 'optional' | 'normal';

export type ErEndpointSymbol =
  | 'one-only'
  | 'zero-or-one'
  | 'one-or-many'
  | 'zero-or-many'
  | 'view-arrow'
  | 'none';

export interface ErEndpointGeometry {
  trimDistance: number;
  lines: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  circle?: { cx: number; cy: number; r: number };
}

export interface ErEntityNode {
  id: string;
  name: string;
  databaseId?: string;
  databaseName?: string;
  color: TableThemeColor;
  isWeak: boolean;
  isView: boolean;
  x: number; // center X
  y: number; // center Y
  width: number;
  height: number;
  columnCount: number;
}

export interface ErAttributeNode {
  id: string;
  entityId: string;
  name: string;
  typeText: string;
  kind: ErAttributeKind;
  isPK: boolean;
  isFK: boolean;
  isUnique: boolean;
  isNullable: boolean;
  /** Offset from entity center (so dragging the entity moves its ovals along) */
  offsetX: number;
  offsetY: number;
  rx: number;
  ry: number;
}

export interface ErRelationshipNode {
  id: string;
  fromEntityId: string;
  toEntityId: string;
  label: string;
  cardinality: Cardinality;
  isIdentifying: boolean;
  isViewDependency: boolean;
  isSelfLoop: boolean;
  fromTotalParticipation: boolean;
  toTotalParticipation: boolean;
  fromChenLabel: string;
  toChenLabel: string;
  fromMinMaxLabel: string;
  toMinMaxLabel: string;
  fromEndpoint: ErEndpointSymbol;
  toEndpoint: ErEndpointSymbol;
  onDelete?: OnDeleteAction;
  fromColumnName?: string;
  toColumnName?: string;
  /** Center X / Y of the diamond */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ErDatabaseGroup {
  id: string;
  name: string;
  color: TableThemeColor;
  x: number;
  y: number;
  width: number;
  height: number;
  entityCount: number;
}

export interface ErModelOptions {
  filterDatabaseId: string;
  showAttributes: boolean;
  showFkAttributes: boolean;
  showViews: boolean;
  showDatabases: boolean;
  notation: 'chen' | 'minmax';
  layoutMode: 'auto' | 'erd';
  entityOverrides?: Record<string, { x: number; y: number }>;
  relOverrides?: Record<string, { x: number; y: number }>;
  attrOverrides?: Record<string, { offsetX: number; offsetY: number }>;
}

export interface ErColorStyle {
  stroke: string;
  entityBgLight: string;
  entityBgDark: string;
  entityTextLight: string;
  entityTextDark: string;
  groupBgLight: string;
  groupBgDark: string;
}

export const ER_COLOR_PALETTES: Record<TableThemeColor, ErColorStyle> = {
  indigo: {
    stroke: '#4f46e5',
    entityBgLight: '#eef2ff',
    entityBgDark: '#1e1b4b',
    entityTextLight: '#1e1b4b',
    entityTextDark: '#e0e7ff',
    groupBgLight: 'rgba(79, 70, 229, 0.04)',
    groupBgDark: 'rgba(99, 102, 241, 0.07)',
  },
  emerald: {
    stroke: '#059669',
    entityBgLight: '#ecfdf5',
    entityBgDark: '#064e3b',
    entityTextLight: '#064e3b',
    entityTextDark: '#d1fae5',
    groupBgLight: 'rgba(5, 150, 105, 0.04)',
    groupBgDark: 'rgba(16, 185, 129, 0.07)',
  },
  purple: {
    stroke: '#7c3aed',
    entityBgLight: '#f5f3ff',
    entityBgDark: '#2e1065',
    entityTextLight: '#3b0764',
    entityTextDark: '#ede9fe',
    groupBgLight: 'rgba(124, 58, 237, 0.04)',
    groupBgDark: 'rgba(139, 92, 246, 0.07)',
  },
  amber: {
    stroke: '#d97706',
    entityBgLight: '#fffbeb',
    entityBgDark: '#451a03',
    entityTextLight: '#78350f',
    entityTextDark: '#fef3c7',
    groupBgLight: 'rgba(217, 119, 6, 0.04)',
    groupBgDark: 'rgba(245, 158, 11, 0.07)',
  },
  rose: {
    stroke: '#e11d48',
    entityBgLight: '#fff1f2',
    entityBgDark: '#4c0519',
    entityTextLight: '#881337',
    entityTextDark: '#ffe4e6',
    groupBgLight: 'rgba(225, 29, 72, 0.04)',
    groupBgDark: 'rgba(244, 63, 94, 0.07)',
  },
  cyan: {
    stroke: '#0891b2',
    entityBgLight: '#ecfeff',
    entityBgDark: '#083344',
    entityTextLight: '#164e63',
    entityTextDark: '#cffafe',
    groupBgLight: 'rgba(8, 145, 178, 0.04)',
    groupBgDark: 'rgba(6, 182, 212, 0.07)',
  },
  teal: {
    stroke: '#0d9488',
    entityBgLight: '#f0fdfa',
    entityBgDark: '#042f2e',
    entityTextLight: '#134e4a',
    entityTextDark: '#ccfbf1',
    groupBgLight: 'rgba(13, 148, 136, 0.04)',
    groupBgDark: 'rgba(20, 184, 166, 0.07)',
  },
  slate: {
    stroke: '#475569',
    entityBgLight: '#f8fafc',
    entityBgDark: '#1e293b',
    entityTextLight: '#0f172a',
    entityTextDark: '#f1f5f9',
    groupBgLight: 'rgba(71, 85, 105, 0.04)',
    groupBgDark: 'rgba(100, 116, 139, 0.07)',
  },
};

function formatColType(col: Column): string {
  const base = (col.type || 'VARCHAR').toUpperCase();
  if (col.length && col.decimals) return `${base}(${col.length},${col.decimals})`;
  if (col.length) return `${base}(${col.length})`;
  return base;
}

function parseViewDerivedAttrs(sql: string): { id: string; name: string; typeText: string }[] {
  const match = sql.match(/SELECT\s+([\s\S]+?)\s+FROM\s/i);
  if (!match) return [{ id: 'va_0', name: 'resultado', typeText: 'VIEW' }];
  const raw = match[1].trim();
  if (raw === '*') return [{ id: 'va_0', name: '*', typeText: 'PROYECCIÓN' }];

  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());

  return parts.slice(0, 8).map((expr, idx) => {
    const asMatch = expr.match(/\bAS\s+[`"\[]?([a-zA-Z0-9_]+)[`"\]]?\s*$/i);
    let colName = '';
    if (asMatch) {
      colName = asMatch[1];
    } else {
      const cleaned = expr.replace(/[`"\[\]]/g, '').trim();
      const dotParts = cleaned.split('.');
      colName = dotParts[dotParts.length - 1].split(/\s+/)[0] || `campo_${idx + 1}`;
    }
    return { id: `va_${idx}`, name: colName, typeText: 'DERIVADO' };
  });
}

function findReferencedTables(sql: string, tableNames: string[]): string[] {
  const out = new Set<string>();
  const clean = sql.replace(/[`"\[\]]/g, ' ');
  for (const name of tableNames) {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(`\\b(?:FROM|JOIN)\\s+(?:[a-zA-Z0-9_]+\\.)?${esc}\\b`, 'i');
    if (rx.test(clean)) out.add(name);
  }
  return Array.from(out);
}

function getCardinalities(
  cardinality: Cardinality,
  fromTotal: boolean,
  toTotal: boolean,
  fkIsOptional: boolean
): {
  fromChen: string;
  toChen: string;
  fromMinMax: string;
  toMinMax: string;
  fromEndpoint: ErEndpointSymbol;
  toEndpoint: ErEndpointSymbol;
} {
  switch (cardinality) {
    case '1:1': {
      const fromEp: ErEndpointSymbol = fkIsOptional && !fromTotal ? 'zero-or-one' : 'one-only';
      const toEp: ErEndpointSymbol = fkIsOptional && !toTotal ? 'zero-or-one' : 'one-only';
      return {
        fromChen: '1',
        toChen: '1',
        fromMinMax: fromEp === 'one-only' ? '(1,1)' : '(0,1)',
        toMinMax: toEp === 'one-only' ? '(1,1)' : '(0,1)',
        fromEndpoint: fromEp,
        toEndpoint: toEp,
      };
    }
    case '1:N': {
      const fromEp: ErEndpointSymbol = fkIsOptional ? 'zero-or-one' : 'one-only';
      const toEp: ErEndpointSymbol = toTotal ? 'one-or-many' : 'zero-or-many';
      return {
        fromChen: '1',
        toChen: 'N',
        fromMinMax: fromEp === 'one-only' ? '(1,1)' : '(0,1)',
        toMinMax: toEp === 'one-or-many' ? '(1,N)' : '(0,N)',
        fromEndpoint: fromEp,
        toEndpoint: toEp,
      };
    }
    case 'N:1': {
      const fromEp: ErEndpointSymbol = fromTotal ? 'one-or-many' : 'zero-or-many';
      const toEp: ErEndpointSymbol = fkIsOptional ? 'zero-or-one' : 'one-only';
      return {
        fromChen: 'N',
        toChen: '1',
        fromMinMax: fromEp === 'one-or-many' ? '(1,N)' : '(0,N)',
        toMinMax: toEp === 'one-only' ? '(1,1)' : '(0,1)',
        fromEndpoint: fromEp,
        toEndpoint: toEp,
      };
    }
    case 'N:M':
      return {
        fromChen: 'N',
        toChen: 'M',
        fromMinMax: '(0,N)',
        toMinMax: '(0,M)',
        fromEndpoint: 'zero-or-many',
        toEndpoint: 'zero-or-many',
      };
    case '0..1:1':
      return {
        fromChen: '0..1',
        toChen: '1',
        fromMinMax: '(0,1)',
        toMinMax: '(1,1)',
        fromEndpoint: 'zero-or-one',
        toEndpoint: 'one-only',
      };
    case '0..1:N':
      return {
        fromChen: '0..1',
        toChen: 'N',
        fromMinMax: '(0,1)',
        toMinMax: '(0,N)',
        fromEndpoint: 'zero-or-one',
        toEndpoint: 'zero-or-many',
      };
    default:
      return {
        fromChen: '1',
        toChen: 'N',
        fromMinMax: '(1,1)',
        toMinMax: '(0,N)',
        fromEndpoint: 'one-only',
        toEndpoint: 'zero-or-many',
      };
  }
}

/** Normalize angle to [0, 2π) */
function normAngle(a: number): number {
  const twoPi = Math.PI * 2;
  return ((a % twoPi) + twoPi) % twoPi;
}

/** Angular distance between two angles in [0, π] */
function angleDist(a: number, b: number): number {
  const d = Math.abs(normAngle(a) - normAngle(b));
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/** Pick cleanly distributed attribute oval angles around an entity while avoiding relationship connector angles */
function pickAttributeAngles(count: number, blockedAngles: number[]): number[] {
  if (count <= 0) return [];
  const candidateCount = Math.max(count * 4, 24);
  const candidates: number[] = [];
  // Prefer top/bottom/side clean angles starting from -90 deg (top)
  for (let i = 0; i < candidateCount; i++) {
    candidates.push(normAngle(-Math.PI / 2 + (i / candidateCount) * Math.PI * 2));
  }

  // Filter out candidates too close to blocked relationship directions
  const minBlockGap = blockedAngles.length > 0 ? 0.34 : 0;
  let available = candidates.filter(
    ang => !blockedAngles.some(b => angleDist(ang, b) < minBlockGap)
  );
  if (available.length < count) {
    available = candidates;
  }

  // Greedily pick `count` maximally spread angles from available
  const chosen: number[] = [];
  if (available.length === 0) return chosen;

  // Start with the candidate farthest from all blocked angles
  let bestFirst = available[0];
  let bestScore = -1;
  available.forEach(ang => {
    const score =
      blockedAngles.length > 0
        ? Math.min(...blockedAngles.map(b => angleDist(ang, b)))
        : angleDist(ang, Math.PI / 2); // prefer top first
    if (score > bestScore) {
      bestScore = score;
      bestFirst = ang;
    }
  });
  chosen.push(bestFirst);

  while (chosen.length < count) {
    let bestCand = available[0];
    let maxMinDist = -1;
    for (const cand of available) {
      const distToChosen = Math.min(...chosen.map(c => angleDist(cand, c)));
      const distToBlocked =
        blockedAngles.length > 0
          ? Math.min(...blockedAngles.map(b => angleDist(cand, b)))
          : Math.PI;
      const combined = distToChosen + Math.min(distToBlocked, 0.8) * 0.25;
      if (combined > maxMinDist) {
        maxMinDist = combined;
        bestCand = cand;
      }
    }
    chosen.push(bestCand);
  }

  chosen.sort((a, b) => a - b);
  return chosen;
}

export function buildEntityRelationModel(
  databases: DatabaseItem[],
  tables: TableNode[],
  relationships: Relationship[],
  views: SqlView[],
  options: ErModelOptions
): {
  entities: ErEntityNode[];
  attributes: ErAttributeNode[];
  relations: ErRelationshipNode[];
  databaseGroups: ErDatabaseGroup[];
} {
  const dbMap = new Map(databases.map(d => [d.id, d]));

  const visibleTables =
    options.filterDatabaseId === 'all'
      ? tables
      : tables.filter(t => t.databaseId === options.filterDatabaseId);
  const visibleTableIds = new Set(visibleTables.map(t => t.id));
  const tableMap = new Map(visibleTables.map(t => [t.id, t]));

  const visibleViews = options.showViews
    ? views.filter(v =>
        options.filterDatabaseId === 'all' ? true : !v.databaseId || v.databaseId === options.filterDatabaseId
      )
    : [];

  const visibleRels = relationships.filter(
    r => visibleTableIds.has(r.fromTableId) && visibleTableIds.has(r.toTableId)
  );

  // Detect weak entities (tables with composite PK containing a FK, or child side of ON DELETE CASCADE)
  const weakEntityIds = new Set<string>();
  visibleTables.forEach(t => {
    if (t.columns.some(c => c.isPK && c.isFK)) {
      weakEntityIds.add(t.id);
    }
  });
  visibleRels.forEach(rel => {
    const fromTbl = tableMap.get(rel.fromTableId);
    const toTbl = tableMap.get(rel.toTableId);
    const fromCol = fromTbl?.columns.find(c => c.id === rel.fromColumnId);
    const toCol = toTbl?.columns.find(c => c.id === rel.toColumnId);
    const effDelete = rel.onDelete || fromCol?.onDelete || toCol?.onDelete;
    if (effDelete === 'CASCADE') {
      if (fromCol?.isFK && !toCol?.isFK) weakEntityIds.add(rel.fromTableId);
      else if (toCol?.isFK && !fromCol?.isFK) weakEntityIds.add(rel.toTableId);
    }
  });

  // 1. Create Entity Nodes (tables + views)
  const entities: ErEntityNode[] = visibleTables.map(t => {
    const db = t.databaseId ? dbMap.get(t.databaseId) : undefined;
    const width = Math.max(152, Math.min(224, t.name.length * 9 + 46));
    return {
      id: t.id,
      name: t.name,
      databaseId: t.databaseId,
      databaseName: db?.name,
      color: t.color || db?.color || 'indigo',
      isWeak: weakEntityIds.has(t.id),
      isView: false,
      x: t.x + width / 2,
      y: t.y + 30,
      width,
      height: 54,
      columnCount: t.columns.length,
    };
  });

  const viewEntities: ErEntityNode[] = visibleViews.map(v => {
    const db = v.databaseId ? dbMap.get(v.databaseId) : undefined;
    const width = Math.max(152, Math.min(224, v.name.length * 9 + 48));
    return {
      id: `view_${v.id}`,
      name: v.name,
      databaseId: v.databaseId,
      databaseName: db?.name,
      color: 'purple',
      isWeak: false,
      isView: true,
      x: 0,
      y: 0,
      width,
      height: 54,
      columnCount: parseViewDerivedAttrs(v.sql).length,
    };
  });

  const allEntities = [...entities, ...viewEntities];

  // 2. Layout Entities with generous Chen E-R spacing
  if (options.layoutMode === 'auto') {
    // Topological layering: parent entities at top, dependent entities below
    const depthMap = new Map<string, number>();
    visibleTables.forEach(t => depthMap.set(t.id, 0));

    for (let pass = 0; pass < Math.min(visibleTables.length + 1, 8); pass++) {
      visibleRels.forEach(r => {
        if (r.fromTableId === r.toTableId) return;
        const fromTbl = tableMap.get(r.fromTableId);
        const toTbl = tableMap.get(r.toTableId);
        const fromCol = fromTbl?.columns.find(c => c.id === r.fromColumnId);
        const toCol = toTbl?.columns.find(c => c.id === r.toColumnId);

        const parentIsTo =
          (fromCol?.isFK && !toCol?.isFK) || r.cardinality === 'N:1';
        const parentIsFrom =
          (toCol?.isFK && !fromCol?.isFK) || r.cardinality === '1:N' || r.cardinality === '0..1:N';

        if (parentIsTo) {
          const pd = depthMap.get(r.toTableId) ?? 0;
          const cd = depthMap.get(r.fromTableId) ?? 0;
          if (cd <= pd) depthMap.set(r.fromTableId, Math.min(pd + 1, 5));
        } else if (parentIsFrom) {
          const pd = depthMap.get(r.fromTableId) ?? 0;
          const cd = depthMap.get(r.toTableId) ?? 0;
          if (cd <= pd) depthMap.set(r.toTableId, Math.min(pd + 1, 5));
        }
      });
    }

    const colStep = options.showAttributes ? 560 : 340;
    const rowStep = options.showAttributes ? 460 : 250;

    // Group by database
    const grouped = new Map<string, ErEntityNode[]>();
    allEntities.forEach(ent => {
      const key = ent.databaseId || '__default__';
      const arr = grouped.get(key) || [];
      arr.push(ent);
      grouped.set(key, arr);
    });

    let cursorX = 280;

    grouped.forEach(groupEnts => {
      const tblEnts = groupEnts.filter(e => !e.isView);
      const vwEnts = groupEnts.filter(e => e.isView);

      const byDepth = new Map<number, ErEntityNode[]>();
      let maxD = 0;
      tblEnts.forEach(e => {
        const d = depthMap.get(e.id) ?? 0;
        maxD = Math.max(maxD, d);
        const arr = byDepth.get(d) || [];
        arr.push(e);
        byDepth.set(d, arr);
      });

      const rows: ErEntityNode[][] = [];
      for (let d = 0; d <= maxD; d++) {
        const list = byDepth.get(d) || [];
        for (let i = 0; i < list.length; i += 3) {
          rows.push(list.slice(i, i + 3));
        }
      }
      if (vwEnts.length > 0) {
        for (let i = 0; i < vwEnts.length; i += 3) {
          rows.push(vwEnts.slice(i, i + 3));
        }
      }

      const maxCols = Math.max(1, ...rows.map(r => r.length));
      const groupSpanW = (maxCols - 1) * colStep;

      rows.forEach((rowItems, rowIdx) => {
        const rowSpanW = (rowItems.length - 1) * colStep;
        const rowStartOffset = (groupSpanW - rowSpanW) / 2;
        rowItems.forEach((ent, colIdx) => {
          ent.x = Math.round(cursorX + rowStartOffset + colIdx * colStep);
          ent.y = Math.round(240 + rowIdx * rowStep);
        });
      });

      cursorX += groupSpanW + colStep + 140;
    });
  } else {
    // Scale ERD positions gently so attribute ovals & diamonds have breathing room
    const scaleFactor = options.showAttributes ? 1.38 : 1.05;
    entities.forEach(ent => {
      ent.x = Math.round(ent.x * scaleFactor);
      ent.y = Math.round(ent.y * scaleFactor);
    });
    const maxY = entities.length ? Math.max(...entities.map(e => e.y)) : 240;
    const minX = entities.length ? Math.min(...entities.map(e => e.x)) : 280;
    viewEntities.forEach((v, idx) => {
      v.x = Math.round(minX + idx * 440);
      v.y = Math.round(maxY + 380);
    });
  }

  // Apply manual entity drag overrides
  if (options.entityOverrides) {
    allEntities.forEach(ent => {
      const ov = options.entityOverrides?.[ent.id];
      if (ov) {
        ent.x = ov.x;
        ent.y = ov.y;
      }
    });
  }

  const entityMap = new Map(allEntities.map(e => [e.id, e]));

  // 3. Build Relationship Diamonds
  const pairCounter = new Map<string, number>();
  const pairIndex = new Map<string, number>();

  const getPairKey = (a: string, b: string) => (a < b ? `${a}__${b}` : `${b}__${a}`);

  visibleRels.forEach(r => {
    const k = getPairKey(r.fromTableId, r.toTableId);
    const idx = pairCounter.get(k) || 0;
    pairCounter.set(k, idx + 1);
    pairIndex.set(r.id, idx);
  });

  const relations: ErRelationshipNode[] = [];

  visibleRels.forEach(rel => {
    const fromEnt = entityMap.get(rel.fromTableId);
    const toEnt = entityMap.get(rel.toTableId);
    const fromTbl = tableMap.get(rel.fromTableId);
    const toTbl = tableMap.get(rel.toTableId);
    if (!fromEnt || !toEnt || !fromTbl || !toTbl) return;

    const fromCol = fromTbl.columns.find(c => c.id === rel.fromColumnId);
    const toCol = toTbl.columns.find(c => c.id === rel.toColumnId);
    const effDelete = rel.onDelete || fromCol?.onDelete || toCol?.onDelete;

    const isIdentifying =
      effDelete === 'CASCADE' ||
      Boolean(fromCol?.isPK && fromCol?.isFK) ||
      Boolean(toCol?.isPK && toCol?.isFK);

    const fromTotal = Boolean(fromCol?.isFK && !fromCol.isNullable);
    const toTotal = Boolean(toCol?.isFK && !toCol.isNullable);
    const fkCol = fromCol?.isFK ? fromCol : toCol?.isFK ? toCol : undefined;
    const fkIsOptional = Boolean(fkCol?.isNullable);

    const cards = getCardinalities(rel.cardinality, fromTotal, toTotal, fkIsOptional);
    const label = rel.label?.trim() || (fromCol?.isFK ? fromCol.name.replace(/_id$/i, '') : 'relaciona');
    const diamondW = Math.max(122, Math.min(186, label.length * 7.6 + 52));
    const diamondH = 66;
    const isSelfLoop = rel.fromTableId === rel.toTableId;

    let rx: number;
    let ry: number;

    if (isSelfLoop) {
      rx = fromEnt.x + fromEnt.width / 2 + 128;
      ry = fromEnt.y - 68;
    } else {
      const mx = (fromEnt.x + toEnt.x) / 2;
      const my = (fromEnt.y + toEnt.y) / 2;
      const k = getPairKey(rel.fromTableId, rel.toTableId);
      const totalForPair = pairCounter.get(k) || 1;
      const idx = pairIndex.get(rel.id) || 0;

      if (totalForPair > 1) {
        const dx = toEnt.x - fromEnt.x;
        const dy = toEnt.y - fromEnt.y;
        const len = Math.max(Math.hypot(dx, dy), 1);
        const nx = -dy / len;
        const ny = dx / len;
        const offset = (idx - (totalForPair - 1) / 2) * 84;
        rx = Math.round(mx + nx * offset);
        ry = Math.round(my + ny * offset);
      } else {
        rx = Math.round(mx);
        ry = Math.round(my);
      }
    }

    const relOv = options.relOverrides?.[rel.id];
    if (relOv) {
      rx = relOv.x;
      ry = relOv.y;
    }

    relations.push({
      id: rel.id,
      fromEntityId: rel.fromTableId,
      toEntityId: rel.toTableId,
      label,
      cardinality: rel.cardinality,
      isIdentifying,
      isViewDependency: false,
      isSelfLoop,
      fromTotalParticipation: fromTotal,
      toTotalParticipation: toTotal,
      fromChenLabel: cards.fromChen,
      toChenLabel: cards.toChen,
      fromMinMaxLabel: cards.fromMinMax,
      toMinMaxLabel: cards.toMinMax,
      fromEndpoint: cards.fromEndpoint,
      toEndpoint: cards.toEndpoint,
      onDelete: effDelete,
      fromColumnName: fromCol?.name,
      toColumnName: toCol?.name,
      x: rx,
      y: ry,
      width: diamondW,
      height: diamondH,
    });
  });

  // View dependency diamonds
  const tableNameToId = new Map(visibleTables.map(t => [t.name.toLowerCase(), t.id]));
  const knownTableNames = visibleTables.map(t => t.name);

  visibleViews.forEach(view => {
    const viewEnt = entityMap.get(`view_${view.id}`);
    if (!viewEnt) return;
    const refs = findReferencedTables(view.sql, knownTableNames);
    refs.forEach((tName, idx) => {
      const targetId = tableNameToId.get(tName.toLowerCase());
      if (!targetId) return;
      const targetEnt = entityMap.get(targetId);
      if (!targetEnt) return;

      const id = `er_vdep_${view.id}_${targetId}_${idx}`;
      const ov = options.relOverrides?.[id];
      const rx = ov ? ov.x : Math.round((viewEnt.x + targetEnt.x) / 2);
      const ry = ov ? ov.y : Math.round((viewEnt.y + targetEnt.y) / 2);

      relations.push({
        id,
        fromEntityId: viewEnt.id,
        toEntityId: targetId,
        label: 'consulta',
        cardinality: '1:N',
        isIdentifying: false,
        isViewDependency: true,
        isSelfLoop: false,
        fromTotalParticipation: false,
        toTotalParticipation: false,
        fromChenLabel: '',
        toChenLabel: '',
        fromMinMaxLabel: '',
        toMinMaxLabel: '',
        fromEndpoint: 'none',
        toEndpoint: 'view-arrow',
        x: rx,
        y: ry,
        width: 112,
        height: 54,
      });
    });
  });

  // 4. Build Attribute Ovals arranged cleanly around each entity avoiding relationship directions
  const attributes: ErAttributeNode[] = [];

  if (options.showAttributes) {
    // Collect blocked angles per entity (directions toward connected diamonds)
    const blockedByEntity = new Map<string, number[]>();
    relations.forEach(r => {
      const a = entityMap.get(r.fromEntityId);
      const b = entityMap.get(r.toEntityId);
      if (a) {
        const list = blockedByEntity.get(a.id) || [];
        list.push(Math.atan2(r.y - a.y, r.x - a.x));
        blockedByEntity.set(a.id, list);
      }
      if (b && !r.isSelfLoop) {
        const list = blockedByEntity.get(b.id) || [];
        list.push(Math.atan2(r.y - b.y, r.x - b.x));
        blockedByEntity.set(b.id, list);
      }
    });

    // Table attributes
    visibleTables.forEach(t => {
      const ent = entityMap.get(t.id);
      if (!ent) return;

      const filteredCols = t.columns.filter(col => {
        if (!options.showFkAttributes && col.isFK && !col.isPK) return false;
        return true;
      });

      const blocked = blockedByEntity.get(ent.id) || [];
      const angles = pickAttributeAngles(filteredCols.length, blocked);
      const baseRx = ent.width / 2 + 104;
      const baseRy = ent.height / 2 + 94;

      filteredCols.forEach((col, idx) => {
        const ang = angles[idx] ?? 0;
        const stagger = filteredCols.length > 6 && idx % 2 === 1 ? 26 : 0;
        const defaultOx = Math.round(Math.cos(ang) * (baseRx + stagger));
        const defaultOy = Math.round(Math.sin(ang) * (baseRy + stagger));
        const attrId = `attr_${t.id}_${col.id}`;
        const ov = options.attrOverrides?.[attrId];

        let kind: ErAttributeKind = 'normal';
        if (col.isPK) kind = 'pk';
        else if (col.isFK) kind = 'fk';
        else if (col.isUnique) kind = 'unique';
        else if (col.isNullable) kind = 'optional';

        const ovalRx = Math.max(46, Math.min(82, col.name.length * 4.2 + 18));

        attributes.push({
          id: attrId,
          entityId: ent.id,
          name: col.name,
          typeText: formatColType(col),
          kind,
          isPK: col.isPK,
          isFK: col.isFK,
          isUnique: col.isUnique,
          isNullable: col.isNullable,
          offsetX: ov ? ov.offsetX : defaultOx,
          offsetY: ov ? ov.offsetY : defaultOy,
          rx: ovalRx,
          ry: 19,
        });
      });
    });

    // View derived attributes
    visibleViews.forEach(v => {
      const ent = entityMap.get(`view_${v.id}`);
      if (!ent) return;
      const derivedCols = parseViewDerivedAttrs(v.sql);
      const blocked = blockedByEntity.get(ent.id) || [];
      const angles = pickAttributeAngles(derivedCols.length, blocked);
      const baseRx = ent.width / 2 + 100;
      const baseRy = ent.height / 2 + 88;

      derivedCols.forEach((dc, idx) => {
        const ang = angles[idx] ?? 0;
        const attrId = `attr_view_${v.id}_${dc.id}`;
        const ov = options.attrOverrides?.[attrId];
        const ovalRx = Math.max(46, Math.min(82, dc.name.length * 4.2 + 18));
        attributes.push({
          id: attrId,
          entityId: ent.id,
          name: dc.name,
          typeText: dc.typeText,
          kind: 'derived',
          isPK: false,
          isFK: false,
          isUnique: false,
          isNullable: true,
          offsetX: ov ? ov.offsetX : Math.round(Math.cos(ang) * baseRx),
          offsetY: ov ? ov.offsetY : Math.round(Math.sin(ang) * baseRy),
          rx: ovalRx,
          ry: 19,
        });
      });
    });
  }

  // 5. Compute Database Domain Boundary Groups
  const databaseGroups: ErDatabaseGroup[] = [];
  if (options.showDatabases) {
    const byDb = new Map<string, ErEntityNode[]>();
    allEntities.forEach(e => {
      if (!e.databaseId) return;
      const list = byDb.get(e.databaseId) || [];
      list.push(e);
      byDb.set(e.databaseId, list);
    });

    const attrsByEntity = new Map<string, ErAttributeNode[]>();
    attributes.forEach(a => {
      const list = attrsByEntity.get(a.entityId) || [];
      list.push(a);
      attrsByEntity.set(a.entityId, list);
    });

    byDb.forEach((members, dbId) => {
      if (members.length === 0) return;
      const db = dbMap.get(dbId);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      members.forEach(m => {
        minX = Math.min(minX, m.x - m.width / 2);
        minY = Math.min(minY, m.y - m.height / 2);
        maxX = Math.max(maxX, m.x + m.width / 2);
        maxY = Math.max(maxY, m.y + m.height / 2);

        (attrsByEntity.get(m.id) || []).forEach(a => {
          const ax = m.x + a.offsetX;
          const ay = m.y + a.offsetY;
          minX = Math.min(minX, ax - a.rx);
          minY = Math.min(minY, ay - a.ry);
          maxX = Math.max(maxX, ax + a.rx);
          maxY = Math.max(maxY, ay + a.ry);
        });
      });

      const padX = 44;
      const padTop = 52;
      const padBottom = 40;

      databaseGroups.push({
        id: dbId,
        name: db?.name || 'database',
        color: db?.color || 'indigo',
        x: Math.round(minX - padX),
        y: Math.round(minY - padTop),
        width: Math.round(maxX - minX + padX * 2),
        height: Math.round(maxY - minY + padTop + padBottom),
        entityCount: members.length,
      });
    });
  }

  return { entities: allEntities, attributes, relations, databaseGroups };
}

/** Clip a line from rectangle center (cx,cy,w,h) toward target (tx,ty) so it starts cleanly on the rectangle edge */
export function clipLineToRectEdge(
  cx: number,
  cy: number,
  w: number,
  h: number,
  tx: number,
  ty: number
): { x: number; y: number } {
  const dx = tx - cx;
  const dy = ty - cy;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: cx, y: cy };
  const hw = w / 2;
  const hh = h / 2;
  const scaleX = Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);
  return { x: cx + dx * t, y: cy + dy * t };
}

/** Clip a line from diamond center (cx,cy,w,h) toward target (tx,ty) so it starts cleanly on the diamond edge */
export function clipLineToDiamondEdge(
  cx: number,
  cy: number,
  w: number,
  h: number,
  tx: number,
  ty: number
): { x: number; y: number } {
  const dx = tx - cx;
  const dy = ty - cy;
  const hw = w / 2;
  const hh = h / 2;
  const denom = Math.abs(dx) / hw + Math.abs(dy) / hh;
  if (denom < 0.0001) return { x: cx, y: cy };
  const t = 1 / denom;
  return { x: cx + dx * t, y: cy + dy * t };
}

/** Compute two parallel offset segments for Chen total participation (double line) */
export function getDoubleLineSegments(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  gap: number = 4.4
): [
  { x1: number; y1: number; x2: number; y2: number },
  { x1: number; y1: number; x2: number; y2: number }
] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(Math.hypot(dx, dy), 1);
  const nx = (-dy / len) * (gap / 2);
  const ny = (dx / len) * (gap / 2);
  return [
    { x1: x1 + nx, y1: y1 + ny, x2: x2 + nx, y2: y2 + ny },
    { x1: x1 - nx, y1: y1 - ny, x2: x2 - nx, y2: y2 - ny },
  ];
}

/**
 * Compute crisp E-R line termination geometry (Crow's Foot / IE bars, circles, arrows)
 * anchored flush on the entity rectangle edge at `pEnt` pointing toward `pTarget`.
 */
export function computeEndpointGeometry(
  ent: ErEntityNode,
  pEnt: { x: number; y: number },
  pTarget: { x: number; y: number },
  symbol: ErEndpointSymbol
): ErEndpointGeometry {
  if (symbol === 'none') {
    return { trimDistance: 0, lines: [] };
  }

  const dx = pTarget.x - pEnt.x;
  const dy = pTarget.y - pEnt.y;
  const len = Math.max(Math.hypot(dx, dy), 1);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const pt = (d: number, perp: number = 0) => ({
    x: pEnt.x + ux * d + nx * perp,
    y: pEnt.y + uy * d + ny * perp,
  });

  // Compute crow's foot outer anchor tips flush on the rectangle edge
  const left = ent.x - ent.width / 2;
  const right = ent.x + ent.width / 2;
  const top = ent.y - ent.height / 2;
  const bottom = ent.y + ent.height / 2;
  const eps = 1.6;
  const spread = 8.5;

  let prongA = pt(0, -spread);
  let prongB = pt(0, spread);

  const onHorizEdge = Math.abs(pEnt.y - top) < eps || Math.abs(pEnt.y - bottom) < eps;
  const onVertEdge = Math.abs(pEnt.x - left) < eps || Math.abs(pEnt.x - right) < eps;

  if (onHorizEdge && !onVertEdge) {
    const ax = Math.max(left + 3, Math.min(right - 3, pEnt.x - spread));
    const bx = Math.max(left + 3, Math.min(right - 3, pEnt.x + spread));
    if (bx - ax >= 9) {
      prongA = { x: ax, y: pEnt.y };
      prongB = { x: bx, y: pEnt.y };
    }
  } else if (onVertEdge && !onHorizEdge) {
    const ay = Math.max(top + 3, Math.min(bottom - 3, pEnt.y - spread));
    const by = Math.max(top + 3, Math.min(bottom - 3, pEnt.y + spread));
    if (by - ay >= 9) {
      prongA = { x: pEnt.x, y: ay };
      prongB = { x: pEnt.x, y: by };
    }
  }

  switch (symbol) {
    case 'one-only': {
      const b1a = pt(7, -8);
      const b1b = pt(7, 8);
      const b2a = pt(13, -8);
      const b2b = pt(13, 8);
      const stemEnd = pt(13);
      return {
        trimDistance: 13,
        lines: [
          { x1: pEnt.x, y1: pEnt.y, x2: stemEnd.x, y2: stemEnd.y },
          { x1: b1a.x, y1: b1a.y, x2: b1b.x, y2: b1b.y },
          { x1: b2a.x, y1: b2a.y, x2: b2b.x, y2: b2b.y },
        ],
      };
    }
    case 'zero-or-one': {
      const b1a = pt(7, -8);
      const b1b = pt(7, 8);
      const circ = pt(16.5);
      const stemEnd = pt(21);
      return {
        trimDistance: 21,
        lines: [
          { x1: pEnt.x, y1: pEnt.y, x2: stemEnd.x, y2: stemEnd.y },
          { x1: b1a.x, y1: b1a.y, x2: b1b.x, y2: b1b.y },
        ],
        circle: { cx: circ.x, cy: circ.y, r: 4.6 },
      };
    }
    case 'one-or-many': {
      const apex = pt(14.5);
      const barA = pt(19, -8);
      const barB = pt(19, 8);
      const stemEnd = pt(19);
      return {
        trimDistance: 19,
        lines: [
          { x1: apex.x, y1: apex.y, x2: prongA.x, y2: prongA.y },
          { x1: apex.x, y1: apex.y, x2: pEnt.x, y2: pEnt.y },
          { x1: apex.x, y1: apex.y, x2: prongB.x, y2: prongB.y },
          { x1: apex.x, y1: apex.y, x2: stemEnd.x, y2: stemEnd.y },
          { x1: barA.x, y1: barA.y, x2: barB.x, y2: barB.y },
        ],
      };
    }
    case 'zero-or-many': {
      const apex = pt(14);
      const circ = pt(20);
      const stemEnd = pt(24.5);
      return {
        trimDistance: 24.5,
        lines: [
          { x1: apex.x, y1: apex.y, x2: prongA.x, y2: prongA.y },
          { x1: apex.x, y1: apex.y, x2: pEnt.x, y2: pEnt.y },
          { x1: apex.x, y1: apex.y, x2: prongB.x, y2: prongB.y },
          { x1: apex.x, y1: apex.y, x2: stemEnd.x, y2: stemEnd.y },
        ],
        circle: { cx: circ.x, cy: circ.y, r: 4.6 },
      };
    }
    case 'view-arrow': {
      const w1 = pt(12, -6);
      const w2 = pt(12, 6);
      return {
        trimDistance: 0,
        lines: [
          { x1: w1.x, y1: w1.y, x2: pEnt.x, y2: pEnt.y },
          { x1: w2.x, y1: w2.y, x2: pEnt.x, y2: pEnt.y },
        ],
      };
    }
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Generate a crisp standalone vector SVG for downloading as .svg or converting to .png */
export function buildStandaloneErSvg(
  entities: ErEntityNode[],
  attributes: ErAttributeNode[],
  relations: ErRelationshipNode[],
  databaseGroups: ErDatabaseGroup[],
  options: { notation: 'chen' | 'minmax'; isDark: boolean }
): string {
  const entityMap = new Map(entities.map(e => [e.id, e]));
  const xs: number[] = [];
  const ys: number[] = [];

  entities.forEach(e => {
    xs.push(e.x - e.width / 2, e.x + e.width / 2);
    ys.push(e.y - e.height / 2, e.y + e.height / 2);
  });
  attributes.forEach(a => {
    const ent = entityMap.get(a.entityId);
    if (!ent) return;
    xs.push(ent.x + a.offsetX - a.rx, ent.x + a.offsetX + a.rx);
    ys.push(ent.y + a.offsetY - a.ry, ent.y + a.offsetY + a.ry);
  });
  relations.forEach(r => {
    xs.push(r.x - r.width / 2, r.x + r.width / 2);
    ys.push(r.y - r.height / 2, r.y + r.height / 2);
  });
  databaseGroups.forEach(g => {
    xs.push(g.x, g.x + g.width);
    ys.push(g.y, g.y + g.height);
  });

  const pad = 64;
  const minX = (xs.length ? Math.min(...xs) : 0) - pad;
  const minY = (ys.length ? Math.min(...ys) : 0) - pad;
  const maxX = (xs.length ? Math.max(...xs) : 900) + pad;
  const maxY = (ys.length ? Math.max(...ys) : 600) + pad;
  const width = Math.max(Math.round(maxX - minX), 420);
  const height = Math.max(Math.round(maxY - minY), 320);

  const bg = options.isDark ? '#020617' : '#f8fafc';
  const surface = options.isDark ? '#0f172a' : '#ffffff';
  const lineStroke = options.isDark ? '#94a3b8' : '#334155';
  const attrStroke = options.isDark ? '#64748b' : '#475569';
  const textPrimary = options.isDark ? '#f1f5f9' : '#0f172a';
  const textSecondary = options.isDark ? '#cbd5e1' : '#334155';
  const diamondFill = options.isDark ? '#172554' : '#eff6ff';
  const diamondStroke = options.isDark ? '#38bdf8' : '#0284c7';

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${minX} ${minY} ${width} ${height}">`
  );
  parts.push(`<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${bg}" />`);

  // 1. Database Groups
  databaseGroups.forEach(g => {
    const pal = ER_COLOR_PALETTES[g.color] || ER_COLOR_PALETTES.indigo;
    parts.push(
      `<rect x="${g.x}" y="${g.y}" width="${g.width}" height="${g.height}" rx="10" fill="${
        options.isDark ? pal.groupBgDark : pal.groupBgLight
      }" stroke="${pal.stroke}" stroke-width="1.4" stroke-dasharray="7 5" />` +
        `<text x="${g.x + 14}" y="${g.y + 22}" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${pal.stroke}">Base de datos: ${escapeXml(g.name)}</text>`
    );
  });

  // 2. Attribute connector lines
  attributes.forEach(a => {
    const ent = entityMap.get(a.entityId);
    if (!ent) return;
    const ax = ent.x + a.offsetX;
    const ay = ent.y + a.offsetY;
    const start = clipLineToRectEdge(ent.x, ent.y, ent.width, ent.height, ax, ay);
    parts.push(
      `<line x1="${start.x.toFixed(1)}" y1="${start.y.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="${attrStroke}" stroke-width="1.2" ${
        a.kind === 'derived' ? 'stroke-dasharray="4 3"' : ''
      } />`
    );
  });

  // 3. Relationship lines & cardinality labels
  relations.forEach(r => {
    const fromEnt = entityMap.get(r.fromEntityId);
    const toEnt = entityMap.get(r.toEntityId);
    if (!fromEnt || !toEnt) return;

    const stroke = r.isViewDependency ? '#8b5cf6' : lineStroke;
    const dash = r.isViewDependency ? 'stroke-dasharray="6 4"' : '';

    const pushEndpointSvg = (geom: ErEndpointGeometry, strokeColor: string) => {
      geom.lines.forEach(seg => {
        parts.push(
          `<line x1="${seg.x1.toFixed(1)}" y1="${seg.y1.toFixed(1)}" x2="${seg.x2.toFixed(1)}" y2="${seg.y2.toFixed(1)}" stroke="${strokeColor}" stroke-width="1.75" stroke-linecap="round" />`
        );
      });
      if (geom.circle) {
        parts.push(
          `<circle cx="${geom.circle.cx.toFixed(1)}" cy="${geom.circle.cy.toFixed(1)}" r="${geom.circle.r}" fill="${bg}" stroke="${strokeColor}" stroke-width="1.75" />`
        );
      }
    };

    const drawLeg = (
      ent: ErEntityNode,
      total: boolean,
      cardLabel: string,
      endpoint: ErEndpointSymbol,
      offsetSign: number = 1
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

      if (total && !r.isViewDependency) {
        const [s1, s2] = getDoubleLineSegments(pStart.x, pStart.y, pDia.x, pDia.y);
        parts.push(
          `<line x1="${s1.x1.toFixed(1)}" y1="${s1.y1.toFixed(1)}" x2="${s1.x2.toFixed(1)}" y2="${s1.y2.toFixed(1)}" stroke="${stroke}" stroke-width="1.5" />` +
            `<line x1="${s2.x1.toFixed(1)}" y1="${s2.y1.toFixed(1)}" x2="${s2.x2.toFixed(1)}" y2="${s2.y2.toFixed(1)}" stroke="${stroke}" stroke-width="1.5" />`
        );
      } else {
        parts.push(
          `<line x1="${pStart.x.toFixed(1)}" y1="${pStart.y.toFixed(1)}" x2="${pDia.x.toFixed(1)}" y2="${pDia.y.toFixed(1)}" stroke="${stroke}" stroke-width="1.6" ${dash} />`
        );
      }

      pushEndpointSvg(epGeom, stroke);

      if (cardLabel) {
        const mx = (pStart.x + pDia.x) / 2;
        const my = (pStart.y + pDia.y) / 2;
        const lx = mx + (-uy) * 14 * offsetSign;
        const ly = my + ux * 14 * offsetSign;
        parts.push(
          `<rect x="${(lx - 18).toFixed(1)}" y="${(ly - 10).toFixed(1)}" width="36" height="16" rx="3" fill="${bg}" fill-opacity="0.92" />` +
            `<text x="${lx.toFixed(1)}" y="${(ly + 2).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${textPrimary}">${escapeXml(cardLabel)}</text>`
        );
      }
    };

    const fromCard = options.notation === 'chen' ? r.fromChenLabel : r.fromMinMaxLabel;
    const toCard = options.notation === 'chen' ? r.toChenLabel : r.toMinMaxLabel;

    if (r.isSelfLoop) {
      const pTop = { x: fromEnt.x + fromEnt.width / 4, y: fromEnt.y - fromEnt.height / 2 };
      const pRight = { x: fromEnt.x + fromEnt.width / 2, y: fromEnt.y };
      const dLeft = { x: r.x - r.width / 2, y: r.y };
      const dBottom = { x: r.x, y: r.y + r.height / 2 };
      parts.push(
        `<path d="M ${pTop.x} ${pTop.y} Q ${pTop.x} ${r.y} ${dLeft.x} ${dLeft.y}" fill="none" stroke="${stroke}" stroke-width="1.6" />` +
          `<path d="M ${pRight.x} ${pRight.y} Q ${r.x} ${pRight.y} ${dBottom.x} ${dBottom.y}" fill="none" stroke="${stroke}" stroke-width="1.6" />`
      );
      pushEndpointSvg(
        computeEndpointGeometry(fromEnt, pTop, { x: pTop.x, y: pTop.y - 40 }, r.fromEndpoint),
        stroke
      );
      pushEndpointSvg(
        computeEndpointGeometry(fromEnt, pRight, { x: pRight.x + 40, y: pRight.y }, r.toEndpoint),
        stroke
      );
    } else {
      drawLeg(fromEnt, r.fromTotalParticipation, fromCard, r.fromEndpoint, 1);
      drawLeg(toEnt, r.toTotalParticipation, toCard, r.toEndpoint, -1);
    }

    // Diamond Polygon
    const hw = r.width / 2;
    const hh = r.height / 2;
    const outerPts = `${r.x},${r.y - hh} ${r.x + hw},${r.y} ${r.x},${r.y + hh} ${r.x - hw},${r.y}`;
    const dStroke = r.isViewDependency ? '#8b5cf6' : diamondStroke;
    const dFill = r.isViewDependency ? (options.isDark ? '#2e1065' : '#f5f3ff') : diamondFill;

    parts.push(
      `<polygon points="${outerPts}" fill="${dFill}" stroke="${dStroke}" stroke-width="1.7" ${dash} />`
    );
    if (r.isIdentifying) {
      const ihw = hw - 7;
      const ihh = hh - 5;
      const innerPts = `${r.x},${r.y - ihh} ${r.x + ihw},${r.y} ${r.x},${r.y + ihh} ${r.x - ihw},${r.y}`;
      parts.push(`<polygon points="${innerPts}" fill="none" stroke="${dStroke}" stroke-width="1.3" />`);
    }
    const lbl = r.label.length > 18 ? r.label.slice(0, 17) + '…' : r.label;
    parts.push(
      `<text x="${r.x}" y="${r.y + 4}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="700" fill="${textPrimary}">${escapeXml(lbl)}</text>`
    );
  });

  // 4. Attribute Ovals
  attributes.forEach(a => {
    const ent = entityMap.get(a.entityId);
    if (!ent) return;
    const cx = ent.x + a.offsetX;
    const cy = ent.y + a.offsetY;
    const isPk = a.kind === 'pk';
    const isFk = a.kind === 'fk';
    const isDerived = a.kind === 'derived';
    const isOptional = a.kind === 'optional';
    const stroke = isPk ? '#d97706' : isFk ? '#0284c7' : isDerived ? '#7c3aed' : attrStroke;
    const fill = isPk
      ? options.isDark
        ? '#451a03'
        : '#fffbeb'
      : isFk
      ? options.isDark
        ? '#082f49'
        : '#f0f9ff'
      : surface;

    parts.push(
      `<ellipse cx="${cx}" cy="${cy}" rx="${a.rx}" ry="${a.ry}" fill="${fill}" stroke="${stroke}" stroke-width="${
        isPk ? 1.8 : 1.3
      }" ${isDerived ? 'stroke-dasharray="5 3"' : isOptional ? 'stroke-dasharray="2 2"' : ''} />`
    );
    const label = a.name.length > 17 ? a.name.slice(0, 16) + '…' : a.name;
    parts.push(
      `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="${
        isPk ? '700' : '500'
      }" ${isPk ? 'text-decoration="underline"' : ''} fill="${
        isPk ? textPrimary : textSecondary
      }">${escapeXml(label)}</text>`
    );
  });

  // 5. Entity Rectangles
  entities.forEach(e => {
    const pal = ER_COLOR_PALETTES[e.color] || ER_COLOR_PALETTES.indigo;
    const x = e.x - e.width / 2;
    const y = e.y - e.height / 2;
    const fill = options.isDark ? pal.entityBgDark : pal.entityBgLight;
    const txt = options.isDark ? pal.entityTextDark : pal.entityTextLight;

    parts.push(
      `<rect x="${x}" y="${y}" width="${e.width}" height="${e.height}" rx="3" fill="${fill}" stroke="${pal.stroke}" stroke-width="2" ${
        e.isView ? 'stroke-dasharray="6 4"' : ''
      } />`
    );
    if (e.isWeak) {
      parts.push(
        `<rect x="${x + 5}" y="${y + 5}" width="${e.width - 10}" height="${e.height - 10}" rx="2" fill="none" stroke="${pal.stroke}" stroke-width="1.3" />`
      );
    }
    if (e.isView) {
      parts.push(
        `<text x="${e.x}" y="${e.y - 6}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${txt}" opacity="0.8">«Vista»</text>` +
          `<text x="${e.x}" y="${e.y + 11}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="${txt}">${escapeXml(e.name)}</text>`
      );
    } else {
      parts.push(
        `<text x="${e.x}" y="${e.y + 5}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13.5" font-weight="700" fill="${txt}">${escapeXml(e.name)}</text>`
      );
    }
  });

  parts.push(`</svg>`);
  return parts.join('\n');
}
