import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

// Element Plus 基础样式、暗黑模式变量以及函数式 API / 指令样式（其余组件由 unplugin-vue-components 按需引入）
import 'element-plus/theme-chalk/base.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import 'element-plus/es/components/loading/style/css'
import { ElLoading } from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import './styles/mobile.css'

const app = createApp(App)
const pinia = createPinia()

// 统一注册 Element Plus 图标，支持后端动态菜单按名称渲染 <component :is="item.icon" />
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
}

app.use(pinia)
app.use(router)
app.use(ElLoading)
app.mount('#app')
