import { StickyColor, StickyPresetColor } from '../types/erd';

export interface StickyColorPreset {
  id: StickyPresetColor;
  name: string;
  /** Base swatch & light-mode fill hex */
  fill: string;
  /** Light-mode border hex */
  border: string;
  /** Light-mode text hex */
  text: string;
  /** Dark-mode fill hex */
  darkFill: string;
  /** Dark-mode border hex */
  darkBorder: string;
  /** Dark-mode text hex */
  darkText: string;
}

export const STICKY_COLOR_PRESETS: StickyColorPreset[] = [
  // Row 1: Cálidos
  {
    id: 'yellow',
    name: 'Amarillo',
    fill: '#fef3c7',
    border: '#fcd34d',
    text: '#451a03',
    darkFill: '#451a03',
    darkBorder: '#92400e',
    darkText: '#fef3c7',
  },
  {
    id: 'amber',
    name: 'Ámbar',
    fill: '#fde68a',
    border: '#f59e0b',
    text: '#451a03',
    darkFill: '#5c2805',
    darkBorder: '#b45309',
    darkText: '#fde68a',
  },
  {
    id: 'orange',
    name: 'Naranja',
    fill: '#ffedd5',
    border: '#fdba74',
    text: '#431407',
    darkFill: '#431407',
    darkBorder: '#9a3412',
    darkText: '#ffedd5',
  },
  {
    id: 'coral',
    name: 'Coral',
    fill: '#fee2e2',
    border: '#fca5a5',
    text: '#450a0a',
    darkFill: '#450a0a',
    darkBorder: '#991b1b',
    darkText: '#fee2e2',
  },
  {
    id: 'rose',
    name: 'Rosa suave',
    fill: '#ffe4e6',
    border: '#fda4af',
    text: '#4c0519',
    darkFill: '#4c0519',
    darkBorder: '#9f1239',
    darkText: '#ffe4e6',
  },
  {
    id: 'pink',
    name: 'Rosa',
    fill: '#fce7f3',
    border: '#f9a8d4',
    text: '#500724',
    darkFill: '#500724',
    darkBorder: '#9d174d',
    darkText: '#fce7f3',
  },

  // Row 2: Verdes y Azules
  {
    id: 'green',
    name: 'Lima',
    fill: '#ecfccb',
    border: '#bef264',
    text: '#1a2e05',
    darkFill: '#1a2e05',
    darkBorder: '#3f6212',
    darkText: '#ecfccb',
  },
  {
    id: 'emerald',
    name: 'Esmeralda',
    fill: '#d1fae5',
    border: '#6ee7b7',
    text: '#022c22',
    darkFill: '#022c22',
    darkBorder: '#065f46',
    darkText: '#d1fae5',
  },
  {
    id: 'teal',
    name: 'Menta',
    fill: '#ccfbf1',
    border: '#5eead4',
    text: '#042f2e',
    darkFill: '#042f2e',
    darkBorder: '#115e59',
    darkText: '#ccfbf1',
  },
  {
    id: 'cyan',
    name: 'Cian',
    fill: '#cffafe',
    border: '#67e8f9',
    text: '#083344',
    darkFill: '#083344',
    darkBorder: '#155e75',
    darkText: '#cffafe',
  },
  {
    id: 'sky',
    name: 'Cielo',
    fill: '#e0f2fe',
    border: '#7dd3fc',
    text: '#082f49',
    darkFill: '#082f49',
    darkBorder: '#075985',
    darkText: '#e0f2fe',
  },
  {
    id: 'blue',
    name: 'Azul',
    fill: '#dbeafe',
    border: '#93c5fd',
    text: '#172554',
    darkFill: '#172554',
    darkBorder: '#1e40af',
    darkText: '#dbeafe',
  },

  // Row 3: Violetas y Neutros
  {
    id: 'indigo',
    name: 'Índigo',
    fill: '#e0e7ff',
    border: '#a5b4fc',
    text: '#1e1b4b',
    darkFill: '#1e1b4b',
    darkBorder: '#3730a3',
    darkText: '#e0e7ff',
  },
  {
    id: 'purple',
    name: 'Lavanda',
    fill: '#f3e8ff',
    border: '#d8b4fe',
    text: '#3b0764',
    darkFill: '#3b0764',
    darkBorder: '#6b21a8',
    darkText: '#f3e8ff',
  },
  {
    id: 'fuchsia',
    name: 'Orquídea',
    fill: '#fae8ff',
    border: '#f0abfc',
    text: '#4a044e',
    darkFill: '#4a044e',
    darkBorder: '#86198f',
    darkText: '#fae8ff',
  },
  {
    id: 'stone',
    name: 'Crema',
    fill: '#f5f5f4',
    border: '#d6d3d1',
    text: '#1c1917',
    darkFill: '#292524',
    darkBorder: '#57534e',
    darkText: '#f5f5f4',
  },
  {
    id: 'slate',
    name: 'Gris perla',
    fill: '#e2e8f0',
    border: '#94a3b8',
    text: '#0f172a',
    darkFill: '#1e293b',
    darkBorder: '#475569',
    darkText: '#e2e8f0',
  },
  {
    id: 'charcoal',
    name: 'Grafito',
    fill: '#1e293b',
    border: '#475569',
    text: '#f8fafc',
    darkFill: '#0f172a',
    darkBorder: '#334155',
    darkText: '#f1f5f9',
  },
];

const PRESET_MAP = new Map<string, StickyColorPreset>(
  STICKY_COLOR_PRESETS.map(p => [p.id, p])
);

export function isValidHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(value.trim());
}

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHexColor(hex) || '#fef3c7';
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map(v => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function shiftHexLuminance(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  if (amount < 0) {
    const f = 1 + amount;
    return rgbToHex(r * f, g * f, b * f);
  }
  return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
}

export function isHexColorDark(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.56;
}

export interface ResolvedStickyStyle {
  fill: string;
  border: string;
  text: string;
  isDarkSurface: boolean;
  swatchHex: string;
  isCustom: boolean;
}

/**
 * Resolves any preset StickyColor ID or custom #RRGGBB hex string into
 * concrete fill, border, and accessible contrast text colors.
 */
export function resolveStickyColors(
  color: StickyColor | undefined,
  isDarkTheme: boolean
): ResolvedStickyStyle {
  const key = color || 'yellow';
  const preset = PRESET_MAP.get(key);
  if (preset) {
    const fill = isDarkTheme ? preset.darkFill : preset.fill;
    const border = isDarkTheme ? preset.darkBorder : preset.border;
    const text = isDarkTheme ? preset.darkText : preset.text;
    return {
      fill,
      border,
      text,
      isDarkSurface: isHexColorDark(fill),
      swatchHex: preset.fill,
      isCustom: false,
    };
  }

  const normalized = normalizeHexColor(key);
  if (normalized) {
    const darkSurface = isHexColorDark(normalized);
    return {
      fill: normalized,
      border: darkSurface
        ? shiftHexLuminance(normalized, 0.25)
        : shiftHexLuminance(normalized, -0.2),
      text: darkSurface ? '#f8fafc' : '#0f172a',
      isDarkSurface: darkSurface,
      swatchHex: normalized,
      isCustom: true,
    };
  }

  // Fallback to yellow
  const fallback = STICKY_COLOR_PRESETS[0];
  const fill = isDarkTheme ? fallback.darkFill : fallback.fill;
  return {
    fill,
    border: isDarkTheme ? fallback.darkBorder : fallback.border,
    text: isDarkTheme ? fallback.darkText : fallback.text,
    isDarkSurface: isHexColorDark(fill),
    swatchHex: fallback.fill,
    isCustom: false,
  };
}
