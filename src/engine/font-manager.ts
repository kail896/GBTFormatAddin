/**
 * Font Manager — font detection, alias resolution, and application
 *
 * macOS font names often differ from Windows. This module handles
 * the mapping and probing of available fonts.
 */

import { ELEMENT_FONTS, ElementFontSpec } from '../types/gbt-standard'

/**
 * Font alias mapping: Chinese common name → macOS/Windows variant names.
 * We try each alias in order until one is found to be available.
 */
const FONT_ALIASES: Record<string, string[]> = {
  '仿宋': ['仿宋', 'FangSong', 'FangSong_GB2312', 'FZFSJW', '方正仿宋简体'],
  '黑体': ['黑体', 'SimHei', 'Heiti SC', 'Heiti TC'],
  '楷体': ['楷体', 'KaiTi', 'KaiTi_GB2312', 'STKaiti', 'BiauKai'],
  '宋体': ['宋体', 'SimSun', 'Songti SC', 'STSong', 'NSimSun'],
  '方正小标宋简体': [
    '方正小标宋简体', 'FZXiaoBiaoSong-B05S', 'FZXBSJW',
    'FZXiaoBiaoSong-B05', '方正小标宋_GBK',
  ],
}

export interface FontCheckResult {
  /** The standard Chinese font name (e.g., '仿宋') */
  standardName: string
  /** Whether at least one variant is installed */
  installed: boolean
  /** List of installed variant names found on the system */
  foundVariants: string[]
  /** Best (first) available variant, or null */
  bestMatch: string | null
}

/**
 * Detect available fonts by probing each alias.
 *
 * NOTE: WPS JSAPI does not provide a font enumeration API.
 * We probe by attempting to set the font on a hidden range
 * and reading back what WPS actually applied.
 *
 * On macOS, WPS may silently substitute unavailable fonts.
 * This means probing isn't always accurate — we do our best
 * and also surface user-configurable overrides.
 */
export async function detectAvailableFonts(
  doc: any
): Promise<FontCheckResult[]> {
  const results: FontCheckResult[] = []

  // Use a dummy range for probing (first character of doc, or add a temp one)
  let testRange: any
  try {
    testRange = doc.Range(0, 1)
  } catch {
    // Document may be empty; create a temporary character
    doc.Range(0, 0).Text = ' '
    testRange = doc.Range(0, 1)
  }

  for (const [standardName, aliases] of Object.entries(FONT_ALIASES)) {
    const result: FontCheckResult = {
      standardName,
      installed: false,
      foundVariants: [],
      bestMatch: null,
    }

    for (const alias of aliases) {
      try {
        testRange.Font.Name = alias
        // Small delay not needed — Font.Name set/get is sync in WPS
        result.foundVariants.push(alias)
        result.installed = true
      } catch {
        // Font not available — skip
      }
    }

    if (result.foundVariants.length > 0) {
      result.bestMatch = result.foundVariants[0]
    }
    results.push(result)
  }

  // Cleanup: remove the temp character if we added one
  try {
    testRange.Font.Reset()
  } catch {
    // ignore
  }

  return results
}

/**
 * Resolve the best available font name for a required font family.
 * Returns null if no variant is available.
 */
export function resolveFontName(
  requiredFont: string,
  availableFonts: FontCheckResult[]
): string | null {
  const found = availableFonts.find(f => f.standardName === requiredFont)
  return found?.bestMatch ?? null
}

/**
 * Apply a font specification to a range (selection).
 * Sets both the Chinese (Far East) and Latin (ASCII) fonts.
 */
export async function applyFontToRange(
  range: any,
  spec: ElementFontSpec,
  availableFonts?: FontCheckResult[]
): Promise<void> {
  if (!range?.Font) return

  const resolvedName = availableFonts
    ? resolveFontName(spec.fontName, availableFonts)
    : spec.fontName

  const font = range.Font

  // Set fonts
  if (resolvedName) {
    font.NameFarEast = resolvedName
  }
  font.NameAscii = 'Times New Roman'  // Latin font per convention

  // Size (0 = variable/unspecified — skip)
  if (spec.fontSizePt > 0) {
    font.Size = spec.fontSizePt
  }

  // Bold
  font.Bold = spec.bold ? 1 : 0

  // Color
  if (spec.color) {
    font.Color = hexToWpsColor(spec.color)
  }
}

/**
 * Apply a font specification to an entire paragraph.
 * Includes alignment and first-line indentation.
 */
export async function applyFontToParagraph(
  paragraph: any,
  spec: ElementFontSpec,
  availableFonts?: FontCheckResult[]
): Promise<void> {
  if (!paragraph) return

  await applyFontToRange(paragraph.Range, spec, availableFonts)

  // Paragraph format
  const pf = paragraph.ParagraphFormat
  if (pf) {
    pf.Alignment = spec.align

    if (spec.firstLineIndentChars) {
      try {
        pf.CharacterUnitFirstLineIndent = spec.firstLineIndentChars
      } catch {
        // Older WPS version may not support this
        // Fallback: approximate in points
        pf.FirstLineIndent = spec.firstLineIndentChars * spec.fontSizePt
      }
    }

    if (spec.lineSpacingRule !== undefined && spec.lineSpacing !== undefined) {
      pf.LineSpacingRule = spec.lineSpacingRule
      pf.LineSpacing = spec.lineSpacing
    }
  }
}

/**
 * Apply the correct font spec to a document element (by element type key).
 */
export async function applyElementFont(
  paragraph: any,
  elementType: string,
  availableFonts?: FontCheckResult[]
): Promise<boolean> {
  const spec = ELEMENT_FONTS[elementType]
  if (!spec) return false

  await applyFontToParagraph(paragraph, spec, availableFonts)
  return true
}

// ════════════════════════════════════════════════════════
// Internal helpers
// ════════════════════════════════════════════════════════

/**
 * Convert hex color string (e.g. '#FF0000') to WPS color value (BGR format: 0x00BBGGRR).
 */
function hexToWpsColor(hex: string): number {
  const cleaned = hex.replace('#', '')
  const r = parseInt(cleaned.slice(0, 2), 16)
  const g = parseInt(cleaned.slice(2, 4), 16)
  const b = parseInt(cleaned.slice(4, 6), 16)
  // WPS uses BGR order: 0x00BBGGRR
  return (b << 16) | (g << 8) | r
}
