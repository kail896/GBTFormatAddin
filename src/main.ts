import { createApp } from 'vue'
import App from './App.vue'
import './assets/styles/main.css'

// 暴露可重复调用的挂载函数：站点使用 Astro View Transitions 客户端路由时，
// 同一 JS 模块只执行一次，但每次进入页面 #app 都是新的空容器，需要重新挂载。
function mountGongwenApp() {
  const el = document.querySelector<HTMLElement>('#app')
  if (!el) return
  // 已有 Vue 实例则跳过，避免重复挂载
  if (el.__vue_app__) return
  createApp(App).mount(el)
}

;(window as any).mountGongwenApp = mountGongwenApp
mountGongwenApp()
