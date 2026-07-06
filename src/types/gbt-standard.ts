/**
 * GB/T 9704-2012 党政机关公文格式 — 标准常量与类型定义
 *
 * This is the single source of truth for all GB/T 9704-2012
 * dimension, font, and structure specifications.
 */

// ════════════════════════════════════════════════════════
// Page / Core Dimensions
// ════════════════════════════════════════════════════════

/** A4 paper dimensions in mm */
export const PAGE = {
  A4_WIDTH_MM: 210,
  A4_HEIGHT_MM: 297,
} as const

/** 版心 (text core) dimensions in mm: 156mm × 225mm */
export const CORE = {
  WIDTH_MM: 156,
  HEIGHT_MM: 225,
} as const

/** Page margins in mm (±1mm tolerance) */
export const MARGIN = {
  TOP_MM: 37,
  BOTTOM_MM: 35,   // 297 - 37 - 225
  LEFT_MM: 28,
  RIGHT_MM: 26,    // 210 - 28 - 156
  TOLERANCE_MM: 1,
} as const

/**
 * Character grid: 每面排22行 / 每行排28个字
 * Line spacing: 固定行距28磅
 */
export const GRID = {
  LINES_PER_PAGE: 22,
  CHARS_PER_LINE: 28,
  LINE_SPACING_PT: 28,
} as const

// ════════════════════════════════════════════════════════
// Chinese 字号 (type size) → Points mapping
// ════════════════════════════════════════════════════════

export const FONT_SIZE_PT: Record<string, number> = {
  '初号': 42,
  '小初': 36,
  '一号': 26,
  '小一': 24,
  '二号': 22,
  '小二': 18,
  '三号': 16,
  '小三': 15,
  '四号': 14,
  '小四': 12,
  '五号': 10.5,
  '小五': 9,
} as const

// ════════════════════════════════════════════════════════
// Document Element Font Specifications
// ════════════════════════════════════════════════════════

export interface ElementFontSpec {
  /** Chinese font family name */
  fontName: string
  /** Font size in points (0 means variable/unspecified) */
  fontSizePt: number
  bold: boolean
  /** CSS hex color, e.g. '#FF0000' for red */
  color?: string
  /** WPS alignment constant: 0=left, 1=center, 2=right, 3=justify */
  align: number
  /** First-line indent in character units (2 for 正文) */
  firstLineIndentChars?: number
  lineSpacingRule?: number  // 3=exactly
  lineSpacing?: number      // 28pt for body
}

/**
 * Full font specification for each document element per GB/T 9704-2012.
 * Keys match the element types detected by smart-detect.ts.
 */
export const ELEMENT_FONTS: Record<string, ElementFontSpec> = {
  // ── 版头 elements ──
  serialNumber: {
    fontName: '仿宋', fontSizePt: 14, bold: false,
    align: 0, // left
  },
  securityLevel: {
    fontName: '黑体', fontSizePt: 16, bold: false,
    align: 0,
  },
  urgency: {
    fontName: '黑体', fontSizePt: 16, bold: false,
    align: 0,
  },
  issuingAuthority: {
    fontName: '方正小标宋简体', fontSizePt: 0, bold: false,
    color: '#FF0000', align: 1, // center, red
  },
  documentNumber: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 1, // center
  },
  signer: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 0,
  },

  // ── 主体 elements ──
  title: {
    fontName: '方正小标宋简体', fontSizePt: 22, bold: false,
    align: 1, // center
  },
  mainRecipients: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 0, firstLineIndentChars: 0, // top-left aligned
  },
  bodyText: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 3, // justified
    firstLineIndentChars: 2,
    lineSpacingRule: 3,
    lineSpacing: 28,
  },
  heading1: {
    fontName: '黑体', fontSizePt: 16, bold: false,
    align: 3, firstLineIndentChars: 2,
  },
  heading2: {
    fontName: '楷体', fontSizePt: 16, bold: false,
    align: 3, firstLineIndentChars: 2,
  },
  heading3: {
    fontName: '仿宋', fontSizePt: 16, bold: true,
    align: 3, firstLineIndentChars: 2,
  },
  heading4: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 3, firstLineIndentChars: 2,
  },
  attachment: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 0,
  },
  issuingOrg: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 2, // right
  },
  date: {
    fontName: '仿宋', fontSizePt: 16, bold: false,
    align: 2, // right
  },

  // ── 版记 elements ──
  ccList: {
    fontName: '仿宋', fontSizePt: 14, bold: false,
    align: 0,
  },
  issuingInfo: {
    fontName: '仿宋', fontSizePt: 14, bold: false,
    align: 0,
  },

  // ── 页码 ──
  pageNumber: {
    fontName: '宋体', fontSizePt: 14, bold: false,
    align: 1,
  },
} as const

// ════════════════════════════════════════════════════════
// Document Structure Positions
// ════════════════════════════════════════════════════════

export const STRUCTURE = {
  /** 发文机关标志上边缘距版心上边缘 */
  ISSUING_AUTH_TOP_MM: 35,
  /** 版头红色分隔线在发文字号下 4mm */
  RED_LINE_GAP_MM: 4,
  RED_LINE_THICKNESS_PT: 2.3,
  /** 标题在红色分隔线下空二行 (2 × 28pt = 56pt) */
  TITLE_OFFSET_BELOW_RED_LINE_PT: 56,
  /** 页码距版心下边缘 7mm */
  PAGE_NUM_DISTANCE_FROM_CORE_BOTTOM_MM: 7,
  /** 版记分隔线厚度 */
  BANJI_LINE_THICK_MM: 0.35,
  BANJI_LINE_THIN_MM: 0.25,
  /** 信函格式上边缘至上页边 */
  LETTER_TOP_MARGIN_MM: 30,
  /** 命令格式上边缘至版心上边缘 */
  ORDER_TOP_MARGIN_MM: 20,
  /** 纪要格式上边缘至版心上边缘 */
  MINUTES_TOP_MARGIN_MM: 35,
} as const

// ════════════════════════════════════════════════════════
// Document Format Types
// ════════════════════════════════════════════════════════

export type DocumentFormat = 'standard' | 'letter' | 'order' | 'minutes'

// ════════════════════════════════════════════════════════
// Common Result Types
// ════════════════════════════════════════════════════════

export interface FormatResult {
  success: boolean
  warnings: string[]
  errors: string[]
  applied: Record<string, any>
}

export interface ValidationCheck {
  property: string
  label: string
  expected: string | number
  actual: string | number
  passed: boolean
  detail: string
}
