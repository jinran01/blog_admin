<template>
  <el-container class="layout-container">
    <!-- 左侧可折叠菜单栏 -->
    <el-aside :width="isCollapse ? '64px' : '200px'" class="aside-menu">
      <div class="logo-box">
        <span v-show="!isCollapse" class="logo-text">Fiee Blog</span>
        <span v-show="isCollapse" class="logo-text-mini">F</span>
      </div>

      <!-- 动态菜单渲染区 -->
      <el-menu
          :default-active="activePath"
          class="el-menu-vertical"
          :collapse="isCollapse"
          active-text-color="#409eff"
          router
          unique-opened
      >
        <!-- 遍历后端返回的树形菜单数据 -->
        <template v-for="item in menuList" :key="item.id">

          <!-- 情况 A：如果有子菜单 (渲染为可展开的 SubMenu) -->
          <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path || String(item.id)">
            <template #title>
              <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </template>
            <!-- 遍历子菜单项 -->
            <el-menu-item
                v-for="sub in item.children"
                :key="sub.id"
                :index="sub.path"
            >
              <el-icon v-if="sub.icon"><component :is="sub.icon" /></el-icon>
              <template #title>{{ sub.title }}</template>
            </el-menu-item>
          </el-sub-menu>

          <!-- 情况 B：如果没有子菜单，是独立的一级菜单 (渲染为 MenuItem) -->
          <el-menu-item v-else :index="item.path">
            <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
            <template #title>{{ item.title }}</template>
          </el-menu-item>

        </template>
      </el-menu>
    </el-aside>

    <!-- 右侧主体区域 -->
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="top-header">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="toggleCollapse">
            <Fold v-if="!isCollapse" />
            <Expand v-else />
          </el-icon>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item
                v-for="(item, index) in breadcrumbs"
                :key="item.path"
                :to="index === breadcrumbs.length - 1 ? '' : item.path"
            >
              {{ item.meta?.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="header-right">
          <div class="toolbar">
            <!-- 🎯 优化：黑白模式/暗黑模式切换按钮，绑定核心切换引擎 -->
            <el-tooltip :content="isDark ? '切换亮色模式' : '切换暗黑模式'" placement="bottom">
              <el-icon class="toolbar-icon" @click="toggleDark">
                <Moon v-if="!isDark" />
                <Sunny v-else />
              </el-icon>
            </el-tooltip>
            <el-tooltip :content="isFullscreen ? '退出全屏' : '全屏'" placement="bottom">
              <el-icon class="toolbar-icon" @click="toggleFullScreen">
                <FullScreen />
              </el-icon>
            </el-tooltip>
          </div>

          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-avatar :size="30" :src="userInfo.avatar.startsWith('http')?userInfo.avatar:ossHost + '/' + userInfo.avatar" class="avatar"/>
              <span class="nickname">{{ userInfo.username }}</span>
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人资料</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- 内容展示栏 -->
      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import {ref, onMounted, computed, watch} from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Fold, Expand, ArrowDown, FullScreen, Moon, Sunny } from '@element-plus/icons-vue'
import Cookies from "js-cookie";
// 引入真实的获取菜单 API
import {getMyMenuTreeAPI, getOSSSignatureAPI} from '@/api/system'

const router = useRouter()
const route = useRoute()

const breadcrumbs = ref([])
const isCollapse = ref(false)
const userInfo = ref(JSON.parse(localStorage.getItem('blog_userInfo') || '{}'))
const isDark = ref(localStorage.getItem('vueuse-color-scheme') === 'dark')
const isFullscreen = ref(false)
const ossHost = ref('')
// 用于保持菜单的高亮状态与当前路由一致
const activePath = computed(() => route.path)

// ================= 动态菜单数据 =================
const menuList = ref([])

// 从真实的后端接口获取菜单树数据
const fetchMyMenus = async () => {
  try {
    const res = await getMyMenuTreeAPI()
    menuList.value = res || []
  } catch (error) {
    console.error('获取动态菜单数据失败:', error)
  }
}

// 🎯 监听个人资料修改后的实时同步头像/昵称事件
const handleUserInfoUpdate = () => {
  userInfo.value = JSON.parse(localStorage.getItem('blog_userInfo') || '{}')
}
// const getInfoByCookie = ()=>{
//   if (userInfo.value == null){
//     if (Cookies.get('blog_token') != null) {
//
//     }
//   }
// }
// 🎯 核心逻辑：获取并过滤当前路由的层级链条
const getBreadcrumbs = () => {
  // route.matched 可以获取到当前路由的所有嵌套父子级关系
  let matched = route.matched.filter(item => item.meta && item.meta.title)

  // 可选：如果最上层不是首页，你可以手动把“首页”强行塞在最前面作为固定起点
  const first = matched[0]
  if (first && first.path !== '/dashboard' && first.path !== '/') {
    matched = [{ path: '/', meta: { title: '首页' } }].concat(matched)
  }

  breadcrumbs.value = matched
}
// 👁️ 关键：当页面切换、路由发生改变时，重新计算面包屑
watch(() => route.path, () => {
  getBreadcrumbs()
})
onMounted(async () => {
  // await getInfoByCookie
  await fetchMyMenus()
  getBreadcrumbs()
  try {
    //TODO 改为获取oss-host
    const sig = await getOSSSignatureAPI({ type: 'image' })
    ossHost.value = sig.params.host
  } catch (e) {
    console.error('加载OSS上传域失败:', e)
  }
  // 🎯 初始化检测：如果缓存中是暗黑模式，强制向 html 根节点注入 .dark 样式类
  if (isDark.value) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }

  document.addEventListener('fullscreenchange', () => {
    isFullscreen.value = !!document.fullscreenElement
  })

  // 注册全局用户信息同步监听
  window.addEventListener('userInfoUpdated', handleUserInfoUpdate)
})

/**
 * 🎯 核心切换引擎：一键切换黑白模式
 * 1. 同步变更 isDark 状态
 * 2. 动态向页面根元素（html）添加/移除 'dark' 样式类
 * 3. 持久化存储至 localStorage 保证刷新后状态不丢失
 */
const toggleDark = () => {
  isDark.value = !isDark.value
  if (isDark.value) {
    document.documentElement.classList.add('dark')
    localStorage.setItem('vueuse-color-scheme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('vueuse-color-scheme', 'light')
  }
}

const toggleFullScreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    if (document.exitFullscreen) document.exitFullscreen()
  }
}

const toggleCollapse = () => {
  isCollapse.value = !isCollapse.value
}

const handleCommand = (command) => {
  if (command === 'logout') {
    localStorage.removeItem('blog_token')
    localStorage.removeItem('blog_userInfo')
    ElMessage.success('已成功退出登录')
    router.push('/login')
  } else if (command === 'profile') {
    router.push('/user/profile')
  }
}
</script>

<script>
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

export default {
  beforeCreate() {
    // 批量注册 Element Plus 所有图标，方便菜单按名称动态读取
    for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
      this.$.appContext.components[key] = component
    }
  }
}
</script>

<style scoped>
.layout-container { height: 100vh; width: 100vw; background-color: var(--el-bg-color-page); }
.aside-menu { background-color: var(--el-bg-color-overlay); transition: width 0.3s ease; overflow: hidden; display: flex; flex-direction: column; border-right: 1px solid var(--el-border-color-light); }
.logo-box { height: 60px; line-height: 60px; text-align: center; color: var(--el-text-color-primary); background-color: var(--el-bg-color-overlay); border-bottom: 1px solid var(--el-border-color-light); overflow: hidden; }
.logo-text { font-size: 20px; font-weight: bold; letter-spacing: 1px; }
.logo-text-mini { font-size: 24px; font-weight: bold; }
.el-menu-vertical { border-right: none; flex: 1; }
.top-header { height: 60px; background-color: var(--el-bg-color-overlay); box-shadow: 0 1px 4px var(--el-border-color-lighter); display: flex; justify-content: space-between; align-items: center; padding: 0 20px; z-index: 10; }
.header-left { display: flex; align-items: center; }
.collapse-btn { font-size: 24px; cursor: pointer; margin-right: 20px; color: var(--el-text-color-regular); transition: color 0.3s; }
.collapse-btn:hover { color: var(--el-color-primary); }
.header-breadcrumb { font-size: 14px; color: var(--el-text-color-regular); }
.header-right { display: flex; align-items: center; }
.toolbar { display: flex; align-items: center; margin-right: 20px; }
.toolbar-icon { font-size: 20px; margin-right: 15px; cursor: pointer; color: var(--el-text-color-regular); transition: all 0.3s; }
.toolbar-icon:hover { color: var(--el-color-primary); transform: scale(1.1); }
.user-dropdown { display: flex; align-items: center; cursor: pointer; color: var(--el-text-color-primary); }
.avatar { margin-right: 10px; }
.nickname { font-size: 14px; margin-right: 5px; }
.main-content { padding: 20px; box-sizing: border-box; }

/* 页面切换过渡动画 */
.fade-transform-leave-active,
.fade-transform-enter-active {
  transition: all .3s;
}
.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}
.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>