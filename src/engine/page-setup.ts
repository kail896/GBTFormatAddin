/**
 * Page Setup Engine — GB/T 9704-2012 §5
 *
 * Handles:
 * - A4 paper dimensions
 * - Margins: top 37±1mm, bottom 35mm, left 28±1mm, right 26mm
 * - Page core: 156mm × 225mm
 * - Character grid: 22 lines × 28 chars per page
 * - Line spacing: fixed 28pt
 */

import { MARGIN, PAGE, CORE, GRID } from '../types/gbt-standard'
import { PT_PER_MM } from './units'
import type { FormatResult, ValidationCheck } from '../types/gbt-standard'
import { mmToPoints } from './units'

export interface PageSetupParams {
  topMarginMm?: number
  bottomMarginMm?: number
  leftMarginMm?: number
  rightMarginMm?: number
}

/**
 * Apply GB/T 9704 page setup to a document.
 * Iterates all sections unless sectionIndex is specified.
 */
export async function applyPageSetup(
  doc: any,
  params: PageSetupParams = {}
): Promise<FormatResult> {
  const result: FormatResult = {
    success: true,
    warnings: [],
    errors: [],
    applied: {},
  }

  const topMm = params.topMarginMm ?? MARGIN.TOP_MM
  const bottomMm = params.bottomMarginMm ?? MARGIN.BOTTOM_MM
  const leftMm = params.leftMarginMm ?? MARGIN.LEFT_MM
  const rightMm = params.rightMarginMm ?? MARGIN.RIGHT_MM

  try {
    const sections = doc.Sections
    const count = sections.Count

    for (let i = 1; i <= count; i++) {
      const ps = sections.Item(i).PageSetup

      // A4 paper
      ps.PageWidth = mmToPoints(PAGE.A4_WIDTH_MM)
      ps.PageHeight = mmToPoints(PAGE.A4_HEIGHT_MM)

      // Orient portrait (0 = portrait)
      ps.Orientation = 0

      // GB/T 9704 margins
      ps.TopMargin = mmToPoints(topMm)
      ps.BottomMargin = mmToPoints(bottomMm)
      ps.LeftMargin = mmToPoints(leftMm)
      ps.RightMargin = mmToPoints(rightMm)

      // Character grid — these may not exist in older WPS JSAPI
      try {
        if (typeof ps.CharsLine !== 'undefined') {
          ps.CharsLine = GRID.CHARS_PER_LINE
        }
        if (typeof ps.LinesPage !== 'undefined') {
          ps.LinesPage = GRID.LINES_PER_PAGE
        }
      } catch {
        result.warnings.push(
          `第 ${i} 节：文档网格属性不可用（WPS版本过低），请手动设置布局→页面设置→文档网格`
        )
      }

      // Set default line spacing on Normal style
      try {
        const normalStyle = doc.Styles('Normal')
        if (normalStyle && normalStyle.ParagraphFormat) {
          normalStyle.ParagraphFormat.LineSpacingRule = 3 // wdLineSpaceExactly
          normalStyle.ParagraphFormat.LineSpacing = GRID.LINE_SPACING_PT
        }
      } catch {
        result.warnings.push('无法设置默认行距，请手动设置段落行距为固定值28磅')
      }
    }

    result.applied = {
      topMarginMm: topMm,
      bottomMarginMm: bottomMm,
      leftMarginMm: leftMm,
      rightMarginMm: rightMm,
      paperSize: 'A4',
    }
  } catch (e: any) {
    result.success = false
    result.errors.push(`页面设置失败: ${e.message || e}`)
  }

  return result
}

/**
 * Validate first section's page setup against GB/T 9704.
 * Returns pass/fail for each measured property.
 */
export async function validatePageSetup(
  doc: any
): Promise<{
  compliant: boolean
  checks: ValidationCheck[]
}> {
  const checks: ValidationCheck[] = []

  try {
    const ps = doc.Sections.Item(1).PageSetup

    const measurements: Array<{
      property: string
      label: string
      expectedMm: number
    }> = [
      { property: 'TopMargin', label: '上边距', expectedMm: MARGIN.TOP_MM },
      { property: 'BottomMargin', label: '下边距', expectedMm: MARGIN.BOTTOM_MM },
      { property: 'LeftMargin', label: '左边距', expectedMm: MARGIN.LEFT_MM },
      { property: 'RightMargin', label: '右边距', expectedMm: MARGIN.RIGHT_MM },
    ]

    for (const m of measurements) {
      const actualPt = ps[m.property]
      const actualMm = actualPt / PT_PER_MM
      const delta = Math.abs(actualMm - m.expectedMm)
      const withinTolerance = delta <= MARGIN.TOLERANCE_MM

      checks.push({
        property: m.property,
        label: m.label,
        expected: `${m.expectedMm} mm`,
        actual: `${Math.round(actualMm * 10) / 10} mm`,
        passed: withinTolerance,
        detail: withinTolerance
          ? `${m.label} ${Math.round(actualMm * 10) / 10}mm，标准 ${m.expectedMm}mm，偏差 ${Math.round(delta * 10) / 10}mm ✓`
          : `${m.label} ${Math.round(actualMm * 10) / 10}mm，标准 ${m.expectedMm}mm，偏差 ${Math.round(delta * 10) / 10}mm ✗（允许 ±${MARGIN.TOLERANCE_MM}mm）`,
      })
    }

    // Check page size
    const pwMm = ps.PageWidth / PT_PER_MM
    const phMm = ps.PageHeight / PT_PER_MM
    checks.push({
      property: 'PageSize',
      label: '纸张大小',
      expected: 'A4 (210×297mm)',
      actual: `${Math.round(pwMm)}×${Math.round(phMm)}mm`,
      passed: Math.round(pwMm) === 210 && Math.round(phMm) === 297,
      detail: Math.round(pwMm) === 210 && Math.round(phMm) === 297
        ? 'A4 ✓' : '不是A4纸张 ✗',
    })
  } catch (e: any) {
    checks.push({
      property: 'error',
      label: '检测错误',
      expected: '-',
      actual: '-',
      passed: false,
      detail: `读取页面设置失败: ${e.message || e}`,
    })
  }

  return {
    compliant: checks.every(c => c.passed),
    checks,
  }
}

/**
 * Compute core dimensions from margins (conceptual check).
 */
export function getCoreDimensions(topMm: number, bottomMm: number, leftMm: number, rightMm: number): {
  widthMm: number
  heightMm: number
} {
  return {
    widthMm: PAGE.A4_WIDTH_MM - leftMm - rightMm,
    heightMm: PAGE.A4_HEIGHT_MM - topMm - bottomMm,
  }
}
