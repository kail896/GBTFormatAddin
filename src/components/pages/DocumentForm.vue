<template>
  <div class="panel">
    <h2>📝 填写公文内容</h2>

    <!-- ========== 模板预设 ========== -->
    <div class="panel-section">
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
    <div class="panel-section">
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
    <div class="panel-section">
      <h3>📌 版头 <button class="toggle-btn" @click="sections.header = !sections.header">{{ sections.header ? '−' : '+' }}</button></h3>
      <div v-show="sections.header">
        <div class="form-row">
          <label>发文机关标志</label>
          <input v-model="formData.issuingAuthority" placeholder="例如：国务院" class="wide" />
        </div>
        <div class="form-row" v-if="formData.format !== 'order'">
          <label>发文字号</label>
          <input v-model="formData.documentNumber" placeholder="例如：国发〔2024〕15号" class="wide" />
        </div>
        <div class="form-row" v-else>
          <label>令号</label>
          <input v-model="formData.documentNumber" placeholder="例如：第 1 号" class="wide" />
        </div>
        <div class="form-row optional">
          <label>份号</label>
          <input v-model="formData.serialNumber" placeholder="可选：000001" class="wide" />
        </div>
        <div class="form-row optional">
          <label>密级和保密期限</label>
          <input v-model="formData.securityLevel" placeholder="可选：绝密·永久" class="wide" />
        </div>
        <div class="form-row optional">
          <label>紧急程度</label>
          <input v-model="formData.urgency" placeholder="可选：特急" class="wide" />
        </div>
        <div class="form-row optional">
          <label>签发人姓名</label>
          <input v-model="formData.signerName" placeholder="可选（上行文）" class="wide" />
        </div>
      </div>
    </div>

    <!-- ========== 联合行文 ========== -->
    <div class="panel-section">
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
        </div>
      </div>
    </div>

    <!-- ========== 主体 ========== -->
    <div class="panel-section">
      <h3>📄 主体 <button class="toggle-btn" @click="sections.body = !sections.body">{{ sections.body ? '−' : '+' }}</button></h3>
      <div v-show="sections.body">
        <div class="form-row">
          <label>标题</label>
          <input v-model="formData.title" placeholder="公文的标题" class="wide" />
        </div>
        <div class="form-row optional">
          <label>主送机关</label>
          <input v-model="formData.mainRecipients" placeholder="可选" class="wide" />
        </div>
        <div class="form-row">
          <label>正文 <span class="hint">每段一行，自动识别标题</span></label>
          <textarea v-model="formData.bodyText" rows="12" class="wide mono"
            placeholder="正文内容，按回车分段。&#10;&#10;一、一级标题（自动识别为黑体）&#10;（一）二级标题（自动识别为楷体）&#10;1. 三级标题（自动识别为仿宋加粗）&#10;正文段落自动首行缩进2字..."></textarea>
        </div>
      </div>
    </div>

    <!-- ========== 署名和日期 ========== -->
    <div class="panel-section">
      <h3>✍️ 署名和日期 <button class="toggle-btn" @click="sections.signing = !sections.signing">{{ sections.signing ? '−' : '+' }}</button></h3>
      <div v-show="sections.signing">
        <div class="form-row optional">
          <label>发文机关署名</label>
          <input v-model="formData.issuingOrg" placeholder="可选" class="wide" />
        </div>
        <div class="form-row optional">
          <label>成文日期</label>
          <input v-model="formData.date" placeholder="可选：2024年1月1日" class="wide" />
        </div>
        <div class="form-row optional">
          <label>附注</label>
          <input v-model="formData.notes" placeholder="可选" class="wide" />
        </div>
      </div>
    </div>

    <!-- ========== 附件 ========== -->
    <div class="panel-section">
      <h3>📎 附件 <button class="toggle-btn" @click="sections.attachment = !sections.attachment">{{ sections.attachment ? '−' : '+' }}</button></h3>
      <div v-show="sections.attachment">
        <div class="form-row optional">
          <label>附件说明</label>
          <input v-model="formData.attachmentDesc" placeholder="附件：1. ×××" class="wide" />
        </div>
        <div style="margin-top:8px;">
          <span class="hint">系统自动为每份附件另面编排（§7.3.7）</span>
        </div>
        <div v-for="(n, i) in attachNames" :key="i" class="inline-row" style="margin-top:4px;">
          <input v-model="attachNames[i]" :placeholder="`附件名称 ${i + 1}`" class="wide" />
          <button class="btn-sm btn-danger" @click="removeAttach(i)" v-if="attachNames.length > 1">×</button>
        </div>
        <button class="btn btn-secondary" style="margin-top:4px;" @click="addAttach">＋ 添加附件</button>
      </div>
    </div>

    <!-- ========== 印章 ========== -->
    <div class="panel-section">
      <h3>🖨️ 印章 <button class="toggle-btn" @click="sections.seal = !sections.seal">{{ sections.seal ? '−' : '+' }}</button></h3>
      <div v-show="sections.seal">
        <p class="hint" style="margin-bottom:8px;">上传印章图片（PNG 格式，建议透明背景）</p>
        <input type="file" accept="image/png,image/jpeg" @change="onSealUpload" />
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
    <div class="panel-section" v-if="showFooter">
      <h3>📎 版记 <button class="toggle-btn" @click="sections.footer = !sections.footer">{{ sections.footer ? '−' : '+' }}</button></h3>
      <div v-show="sections.footer">
        <div class="form-row optional">
          <label>抄送机关</label>
          <input v-model="formData.ccList" placeholder="可选" class="wide" />
        </div>
        <div class="form-row optional">
          <label>印发机关</label>
          <input v-model="formData.publishingOrg" placeholder="可选" class="wide" />
        </div>
        <div class="form-row optional">
          <label>印发日期</label>
          <input v-model="formData.publishDate" placeholder="可选" class="wide" />
        </div>
      </div>
    </div>

    <!-- ========== Actions ========== -->
    <div class="actions">
      <div v-if="errorMsg" class="result-box result-error">{{ errorMsg }}</div>
      <button class="btn btn-primary btn-block btn-large" :disabled="generating || !canGenerate" @click="generate">
        <span v-if="generating">⏳ 生成中...</span>
        <span v-else>📥 生成公文 (.docx)</span>
      </button>
      <div v-if="successMsg" class="result-box result-success" style="margin-top:8px;">
        {{ successMsg }}
        <span v-if="stats" style="display:block;margin-top:4px;font-size:12px;color:#666;">
          共 {{ stats.paragraphs }} 段 · 文件大小 {{ stats.size }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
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

const showFooter = computed(() => formData.format === 'standard' || formData.format === 'letter')

const canGenerate = computed(() =>
  formData.issuingAuthority.trim() && formData.documentNumber.trim() &&
  formData.title.trim() && formData.bodyText.trim()
)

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

.actions { margin-top: 16px; }
.btn-large { padding: 12px 24px; font-size: 16px; }
</style>
