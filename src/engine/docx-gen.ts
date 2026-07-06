/**
 * Document Generation Engine — produces .docx files conforming to
 * GB/T 9704-2012 using the `docx` library.
 *
 * Features:
 * - 4 format templates (standard/letter/order/minutes)
 * - Joint document support with multiple issuing authorities
 * - Multi-page attachments with proper GB/T 9704 formatting
 * - Seal/stamp image insertion
 * - Auto-detection of heading levels in body text
 */

import {
  Document, Packer, Paragraph, TextRun, Header, Footer,
  PageNumber, AlignmentType, BorderStyle, PageBreak,
  ImageRun, IRunOptions, IParagraphOptions,
} from 'docx'

import { MARGIN, PAGE, GRID, ELEMENT_FONTS, STRUCTURE } from '../types/gbt-standard'
import type { DocumentFormat, ElementFontSpec } from '../types/gbt-standard'

// ════════════════════════════════════════════════════════
// User-Facing Document Data
// ════════════════════════════════════════════════════════

export interface DocumentData {
  format: DocumentFormat
  serialNumber?: string
  securityLevel?: string
  urgency?: string
  issuingAuthority: string
  documentNumber: string
  signerName?: string
  title: string
  mainRecipients?: string
  bodyText: string
  attachmentDesc?: string
  attachmentNames?: string[]
  issuingOrg?: string
  date?: string
  notes?: string
  ccList?: string
  publishingOrg?: string
  publishDate?: string
  isJointDocument?: boolean
  jointOrgNames?: string[]        // 联合行文机关列表
  sealImageData?: ArrayBuffer | Uint8Array  // 印章图片数据
  sealImageWidth?: number         // 印章宽度 mm
}

// ════════════════════════════════════════════════════════
// Template Presets
// ════════════════════════════════════════════════════════

export interface TemplatePreset {
  name: string
  label: string
  format: DocumentFormat
  defaults: Partial<DocumentData>
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    name: 'notice',
    label: '📢 通知',
    format: 'standard',
    defaults: { title: '关于×××的通知', mainRecipients: '各省、自治区、直辖市人民政府，国务院各部委、各直属机构：' },
  },
  {
    name: 'request',
    label: '📋 请示',
    format: 'standard',
    defaults: { title: '关于×××的请示', mainRecipients: '', signerName: '' },
  },
  {
    name: 'report',
    label: '📊 报告',
    format: 'standard',
    defaults: { title: '关于×××情况的报告', mainRecipients: '' },
  },
  {
    name: 'reply',
    label: '📝 批复',
    format: 'standard',
    defaults: { title: '关于×××的批复', mainRecipients: '×××单位：' },
  },
  {
    name: 'letter',
    label: '✉ 函',
    format: 'letter',
    defaults: { title: '关于×××的函', mainRecipients: '' },
  },
  {
    name: 'order',
    label: '📜 命令',
    format: 'order',
    defaults: { title: '关于×××的命令', documentNumber: '第 × 号' },
  },
  {
    name: 'minutes',
    label: '📑 纪要',
    format: 'minutes',
    defaults: { title: '会议纪要', mainRecipients: '' },
  },
  {
    name: 'joint-notice',
    label: '🤝 联合通知',
    format: 'standard',
    defaults: {
      title: '关于×××的联合通知',
      isJointDocument: true,
      jointOrgNames: ['×××部', '×××委', '×××局'],
    },
  },
]

// ════════════════════════════════════════════════════════
// Unit Conversions
// ════════════════════════════════════════════════════════

const MM_TO_TWIP = 72 / 25.4 * 20
const mmToTwip = (mm: number) => Math.round(mm * MM_TO_TWIP)
const ptToHalfPt = (pt: number) => Math.round(pt * 2)

// ════════════════════════════════════════════════════════
// Font → docx Options
// ════════════════════════════════════════════════════════

function tr(text: string, spec: Partial<ElementFontSpec> & { fontName: string; fontSizePt: number }): IRunOptions {
  const opt: IRunOptions = {
    text,
    font: { eastAsia: spec.fontName, ascii: 'Times New Roman' },
    size: spec.fontSizePt > 0 ? ptToHalfPt(spec.fontSizePt) : undefined,
    bold: spec.bold || undefined,
  }
  if (spec.color) (opt as any).color = spec.color.replace('#', '')
  return opt
}

function paraOpt(spec: Partial<ElementFontSpec> & { fontSizePt: number }): IParagraphOptions {
  const opt: IParagraphOptions = {}
  const alignMap: Record<number, AlignmentType> = { 0: AlignmentType.LEFT, 1: AlignmentType.CENTER, 2: AlignmentType.RIGHT, 3: AlignmentType.JUSTIFIED }
  opt.alignment = alignMap[spec.align ?? 0] || AlignmentType.LEFT
  if (spec.firstLineIndentChars) {
    const cw = spec.fontSizePt || 16
    opt.indent = { firstLine: Math.round(cw * 20 * spec.firstLineIndentChars) }
  }
  opt.spacing = {
    line: (spec.lineSpacing ?? GRID.LINE_SPACING_PT) * 20,
    lineRule: 'exact' as any,
  }
  return opt
}

function p(text: string, spec: Partial<ElementFontSpec> & { fontName: string; fontSizePt: number }) {
  return new Paragraph({ ...paraOpt(spec), children: [new TextRun(tr(text, spec))] })
}

// ════════════════════════════════════════════════════════
// Page Setup
// ════════════════════════════════════════════════════════

function buildPageProps(format: DocumentFormat) {
  const top = format === 'order' ? STRUCTURE.ORDER_TOP_MARGIN_MM
    : format === 'letter' ? STRUCTURE.LETTER_TOP_MARGIN_MM : MARGIN.TOP_MM
  return {
    page: {
      size: { width: mmToTwip(PAGE.A4_WIDTH_MM), height: mmToTwip(PAGE.A4_HEIGHT_MM) },
      margin: { top: mmToTwip(top), bottom: mmToTwip(MARGIN.BOTTOM_MM), left: mmToTwip(MARGIN.LEFT_MM), right: mmToTwip(MARGIN.RIGHT_MM) },
    },
  }
}

// ════════════════════════════════════════════════════════
// Heading Detection
// ════════════════════════════════════════════════════════

interface Detected { text: string; spec: ElementFontSpec }

const HEADING_RULES: Array<{ re: RegExp; key: string }> = [
  { re: /^[一二三四五六七八九十百千]+[、．]/, key: 'heading1' },
  { re: /^（[一二三四五六七八九十百千]+）/, key: 'heading2' },
  { re: /^\d+[\.\．、]/, key: 'heading3' },
  { re: /^\(\d+\)/, key: 'heading4' },
]

function detectHeading(line: string): Detected | null {
  for (const r of HEADING_RULES) {
    if (r.re.test(line)) {
      const spec = ELEMENT_FONTS[r.key]
      return { text: line, spec: { ...spec, fontSizePt: spec.fontSizePt || 16 } as ElementFontSpec }
    }
  }
  return null
}

// ════════════════════════════════════════════════════════
// Body Text → Paragraphs
// ════════════════════════════════════════════════════════

function bodyParagraphs(text: string): Paragraph[] {
  const spec = ELEMENT_FONTS.bodyText
  const base = { ...paraOpt(spec), spacing: { line: GRID.LINE_SPACING_PT * 20, lineRule: 'exact' as any } }
  return text.split('\n').filter(l => l.trim()).map(line => {
    const d = detectHeading(line.trim())
    if (d) return new Paragraph({ ...paraOpt(d.spec), spacing: { line: GRID.LINE_SPACING_PT * 20, lineRule: 'exact' as any }, children: [new TextRun(tr(d.text, { ...d.spec, bold: d.spec.bold || false }))] })
    return new Paragraph({ ...base, children: [new TextRun(tr(line.trim(), { fontName: spec.fontName, fontSizePt: spec.fontSizePt || 16, align: spec.align }))] })
  })
}

// ════════════════════════════════════════════════════════
// Attachment Section Builder
// ════════════════════════════════════════════════════════

function attachmentSection(data: DocumentData): Paragraph[] {
  const p: Paragraph[] = []
  const names = data.attachmentNames || []
  const hasAttachItems = names.length > 0
  if (!data.attachmentDesc && !hasAttachItems) return p

  // 附件说明 (in body)
  if (data.attachmentDesc) {
    const spec = ELEMENT_FONTS.attachment
    p.push(new Paragraph({ ...paraOpt({ ...spec, fontSizePt: 16 }), children: [new TextRun(tr(data.attachmentDesc, { ...spec, fontSizePt: 16 }))] }))
  }

  // 署名 + 日期 — only before attachment pages (when attachments exist),
  // not when there's just an attachmentDesc text.
  // (Without attachment pages, buildStandardBody handles org+date.)
  if (hasAttachItems) {
    if (data.issuingOrg) {
      const spec = ELEMENT_FONTS.issuingOrg
      p.push(new Paragraph({ ...paraOpt(spec), children: [new TextRun(tr(data.issuingOrg, spec))] }))
    }
    if (data.date) {
      const spec = ELEMENT_FONTS.date
      p.push(new Paragraph({ ...paraOpt(spec), children: [new TextRun(tr(data.date, spec))] }))
    }
    // 附注
    if (data.notes) {
      p.push(new Paragraph({ ...paraOpt({ fontName: '仿宋', fontSizePt: 16, align: 0 }), children: [new TextRun(tr(`（${data.notes}）`, { fontName: '仿宋', fontSizePt: 16, align: 0 }))] }))
    }
  }

  // ═══ Attachment pages (另面编排) ═══
  if (names.length > 0) {
    for (let i = 0; i < names.length; i++) {
      // Page break before each attachment
      p.push(new Paragraph({ children: [new TextRun({ text: '', size: 1 })], pageBreakBefore: true }))

      // "附件 X" — 3号黑体, 顶格
      const label = names.length > 1 ? `附件${i + 1}` : '附件'
      p.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { line: GRID.LINE_SPACING_PT * 20, lineRule: 'exact' as any },
        children: [new TextRun({ text: label, font: { eastAsia: '黑体', ascii: 'Times New Roman' }, size: ptToHalfPt(16) })],
      }))

      // Empty line before title
      p.push(new Paragraph({ spacing: { line: GRID.LINE_SPACING_PT * 20, lineRule: 'exact' as any }, children: [new TextRun({ text: '', size: 16 })], }))

      // Attachment title — centered on 版心第三行
      p.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { line: GRID.LINE_SPACING_PT * 20, lineRule: 'exact' as any },
        children: [new TextRun({ text: names[i], font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(22) })],
      }))

      // Body placeholder for attachment
      p.push(new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: '', size: 16 })], }))
    }
  }

  return p
}

// ════════════════════════════════════════════════════════
// Section Builders by Format
// ════════════════════════════════════════════════════════

function buildStandardHeader(data: DocumentData): Paragraph[] {
  const r: Paragraph[] = []

  // 份号
  if (data.serialNumber) r.push(p(`份号：${data.serialNumber}`, ELEMENT_FONTS.serialNumber))
  // 密级
  if (data.securityLevel) r.push(p(data.securityLevel, ELEMENT_FONTS.securityLevel))
  // 紧急程度
  if (data.urgency) r.push(p(data.urgency, ELEMENT_FONTS.urgency))

  // 发文机关标志 — joint or single
  const authSize = 48
  if (data.isJointDocument && data.jointOrgNames && data.jointOrgNames.length > 0) {
    for (const org of data.jointOrgNames) {
      r.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 0 },
        children: [new TextRun({ text: org, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(authSize), color: 'FF0000' })],
      }))
    }
    r.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 100 },
      children: [new TextRun({ text: '文件', font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(authSize), color: 'FF0000' })],
    }))
  } else {
    r.push(new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { before: 0, after: 100 },
      children: [new TextRun({ text: data.issuingAuthority, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(authSize), color: 'FF0000' })],
    }))
  }

  // 发文字号 + 签发人（上行文: 发文字号居左, 签发人居右, 同一行）
  // §7.2.5: 上行文的发文字号居左空一字编排，与最后一个签发人姓名处在同一行
  // §7.2.6: 签发人居右空一字编排在发文机关标志下空二行位置
  if (data.signerName) {
    // Use tab stops to align: left for 发文字号, right for 签发人
    const pageRight = mmToTwip(MARGIN.RIGHT_MM)
    r.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      tabStops: [{
        type: 2 as any, // RIGHT tab
        position: mmToTwip(PAGE.A4_WIDTH_MM) - mmToTwip(MARGIN.LEFT_MM) - mmToTwip(MARGIN.RIGHT_MM) - mmToTwip(8), // ~1 character from right
      }],
      spacing: { before: 100, after: mmToTwip(STRUCTURE.RED_LINE_GAP_MM) },
      children: [
        new TextRun({
          text: data.documentNumber,
          font: { eastAsia: '仿宋', ascii: 'Times New Roman' },
          size: ptToHalfPt(16),
        }),
        // Tab to right-aligned position
        new TextRun({ text: '\t', font: { eastAsia: '仿宋', ascii: 'Times New Roman' }, size: ptToHalfPt(16) }),
        // "签发人：" 用3号仿宋（§7.2.6）
        new TextRun({
          text: '签发人：',
          font: { eastAsia: '仿宋', ascii: 'Times New Roman' },
          size: ptToHalfPt(16),
        }),
        // 签发人姓名用3号楷体（§7.2.6）
        new TextRun({
          text: data.signerName,
          font: { eastAsia: '楷体', ascii: 'Times New Roman' },
          size: ptToHalfPt(16),
        }),
      ],
    }))
  } else {
    // 下行文: 发文字号居中
    r.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: mmToTwip(STRUCTURE.RED_LINE_GAP_MM) },
      children: [new TextRun(tr(data.documentNumber, ELEMENT_FONTS.documentNumber))],
    }))
  }

  // Red separator line — §7.2.7: 发文字号之下4mm处
  r.push(new Paragraph({
    spacing: { before: 0, after: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'FF0000', space: 1 } },
    children: [new TextRun({ text: '', size: 1 })],
  }))

  return r
}

function buildStandardBody(data: DocumentData): Paragraph[] {
  const r: Paragraph[] = []

  // 标题 — §7.3.1: 红色分隔线下空二行
  // 空二行 = 2×28pt = 56pt = 1120twip, 减去红线 after:200 → title before:920
  r.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 920, after: 280 },
    children: [new TextRun({ text: data.title, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(22) })],
  }))

  // 主送机关 — §7.3.2: 标题下空一行
  if (data.mainRecipients) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.mainRecipients), spacing: { before: 280, line: GRID.LINE_SPACING_PT * 20, lineRule: 'exact' as any }, children: [new TextRun(tr(data.mainRecipients, ELEMENT_FONTS.mainRecipients))] }))

  // 正文
  r.push(...bodyParagraphs(data.bodyText))

  // 署名 + 日期 (inline, before attachments if any)
  if (!data.attachmentNames || data.attachmentNames.length === 0) {
    if (data.issuingOrg) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.issuingOrg), children: [new TextRun(tr(data.issuingOrg, ELEMENT_FONTS.issuingOrg))] }))
    if (data.date) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.date), children: [new TextRun(tr(data.date, ELEMENT_FONTS.date))] }))
    if (data.notes) r.push(new Paragraph({ ...paraOpt({ fontName: '仿宋', fontSizePt: 16, align: 0 }), children: [new TextRun(tr(`（${data.notes}）`, { fontName: '仿宋', fontSizePt: 16, align: 0 }))] }))
  }

  return r
}

function buildStandardFooter(data: DocumentData): Paragraph[] {
  const r: Paragraph[] = []

  // Top separator
  r.push(new Paragraph({ spacing: { before: 400, after: 0 }, border: { top: { style: BorderStyle.SINGLE, size: 8, color: '000000', space: 1 } }, children: [new TextRun({ text: '', size: 1 })], }))

  if (data.ccList) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.ccList), children: [new TextRun(tr(`抄送：${data.ccList}`, ELEMENT_FONTS.ccList))] }))

  if (data.publishingOrg || data.publishDate) {
    const spec = ELEMENT_FONTS.issuingInfo
    r.push(new Paragraph({
      ...paraOpt(spec),
      children: [
        new TextRun(tr(data.publishingOrg || '', spec)),
        new TextRun({ text: data.publishDate ? `  ${data.publishDate} 印发` : '', font: { eastAsia: '仿宋', ascii: 'Times New Roman' }, size: ptToHalfPt(spec.fontSizePt) }),
      ],
    }))
  }

  r.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000', space: 1 } }, children: [new TextRun({ text: '', size: 1 })], }))

  return r
}

function buildLetterFormat(data: DocumentData): Paragraph[] {
  const r: Paragraph[] = []
  const lineStyle = { border: { top: { style: BorderStyle.DOUBLE as any, size: 6, color: 'FF0000', space: 1 }, bottom: { style: BorderStyle.DOUBLE as any, size: 6, color: 'FF0000', space: 1 } } }

  r.push(new Paragraph({ ...lineStyle, spacing: { before: 0, after: 200 }, children: [new TextRun({ text: '', size: 1 })], }))

  r.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: data.issuingAuthority, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(48), color: 'FF0000' })] }))

  r.push(new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun(tr(data.documentNumber, { ...ELEMENT_FONTS.documentNumber, align: 2 }))] }))

  r.push(new Paragraph({ ...lineStyle, spacing: { before: 200, after: 280 }, children: [new TextRun({ text: '', size: 1 })], }))

  // Body
  r.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280, after: 280 }, children: [new TextRun({ text: data.title, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(22) })] }))
  if (data.mainRecipients) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.mainRecipients), children: [new TextRun(tr(data.mainRecipients, ELEMENT_FONTS.mainRecipients))] }))
  r.push(...bodyParagraphs(data.bodyText))

  if (data.issuingOrg) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.issuingOrg), children: [new TextRun(tr(data.issuingOrg, ELEMENT_FONTS.issuingOrg))] }))
  if (data.date) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.date), children: [new TextRun(tr(data.date, ELEMENT_FONTS.date))] }))

  return r
}

function buildOrderFormat(data: DocumentData): Paragraph[] {
  const r: Paragraph[] = []
  r.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: data.issuingAuthority, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(48), color: 'FF0000' })] }))
  r.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280, after: 280 }, children: [new TextRun({ text: data.documentNumber, font: { eastAsia: '仿宋', ascii: 'Times New Roman' }, size: ptToHalfPt(22) })] }))
  // Body
  r.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280, after: 280 }, children: [new TextRun({ text: data.title, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(22) })] }))
  r.push(...bodyParagraphs(data.bodyText))
  if (data.issuingOrg) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.issuingOrg), children: [new TextRun(tr(data.issuingOrg, ELEMENT_FONTS.issuingOrg))] }))
  if (data.date) r.push(new Paragraph({ ...paraOpt(ELEMENT_FONTS.date), children: [new TextRun(tr(data.date, ELEMENT_FONTS.date))] }))
  return r
}

function buildMinutesFormat(data: DocumentData): Paragraph[] {
  const r: Paragraph[] = []
  r.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: data.issuingAuthority, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(48), color: 'FF0000' })] }))
  r.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280, after: 280 }, children: [new TextRun({ text: data.title, font: { eastAsia: '方正小标宋简体', ascii: 'Times New Roman' }, size: ptToHalfPt(22) })] }))
  r.push(...bodyParagraphs(data.bodyText))
  return r
}

// ════════════════════════════════════════════════════════
// Seal / Stamp Image
// ════════════════════════════════════════════════════════

function sealParagraph(data: DocumentData): Paragraph | null {
  if (!data.sealImageData) return null
  const wMm = data.sealImageWidth || 40
  // EMU: 1mm = 36000 EMU
  const widthEmu = Math.round(wMm * 36000)
  const heightEmu = widthEmu // assume square

  // Detect image type from magic bytes
  const arr = new Uint8Array(data.sealImageData)
  let imgType: string = 'png'
  if (arr.length >= 2) {
    if (arr[0] === 0xFF && arr[1] === 0xD8) imgType = 'jpeg'
    else if (arr[0] === 0x89 && arr[1] === 0x50) imgType = 'png'
    else if (arr[0] === 0x47 && arr[1] === 0x49) imgType = 'gif'
    else if (arr[0] === 0x42 && arr[1] === 0x4D) imgType = 'bmp'
  }

  return new Paragraph({
    alignment: AlignmentType.RIGHT,
    children: [
      new ImageRun({
        data: data.sealImageData,
        transformation: { width: widthEmu, height: heightEmu },
        type: imgType as any,
      }),
    ],
  })
}

// ════════════════════════════════════════════════════════
// Page Number Footer — §7.5: 单页码居右空一字, 双页码居左空一字
// ════════════════════════════════════════════════════════

function pageNumRun() {
  return new TextRun({
    children: [PageNumber.CURRENT],
    font: { eastAsia: '宋体', ascii: 'Times New Roman' },
    size: ptToHalfPt(14),  // 4号
  })
}

/** Odd-page footer: right-aligned, 1 character from right edge */
function pageFooterOdd(): Footer {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [pageNumRun()],
      }),
    ],
  })
}

/** Even-page footer: left-aligned, 1 character from left edge */
function pageFooterEven(): Footer {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [pageNumRun()],
      }),
    ],
  })
}

// ════════════════════════════════════════════════════════
// Main Document Generation
// ════════════════════════════════════════════════════════

export async function generateDocument(data: DocumentData): Promise<Blob> {
  let paras: Paragraph[] = []

  switch (data.format) {
    case 'letter':
      paras = buildLetterFormat(data)
      break
    case 'order':
      paras = buildOrderFormat(data)
      break
    case 'minutes':
      paras = buildMinutesFormat(data)
      break
    default:
      // Standard format
      paras = [
        ...buildStandardHeader(data),
        ...buildStandardBody(data),
        ...attachmentSection(data),
        ...buildStandardFooter(data),
      ]
  }

  // Add seal image if provided
  const seal = sealParagraph(data)
  if (seal) {
    // Insert seal after issuing org or date paragraph
    const targetTexts = [data.issuingOrg, data.date].filter((s): s is string => !!s)
    const insertIdx = targetTexts.length > 0
      ? paras.findIndex(p => {
          const txt = (p as any).children?.[0]?.text || ''
          return targetTexts.some(t => txt.includes(t))
        })
      : -1
    if (insertIdx >= 0) {
      paras.splice(insertIdx + 1, 0, seal)
    } else {
      paras.push(seal)
    }
  }

  const pageProps = buildPageProps(data.format)

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: { eastAsia: '仿宋', ascii: 'Times New Roman' },
            size: ptToHalfPt(16),
          },
        },
      },
    },
    sections: [{
      properties: {
        ...pageProps,
        page: {
          ...pageProps.page,
          oddAndEvenPagesHeaderFooter: true,
        },
        pageNumberStart: 1,
      },
      footers: {
        default: pageFooterOdd(),
        even: pageFooterEven(),
      },
      children: paras,
    }],
  })

  return await Packer.toBlob(doc)
}

/**
 * Download generated .docx as a file.
 */
export function downloadDocx(blob: Blob, filename: string = '公文.docx'): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ════════════════════════════════════════════════════════
// Template Download — generates a blank template document
// for the given format, with placeholder text showing
// where each element goes.
// ════════════════════════════════════════════════════════

export interface TemplateInfo {
  format: DocumentFormat
  label: string
  description: string
}

export const TEMPLATE_INFO: TemplateInfo[] = [
  { format: 'standard', label: '标准公文', description: '党委、政府系统通用公文格式' },
  { format: 'letter', label: '信函格式', description: '平行文/不相隶属机关之间往来' },
  { format: 'order', label: '命令(令)', description: '公布行政法规、任免等' },
  { format: 'minutes', label: '纪要格式', description: '会议纪要' },
]

function placeholderData(format: DocumentFormat): DocumentData {
  const base: DocumentData = {
    format,
    issuingAuthority: '发文机关名称',
    documentNumber: '发文字号',
    title: '公文标题',
    bodyText: '正文内容。请在此处输入公文正文，每段按回车键分隔。系统将自动识别"一、"（黑体）、"（一）"（楷体）、"1."（仿宋加粗）等标题层级。\n\n一、一级标题\n（一）二级标题\n1. 三级标题\n正文第一段。请在此处输入具体的公文内容。\n\n二、另一章节\n正文第二段。正文应当使用3号仿宋体字，每段首行缩进2个字符。',
    mainRecipients: '主送机关名称：',
    issuingOrg: '发文机关署名',
    date: '202X年X月X日',
    attachmentDesc: '附件：1. ×××（附件名称）',
    serialNumber: '000001',
    securityLevel: '密级及保密期限',
    urgency: '紧急程度',
    ccList: '×××机关，×××机关',
    publishingOrg: '×××办公厅',
    publishDate: '202X年X月X日',
  }

  if (format === 'letter') {
    base.issuingAuthority = '发文机关名称'
    base.documentNumber = '×××〔202X〕XX号'
    base.title = '关于×××的函'
    base.bodyText = '正文内容。信函格式用于平行文或不相隶属机关之间商洽工作、询问和答复问题等。\n\n一、一级标题\n正文段落。请在此处输入具体内容。'
    base.ccList = undefined
    base.publishingOrg = undefined
    base.publishDate = undefined
    base.attachmentDesc = undefined
  }

  if (format === 'order') {
    base.issuingAuthority = '发文机关名称'
    base.documentNumber = '第 × 号'
    base.title = '关于×××的命令'
    base.bodyText = '正文内容。命令格式用于公布行政法规和规章、宣布施行重大强制性措施、批准授予和晋升衔级、嘉奖有关单位及人员。'
    base.signerName = '（签发人姓名）'
    base.mainRecipients = undefined
    base.attachmentDesc = undefined
    base.ccList = undefined
    base.publishingOrg = undefined
    base.publishDate = undefined
  }

  if (format === 'minutes') {
    base.issuingAuthority = '×××会议'
    base.documentNumber = ''
    base.title = '会议纪要'
    base.bodyText = '正文内容。纪要格式用于记载会议主要情况和议定事项。\n\n一、会议基本情况\n（一）会议时间：XXXX年X月X日\n（二）会议地点：×××会议室\n（三）参会人员：×××、×××、×××\n\n二、会议内容\n（一）×××同志传达了×××文件精神\n（二）会议审议通过了×××方案\n\n三、议定事项\n会议决定：\n1. ×××\n2. ×××'
    base.mainRecipients = undefined
    base.documentNumber = undefined
    base.signerName = undefined
    base.attachmentDesc = undefined
    base.ccList = undefined
    base.publishingOrg = undefined
    base.publishDate = undefined
  }

  return base
}

/**
 * Generate a blank template document for download.
 * Uses the same engine as document generation, but with
 * pre-filled placeholder values.
 */
export async function generateTemplate(format: DocumentFormat): Promise<Blob> {
  return generateDocument(placeholderData(format))
}

/**
 * Download a template.
 */
export function downloadTemplate(format: DocumentFormat): void {
  const label = TEMPLATE_INFO.find(t => t.format === format)?.label || format
  generateTemplate(format).then(blob => {
    downloadDocx(blob, `GB-T9704-${label}模板.docx`)
  })
}

// ════════════════════════════════════════════════════════
// Document Validation
// ════════════════════════════════════════════════════════

export interface ValidationResult {
  valid: boolean
  checks: Array<{ label: string; passed: boolean; detail: string; expected: string; actual: string }>
  structure: {
    hasHeader: boolean
    hasRedLine: boolean
    hasTitle: boolean
    hasBody: boolean
    hasSigning: boolean
    hasFooter: boolean
    hasPageNumbers: boolean
    paragraphCount: number
  }
}

/**
 * Validate an existing .docx file against GB/T 9704 standard.
 * Uses JSZip to read the docx as a ZIP archive and parse the XML.
 */
export async function validateDocx(file: File | Blob): Promise<ValidationResult> {
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(file)

  const checks: ValidationResult['checks'] = []
  const structure: ValidationResult['structure'] = {
    hasHeader: false, hasRedLine: false, hasTitle: false, hasBody: false,
    hasSigning: false, hasFooter: false, hasPageNumbers: false, paragraphCount: 0,
  }

  // Parse document.xml
  const docXml = await zip.file('word/document.xml')?.async('string')
  if (!docXml) {
    return { valid: false, checks: [{ label: '文档结构', passed: false, detail: '无法读取 word/document.xml', expected: '有效 .docx', actual: '损坏或非 .docx 文件' }], structure }
  }

  // Parse settings.xml for page setup
  const settingsXml = await zip.file('word/settings.xml')?.async('string') || ''

  // Simple XML parsing (regex-based for basic checks)
  // Page size
  const pgSz = docXml.match(/<w:pgSz[^>]*w:w="(\d+)"[^>]*w:h="(\d+)"/)
  if (pgSz) {
    const w = Math.round(parseInt(pgSz[1]) / 20 * 25.4 / 72) // twips → mm
    const h = Math.round(parseInt(pgSz[2]) / 20 * 25.4 / 72)
    const isA4 = w === 210 && h === 297
    checks.push({ label: '纸张大小', passed: isA4, detail: isA4 ? 'A4 (210×297mm) ✓' : `当前 ${w}×${h}mm，应为 210×297mm`, expected: 'A4 (210×297mm)', actual: `${w}×${h}mm` })
  }

  // Margins
  const margins = docXml.match(/<w:pgMar[^>]*w:top="(\d+)"[^>]*w:bottom="(\d+)"[^>]*w:left="(\d+)"[^>]*w:right="(\d+)"/)
  if (margins) {
    const [_, top, bottom, left, right] = margins.map(Number)
    const tMm = Math.round(top / 20 * 25.4 / 72 * 10) / 10
    const bMm = Math.round(bottom / 20 * 25.4 / 72 * 10) / 10
    const lMm = Math.round(left / 20 * 25.4 / 72 * 10) / 10
    const rMm = Math.round(right / 20 * 25.4 / 72 * 10) / 10

    checks.push({ label: '上边距 37mm', passed: Math.abs(tMm - 37) <= 1, detail: `实际 ${tMm}mm`, expected: '37±1mm', actual: `${tMm}mm` })
    checks.push({ label: '下边距 35mm', passed: Math.abs(bMm - 35) <= 1, detail: `实际 ${bMm}mm`, expected: '35±1mm', actual: `${bMm}mm` })
    checks.push({ label: '左边距 28mm', passed: Math.abs(lMm - 28) <= 1, detail: `实际 ${lMm}mm`, expected: '28±1mm', actual: `${lMm}mm` })
    checks.push({ label: '右边距 26mm', passed: Math.abs(rMm - 26) <= 1, detail: `实际 ${rMm}mm`, expected: '26±1mm', actual: `${rMm}mm` })
  }

  // Font analysis
  const fontNames = new Set<string>()
  const fontMatches = docXml.matchAll(/w:eastAsia="([^"]+)"/g)
  for (const m of fontMatches) fontNames.add(m[1])

  const requiredFonts = ['仿宋', '黑体', '方正小标宋简体', '宋体']
  for (const f of requiredFonts) {
    const found = [...fontNames].some(n => n.includes(f) || f.includes(n))
    checks.push({ label: `字体：${f}`, passed: found, detail: found ? '✓' : `未检测到字体 "${f}"`, expected: f, actual: found ? f : '未使用' })
  }

  // Structure detection
  structure.paragraphCount = (docXml.match(/<w:p /g) || []).length

  // Red line check
  structure.hasRedLine = docXml.includes('w:color="FF0000"') || docXml.includes('w:color="ff0000"')

  // Title check (large text)
  const sizes = [...docXml.matchAll(/w:sz(\w?)="(\d+)"/g)].map(m => parseInt(m[2]))
  structure.hasTitle = sizes.some(s => s >= 40) // 20pt+ in half-pts? Actually sz is in half-points, so 44 = 22pt

  // Body text check
  const texts = [...docXml.matchAll(/<w:t[^>]*>([^<]+)<\/w:t>/g)].map(m => m[1])
  structure.hasBody = texts.some(t => t.length > 20)

  // Page numbers (footer)
  structure.hasPageNumbers = docXml.includes('w:pgNumType') || docXml.includes('w:fldSimple') || texts.some(t => /\d/.test(t))

  // Signing
  structure.hasSigning = texts.some(t => t.includes('年') || t.includes('月') || t.includes('日'))

  const totalChecks = checks.length
  const passedChecks = checks.filter(c => c.passed).length

  return {
    valid: passedChecks === totalChecks,
    checks,
    structure,
  }
}
