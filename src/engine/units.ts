/**
 * Unit conversion utilities for GB/T 9704-2012.
 *
 * WPS JSAPI uses points internally. All engine functions accept mm
 * and convert to points.
 *
 * Conversion factors:
 *   1 inch = 72 points = 25.4 mm
 *   1 mm   = 72 / 25.4 pt ≈ 2.834645669 pt
 *   1 cm   = 28.34645669 pt
 *
 * Values are rounded to nearest 0.5pt to match WPS internal behavior.
 */

import { FONT_SIZE_PT } from '../types/gbt-standard'

export const PT_PER_MM = 72 / 25.4  // ≈ 2.834645669
export const PT_PER_CM = PT_PER_MM * 10

/**
 * Convert millimeters to points, rounded to nearest 0.5pt.
 */
export function mmToPoints(mm: number): number {
  return Math.round(mm * PT_PER_MM * 2) / 2
}

/**
 * Convert centimeters to points.
 */
export function cmToPoints(cm: number): number {
  return mmToPoints(cm * 10)
}

/**
 * Convert points back to millimeters.
 */
export function pointsToMm(pt: number): number {
  return pt / PT_PER_MM
}

/**
 * Chinese 字号 name → points lookup.
 */
export function zihaoToPoints(zihao: string): number | undefined {
  return FONT_SIZE_PT[zihao]
}

/**
 * Use the WPS native converter when available.
 * Falls back to our precise calculation.
 */
export async function mmToPointsWps(
  app: any | null,
  mm: number
): Promise<number> {
  if (app && typeof app.MillimetersToPoints === 'function') {
    try {
      return await app.MillimetersToPoints(mm)
    } catch {
      // fall through
    }
  }
  return mmToPoints(mm)
}
