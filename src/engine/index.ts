/**
 * Format Engine Facade — .docx generation
 */

export { generateDocument, downloadDocx } from './docx-gen'
export type { DocumentData } from './docx-gen'
export type { DocumentFormat, ElementFontSpec, FormatResult, ValidationCheck } from '../types/gbt-standard'
export { ELEMENT_FONTS, MARGIN, PAGE, GRID, STRUCTURE } from '../types/gbt-standard'
