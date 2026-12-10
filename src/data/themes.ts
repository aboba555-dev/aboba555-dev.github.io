import type { Language } from './i18n';

export type ThemeCategory = 'classic' | 'wood' | 'mono' | 'modern';

export interface BoardTheme {
  id: string;
  name: string;
  category: ThemeCategory;
  light: string;
  dark: string;
  coordOnLight: string;
  coordOnDark: string;
  highlight: string;
  selected: string;
  /** Optional subtle CSS background-image (e.g. wood grain or marble) */
  lightTexture?: string;
  darkTexture?: string;
}

export type PieceStyle = 'classic' | 'wood' | 'flat' | 'neon';

export interface UserSettings {
  lang: Language;
  boardThemeId: string;
  pieceStyle: PieceStyle;
  showCoordinates: boolean;
  showMoveHints: boolean;
  highlightLastMove: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  lang: 'ru',
  boardThemeId: 'green',
  pieceStyle: 'classic',
  showCoordinates: true,
  showMoveHints: true,
  highlightLastMove: true,
  soundEnabled: true,
};

export const CATEGORY_LABELS: Record<ThemeCategory, string> = {
  classic: 'Классика',
  wood: 'Дерево',
  mono: 'Чёрно-белые',
  modern: 'Цветные и камень',
};

export const PIECE_STYLE_LABELS: Record<PieceStyle, string> = {
  classic: 'Классика',
  wood: 'Дерево',
  flat: 'Плоские',
  neon: 'Контраст',
};

function makeWoodTexture(seed: number, opacity: number, freqX = 0.014, freqY = 0.16): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='${freqX} ${freqY}' numOctaves='4' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='matrix' values='0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 ${opacity} 0'/></filter><rect width='100%' height='100%' filter='url(#w)'/></svg>`;
  return `linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0.07) 100%), url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const woodLightWalnut = makeWoodTexture(3, 0.22, 0.012, 0.14);
const woodDarkWalnut = makeWoodTexture(11, 0.34, 0.015, 0.18);
const woodLightOak = makeWoodTexture(7, 0.18, 0.01, 0.15);
const woodDarkOak = makeWoodTexture(19, 0.28, 0.014, 0.17);
const woodLightMahogany = makeWoodTexture(23, 0.2, 0.013, 0.16);
const woodDarkMahogany = makeWoodTexture(31, 0.32, 0.016, 0.2);
const woodLightEbony = makeWoodTexture(5, 0.24, 0.012, 0.19);
const woodDarkEbony = makeWoodTexture(17, 0.38, 0.014, 0.22);

export const BOARD_THEMES: BoardTheme[] = [
  // Classic
  {
    id: 'green',
    name: 'Chess.com',
    category: 'classic',
    light: '#eeeed2',
    dark: '#769656',
    coordOnLight: '#769656',
    coordOnDark: '#eeeed2',
    highlight: 'rgba(255, 255, 51, 0.42)',
    selected: 'rgba(255, 255, 51, 0.56)',
  },
  {
    id: 'tournament',
    name: 'Турнирная',
    category: 'classic',
    light: '#eae9d2',
    dark: '#4b7399',
    coordOnLight: '#4b7399',
    coordOnDark: '#eae9d2',
    highlight: 'rgba(255, 235, 59, 0.4)',
    selected: 'rgba(255, 235, 59, 0.55)',
  },
  {
    id: 'emerald',
    name: 'Изумруд',
    category: 'classic',
    light: '#adbd90',
    dark: '#6f8f72',
    coordOnLight: '#5a765c',
    coordOnDark: '#d5e0c4',
    highlight: 'rgba(255, 255, 102, 0.36)',
    selected: 'rgba(255, 255, 102, 0.5)',
  },

  // Wood
  {
    id: 'walnut',
    name: 'Орех',
    category: 'wood',
    light: '#d8b689',
    dark: '#855329',
    coordOnLight: '#6e421e',
    coordOnDark: '#ecd3ad',
    highlight: 'rgba(255, 224, 102, 0.38)',
    selected: 'rgba(255, 224, 102, 0.54)',
    lightTexture: woodLightWalnut,
    darkTexture: woodDarkWalnut,
  },
  {
    id: 'oak',
    name: 'Светлый дуб',
    category: 'wood',
    light: '#ebd4ae',
    dark: '#b3865f',
    coordOnLight: '#8c6340',
    coordOnDark: '#f5e6cc',
    highlight: 'rgba(255, 235, 59, 0.4)',
    selected: 'rgba(255, 235, 59, 0.55)',
    lightTexture: woodLightOak,
    darkTexture: woodDarkOak,
  },
  {
    id: 'mahogany',
    name: 'Красное дерево',
    category: 'wood',
    light: '#dfb68e',
    dark: '#793629',
    coordOnLight: '#6b2e22',
    coordOnDark: '#edd2b6',
    highlight: 'rgba(255, 215, 64, 0.35)',
    selected: 'rgba(255, 215, 64, 0.52)',
    lightTexture: woodLightMahogany,
    darkTexture: woodDarkMahogany,
  },
  {
    id: 'ebony',
    name: 'Тёмный венге',
    category: 'wood',
    light: '#a6876a',
    dark: '#422e21',
    coordOnLight: '#38261a',
    coordOnDark: '#ccb299',
    highlight: 'rgba(129, 182, 76, 0.38)',
    selected: 'rgba(129, 182, 76, 0.54)',
    lightTexture: woodLightEbony,
    darkTexture: woodDarkEbony,
  },
  {
    id: 'pine',
    name: 'Сосна',
    category: 'wood',
    light: '#efd7b2',
    dark: '#b58856',
    coordOnLight: '#8e663b',
    coordOnDark: '#f7e7cd',
    highlight: 'rgba(255, 240, 80, 0.4)',
    selected: 'rgba(255, 240, 80, 0.55)',
    lightTexture: woodLightOak,
    darkTexture: woodDarkWalnut,
  },

  // Monochrome / Black & White
  {
    id: 'bw-classic',
    name: 'Газета (Ч/Б)',
    category: 'mono',
    light: '#efefef',
    dark: '#6e6e6e',
    coordOnLight: '#555555',
    coordOnDark: '#efefef',
    highlight: 'rgba(129, 182, 76, 0.42)',
    selected: 'rgba(129, 182, 76, 0.58)',
  },
  {
    id: 'bw-high',
    name: 'Контраст Ч/Б',
    category: 'mono',
    light: '#dcdcdc',
    dark: '#262626',
    coordOnLight: '#262626',
    coordOnDark: '#dcdcdc',
    highlight: 'rgba(129, 182, 76, 0.45)',
    selected: 'rgba(129, 182, 76, 0.62)',
  },
  {
    id: 'obsidian',
    name: 'Обсидиан',
    category: 'mono',
    light: '#4e4b47',
    dark: '#2c2a27',
    coordOnLight: '#918e87',
    coordOnDark: '#7a7770',
    highlight: 'rgba(129, 182, 76, 0.36)',
    selected: 'rgba(129, 182, 76, 0.52)',
  },
  {
    id: 'graphite',
    name: 'Графит',
    category: 'mono',
    light: '#7b7d80',
    dark: '#414347',
    coordOnLight: '#333538',
    coordOnDark: '#b8babd',
    highlight: 'rgba(129, 182, 76, 0.4)',
    selected: 'rgba(129, 182, 76, 0.56)',
  },

  // Modern & Stone
  {
    id: 'slate',
    name: 'Ледяной сланец',
    category: 'modern',
    light: '#dee3e6',
    dark: '#8ca2ad',
    coordOnLight: '#69808c',
    coordOnDark: '#edf1f3',
    highlight: 'rgba(255, 235, 59, 0.4)',
    selected: 'rgba(255, 235, 59, 0.55)',
  },
  {
    id: 'marble',
    name: 'Мрамор',
    category: 'modern',
    light: '#e2e5e8',
    dark: '#6c7983',
    coordOnLight: '#56626b',
    coordOnDark: '#edf0f2',
    highlight: 'rgba(129, 182, 76, 0.42)',
    selected: 'rgba(129, 182, 76, 0.58)',
    lightTexture: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.4), transparent 60%)',
    darkTexture: 'radial-gradient(circle at 75% 70%, rgba(255,255,255,0.08), transparent 65%)',
  },
  {
    id: 'coral',
    name: 'Коралл',
    category: 'modern',
    light: '#f5d5c6',
    dark: '#b85c4c',
    coordOnLight: '#9c483a',
    coordOnDark: '#fae4da',
    highlight: 'rgba(255, 235, 59, 0.38)',
    selected: 'rgba(255, 235, 59, 0.52)',
  },
  {
    id: 'midnight',
    name: 'Полночь',
    category: 'modern',
    light: '#7b8fa6',
    dark: '#2f3d4f',
    coordOnLight: '#24303f',
    coordOnDark: '#bfd0e2',
    highlight: 'rgba(129, 182, 76, 0.42)',
    selected: 'rgba(129, 182, 76, 0.58)',
  },
];

export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}
