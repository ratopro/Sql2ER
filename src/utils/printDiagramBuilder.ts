import {
  DatabaseItem,
  FrameNode,
  Relationship,
  StickyNode,
  TableNode,
  TableThemeColor,
} from '../types/erd';
import {
  COL_HEADER_HEIGHT,
  computeConnectorEndpoints,
  generateSmoothBezier,
  getTableHeight,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TABLE_WIDTH,
} from './canvasMath';
import { resolveStickyColors } from './stickyColors';

export type PaperSizeKey = 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal';
export type PaperOrientation = 'portrait' | 'landscape';
export type PaperMarginKey = 'none' | 'narrow' | 'normal' | 'wide';

export interface PaperSizeSpec {
  key: PaperSizeKey;
  label: string;
  /** Portrait width in mm */
  widthMm: number;
  /** Portrait height in mm */
  heightMm: number;
}

export const PAPER_SIZES: Record<PaperSizeKey, PaperSizeSpec> = {
  A4: { key: 'A4', label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  A3: { key: 'A3', label: 'A3 (297 × 420 mm)', widthMm: 297, heightMm: 420 },
  A5: { key: 'A5', label: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
  Letter: { key: 'Letter', label: 'Carta / Letter (216 × 279 mm)', widthMm: 215.9, heightMm: 279.4 },
  Legal: { key: 'Legal', label: 'Oficio / Legal (216 × 356 mm)', widthMm: 215.9, heightMm: 355.6 },
};

export const PAPER_MARGINS_MM: Record<PaperMarginKey, { label: string; mm: number }> = {
  none: { label: 'Sin margen (0 mm)', mm: 0 },
  narrow: { label: 'Estrecho (6 mm)', mm: 6 },
  normal: { label: 'Normal (12 mm)', mm: 12 },
  wide: { label: 'Amplio (20 mm)', mm: 20 },
};

export function getOrientedPageDimensions(
  size: PaperSizeKey,
  orientation: PaperOrientation
): { widthMm: number; heightMm: number } {
  const spec = PAPER_SIZES[size] || PAPER_SIZES.A4;
  return orientation === 'landscape'
    ? { widthMm: spec.heightMm, heightMm: spec.widthMm }
    : { widthMm: spec.widthMm, heightMm: spec.heightMm };
}

const TABLE_ACCENT_COLORS: Record<TableThemeColor, { header: string; border: string; lightTint: string }> = {
  indigo: { header: '#4f46e5', border: '#6366f1', lightTint: '#eef2ff' },
  purple: { header: '#7c3aed', border: '#8b5cf6', lightTint: '#f5f3ff' },
  emerald: { header: '#059669', border: '#10b981', lightTint: '#ecfdf5' },
  amber: { header: '#d97706', border: '#f59e0b', lightTint: '#fffbeb' },
  rose: { header: '#e11d48', border: '#f43f5e', lightTint: '#fff1f2' },
  cyan: { header: '#0891b2', border: '#06b6d4', lightTint: '#ecfeff' },
  teal: { header: '#0d9488', border: '#14b8a6', lightTint: '#f0fdfa' },
  slate: { header: '#475569', border: '#64748b', lightTint: '#f8fafc' },
};

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getSideRotationDeg(side: 'left' | 'right' | 'top' | 'bottom'): number {
  switch (side) {
    case 'right':
      return 0;
    case 'bottom':
      return 90;
    case 'left':
      return 180;
    case 'top':
      return 270;
  }
}

function renderErdEndpointSvg(
  point: { x: number; y: number },
  side: 'left' | 'right' | 'top' | 'bottom',
  card: '1' | 'N' | 'M' | '0..1',
  strokeColor: string,
  bgFill: string
): string {
  const rot = getSideRotationDeg(side);
  const inner: string[] = [];

  if (card === 'N' || card === 'M') {
    inner.push(`<line x1="0" y1="-8" x2="14" y2="0" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<line x1="0" y1="8" x2="14" y2="0" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<line x1="0" y1="0" x2="14" y2="0" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<line x1="15" y1="-6" x2="15" y2="6" stroke="${strokeColor}" stroke-width="1.6" stroke-linecap="round" />`);
  } else if (card === '1') {
    inner.push(`<line x1="0" y1="0" x2="15" y2="0" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<line x1="8" y1="-7" x2="8" y2="7" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<line x1="13" y1="-7" x2="13" y2="7" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
  } else {
    inner.push(`<line x1="0" y1="0" x2="18" y2="0" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<line x1="8" y1="-7" x2="8" y2="7" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" />`);
    inner.push(`<circle cx="16" cy="0" r="4.2" fill="${bgFill}" stroke="${strokeColor}" stroke-width="1.8" />`);
  }

  return `<g transform="translate(${point.x.toFixed(1)}, ${point.y.toFixed(1)}) rotate(${rot})">${inner.join('')}</g>`;
}

export interface StandaloneSvgResult {
  svg: string;
  width: number;
  height: number;
}

/**
 * Generates a crisp standalone vector SVG of the entire ERD canvas
 * (database panels, frames, tables with columns/PK/FK/types, curved relationships
 * with crow's foot endings, and sticky notes) with an exact bounding box so it
 * scales cleanly to any selected paper size without clipping.
 */
export function buildStandaloneErdSvg(params: {
  databases: DatabaseItem[];
  tables: TableNode[];
  relationships: Relationship[];
  frames: FrameNode[];
  stickies: StickyNode[];
  isDark: boolean;
}): StandaloneSvgResult {
  const { tables, relationships, frames, stickies, isDark } = params;

  const xs: number[] = [];
  const ys: number[] = [];

  frames.forEach(f => {
    xs.push(f.x, f.x + f.width);
    ys.push(f.y, f.y + f.height);
  });

  tables.forEach(t => {
    const w = t.width || TABLE_WIDTH;
    const h = getTableHeight(t, 1);
    xs.push(t.x, t.x + w);
    ys.push(t.y, t.y + h);
  });

  stickies.forEach(s => {
    xs.push(s.x, s.x + s.width);
    ys.push(s.y, s.y + s.height);
  });

  const pad = 48;
  const minX = (xs.length ? Math.min(...xs) : 0) - pad;
  const minY = (ys.length ? Math.min(...ys) : 0) - pad;
  const maxX = (xs.length ? Math.max(...xs) : 900) + pad;
  const maxY = (ys.length ? Math.max(...ys) : 600) + pad;
  const width = Math.max(Math.round(maxX - minX), 400);
  const height = Math.max(Math.round(maxY - minY), 300);

  const bg = isDark ? '#020617' : '#ffffff';
  const cardBg = isDark ? '#0f172a' : '#ffffff';
  const cardBorder = isDark ? '#334155' : '#cbd5e1';
  const rowDivider = isDark ? '#1e293b' : '#f1f5f9';
  const textPrimary = isDark ? '#f1f5f9' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const lineStroke = isDark ? '#94a3b8' : '#475569';

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${minX} ${minY} ${width} ${height}" preserveAspectRatio="xMidYMid meet">`
  );
  parts.push(`<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${bg}" />`);

  // 1. Frames & Database Panels
  const sortedFrames = [...frames].sort((a, b) => (a.databaseId ? -1 : 1) - (b.databaseId ? -1 : 1));
  sortedFrames.forEach(f => {
    const stroke = f.borderColor || '#6366f1';
    const fill = isDark ? 'rgba(99,102,241,0.06)' : (f.bgColor || 'rgba(99,102,241,0.04)');
    const dash =
      f.borderStyle === 'dotted' ? 'stroke-dasharray="2 4"' : f.borderStyle === 'solid' ? '' : 'stroke-dasharray="7 5"';
    parts.push(
      `<rect x="${f.x}" y="${f.y}" width="${f.width}" height="${f.height}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${
        f.borderWidth || 1.6
      }" ${dash} />` +
        `<text x="${f.x + 14}" y="${f.y + 22}" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="700" fill="${stroke}">${escapeXml(
          f.title
        )}</text>`
    );
  });

  // 2. Relationships (curved connectors + endings + cardinality badge)
  const tableMap = new Map(tables.map(t => [t.id, t]));
  relationships.forEach(rel => {
    const fromT = tableMap.get(rel.fromTableId);
    const toT = tableMap.get(rel.toTableId);
    if (!fromT || !toT) return;

    const endpoints = computeConnectorEndpoints(fromT, toT, rel.fromColumnId, rel.toColumnId, 1);
    const { path, mid } = generateSmoothBezier(
      endpoints.start,
      endpoints.end,
      endpoints.startSide,
      endpoints.endSide,
      rel.controlPoint1,
      rel.controlPoint2
    );

    const [startCard, endCard]: ['1' | 'N' | 'M' | '0..1', '1' | 'N' | 'M' | '0..1'] = (() => {
      switch (rel.cardinality) {
        case '1:N':
          return ['1', 'N'];
        case 'N:1':
          return ['N', '1'];
        case '1:1':
          return ['1', '1'];
        case 'N:M':
          return ['N', 'M'];
        case '0..1:1':
          return ['0..1', '1'];
        case '0..1:N':
          return ['0..1', 'N'];
        default:
          return ['1', 'N'];
      }
    })();

    const dash = rel.cardinality.includes('0..') ? 'stroke-dasharray="5 3"' : '';
    parts.push(`<path d="${path}" fill="none" stroke="${lineStroke}" stroke-width="1.8" ${dash} />`);
    parts.push(renderErdEndpointSvg(endpoints.start, endpoints.startSide, startCard, lineStroke, bg));
    parts.push(renderErdEndpointSvg(endpoints.end, endpoints.endSide, endCard, lineStroke, bg));

    const badgeText = rel.label ? `${rel.cardinality} · ${rel.label}` : rel.cardinality;
    const bw = Math.max(42, badgeText.length * 6.5 + 14);
    parts.push(
      `<rect x="${(mid.x - bw / 2).toFixed(1)}" y="${(mid.y - 9).toFixed(1)}" width="${bw}" height="18" rx="9" fill="${cardBg}" stroke="${cardBorder}" stroke-width="1" />` +
        `<text x="${mid.x.toFixed(1)}" y="${(mid.y + 3.5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${textPrimary}">${escapeXml(
          badgeText
        )}</text>`
    );
  });

  // 3. Tables
  tables.forEach(t => {
    const w = t.width || TABLE_WIDTH;
    const h = getTableHeight(t, 1);
    const accent = TABLE_ACCENT_COLORS[t.color] || TABLE_ACCENT_COLORS.indigo;

    parts.push(
      `<rect x="${t.x}" y="${t.y}" width="${w}" height="${h}" rx="10" fill="${cardBg}" stroke="${accent.border}" stroke-width="1.6" />`
    );
    // Header bar
    parts.push(
      `<path d="M ${t.x + 10} ${t.y} H ${t.x + w - 10} Q ${t.x + w} ${t.y} ${t.x + w} ${
        t.y + 10
      } V ${t.y + HEADER_HEIGHT} H ${t.x} V ${t.y + 10} Q ${t.x} ${t.y} ${t.x + 10} ${
        t.y
      } Z" fill="${accent.header}" />`
    );
    parts.push(
      `<text x="${t.x + 12}" y="${t.y + 27}" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${escapeXml(
        t.name
      )}</text>`
    );

    t.columns.forEach((col, idx) => {
      const ry = t.y + HEADER_HEIGHT + COL_HEADER_HEIGHT + idx * ROW_HEIGHT;
      if (idx > 0) {
        parts.push(
          `<line x1="${t.x + 1}" y1="${ry}" x2="${t.x + w - 1}" y2="${ry}" stroke="${rowDivider}" stroke-width="1" />`
        );
      }

      const keyTag = col.isPK && col.isFK ? 'PK/FK' : col.isPK ? 'PK' : col.isFK ? 'FK' : '';
      const keyColor = col.isPK ? '#d97706' : '#0284c7';
      const nameX = keyTag ? t.x + 42 : t.x + 12;

      if (keyTag) {
        parts.push(
          `<text x="${t.x + 10}" y="${ry + 20}" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="${keyColor}">${keyTag}</text>`
        );
      }

      const colName = col.name.length > 22 ? col.name.slice(0, 21) + '…' : col.name;
      parts.push(
        `<text x="${nameX}" y="${ry + 20}" font-family="ui-monospace, monospace" font-size="11" font-weight="${
          col.isPK ? '700' : '500'
        }" fill="${textPrimary}">${escapeXml(colName)}</text>`
      );

      const typeBase = (col.type || 'VARCHAR').toUpperCase();
      const typeLabel = col.length
        ? `${typeBase}(${col.length}${col.decimals ? `,${col.decimals}` : ''})`
        : typeBase;
      const shortType = typeLabel.length > 14 ? typeLabel.slice(0, 13) + '…' : typeLabel;
      parts.push(
        `<text x="${t.x + w - 10}" y="${ry + 20}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9.5" fill="${textMuted}">${escapeXml(
          shortType
        )}${!col.isNullable && !col.isPK ? ' NN' : ''}</text>`
      );
    });
  });

  // 4. Sticky Notes
  stickies.forEach(s => {
    const pal = resolveStickyColors(s.color, isDark);
    parts.push(
      `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="8" fill="${pal.fill}" stroke="${pal.border}" stroke-width="1.3" />`
    );
    const textLines = (s.text || '').split('\n').slice(0, 6);
    if (s.title) {
      parts.push(
        `<text x="${s.x + 10}" y="${s.y + 20}" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="700" fill="${pal.text}">${escapeXml(
          s.title.slice(0, 32)
        )}</text>`
      );
    }
    const startY = s.title ? s.y + 38 : s.y + 22;
    textLines.forEach((line, idx) => {
      parts.push(
        `<text x="${s.x + 10}" y="${startY + idx * 15}" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" fill="${pal.text}">${escapeXml(
          line.slice(0, 38)
        )}</text>`
      );
    });
  });

  parts.push('</svg>');
  return { svg: parts.join('\n'), width, height };
}
