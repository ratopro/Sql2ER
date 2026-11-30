import type { CompleteScriptSection } from './exportSql';

export interface ParsedPageRangeResult {
  pages: number[];
  invalidTokens: string[];
}

/**
 * Parses page selection text such as "1, 3-5, 8" into sorted unique 1-based page numbers.
 */
export function parsePageRangeInput(input: string, totalPages: number): ParsedPageRangeResult {
  if (totalPages <= 0) return { pages: [], invalidTokens: [] };
  const trimmed = input.trim();
  if (!trimmed) return { pages: [], invalidTokens: [] };

  const selected = new Set<number>();
  const invalidTokens: string[] = [];

  const parts = trimmed
    .split(/[,;]+/)
    .map(p => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      let start = parseInt(rangeMatch[1], 10);
      let end = parseInt(rangeMatch[2], 10);
      if (start > end) {
        const tmp = start;
        start = end;
        end = tmp;
      }
      if (end < 1 || start > totalPages) {
        invalidTokens.push(part);
        continue;
      }
      const clampedStart = Math.max(1, start);
      const clampedEnd = Math.min(totalPages, end);
      for (let p = clampedStart; p <= clampedEnd; p++) {
        selected.add(p);
      }
      continue;
    }

    const singleMatch = part.match(/^(\d+)$/);
    if (singleMatch) {
      const num = parseInt(singleMatch[1], 10);
      if (num >= 1 && num <= totalPages) {
        selected.add(num);
      } else {
        invalidTokens.push(part);
      }
      continue;
    }

    invalidTokens.push(part);
  }

  return {
    pages: Array.from(selected).sort((a, b) => a - b),
    invalidTokens,
  };
}

/**
 * Formats an array of 1-based page numbers into compact range notation, e.g. [1,2,3,5,7,8] -> "1-3, 5, 7-8".
 */
export function formatPagesToRangeString(pages: number[]): string {
  if (pages.length === 0) return '';
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = cur;
      prev = cur;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(', ');
}

export interface SqlPrintPage {
  pageNumber: number;
  startLine: number;
  endLine: number;
  lineIndices: number[]; // 0-based indices into codeLines
}

export interface SqlPaginationOptions {
  printableWidthMm: number;
  printableHeightMm: number;
  includeHeader: boolean;
}

/**
 * Splits a SQL script into discrete printable pages matching paper dimensions, accounting for wrapped long lines and step start headers.
 */
export function paginateSqlLines(
  codeLines: string[],
  sections: CompleteScriptSection[],
  options: SqlPaginationOptions
): SqlPrintPage[] {
  const { printableWidthMm, printableHeightMm, includeHeader } = options;

  // Reserve mm for page header & footer + inner container padding
  const headerFooterMm = includeHeader ? 18 : 4;
  const availableHeightMm = Math.max(40, printableHeightMm - headerFooterMm);

  // At ~8px print monospace (~12px line-height ≈ 3.18mm), allow safe buffer to avoid overflow
  const lineHeightMm = 3.45;
  const maxRowsPerPage = Math.max(10, Math.floor(availableHeightMm / lineHeightMm));

  // Estimate characters fitting on one line inside printableWidthMm (minus line-number gutter ~12mm & padding ~6mm)
  const usableWidthMm = Math.max(45, printableWidthMm - 18);
  const charWidthMm = 1.42;
  const maxCharsPerLine = Math.max(36, Math.floor(usableWidthMm / charWidthMm));

  const sectionStartLines = new Set(sections.map(s => s.lineNumber));

  const pages: SqlPrintPage[] = [];
  let currentIndices: number[] = [];
  let currentRows = 0;

  for (let idx = 0; idx < codeLines.length; idx++) {
    const lineNum = idx + 1;
    const line = codeLines[idx];
    const isStart = sectionStartLines.has(lineNum);

    const wrappedRows = Math.max(1, Math.ceil(Math.max(1, line.length) / maxCharsPerLine));
    const capRows = isStart ? 1.8 : 0;
    const neededRows = wrappedRows + capRows;

    // Avoid starting a new section on the very bottom 3 rows of a page
    const wouldOrphanStart = isStart && currentIndices.length > 0 && currentRows + neededRows + 3 > maxRowsPerPage;

    if (
      currentIndices.length > 0 &&
      (currentRows + neededRows > maxRowsPerPage || wouldOrphanStart)
    ) {
      pages.push({
        pageNumber: pages.length + 1,
        startLine: currentIndices[0] + 1,
        endLine: currentIndices[currentIndices.length - 1] + 1,
        lineIndices: currentIndices,
      });
      currentIndices = [];
      currentRows = 0;
    }

    currentIndices.push(idx);
    currentRows += neededRows;
  }

  if (currentIndices.length > 0) {
    pages.push({
      pageNumber: pages.length + 1,
      startLine: currentIndices[0] + 1,
      endLine: currentIndices[currentIndices.length - 1] + 1,
      lineIndices: currentIndices,
    });
  }

  if (pages.length === 0) {
    pages.push({
      pageNumber: 1,
      startLine: 1,
      endLine: 1,
      lineIndices: [],
    });
  }

  return pages;
}

export interface SvgViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export function parseSvgViewBox(svgText: string): SvgViewBox {
  const vbMatch = svgText.match(
    /viewBox="(-?[0-9.]+)\s+(-?[0-9.]+)\s+([0-9.]+)\s+([0-9.]+)"/
  );
  if (vbMatch) {
    return {
      minX: parseFloat(vbMatch[1]) || 0,
      minY: parseFloat(vbMatch[2]) || 0,
      width: Math.max(100, parseFloat(vbMatch[3]) || 800),
      height: Math.max(100, parseFloat(vbMatch[4]) || 600),
    };
  }
  return { minX: 0, minY: 0, width: 800, height: 600 };
}

export interface DiagramPrintTile {
  pageNumber: number;
  row: number;
  col: number;
  rows: number;
  cols: number;
  svgUrl: string;
}

/**
 * Generates 1 responsive fitted SVG page (when fitToPage=true) or a clean multi-page vector tile grid
 * (when fitToPage=false) so large diagrams print crisply across multiple sheets without clipping.
 */
export function buildDiagramPrintTiles(
  rawSvg: string,
  options: {
    printableWidthMm: number;
    printableHeightMm: number;
    includeHeader: boolean;
    includeLegend: boolean;
    fitToPage: boolean;
  }
): DiagramPrintTile[] {
  const vb = parseSvgViewBox(rawSvg);

  const buildSvgWithViewBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    preserveAspectRatio: string
  ): string => {
    const normalized = rawSvg.replace(/<svg([^>]*)>/, (_m, attrs: string) => {
      const cleaned = attrs
        .replace(/\swidth="[^"]*"/g, '')
        .replace(/\sheight="[^"]*"/g, '')
        .replace(/\sviewBox="[^"]*"/g, '')
        .replace(/\spreserveAspectRatio="[^"]*"/g, '');
      return `<svg${cleaned} viewBox="${x} ${y} ${w} ${h}" width="100%" height="100%" preserveAspectRatio="${preserveAspectRatio}">`;
    });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(normalized)}`;
  };

  if (options.fitToPage) {
    return [
      {
        pageNumber: 1,
        row: 0,
        col: 0,
        rows: 1,
        cols: 1,
        svgUrl: buildSvgWithViewBox(vb.minX, vb.minY, vb.width, vb.height, 'xMidYMid meet'),
      },
    ];
  }

  // 96 DPI ≈ 3.7795 px/mm
  const pxPerMm = 3.7795;
  const headerReserveMm = options.includeHeader ? 16 : 0;
  const legendReserveMm = options.includeLegend ? 22 : 0;
  const tilePxW = Math.max(200, options.printableWidthMm * pxPerMm);
  const tilePxH = Math.max(
    180,
    (options.printableHeightMm - headerReserveMm - legendReserveMm) * pxPerMm
  );

  const cols = Math.max(1, Math.min(8, Math.ceil(vb.width / tilePxW)));
  const rows = Math.max(1, Math.min(8, Math.ceil(vb.height / tilePxH)));

  const tiles: DiagramPrintTile[] = [];
  let pageNumber = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tileX = vb.minX + c * tilePxW;
      const tileY = vb.minY + r * tilePxH;
      tiles.push({
        pageNumber,
        row: r,
        col: c,
        rows,
        cols,
        svgUrl: buildSvgWithViewBox(tileX, tileY, tilePxW, tilePxH, 'xMinYMin meet'),
      });
      pageNumber += 1;
    }
  }

  return tiles;
}
