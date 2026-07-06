<template>
  <div id="app-root">
    <header class="app-header">
      <div class="header-inner">
        <h1>📄 公文格式助手</h1>
        <p class="subtitle">按 GB/T 9704-2012 生成符合规范的党政机关公文</p>
      </div>
      <nav class="app-nav">
        <button :class="['nav-btn', { active: tab === 'create' }]" @click="tab = 'create'">
          ✏️ 生成公文
        </button>
        <button :class="['nav-btn', { active: tab === 'validate' }]" @click="tab = 'validate'">
          🔍 检测文档
        </button>
      </nav>
    </header>
    <main class="app-main">
      <KeepAlive>
        <DocumentForm v-if="tab === 'create'" />
        <DocValidator v-else />
      </KeepAlive>
    </main>
    <footer class="app-footer">
      <span>GB/T 9704-2012 · 本地工具 · 生成的 .docx 文件可直接在 WPS 中打开</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import DocumentForm from './components/pages/DocumentForm.vue'
import DocValidator from './components/pages/DocValidator.vue'

const tab = ref('create')
</script>

<style scoped>
#app-root {
  max-width: 880px;
  margin: 0 auto;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.app-header {
  background: var(--primary);
  color: white;
}
.header-inner {
  max-width: 840px;
  margin: 0 auto;
  padding: 20px 24px 0;
}
.app-header h1 { font-size: 24px; font-weight: 700; }
.app-header .subtitle { font-size: 14px; opacity: 0.85; margin-top: 4px; }

.app-nav {
  display: flex;
  gap: 0;
  margin-top: 12px;
  padding: 0 24px;
}
.nav-btn {
  padding: 10px 20px;
  border: none;
  background: transparent;
  color: rgba(255,255,255,0.75);
  font-size: 14px;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
}
.nav-btn:hover { color: white; background: rgba(255,255,255,0.1); }
.nav-btn.active { color: white; border-bottom-color: white; font-weight: 600; }

.app-main { flex: 1; padding: 20px 24px; }
.app-footer { padding: 12px 24px; text-align: center; font-size: 12px; color: var(--text-secondary); border-top: 1px solid var(--border); }
</style>
