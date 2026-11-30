import type { CompleteScriptSection } from './exportSql';

export type SqlTokenType =
  | 'keyword'
  | 'constraint'
  | 'type'
  | 'function'
  | 'string'
  | 'quotedIdent'
  | 'number'
  | 'booleanNull'
  | 'entity'
  | 'identifier'
  | 'operator'
  | 'punctuation'
  | 'comment'
  | 'whitespace';

export interface SqlToken {
  type: SqlTokenType;
  value: string;
}

const SQL_KEYWORDS = new Set([
  'CREATE',
  'TABLE',
  'DATABASE',
  'SCHEMA',
  'VIEW',
  'INDEX',
  'TRIGGER',
  'PROCEDURE',
  'FUNCTION',
  'ALTER',
  'ADD',
  'COLUMN',
  'DROP',
  'MODIFY',
  'RENAME',
  'TO',
  'TYPE',
  'USE',
  'IF',
  'EXISTS',
  'OR',
  'REPLACE',
  'AS',
  'ON',
  'DELETE',
  'UPDATE',
  'SET',
  'INSERT',
  'INTO',
  'VALUES',
  'SELECT',
  'DISTINCT',
  'FROM',
  'WHERE',
  'JOIN',
  'INNER',
  'LEFT',
  'RIGHT',
  'FULL',
  'OUTER',
  'CROSS',
  'NATURAL',
  'USING',
  'GROUP',
  'BY',
  'ORDER',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'FETCH',
  'UNION',
  'INTERSECT',
  'EXCEPT',
  'ALL',
  'AND',
  'IN',
  'IS',
  'BETWEEN',
  'LIKE',
  'ILIKE',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'ASC',
  'DESC',
  'WITH',
  'RECURSIVE',
  'RETURNING',
  'BEGIN',
  'COMMIT',
  'ROLLBACK',
  'TRANSACTION',
  'NO',
]);

const SQL_CONSTRAINTS = new Set([
  'CONSTRAINT',
  'PRIMARY',
  'FOREIGN',
  'KEY',
  'REFERENCES',
  'UNIQUE',
  'CHECK',
  'DEFAULT',
  'AUTO_INCREMENT',
  'AUTOINCREMENT',
  'GENERATED',
  'ALWAYS',
  'IDENTITY',
  'CASCADE',
  'RESTRICT',
  'ACTION',
  'NOT',
  'UNSIGNED',
  'ZEROFILL',
]);

const SQL_TYPES = new Set([
  'INT',
  'INTEGER',
  'BIGINT',
  'SMALLINT',
  'TINYINT',
  'MEDIUMINT',
  'SERIAL',
  'BIGSERIAL',
  'SMALLSERIAL',
  'VARCHAR',
  'CHAR',
  'CHARACTER',
  'VARYING',
  'NVARCHAR',
  'NCHAR',
  'TEXT',
  'TINYTEXT',
  'MEDIUMTEXT',
  'LONGTEXT',
  'CLOB',
  'DECIMAL',
  'DEC',
  'NUMERIC',
  'FLOAT',
  'DOUBLE',
  'PRECISION',
  'REAL',
  'BOOLEAN',
  'BOOL',
  'BIT',
  'DATE',
  'DATETIME',
  'TIMESTAMP',
  'TIMESTAMPTZ',
  'TIME',
  'YEAR',
  'INTERVAL',
  'JSON',
  'JSONB',
  'UUID',
  'BLOB',
  'BYTEA',
  'BINARY',
  'VARBINARY',
  'ENUM',
  'MONEY',
]);

const SQL_BOOLEAN_NULL = new Set(['NULL', 'TRUE', 'FALSE']);

const SQL_FUNCTIONS = new Set([
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'COALESCE',
  'NULLIF',
  'IFNULL',
  'NOW',
  'CURRENT_TIMESTAMP',
  'CURRENT_DATE',
  'CURRENT_TIME',
  'UPPER',
  'LOWER',
  'CONCAT',
  'SUBSTRING',
  'SUBSTR',
  'TRIM',
  'LTRIM',
  'RTRIM',
  'LENGTH',
  'CHAR_LENGTH',
  'ROUND',
  'FLOOR',
  'CEIL',
  'CEILING',
  'ABS',
  'CAST',
  'CONVERT',
  'EXTRACT',
  'DATE_PART',
  'DATE_TRUNC',
  'GROUP_CONCAT',
  'STRING_AGG',
  'JSON_AGG',
  'ROW_NUMBER',
  'RANK',
  'DENSE_RANK',
]);

// Keywords that introduce a table, view, database, index, or constraint identifier
const ENTITY_INTRODUCERS = new Set([
  'TABLE',
  'INTO',
  'FROM',
  'JOIN',
  'REFERENCES',
  'VIEW',
  'DATABASE',
  'USE',
  'CONSTRAINT',
  'INDEX',
  'UPDATE',
]);

const SKIPPABLE_BEFORE_ENTITY = new Set(['IF', 'NOT', 'EXISTS', 'ONLY']);

/**
 * Tokenizes a single line of SQL into typed tokens for safe React rendering (no HTML injection).
 */
export function tokenizeSqlLine(line: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  const len = line.length;
  let i = 0;
  let expectingEntity = false;
  let prevSignificantWord = '';

  while (i < len) {
    const ch = line[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      let start = i;
      while (i < len && (line[i] === ' ' || line[i] === '\t' || line[i] === '\r')) {
        i++;
      }
      tokens.push({ type: 'whitespace', value: line.slice(start, i) });
      continue;
    }

    // Single-line SQL comment (-- ...)
    if (ch === '-' && i + 1 < len && line[i + 1] === '-') {
      tokens.push({ type: 'comment', value: line.slice(i) });
      break;
    }

    // Single-quoted string literal ('...') supporting escaped ''
    if (ch === "'") {
      let start = i;
      i++;
      while (i < len) {
        if (line[i] === "'") {
          if (i + 1 < len && line[i + 1] === "'") {
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      tokens.push({ type: 'string', value: line.slice(start, i) });
      expectingEntity = false;
      prevSignificantWord = '';
      continue;
    }

    // Quoted identifier (`...` or "...")
    if (ch === '`' || ch === '"') {
      const quote = ch;
      let start = i;
      i++;
      while (i < len) {
        if (line[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      tokens.push({
        type: expectingEntity ? 'entity' : 'quotedIdent',
        value: line.slice(start, i),
      });
      expectingEntity = false;
      prevSignificantWord = '';
      continue;
    }

    // Number literal
    if (
      (ch >= '0' && ch <= '9') ||
      (ch === '.' && i + 1 < len && line[i + 1] >= '0' && line[i + 1] <= '9')
    ) {
      let start = i;
      let hasDot = ch === '.';
      i++;
      while (i < len) {
        const c = line[i];
        if (c >= '0' && c <= '9') {
          i++;
        } else if (c === '.' && !hasDot) {
          hasDot = true;
          i++;
        } else {
          break;
        }
      }
      tokens.push({ type: 'number', value: line.slice(start, i) });
      expectingEntity = false;
      prevSignificantWord = '';
      continue;
    }

    // Identifier / Keyword / Type / Function
    if (/[A-Za-z_À-ÿ]/.test(ch)) {
      let start = i;
      i++;
      while (i < len && /[A-Za-z0-9_À-ÿ$]/.test(line[i])) {
        i++;
      }
      const raw = line.slice(start, i);
      const upper = raw.toUpperCase();

      // Peek ahead skipping spaces to check if followed by '('
      let peek = i;
      while (peek < len && line[peek] === ' ') peek++;
      const followedByParen = peek < len && line[peek] === '(';

      let tokenType: SqlTokenType = 'identifier';

      if (expectingEntity && SKIPPABLE_BEFORE_ENTITY.has(upper)) {
        tokenType = SQL_CONSTRAINTS.has(upper) ? 'constraint' : 'keyword';
      } else if (expectingEntity && !SQL_KEYWORDS.has(upper) && !SQL_CONSTRAINTS.has(upper)) {
        tokenType = 'entity';
        expectingEntity = false;
      } else if (SQL_BOOLEAN_NULL.has(upper)) {
        tokenType = 'booleanNull';
        expectingEntity = false;
      } else if (SQL_TYPES.has(upper)) {
        tokenType = 'type';
        expectingEntity = false;
      } else if (SQL_CONSTRAINTS.has(upper)) {
        tokenType = 'constraint';
        if (ENTITY_INTRODUCERS.has(upper)) {
          expectingEntity = true;
        } else {
          expectingEntity = false;
        }
      } else if (SQL_KEYWORDS.has(upper)) {
        tokenType = 'keyword';
        if (ENTITY_INTRODUCERS.has(upper)) {
          expectingEntity = true;
        } else if (upper === 'ON' && prevSignificantWord === 'INDEX') {
          expectingEntity = true;
        } else if (!SKIPPABLE_BEFORE_ENTITY.has(upper)) {
          expectingEntity = false;
        }
      } else if (SQL_FUNCTIONS.has(upper) || followedByParen) {
        tokenType = 'function';
        expectingEntity = false;
      } else {
        tokenType = 'identifier';
        expectingEntity = false;
      }

      tokens.push({ type: tokenType, value: raw });
      if (upper === 'INDEX' || upper === 'TABLE' || upper === 'VIEW') {
        prevSignificantWord = upper;
      } else if (tokenType !== 'entity' && upper !== 'IF' && upper !== 'NOT' && upper !== 'EXISTS') {
        prevSignificantWord = upper;
      }
      continue;
    }

    // Two-character operators
    const twoChar = line.slice(i, i + 2);
    if (
      twoChar === '<>' ||
      twoChar === '!=' ||
      twoChar === '<=' ||
      twoChar === '>=' ||
      twoChar === '||' ||
      twoChar === '::'
    ) {
      tokens.push({ type: 'operator', value: twoChar });
      i += 2;
      expectingEntity = false;
      continue;
    }

    // Single-character operators
    if ('=<>+-*/%'.includes(ch)) {
      tokens.push({ type: 'operator', value: ch });
      i++;
      expectingEntity = false;
      continue;
    }

    // Punctuation
    if ('(),;.'.includes(ch)) {
      tokens.push({ type: 'punctuation', value: ch });
      i++;
      if (ch === ';' || ch === '(' || ch === ')') {
        expectingEntity = false;
      }
      continue;
    }

    // Fallback single character
    tokens.push({ type: 'punctuation', value: ch });
    i++;
  }

  return tokens;
}

export const SQL_TOKEN_CLASS_MAP: Record<SqlTokenType, string> = {
  keyword: 'text-sky-400 font-semibold',
  constraint: 'text-purple-400 font-semibold',
  type: 'text-teal-300 font-medium',
  function: 'text-yellow-300',
  string: 'text-emerald-300',
  quotedIdent: 'text-amber-200',
  number: 'text-orange-300',
  booleanNull: 'text-rose-400 font-semibold',
  entity: 'text-amber-200 font-semibold',
  identifier: 'text-slate-100',
  operator: 'text-pink-300',
  punctuation: 'text-slate-400',
  comment: 'text-slate-400 italic',
  whitespace: '',
};

export interface StepColorTheme {
  id: string;
  label: string;
  dot: string;
  iconText: string;
  sidebarAccentBorder: string;
  sidebarActive: string;
  sidebarBadge: string;
  gutterBorder: string;
  lineBg: string;
  bannerBg: string;
  endBorder: string;
  startCapBg: string;
  startCapBorder: string;
  startCapText: string;
  startPillBg: string;
  lineNumberText: string;
  bannerText: string;
  commentText: string;
  identifierText: string;
  endBadge: string;
}

const STEP_PALETTE: StepColorTheme[] = [
  {
    id: 'amber',
    label: 'Ámbar',
    dot: 'bg-amber-400',
    iconText: 'text-amber-500 dark:text-amber-400',
    sidebarAccentBorder: 'border-l-amber-500',
    sidebarActive: 'bg-amber-50 dark:bg-amber-950/45 border-amber-400 dark:border-amber-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    gutterBorder: 'border-l-[3px] border-l-amber-400',
    lineBg: 'bg-amber-500/[0.06] hover:bg-amber-500/[0.12]',
    bannerBg: 'bg-amber-500/[0.15]',
    endBorder: 'border-b border-amber-500/40',
    startCapBg: 'bg-amber-500/[0.18]',
    startCapBorder: 'border-t border-amber-400/55',
    startCapText: 'text-amber-200',
    startPillBg: 'bg-amber-400/20 text-amber-200 border-amber-400/45',
    lineNumberText: 'text-amber-400/80',
    bannerText: 'text-amber-300 font-semibold',
    commentText: 'text-amber-200/85 italic',
    identifierText: 'text-amber-100',
    endBadge: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
  },
  {
    id: 'sky',
    label: 'Azul cielo',
    dot: 'bg-sky-400',
    iconText: 'text-sky-500 dark:text-sky-400',
    sidebarAccentBorder: 'border-l-sky-500',
    sidebarActive: 'bg-sky-50 dark:bg-sky-950/45 border-sky-400 dark:border-sky-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    gutterBorder: 'border-l-[3px] border-l-sky-400',
    lineBg: 'bg-sky-500/[0.06] hover:bg-sky-500/[0.12]',
    bannerBg: 'bg-sky-500/[0.15]',
    endBorder: 'border-b border-sky-500/40',
    startCapBg: 'bg-sky-500/[0.18]',
    startCapBorder: 'border-t border-sky-400/55',
    startCapText: 'text-sky-200',
    startPillBg: 'bg-sky-400/20 text-sky-200 border-sky-400/45',
    lineNumberText: 'text-sky-400/80',
    bannerText: 'text-sky-300 font-semibold',
    commentText: 'text-sky-200/85 italic',
    identifierText: 'text-sky-100',
    endBadge: 'bg-sky-500/20 text-sky-200 border-sky-400/45',
  },
  {
    id: 'emerald',
    label: 'Esmeralda',
    dot: 'bg-emerald-400',
    iconText: 'text-emerald-500 dark:text-emerald-400',
    sidebarAccentBorder: 'border-l-emerald-500',
    sidebarActive: 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 dark:border-emerald-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    gutterBorder: 'border-l-[3px] border-l-emerald-400',
    lineBg: 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.12]',
    bannerBg: 'bg-emerald-500/[0.15]',
    endBorder: 'border-b border-emerald-500/40',
    startCapBg: 'bg-emerald-500/[0.18]',
    startCapBorder: 'border-t border-emerald-400/55',
    startCapText: 'text-emerald-200',
    startPillBg: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/45',
    lineNumberText: 'text-emerald-400/80',
    bannerText: 'text-emerald-300 font-semibold',
    commentText: 'text-emerald-200/85 italic',
    identifierText: 'text-emerald-100',
    endBadge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45',
  },
  {
    id: 'violet',
    label: 'Violeta',
    dot: 'bg-violet-400',
    iconText: 'text-violet-500 dark:text-violet-400',
    sidebarAccentBorder: 'border-l-violet-500',
    sidebarActive: 'bg-violet-50 dark:bg-violet-950/45 border-violet-400 dark:border-violet-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    gutterBorder: 'border-l-[3px] border-l-violet-400',
    lineBg: 'bg-violet-500/[0.06] hover:bg-violet-500/[0.12]',
    bannerBg: 'bg-violet-500/[0.15]',
    endBorder: 'border-b border-violet-500/40',
    startCapBg: 'bg-violet-500/[0.18]',
    startCapBorder: 'border-t border-violet-400/55',
    startCapText: 'text-violet-200',
    startPillBg: 'bg-violet-400/20 text-violet-200 border-violet-400/45',
    lineNumberText: 'text-violet-400/80',
    bannerText: 'text-violet-300 font-semibold',
    commentText: 'text-violet-200/85 italic',
    identifierText: 'text-violet-100',
    endBadge: 'bg-violet-500/20 text-violet-200 border-violet-400/45',
  },
  {
    id: 'rose',
    label: 'Rosa',
    dot: 'bg-rose-400',
    iconText: 'text-rose-500 dark:text-rose-400',
    sidebarAccentBorder: 'border-l-rose-500',
    sidebarActive: 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 dark:border-rose-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    gutterBorder: 'border-l-[3px] border-l-rose-400',
    lineBg: 'bg-rose-500/[0.06] hover:bg-rose-500/[0.12]',
    bannerBg: 'bg-rose-500/[0.15]',
    endBorder: 'border-b border-rose-500/40',
    startCapBg: 'bg-rose-500/[0.18]',
    startCapBorder: 'border-t border-rose-400/55',
    startCapText: 'text-rose-200',
    startPillBg: 'bg-rose-400/20 text-rose-200 border-rose-400/45',
    lineNumberText: 'text-rose-400/80',
    bannerText: 'text-rose-300 font-semibold',
    commentText: 'text-rose-200/85 italic',
    identifierText: 'text-rose-100',
    endBadge: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
  },
  {
    id: 'cyan',
    label: 'Cian',
    dot: 'bg-cyan-400',
    iconText: 'text-cyan-500 dark:text-cyan-400',
    sidebarAccentBorder: 'border-l-cyan-500',
    sidebarActive: 'bg-cyan-50 dark:bg-cyan-950/45 border-cyan-400 dark:border-cyan-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    gutterBorder: 'border-l-[3px] border-l-cyan-400',
    lineBg: 'bg-cyan-500/[0.06] hover:bg-cyan-500/[0.12]',
    bannerBg: 'bg-cyan-500/[0.15]',
    endBorder: 'border-b border-cyan-500/40',
    startCapBg: 'bg-cyan-500/[0.18]',
    startCapBorder: 'border-t border-cyan-400/55',
    startCapText: 'text-cyan-200',
    startPillBg: 'bg-cyan-400/20 text-cyan-200 border-cyan-400/45',
    lineNumberText: 'text-cyan-400/80',
    bannerText: 'text-cyan-300 font-semibold',
    commentText: 'text-cyan-200/85 italic',
    identifierText: 'text-cyan-100',
    endBadge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
  },
  {
    id: 'orange',
    label: 'Naranja',
    dot: 'bg-orange-400',
    iconText: 'text-orange-500 dark:text-orange-400',
    sidebarAccentBorder: 'border-l-orange-500',
    sidebarActive: 'bg-orange-50 dark:bg-orange-950/45 border-orange-400 dark:border-orange-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    gutterBorder: 'border-l-[3px] border-l-orange-400',
    lineBg: 'bg-orange-500/[0.06] hover:bg-orange-500/[0.12]',
    bannerBg: 'bg-orange-500/[0.15]',
    endBorder: 'border-b border-orange-500/40',
    startCapBg: 'bg-orange-500/[0.18]',
    startCapBorder: 'border-t border-orange-400/55',
    startCapText: 'text-orange-200',
    startPillBg: 'bg-orange-400/20 text-orange-200 border-orange-400/45',
    lineNumberText: 'text-orange-400/80',
    bannerText: 'text-orange-300 font-semibold',
    commentText: 'text-orange-200/85 italic',
    identifierText: 'text-orange-100',
    endBadge: 'bg-orange-500/20 text-orange-200 border-orange-400/45',
  },
  {
    id: 'fuchsia',
    label: 'Fucsia',
    dot: 'bg-fuchsia-400',
    iconText: 'text-fuchsia-500 dark:text-fuchsia-400',
    sidebarAccentBorder: 'border-l-fuchsia-500',
    sidebarActive: 'bg-fuchsia-50 dark:bg-fuchsia-950/45 border-fuchsia-400 dark:border-fuchsia-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30',
    gutterBorder: 'border-l-[3px] border-l-fuchsia-400',
    lineBg: 'bg-fuchsia-500/[0.06] hover:bg-fuchsia-500/[0.12]',
    bannerBg: 'bg-fuchsia-500/[0.15]',
    endBorder: 'border-b border-fuchsia-500/40',
    startCapBg: 'bg-fuchsia-500/[0.18]',
    startCapBorder: 'border-t border-fuchsia-400/55',
    startCapText: 'text-fuchsia-200',
    startPillBg: 'bg-fuchsia-400/20 text-fuchsia-200 border-fuchsia-400/45',
    lineNumberText: 'text-fuchsia-400/80',
    bannerText: 'text-fuchsia-300 font-semibold',
    commentText: 'text-fuchsia-200/85 italic',
    identifierText: 'text-fuchsia-100',
    endBadge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
  },
];

const SPECIAL_THEMES: Record<'canvas_sync' | 'views' | 'data', StepColorTheme> = {
  canvas_sync: {
    id: 'lime',
    label: 'Lima',
    dot: 'bg-lime-400',
    iconText: 'text-lime-500 dark:text-lime-400',
    sidebarAccentBorder: 'border-l-lime-500',
    sidebarActive: 'bg-lime-50 dark:bg-lime-950/45 border-lime-400 dark:border-lime-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-lime-500/15 text-lime-700 dark:text-lime-300 border-lime-500/30',
    gutterBorder: 'border-l-[3px] border-l-lime-400',
    lineBg: 'bg-lime-500/[0.06] hover:bg-lime-500/[0.12]',
    bannerBg: 'bg-lime-500/[0.15]',
    endBorder: 'border-b border-lime-500/40',
    startCapBg: 'bg-lime-500/[0.18]',
    startCapBorder: 'border-t border-lime-400/55',
    startCapText: 'text-lime-200',
    startPillBg: 'bg-lime-400/20 text-lime-200 border-lime-400/45',
    lineNumberText: 'text-lime-400/80',
    bannerText: 'text-lime-300 font-semibold',
    commentText: 'text-lime-200/85 italic',
    identifierText: 'text-lime-100',
    endBadge: 'bg-lime-500/20 text-lime-200 border-lime-400/45',
  },
  views: {
    id: 'indigo',
    label: 'Índigo',
    dot: 'bg-indigo-400',
    iconText: 'text-indigo-500 dark:text-indigo-400',
    sidebarAccentBorder: 'border-l-indigo-500',
    sidebarActive: 'bg-indigo-50 dark:bg-indigo-950/45 border-indigo-400 dark:border-indigo-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    gutterBorder: 'border-l-[3px] border-l-indigo-400',
    lineBg: 'bg-indigo-500/[0.06] hover:bg-indigo-500/[0.12]',
    bannerBg: 'bg-indigo-500/[0.15]',
    endBorder: 'border-b border-indigo-500/40',
    startCapBg: 'bg-indigo-500/[0.18]',
    startCapBorder: 'border-t border-indigo-400/55',
    startCapText: 'text-indigo-200',
    startPillBg: 'bg-indigo-400/20 text-indigo-200 border-indigo-400/45',
    lineNumberText: 'text-indigo-400/80',
    bannerText: 'text-indigo-300 font-semibold',
    commentText: 'text-indigo-200/85 italic',
    identifierText: 'text-indigo-100',
    endBadge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/45',
  },
  data: {
    id: 'teal',
    label: 'Turquesa',
    dot: 'bg-teal-400',
    iconText: 'text-teal-500 dark:text-teal-400',
    sidebarAccentBorder: 'border-l-teal-500',
    sidebarActive: 'bg-teal-50 dark:bg-teal-950/45 border-teal-400 dark:border-teal-600 text-slate-900 dark:text-slate-100',
    sidebarBadge: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    gutterBorder: 'border-l-[3px] border-l-teal-400',
    lineBg: 'bg-teal-500/[0.06] hover:bg-teal-500/[0.12]',
    bannerBg: 'bg-teal-500/[0.15]',
    endBorder: 'border-b border-teal-500/40',
    startCapBg: 'bg-teal-500/[0.18]',
    startCapBorder: 'border-t border-teal-400/55',
    startCapText: 'text-teal-200',
    startPillBg: 'bg-teal-400/20 text-teal-200 border-teal-400/45',
    lineNumberText: 'text-teal-400/80',
    bannerText: 'text-teal-300 font-semibold',
    commentText: 'text-teal-200/85 italic',
    identifierText: 'text-teal-100',
    endBadge: 'bg-teal-500/20 text-teal-200 border-teal-400/45',
  },
};

export function getSectionColorTheme(
  section: CompleteScriptSection,
  sectionIndex: number
): StepColorTheme {
  if (section.kind === 'canvas_sync') return SPECIAL_THEMES.canvas_sync;
  if (section.kind === 'views') return SPECIAL_THEMES.views;
  if (section.kind === 'data') return SPECIAL_THEMES.data;
  const idx = section.stepIndex ?? sectionIndex;
  return STEP_PALETTE[Math.abs(idx) % STEP_PALETTE.length];
}

// High-contrast syntax colors designed for white paper printing
export const SQL_TOKEN_PRINT_CLASS_MAP: Record<SqlTokenType, string> = {
  keyword: 'text-blue-700 font-semibold',
  constraint: 'text-purple-700 font-semibold',
  type: 'text-teal-700 font-medium',
  function: 'text-amber-700',
  string: 'text-emerald-700',
  quotedIdent: 'text-amber-800',
  number: 'text-orange-700',
  booleanNull: 'text-rose-700 font-semibold',
  entity: 'text-amber-800 font-semibold',
  identifier: 'text-slate-900',
  operator: 'text-pink-700',
  punctuation: 'text-slate-500',
  comment: 'text-slate-500 italic',
  whitespace: '',
};

export interface PrintStepColorTheme {
  id: string;
  dot: string;
  gutterBorder: string;
  lineBg: string;
  bannerBg: string;
  bannerText: string;
  commentText: string;
  lineNumberText: string;
  badgeClass: string;
  endBorder: string;
}

const PRINT_STEP_PALETTE: PrintStepColorTheme[] = [
  {
    id: 'amber',
    dot: 'bg-amber-500',
    gutterBorder: 'border-l-[3px] border-l-amber-500',
    lineBg: 'bg-amber-50/45',
    bannerBg: 'bg-amber-100/75',
    bannerText: 'text-amber-900 font-semibold',
    commentText: 'text-amber-800/85 italic',
    lineNumberText: 'text-amber-700/75',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    endBorder: 'border-b border-amber-300',
  },
  {
    id: 'sky',
    dot: 'bg-sky-500',
    gutterBorder: 'border-l-[3px] border-l-sky-500',
    lineBg: 'bg-sky-50/45',
    bannerBg: 'bg-sky-100/75',
    bannerText: 'text-sky-900 font-semibold',
    commentText: 'text-sky-800/85 italic',
    lineNumberText: 'text-sky-700/75',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
    endBorder: 'border-b border-sky-300',
  },
  {
    id: 'emerald',
    dot: 'bg-emerald-500',
    gutterBorder: 'border-l-[3px] border-l-emerald-500',
    lineBg: 'bg-emerald-50/45',
    bannerBg: 'bg-emerald-100/75',
    bannerText: 'text-emerald-900 font-semibold',
    commentText: 'text-emerald-800/85 italic',
    lineNumberText: 'text-emerald-700/75',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    endBorder: 'border-b border-emerald-300',
  },
  {
    id: 'violet',
    dot: 'bg-violet-500',
    gutterBorder: 'border-l-[3px] border-l-violet-500',
    lineBg: 'bg-violet-50/45',
    bannerBg: 'bg-violet-100/75',
    bannerText: 'text-violet-900 font-semibold',
    commentText: 'text-violet-800/85 italic',
    lineNumberText: 'text-violet-700/75',
    badgeClass: 'bg-violet-100 text-violet-900 border-violet-300',
    endBorder: 'border-b border-violet-300',
  },
  {
    id: 'rose',
    dot: 'bg-rose-500',
    gutterBorder: 'border-l-[3px] border-l-rose-500',
    lineBg: 'bg-rose-50/45',
    bannerBg: 'bg-rose-100/75',
    bannerText: 'text-rose-900 font-semibold',
    commentText: 'text-rose-800/85 italic',
    lineNumberText: 'text-rose-700/75',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
    endBorder: 'border-b border-rose-300',
  },
  {
    id: 'cyan',
    dot: 'bg-cyan-500',
    gutterBorder: 'border-l-[3px] border-l-cyan-500',
    lineBg: 'bg-cyan-50/45',
    bannerBg: 'bg-cyan-100/75',
    bannerText: 'text-cyan-900 font-semibold',
    commentText: 'text-cyan-800/85 italic',
    lineNumberText: 'text-cyan-700/75',
    badgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    endBorder: 'border-b border-cyan-300',
  },
  {
    id: 'orange',
    dot: 'bg-orange-500',
    gutterBorder: 'border-l-[3px] border-l-orange-500',
    lineBg: 'bg-orange-50/45',
    bannerBg: 'bg-orange-100/75',
    bannerText: 'text-orange-900 font-semibold',
    commentText: 'text-orange-800/85 italic',
    lineNumberText: 'text-orange-700/75',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
    endBorder: 'border-b border-orange-300',
  },
  {
    id: 'fuchsia',
    dot: 'bg-fuchsia-500',
    gutterBorder: 'border-l-[3px] border-l-fuchsia-500',
    lineBg: 'bg-fuchsia-50/45',
    bannerBg: 'bg-fuchsia-100/75',
    bannerText: 'text-fuchsia-900 font-semibold',
    commentText: 'text-fuchsia-800/85 italic',
    lineNumberText: 'text-fuchsia-700/75',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300',
    endBorder: 'border-b border-fuchsia-300',
  },
];

const PRINT_SPECIAL_THEMES: Record<'canvas_sync' | 'views' | 'data', PrintStepColorTheme> = {
  canvas_sync: {
    id: 'lime',
    dot: 'bg-lime-600',
    gutterBorder: 'border-l-[3px] border-l-lime-600',
    lineBg: 'bg-lime-50/45',
    bannerBg: 'bg-lime-100/75',
    bannerText: 'text-lime-900 font-semibold',
    commentText: 'text-lime-800/85 italic',
    lineNumberText: 'text-lime-700/75',
    badgeClass: 'bg-lime-100 text-lime-900 border-lime-300',
    endBorder: 'border-b border-lime-300',
  },
  views: {
    id: 'indigo',
    dot: 'bg-indigo-500',
    gutterBorder: 'border-l-[3px] border-l-indigo-500',
    lineBg: 'bg-indigo-50/45',
    bannerBg: 'bg-indigo-100/75',
    bannerText: 'text-indigo-900 font-semibold',
    commentText: 'text-indigo-800/85 italic',
    lineNumberText: 'text-indigo-700/75',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    endBorder: 'border-b border-indigo-300',
  },
  data: {
    id: 'teal',
    dot: 'bg-teal-500',
    gutterBorder: 'border-l-[3px] border-l-teal-500',
    lineBg: 'bg-teal-50/45',
    bannerBg: 'bg-teal-100/75',
    bannerText: 'text-teal-900 font-semibold',
    commentText: 'text-teal-800/85 italic',
    lineNumberText: 'text-teal-700/75',
    badgeClass: 'bg-teal-100 text-teal-900 border-teal-300',
    endBorder: 'border-b border-teal-300',
  },
};

export function getSectionPrintColorTheme(
  section: CompleteScriptSection,
  sectionIndex: number
): PrintStepColorTheme {
  if (section.kind === 'canvas_sync') return PRINT_SPECIAL_THEMES.canvas_sync;
  if (section.kind === 'views') return PRINT_SPECIAL_THEMES.views;
  if (section.kind === 'data') return PRINT_SPECIAL_THEMES.data;
  const idx = section.stepIndex ?? sectionIndex;
  return PRINT_STEP_PALETTE[Math.abs(idx) % PRINT_STEP_PALETTE.length];
}

export function getStepDotClassByIndex(stepIndex: number): string {
  return PRINT_STEP_PALETTE[Math.abs(stepIndex) % PRINT_STEP_PALETTE.length].dot;
}

