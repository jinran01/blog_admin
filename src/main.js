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
import { registerCommonIcons } from './utils/icons'

import './styles/mobile.css'

const app = createApp(App)
const pinia = createPinia()

// 仅注册常用菜单图标，避免将全量 290+ 图标打入首屏包（冷门图标由组件按需懒加载）
registerCommonIcons(app)

app.use(pinia)
app.use(router)
app.use(ElLoading)
app.mount('#app')
