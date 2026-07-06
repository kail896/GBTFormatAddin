<template>
  <div class="panel">
    <h2>🔍 文档格式检测</h2>

    <div class="panel-section">
      <p style="font-size:13px;color:#666;line-height:1.6;">
        上传已有的 .docx 文件，检测其是否符合 GB/T 9704-2012 标准，
        包括纸张大小、页边距、字体使用和文档结构。
      </p>
    </div>

    <!-- Upload Area -->
    <div class="upload-zone" @drop.prevent="onDrop" @dragover.prevent
      :class="{ 'drag-over': dragging }" @dragenter="dragging = true" @dragleave="dragging = false">
      <input type="file" accept=".docx" @change="onFileSelect" ref="fileInput" style="display:none" />
      <div class="upload-placeholder" @click="$refs.fileInput.click()">
        <span class="upload-icon">📂</span>
        <span>点击选择或拖拽 .docx 文件到此处</span>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="result-box" style="margin-top:12px;text-align:center;">
      ⏳ 正在分析文档...
    </div>

    <!-- Results -->
    <div v-if="result" class="panel-section" style="margin-top:12px;">
      <h3>检测结果</h3>

      <!-- Summary -->
      <div style="text-align:center;padding:12px;margin-bottom:12px;
        border-radius:6px;background:#f5f5f5;">
        <div v-if="result.valid" style="color:#008000;font-size:18px;font-weight:700;">
          ✅ 文档符合 GB/T 9704-2012 标准
        </div>
        <div v-else style="color:#cc0000;font-size:18px;font-weight:700;">
          ❌ 文档不符合标准
        </div>
        <div style="margin-top:4px;font-size:13px;color:#666;">
          通过 {{ passedChecks }}/{{ totalChecks }} 项检测
        </div>
      </div>

      <!-- Checks -->
      <div v-for="c in result.checks" :key="c.label" class="check-item">
        <span :class="c.passed ? 'check-pass' : 'check-fail'">{{ c.passed ? '✓' : '✗' }}</span>
        <span style="flex:1;">
          <strong>{{ c.label }}</strong>
          <span style="margin:0 8px;color:#999;">|</span>
          {{ c.detail }}
        </span>
      </div>

      <!-- Structure -->
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid #eee;">
        <h4 style="font-size:13px;color:#666;margin-bottom:8px;">文档结构</h4>
        <div class="check-item">
          <span :class="result.structure.hasTitle ? 'check-pass' : 'check-warn'">●</span>
          <span>标题: {{ result.structure.hasTitle ? '已检测到' : '未检测到' }}</span>
        </div>
        <div class="check-item">
          <span :class="result.structure.hasBody ? 'check-pass' : 'check-warn'">●</span>
          <span>正文: {{ result.structure.hasBody ? '已检测到' : '未检测到正文内容' }}</span>
        </div>
        <div class="check-item">
          <span :class="result.structure.hasRedLine ? 'check-pass' : 'check-warn'">●</span>
          <span>红色分隔线: {{ result.structure.hasRedLine ? '已检测到' : '未检测到' }}</span>
        </div>
        <div class="check-item">
          <span :class="result.structure.hasPageNumbers ? 'check-pass' : 'check-warn'">●</span>
          <span>页码: {{ result.structure.hasPageNumbers ? '已检测到' : '未检测到' }}</span>
        </div>
        <div class="check-item">
          <span :class="result.structure.hasSigning ? 'check-pass' : 'check-warn'">●</span>
          <span>成文日期: {{ result.structure.hasSigning ? '已检测到' : '未检测到' }}</span>
        </div>
        <div class="check-item">
          <span>●</span>
          <span>段落数: {{ result.structure.paragraphCount }}</span>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-if="errorMsg" class="result-box result-error" style="margin-top:12px;">
      {{ errorMsg }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { validateDocx } from '../../engine/docx-gen'
import type { ValidationResult } from '../../engine/docx-gen'

const fileInput = ref<HTMLInputElement | null>(null)
const dragging = ref(false)
const loading = ref(false)
const result = ref<ValidationResult | null>(null)
const errorMsg = ref('')
const passedChecks = ref(0)
const totalChecks = ref(0)

async function analyzeFile(file: File) {
  if (!file.name.endsWith('.docx')) {
    errorMsg.value = '请上传 .docx 格式的文件'
    return
  }

  loading.value = true
  result.value = null
  errorMsg.value = ''

  try {
    result.value = await validateDocx(file)
    passedChecks.value = result.value.checks.filter(c => c.passed).length
    totalChecks.value = result.value.checks.length
  } catch (e: any) {
    errorMsg.value = `分析失败：${e.message || e}`
  } finally {
    loading.value = false
  }
}

function onFileSelect(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) analyzeFile(file)
}

function onDrop(e: DragEvent) {
  dragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) {
    analyzeFile(file)
    // Set the file input so the user can see the name
    const dt = new DataTransfer()
    dt.items.add(file)
    if (fileInput.value) fileInput.value.files = dt.files
  }
}
</script>

<style scoped>
.upload-zone {
  border: 2px dashed var(--border);
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--bg-card);
}
.upload-zone:hover, .upload-zone.drag-over {
  border-color: var(--primary);
  background: var(--primary-light);
}
.upload-placeholder { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.upload-icon { font-size: 36px; }
.upload-placeholder span { font-size: 14px; color: var(--text-secondary); }

.check-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #eee;
  font-size: 13px;
  line-height: 1.5;
}
.check-item:last-child { border-bottom: none; }
.check-pass { color: #008000; }
.check-fail { color: #cc0000; }
.check-warn { color: #cc7700; }
</style>
