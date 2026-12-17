<template>
  <div class="panel" @focusin="focusField = ($event.target as HTMLElement).dataset.field || focusField">
    <h2>📝 填写公文内容</h2>

    <div class="gongwen-layout">
    <div class="preview-column">
    <!-- ========== 填写位置预览 ========== -->
    <div class="preview-map" :class="{ collapsed: !previewOpen }">
      <div class="preview-map-title">
        <button class="preview-toggle" @click="previewOpen = !previewOpen">{{ previewOpen ? '− 收起预览' : '+ 展开预览' }}</button>
        📍 填写位置预览 <span class="hint">字体已按最终生成的公文设置；填写时对应位置会高亮</span>
        <span v-if="focusField" class="focus-status">✍️ 正在填写：{{ fieldLabel(focusField) }}</span>
      </div>
      <div class="paper" v-show="previewOpen">
        <div class="paper-meta">
          <span :class="{ hot: focusField === 'serialNumber' }">份号 {{ show('serialNumber', '000001') }}</span>
          <span :class="{ hot: focusField === 'securityLevel' }">{{ show('securityLevel', '密级') }}</span>
          <span :class="{ hot: focusField === 'urgency' }">{{ show('urgency', '紧急程度') }}</span>
        </div>
        <div class="paper-head" :class="{ hot: focusField === 'issuingAuthority' }">{{ show('issuingAuthority', '××××文件') }}</div>
        <div class="paper-redline"></div>
        <div class="paper-docnum" :class="{ hot: focusField === 'documentNumber' }">{{ show('documentNumber', '×发〔2026〕×号') }} <span v-if="focusField === 'signerName'" class="paper-signer">签发人：{{ show('signerName', '×××') }}</span></div>
        <div class="paper-title" :class="{ hot: focusField === 'title' }">{{ show('title', '关于×××的通知') }}</div>
        <div class="paper-recipient" :class="{ hot: focusField === 'mainRecipients' }">{{ show('mainRecipients', '主送机关：') }}</div>
        <div class="paper-body" :class="{ hot: focusField === 'bodyText' }">
          <span v-for="(line, i) in bodyLines" :key="i" :class="lineClass(line)">{{ line }}</span>
          <span v-if="!bodyLines.length" class="body-line">正文内容，按回车分段……</span>
        </div>
        <div class="paper-attach" :class="{ hot: focusField === 'attachmentDesc' }">{{ show('attachmentDesc', '附件：×××') }}</div>
        <div class="paper-sign" :class="{ hot: focusField === 'issuingOrg' || focusField === 'date' }">
          <span>{{ show('issuingOrg', '发文机关署名') }}</span>
          <span>{{ show('date', '2026年×月×日') }}</span>
        </div>
        <div class="paper-notes" :class="{ hot: focusField === 'notes' }">{{ show('notes', '附注：×××') }}</div>
        <div class="paper-footerline"></div>
        <div class="paper-footer" :class="{ hot: ['ccList', 'publishingOrg', 'publishDate'].includes(focusField) }">
          抄送：{{ show('ccList', '×××') }}　{{ show('publishingOrg', '印发机关') }}　{{ show('publishDate', '2026年×月×日') }}
        </div>
      </div>
    </div>
    </div>

    <div class="form-column">
    <!-- ========== 分步向导 ========== -->
    <div class="wizard">
      <div class="wizard-steps">
        <button v-for="(s, i) in steps" :key="s.key"
          :class="['wizard-step', { active: step === i + 1, done: step > i + 1 }]"
          @click="step = i + 1">
          <span class="wizard-num">{{ i + 1 }}</span>
          <span class="wizard-label">{{ s.label }}</span>
        </button>
      </div>
      <p class="wizard-tip">{{ steps[step - 1].tip }}
        <button class="toggle-btn std-toggle" @click="showStandards = !showStandards">{{ showStandards ? '− 隐藏填写依据' : '+ 显示填写依据' }}</button>
      </p>
    </div>

    <!-- ========== 模板预设 ========== -->
    <div class="panel-section" v-show="step === 1">
      <h3>📋 快速模板</h3>
      <div class="preset-grid">
        <button v-for="p in presets" :key="p.name" class="preset-btn"
          :class="{ active: activePreset === p.name }"
          @click="applyPreset(p)">
          {{ p.label }}
        </button>
      </div>
    </div>

    <!-- ========== 公文格式 ========== -->
    <div class="panel-section" v-show="step === 1">
      <h3>公文格式 <span class="hint" style="font-weight:400;">选择公文类型</span></h3>
      <div class="fmt-tabs">
        <button v-for="f in formats" :key="f.key"
          :class="['fmt-tab', { active: formData.format === f.key }]"
          @click="setFormat(f.key)">
          {{ f.label }}
        </button>
      </div>
      <div class="fmt-download">
        <span class="hint">下载空白模板（含占位符）：</span>
        <button
          v-for="f in formats" :key="'dl-'+f.key"
          class="btn-dl"
          :title="'下载' + f.label + '模板'"
          @click="downloadTemplate(f.key)"
        >
          📥 {{ f.label }}
        </button>
      </div>
    </div>

    <!-- ========== 版头 ========== -->
    <div class="panel-section" v-show="step === 3">
      <h3>📌 版头 <button class="toggle-btn" @click="sections.header = !sections.header">{{ sections.header ? '−' : '+' }}</button></h3>
      <div v-show="sections.header">
        <div class="form-row optional">
          <label>红头名称 <span class="hint">就是公文顶部那个机关名称</span></label>
          <input v-model="formData.issuingAuthority" data-field="issuingAuthority" placeholder="选填：例如 国务院" class="wide" />
          <StandardTip v-if="showStandards" field="issuingAuthority" />
        </div>
        <div class="form-row optional" v-if="formData.format !== 'order'">
          <label>发文字号 <span class="hint">如 国发〔2024〕15号</span></label>
          <input v-model="formData.documentNumber" data-field="documentNumber" placeholder="选填：例如 国发〔2024〕15号" class="wide" />
          <StandardTip v-if="showStandards" field="documentNumber" />
        </div>
        <div class="form-row optional" v-else>
          <label>令号</label>
          <input v-model="formData.documentNumber" data-field="documentNumber" placeholder="选填：例如 第 1 号" class="wide" />
          <StandardTip v-if="showStandards" field="documentNumber" />
        </div>
        <div class="form-row optional">
          <label>份号 <span class="hint">同一批文件的编号，如 000001</span></label>
          <input v-model="formData.serialNumber" data-field="serialNumber" placeholder="可选：000001" class="wide" />
          <StandardTip v-if="showStandards" field="serialNumber" />
        </div>
        <div class="form-row optional">
          <label>保密等级 <span class="hint">绝密 / 机密 / 秘密，不涉密就不填</span></label>
          <input v-model="formData.securityLevel" data-field="securityLevel" placeholder="可选：绝密·永久" class="wide" />
          <StandardTip v-if="showStandards" field="securityLevel" />
        </div>
        <div class="form-row optional">
          <label>紧急程度</label>
          <input v-model="formData.urgency" data-field="urgency" placeholder="可选：特急" class="wide" />
          <StandardTip v-if="showStandards" field="urgency" />
        </div>
        <div class="form-row optional">
          <label>签发人 <span class="hint">向上级报送时才需要</span></label>
          <input v-model="formData.signerName" data-field="signerName" placeholder="可选（上行文）" class="wide" />
          <StandardTip v-if="showStandards" field="signerName" />
        </div>
      </div>
    </div>

    <!-- ========== 联合行文 ========== -->
    <div class="panel-section" v-show="step === 3">
      <h3>🤝 联合行文 <button class="toggle-btn" @click="sections.joint = !sections.joint">{{ sections.joint ? '−' : '+' }}</button></h3>
      <div v-show="sections.joint">
        <label class="checkbox-label">
          <input type="checkbox" v-model="formData.isJointDocument" />
          联合行文（多个发文机关）
        </label>
        <div v-if="formData.isJointDocument" style="margin-top:8px;">
          <div v-for="(org, i) in jointOrgs" :key="i" class="inline-row">
            <input v-model="jointOrgs[i]" :placeholder="`发文机关 ${i + 1}`" class="wide" />
            <button class="btn-sm btn-danger" @click="removeJointOrg(i)" v-if="jointOrgs.length > 1">×</button>
          </div>
          <button class="btn btn-secondary" style="margin-top:4px;" @click="addJointOrg">＋ 添加机关</button>
          <StandardTip v-if="showStandards" field="jointOrgs" />
        </div>
      </div>
    </div>

    <!-- ========== 主体 ========== -->
    <div class="panel-section" v-show="step === 2">
      <h3>📄 主体 <button class="toggle-btn" @click="sections.body = !sections.body">{{ sections.body ? '−' : '+' }}</button></h3>
      <div v-show="sections.body">
        <div class="form-row">
          <label>标题</label>
          <input v-model="formData.title" data-field="title" placeholder="公文的标题" class="wide" />
          <StandardTip v-if="showStandards" field="title" />
        </div>
        <div class="form-row optional">
          <label>收文单位 <span class="hint">这份公文发给谁</span></label>
          <input v-model="formData.mainRecipients" data-field="mainRecipients" placeholder="可选" class="wide" />
          <StandardTip v-if="showStandards" field="mainRecipients" />
        </div>
        <div class="form-row">
          <label>正文 <span class="hint">每段一行，自动识别标题</span></label>
          <textarea v-model="formData.bodyText" data-field="bodyText" rows="12" class="wide mono"
            placeholder="正文内容，按回车分段。&#10;&#10;一、一级标题（自动识别为黑体）&#10;（一）二级标题（自动识别为楷体）&#10;1. 三级标题（自动识别为仿宋加粗）&#10;正文段落自动首行缩进2字..."></textarea>
          <StandardTip v-if="showStandards" field="bodyText" />
        </div>

        <div class="writing-helper">
          <div class="hint">写作助手 · 一键插入常用结构骨架</div>
          <div class="skeleton-btns">
            <button v-for="s in skeletons" :key="s.label" class="btn-sm btn-skeleton" @click="insertSkeleton(s.text)">
              {{ s.label }}
            </button>
          </div>
          <div v-if="headingLines.length" class="heading-preview">
            <span class="hint">识别到的标题层级：</span>
            <span v-for="(h, i) in headingLines" :key="i" class="heading-chip">{{ h.level }} · {{ h.text }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ========== 署名和日期 ========== -->
    <div class="panel-section" v-show="step === 3">
      <h3>✍️ 署名和日期 <button class="toggle-btn" @click="sections.signing = !sections.signing">{{ sections.signing ? '−' : '+' }}</button></h3>
      <div v-show="sections.signing">
        <div class="form-row optional">
          <label>落款单位 <span class="hint">盖章、负责的单位</span></label>
          <input v-model="formData.issuingOrg" data-field="issuingOrg" placeholder="可选" class="wide" />
          <StandardTip v-if="showStandards" field="issuingOrg" />
        </div>
        <div class="form-row optional">
          <label>成文日期 <span class="hint">文件签发的那天</span> <button class="btn-sm btn-inline" @click="setToday('date')">填入今天</button></label>
          <input v-model="formData.date" data-field="date" placeholder="可选：2024年1月1日" class="wide" />
          <StandardTip v-if="showStandards" field="date" />
        </div>
        <div class="form-row optional">
          <label>附注</label>
          <input v-model="formData.notes" data-field="notes" placeholder="可选" class="wide" />
          <StandardTip v-if="showStandards" field="notes" />
        </div>
      </div>
    </div>

    <!-- ========== 附件 ========== -->
    <div class="panel-section" v-show="step === 4">
      <h3>📎 附件 <button class="toggle-btn" @click="sections.attachment = !sections.attachment">{{ sections.attachment ? '−' : '+' }}</button></h3>
      <div v-show="sections.attachment">
        <div class="form-row optional">
          <label>附件说明</label>
          <input v-model="formData.attachmentDesc" data-field="attachmentDesc" placeholder="附件：1. ×××" class="wide" />
          <StandardTip v-if="showStandards" field="attachmentDesc" />
        </div>
        <div style="margin-top:8px;">
          <span class="hint">系统自动为每份附件另面编排（§7.3.7）</span>
        </div>
        <div v-for="(n, i) in attachNames" :key="i" class="inline-row" style="margin-top:4px;">
          <input v-model="attachNames[i]" :placeholder="`附件名称 ${i + 1}`" class="wide" />
          <button class="btn-sm btn-danger" @click="removeAttach(i)" v-if="attachNames.length > 1">×</button>
        </div>
        <StandardTip v-if="showStandards" field="attachNames" />
        <button class="btn btn-secondary" style="margin-top:4px;" @click="addAttach">＋ 添加附件</button>
      </div>
    </div>

    <!-- ========== 印章 ========== -->
    <div class="panel-section" v-show="step === 4">
      <h3>🖨️ 印章 <button class="toggle-btn" @click="sections.seal = !sections.seal">{{ sections.seal ? '−' : '+' }}</button></h3>
      <div v-show="sections.seal">
        <p class="hint" style="margin-bottom:8px;">上传印章图片（PNG 格式，建议透明背景）</p>
        <input type="file" accept="image/png,image/jpeg" @change="onSealUpload" />
        <StandardTip v-if="showStandards" field="seal" />
        <div v-if="sealPreview" style="margin-top:8px;">
          <img :src="sealPreview" style="max-width:120px;border:1px solid #ddd;border-radius:4px;" />
          <div class="form-row" style="margin-top:4px;">
            <label>印章宽度</label>
            <input type="number" v-model.number="sealWidth" min="20" max="80" style="width:80px;" />
            <span class="unit">mm</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ========== 版记 ========== -->
    <div class="panel-section" v-if="showFooter" v-show="step === 4">
      <h3>📎 版记 <button class="toggle-btn" @click="sections.footer = !sections.footer">{{ sections.footer ? '−' : '+' }}</button></h3>
      <div v-show="sections.footer">
        <div class="form-row optional">
          <label>抄送机关</label>
          <input v-model="formData.ccList" data-field="ccList" placeholder="可选" class="wide" />
          <StandardTip v-if="showStandards" field="ccList" />
        </div>
        <div class="form-row optional">
          <label>印发机关</label>
          <input v-model="formData.publishingOrg" data-field="publishingOrg" placeholder="可选" class="wide" />
          <StandardTip v-if="showStandards" field="publishingOrg" />
        </div>
        <div class="form-row optional">
          <label>印发日期 <button class="btn-sm btn-inline" @click="setToday('publishDate')">填入今天</button></label>
          <input v-model="formData.publishDate" data-field="publishDate" placeholder="可选" class="wide" />
          <StandardTip v-if="showStandards" field="publishDate" />
        </div>
      </div>
    </div>

    <!-- ========== 步骤导航 ========== -->
    <div class="step-nav">
      <button v-if="step > 1" class="btn btn-secondary" @click="step--">← 上一步</button>
      <button v-if="step < 4" class="btn btn-primary step-next" @click="step++">
        下一步：{{ steps[step].label }} →
      </button>
    </div>

    <!-- ========== Actions ========== -->
    <div class="actions" v-show="step === 4">
      <div v-if="errorMsg" class="result-box result-error">{{ errorMsg }}</div>
      <button class="btn btn-primary btn-block btn-large" :disabled="generating || !canGenerate" @click="generate">
        <span v-if="generating">⏳ 生成中...</span>
        <span v-else>📥 生成公文 (.docx)</span>
      </button>
      <p v-if="missingFields.length" class="hint" style="margin-top:6px;text-align:center;color:var(--error);">
        还差：{{ missingFields.join('、') }} · 请在「写内容」那一步填写（其他都是选填）
      </p>
      <button class="btn btn-secondary btn-block" style="margin-top:8px;" @click="clearAll">🗑 清空表单</button>
      <p class="hint" style="margin-top:8px;text-align:center;">填写内容会自动保存在本机浏览器，刷新页面不会丢失（印章图片除外）。</p>
      <div v-if="successMsg" class="result-box result-success" style="margin-top:8px;">
        {{ successMsg }}
        <span v-if="stats" style="display:block;margin-top:4px;font-size:12px;color:#666;">
          共 {{ stats.paragraphs }} 段 · 文件大小 {{ stats.size }}
        </span>
      </div>
    </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch, onMounted } from 'vue'
import StandardTip from './StandardTip.vue'
import { generateDocument, downloadDocx, downloadTemplate, TEMPLATE_PRESETS } from '../../engine/docx-gen'
import type { DocumentData, DocumentFormat, TemplatePreset } from '../../engine/docx-gen'

// ── Data ──

const formats = [
  { key: 'standard' as DocumentFormat, label: '标准公文' },
  { key: 'letter' as DocumentFormat, label: '信函格式' },
  { key: 'order' as DocumentFormat, label: '命令(令)' },
  { key: 'minutes' as DocumentFormat, label: '纪要格式' },
]

const presets = TEMPLATE_PRESETS

const steps = [
  { key: 'type', label: '选文种', tip: '先挑一个最接近的文种，不用纠结术语；后面都能改。' },
  { key: 'content', label: '写内容', tip: '只需要填标题和正文。正文每段一行，写作助手可以帮你搭骨架。' },
  { key: 'head', label: '补充信息', tip: '这些都是选填的。普通通知、请示不填也能生成规范文档。' },
  { key: 'extra', label: '高级选项', tip: '附件、印章、抄送等按需填写；不需要就直接点生成。' },
]

const step = ref(1)
const focusField = ref('')
const previewOpen = ref(true)
const showStandards = ref(true)

const fieldLabel = (field: string) => ({
  serialNumber: '份号', securityLevel: '保密等级', urgency: '紧急程度',
  issuingAuthority: '红头名称', documentNumber: '发文字号', signerName: '签发人',
  title: '公文标题', mainRecipients: '收文单位', bodyText: '正文',
  attachmentDesc: '附件说明', issuingOrg: '落款单位', date: '成文日期',
  notes: '附注', ccList: '抄送单位', publishingOrg: '印发机关', publishDate: '印发日期',
} as Record<string, string>)[field] || field

const show = (field: string, placeholder: string) => {
  const v = (formData as any)[field]
  return v && String(v).trim() ? String(v).slice(0, 24) : placeholder
}

const bodyLines = computed(() =>
  formData.bodyText.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 4)
)

const lineClass = (text: string) => {
  if (/^[一二三四五六七八九十]+、/.test(text)) return 'h1'
  if (/^（[一二三四五六七八九十]+）/.test(text)) return 'h2'
  if (/^\d+[.．、]/.test(text)) return 'h3'
  if (/^（\d+）/.test(text)) return 'h4'
  return 'body-line'
}

const activePreset = ref('')

const formData = reactive<DocumentData>({
  format: 'standard',
  issuingAuthority: '',
  documentNumber: '',
  title: '',
  bodyText: '',
  isJointDocument: false,
})

const jointOrgs = ref<string[]>([''])
const attachNames = ref<string[]>([])

const sealPreview = ref('')
const sealWidth = ref(40)
const sealData = ref<ArrayBuffer | Uint8Array | null>(null)

const sections = reactive({
  header: true,
  joint: true,
  body: true,
  signing: true,
  attachment: true,
  seal: true,
  footer: true,
})

const generating = ref(false)
const errorMsg = ref('')
const successMsg = ref('')
const stats = ref<{ paragraphs: number; size: string } | null>(null)

// 写作骨架：常用文种的正文结构，一键插入后可继续修改
const skeletons = [
  {
    label: '通知',
    text: '一、总体要求\n（一）指导思想\n（二）工作目标\n二、主要任务\n（一）重点任务一\n（二）重点任务二\n三、工作要求\n（一）加强组织领导\n（二）强化督促落实',
  },
  {
    label: '请示',
    text: '一、基本情况\n二、需要请示的事项\n（一）事项一\n（二）事项二\n三、相关建议\n妥否，请批示。',
  },
  {
    label: '报告',
    text: '一、工作开展情况\n二、存在的主要问题\n三、下一步工作打算\n（一）强化责任落实\n（二）完善工作机制\n特此报告。',
  },
  {
    label: '函',
    text: '一、商洽事项的背景\n二、需要商洽的具体事项\n三、相关说明与建议\n专此函达，请予研究答复。',
  },
]

const headingLines = computed(() => {
  const rules: Array<[RegExp, string]> = [
    [/^[一二三四五六七八九十]+、/, '一级'],
    [/^（[一二三四五六七八九十]+）/, '二级'],
    [/^\d+[.．、]/, '三级'],
    [/^（\d+）/, '四级'],
  ]
  return formData.bodyText
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .flatMap(text => {
      const hit = rules.find(([re]) => re.test(text))
      return hit ? [{ level: hit[1], text: text.slice(0, 28) }] : []
    })
})

function insertSkeleton(text: string) {
  formData.bodyText = formData.bodyText.trim()
    ? `${formData.bodyText.replace(/\s+$/, '')}\n${text}`
    : text
}

function todayText() {
  const d = new Date()
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

function setToday(field: 'date' | 'publishDate') {
  formData[field] = todayText()
}

function clearAll() {
  Object.assign(formData, {
    format: 'standard',
    issuingAuthority: '',
    documentNumber: '',
    serialNumber: '',
    securityLevel: '',
    urgency: '',
    signerName: '',
    title: '',
    mainRecipients: '',
    bodyText: '',
    attachmentDesc: '',
    attachmentNames: [],
    issuingOrg: '',
    date: '',
    notes: '',
    ccList: '',
    publishingOrg: '',
    publishDate: '',
    isJointDocument: false,
    jointOrgNames: [],
    sealImageData: undefined,
  } as Partial<DocumentData>)
  jointOrgs.value = ['']
  attachNames.value = []
  sealPreview.value = ''
  sealData.value = null
  activePreset.value = ''
  errorMsg.value = ''
  successMsg.value = ''
  stats.value = null
}

// 自动保存 / 恢复填写内容（印章图片不保存）
const STORAGE_KEY = 'gbt-format-addin-form'
onMounted(() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw)
    Object.assign(formData, saved.formData || {})
    if (Array.isArray(saved.jointOrgs) && saved.jointOrgs.length) jointOrgs.value = saved.jointOrgs
    if (Array.isArray(saved.attachNames)) attachNames.value = saved.attachNames
    if (typeof saved.sealWidth === 'number') sealWidth.value = saved.sealWidth
  } catch (e) {
    console.warn('恢复表单失败，已忽略', e)
  }
})
watch(
  [formData, jointOrgs, attachNames, sealWidth],
  () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        formData: { ...formData, sealImageData: undefined },
        jointOrgs: jointOrgs.value,
        attachNames: attachNames.value,
        sealWidth: sealWidth.value,
      }))
    } catch (e) {
      console.warn('保存表单失败', e)
    }
  },
  { deep: true }
)

const showFooter = computed(() => formData.format === 'standard' || formData.format === 'letter')

const canGenerate = computed(() =>
  Boolean(formData.title.trim() && formData.bodyText.trim())
)

const missingFields = computed(() => {
  const missing: string[] = []
  if (!formData.title.trim()) missing.push('公文标题')
  if (!formData.bodyText.trim()) missing.push('正文')
  return missing
})

// ── Methods ──

function setFormat(f: DocumentFormat) {
  formData.format = f
  activePreset.value = ''
}

function applyPreset(p: TemplatePreset) {
  activePreset.value = p.name
  formData.format = p.format
  Object.assign(formData, {
    issuingAuthority: '',
    documentNumber: '',
    serialNumber: '',
    securityLevel: '',
    urgency: '',
    signerName: '',
    title: '',
    mainRecipients: '',
    bodyText: '',
    attachmentDesc: '',
    attachmentNames: [],
    issuingOrg: '',
    date: '',
    notes: '',
    ccList: '',
    publishingOrg: '',
    publishDate: '',
    isJointDocument: false,
    jointOrgNames: [],
    sealImageData: undefined,
  } as Partial<DocumentData>)
  jointOrgs.value = ['']
  attachNames.value = []
  sealPreview.value = ''
  sealData.value = null

  Object.assign(formData, p.defaults)
  if (p.defaults.isJointDocument && p.defaults.jointOrgNames) {
    jointOrgs.value = [...p.defaults.jointOrgNames]
  }
  if (p.defaults.title === '会议纪要' && p.format === 'minutes') {
    formData.issuingAuthority = '×××会议'
  }
  step.value = 2
}

function addJointOrg() { jointOrgs.value.push('') }
function removeJointOrg(i: number) { jointOrgs.value.splice(i, 1) }
function addAttach() { attachNames.value.push('') }
function removeAttach(i: number) { attachNames.value.splice(i, 1) }

function onSealUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    sealPreview.value = reader.result as string
    // Read as ArrayBuffer for docx
    file.arrayBuffer().then(buf => { sealData.value = new Uint8Array(buf) })
  }
  reader.readAsDataURL(file)
}

async function generate() {
  generating.value = true
  errorMsg.value = ''
  successMsg.value = ''
  stats.value = null

  // Prepare data
  const docData: DocumentData = {
    ...formData,
    jointOrgNames: formData.isJointDocument
      ? jointOrgs.value.filter(o => o.trim())
      : undefined,
    attachmentNames: attachNames.value.filter(n => n.trim()),
  }

  if (sealData.value) {
    docData.sealImageData = sealData.value
    docData.sealImageWidth = sealWidth.value
  }

  if (!docData.issuingAuthority && formData.format === 'minutes') {
    docData.issuingAuthority = '×××会议'
  }

  try {
    const blob = await generateDocument(docData)
    const fn = `${formData.title.replace(/[\/\\?%*:|"<>]/g, '_') || '公文'}.docx`
    downloadDocx(blob, fn)
    const sizeKb = (blob.size / 1024).toFixed(1)
    const paraCount = formData.bodyText.split('\n').filter(l => l.trim()).length
    stats.value = { paragraphs: paraCount, size: `${sizeKb} KB` }
    successMsg.value = `✅ 文档已生成并下载：${fn}`
  } catch (e: any) {
    errorMsg.value = `生成失败：${e.message || e}`
    console.error(e)
  } finally {
    generating.value = false
  }
}
</script>

<style scoped>
.preset-grid { display: flex; gap: 4px; flex-wrap: wrap; }
.preset-btn {
  padding: 5px 12px; border: 1px solid var(--border); background: var(--bg);
  border-radius: 14px; cursor: pointer; font-size: 13px; transition: all 0.2s;
}
.preset-btn.active { background: var(--primary); color: white; border-color: var(--primary); }

.fmt-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
.fmt-tab {
  padding: 6px 14px; border: 1px solid var(--border); background: var(--bg);
  border-radius: 4px; cursor: pointer; font-size: 13px; transition: all 0.2s;
}
.fmt-tab.active { background: var(--primary); color: white; border-color: var(--primary); }

.fmt-download { display: flex; align-items: center; gap: 6px; margin-top: 8px; padding-top: 8px; border-top: 1px solid #eee; flex-wrap: wrap; }
.btn-dl {
  padding: 4px 10px; border: 1px solid var(--primary); background: transparent;
  color: var(--primary); border-radius: 4px; cursor: pointer; font-size: 12px;
  transition: all 0.2s; text-decoration: none;
}
.btn-dl:hover { background: var(--primary); color: white; }

h3 { display: flex; align-items: center; gap: 8px; }

.form-row { margin-bottom: 10px; }
.form-row label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 4px; color: var(--text); }
.form-row.optional label::after { content: ' (选填)'; font-weight: 400; color: var(--text-secondary); font-size: 12px; }

.wide { width: 100%; padding: 8px 10px; border: 1px solid var(--border); border-radius: 4px; font-size: 14px; outline: none; box-sizing: border-box; }
.wide:focus { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary-light); }
textarea.wide { resize: vertical; min-height: 100px; font-family: inherit; line-height: 1.6; }
textarea.mono { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; line-height: 1.7; }

.inline-row { display: flex; gap: 4px; align-items: center; margin-bottom: 4px; }
.btn-sm { padding: 4px 8px; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; line-height: 1; }
.btn-danger { background: #ffe0e0; color: #cc0000; }
.btn-danger:hover { background: #ffc0c0; }

.checkbox-label { display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
.hint { font-size: 12px; color: var(--text-secondary); font-weight: 400; }

/* 填写位置预览：模拟一张公文纸，字段高亮 */
.gongwen-layout { display: grid; grid-template-columns: 1fr; gap: 16px; }
@media (min-width: 1180px) {
  .gongwen-layout { grid-template-columns: minmax(460px, 34%) minmax(0, 1fr); align-items: start; }
  .preview-column { position: sticky; top: 12px; max-height: calc(100vh - 32px); overflow: auto; }
}
.preview-map {
  margin-bottom: 0; padding: 16px; border: 1px solid var(--border);
  border-radius: 8px; background: var(--bg-card);
  box-shadow: 0 6px 20px rgba(0,0,0,.12);
}
.preview-map.collapsed { max-height: none; overflow: visible; }
.preview-map-title { font-size: 13px; font-weight: 600; margin-bottom: 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.preview-toggle {
  border: 1px solid var(--border); background: var(--bg); color: var(--text-secondary);
  border-radius: 999px; padding: 2px 9px; font-size: 11px; cursor: pointer;
}
.focus-status {
  margin-left: auto; padding: 2px 9px; border-radius: 999px;
  background: var(--primary-light); color: var(--primary); font-size: 11px; font-weight: 600;
}
.paper {
  --f-fs: "FangSong", "仿宋", "STFangsong", serif;
  --f-ht: "SimHei", "黑体", "Heiti SC", sans-serif;
  --f-kt: "KaiTi", "楷体", "STKaiti", serif;
  --f-xbs: "方正小标宋简体", "FZXiaoBiaoSong-B05S", "STSong", serif;
  background: #fff; color: #111; border: 1px solid #d8d8d8; border-radius: 4px;
  padding: 20px 24px; font-family: var(--f-fs); font-size: 14px; line-height: 1.8;
}
.paper-meta { display: flex; justify-content: space-between; gap: 8px; color: #555; font-size: 13px; font-family: var(--f-fs); }
.paper-meta span:nth-child(2), .paper-meta span:nth-child(3) { font-family: var(--f-ht); font-size: 14px; }
.paper-head { text-align: center; color: #c00000; font-family: var(--f-xbs); font-size: 32px; line-height: 1.2; letter-spacing: 2px; margin-top: 12px; }
.paper-redline { border-top: 2px solid #c00000; margin: 8px 0 4px; }
.paper-docnum { text-align: center; font-size: 14px; color: #333; font-family: var(--f-fs); }
.paper-signer { float: right; font-family: var(--f-fs); }
.paper-title { text-align: center; font-family: var(--f-xbs); font-size: 21px; line-height: 1.4; margin: 16px 0 8px; }
.paper-recipient { margin-bottom: 6px; font-family: var(--f-fs); }
.paper-body { white-space: pre-line; min-height: 60px; padding: 4px 0; color: #222; font-family: var(--f-fs); }
.paper-body .body-line { font-family: var(--f-fs); }
.paper-body .h1 { font-family: var(--f-ht); }
.paper-body .h2 { font-family: var(--f-kt); }
.paper-body .h3 { font-family: var(--f-fs); font-weight: 700; }
.paper-body .h4 { font-family: var(--f-fs); }
.paper-attach { margin-top: 6px; font-size: 14px; font-family: var(--f-fs); }
.paper-sign { text-align: right; margin-top: 10px; display: flex; flex-direction: column; align-items: flex-end; font-family: var(--f-fs); }
.paper-notes { text-align: left; font-size: 13px; color: #555; margin-top: 6px; font-family: var(--f-fs); }
.paper-footerline { border-top: 1px solid #999; margin-top: 12px; }
.paper-footer { font-size: 13px; color: #555; margin-top: 4px; font-family: var(--f-fs); }
.paper span { display: inline; border-radius: 3px; padding: 1px 3px; transition: background .2s, outline .2s; }
.paper .hot { background: #ffe08a !important; outline: 2px solid #e4002b; color: #111 !important; border-radius: 3px; }

.wizard { margin-bottom: 16px; padding: 12px; border-radius: 8px; background: var(--bg); }
.wizard-steps { display: flex; gap: 6px; flex-wrap: wrap; }
.wizard-step {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border: 1px solid var(--border); border-radius: 999px;
  background: var(--bg-card); color: var(--text-secondary); font-size: 13px; cursor: pointer;
}
.wizard-step.active { background: var(--primary); border-color: var(--primary); color: #fff; }
.wizard-step.done { border-color: var(--primary); color: var(--primary); }
.wizard-num { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: var(--border); color: var(--text); font-size: 11px; }
.wizard-step.active .wizard-num { background: rgba(255,255,255,.25); color: #fff; }
.wizard-tip { margin: 10px 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; font-size: 12px; color: var(--text-secondary); line-height: 1.6; }
.std-toggle { width: auto; height: auto; padding: 2px 9px; white-space: nowrap; border-radius: 999px; }
.step-nav { display: flex; justify-content: space-between; gap: 8px; margin: 16px 0 8px; }
.step-next { margin-left: auto; }

.writing-helper { margin-top: 8px; padding: 10px; border: 1px dashed var(--border); border-radius: 6px; background: var(--bg); }
.skeleton-btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.btn-skeleton { background: var(--bg); border: 1px solid var(--primary); color: var(--primary); border-radius: 4px; padding: 4px 10px; font-size: 12px; cursor: pointer; }
.btn-skeleton:hover { background: var(--primary); color: white; }
.btn-inline { border: none; background: transparent; color: var(--primary); font-size: 12px; cursor: pointer; }
.heading-preview { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 8px; }
.heading-chip { padding: 2px 7px; border-radius: 10px; background: var(--primary-light); color: var(--primary); font-size: 11px; }

.actions { margin-top: 16px; }
.btn-large { padding: 12px 24px; font-size: 16px; }
</style>
