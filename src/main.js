import { createApp } from 'vue'
import App from './App.vue'
import router from './router' // 引入路由
import ElementPlus from 'element-plus' // 引入 Element Plus
import 'element-plus/dist/index.css' // 引入样式
// 🎯 必须引入以下这行暗色主题样式文件
import 'element-plus/theme-chalk/dark/css-vars.css'
import { createPinia } from 'pinia' // 1. Import Pinia

const app = createApp(App)
const pinia = createPinia()

app.use(router) // 挂载路由
app.use(ElementPlus) // 挂载 Element Plus
app.use(pinia)
app.mount('#app')