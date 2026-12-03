<template>
  <el-container class="layout-container">
    <!-- 桌面端：左侧可折叠菜单栏 -->
    <el-aside
        v-if="!isMobile"
        :width="isCollapse ? '64px' : '200px'"
        class="aside-menu"
    >
      <div class="logo-box">
        <span v-show="!isCollapse" class="logo-text">Fiee Blog</span>
        <span v-show="isCollapse" class="logo-text-mini">F</span>
      </div>

      <el-menu
          :default-active="activePath"
          class="el-menu-vertical"
          :collapse="isCollapse"
          active-text-color="#409eff"
          router
          unique-opened
      >
        <template v-for="item in menuList" :key="item.id">
          <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path || String(item.id)">
            <template #title>
              <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </template>
            <el-menu-item
                v-for="sub in item.children"
                :key="sub.id"
                :index="sub.path"
            >
              <el-icon v-if="sub.icon"><component :is="sub.icon" /></el-icon>
              <template #title>{{ sub.title }}</template>
            </el-menu-item>
          </el-sub-menu>

          <el-menu-item v-else :index="item.path">
            <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
            <template #title>{{ item.title }}</template>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>

    <!-- 移动端：侧滑抽屉菜单 -->
    <el-drawer
        v-else
        v-model="mobileMenuVisible"
        direction="ltr"
        size="220px"
        :with-header="false"
        class="mobile-nav-drawer"
    >
      <div class="drawer-aside-wrapper">
        <div class="logo-box">
          <span class="logo-text">Fiee Blog</span>
        </div>
        <el-menu
            :default-active="activePath"
            class="el-menu-vertical"
            active-text-color="#409eff"
            router
            unique-opened
            @select="handleMobileMenuSelect"
        >
          <template v-for="item in menuList" :key="item.id">
            <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path || String(item.id)">
              <template #title>
                <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
                <span>{{ item.title }}</span>
              </template>
              <el-menu-item
                  v-for="sub in item.children"
                  :key="sub.id"
                  :index="sub.path"
              >
                <el-icon v-if="sub.icon"><component :is="sub.icon" /></el-icon>
                <template #title>{{ sub.title }}</template>
              </el-menu-item>
            </el-sub-menu>

            <el-menu-item v-else :index="item.path">
              <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
              <template #title>{{ item.title }}</template>
            </el-menu-item>
          </template>
        </el-menu>
      </div>
    </el-drawer>

    <!-- 右侧主体区域 -->
    <el-container class="main-wrapper">
      <!-- 顶部导航栏 -->
      <el-header class="top-header">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="toggleCollapse">
            <Expand v-if="isMobile || isCollapse" />
            <Fold v-else />
          </el-icon>
          <el-breadcrumb v-if="!isMobile" separator="/">
            <el-breadcrumb-item
                v-for="(item, index) in breadcrumbs"
                :key="item.path"
                :to="index === breadcrumbs.length - 1 ? '' : item.path"
            >
              {{ item.meta?.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
          <span v-else class="mobile-page-title">{{ currentPageTitle }}</span>
        </div>

        <div class="header-right">
          <div class="toolbar">
            <el-tooltip :content="isDark ? '切换亮色模式' : '切换暗黑模式'" placement="bottom">
              <el-icon class="toolbar-icon" @click="toggleDark">
                <Moon v-if="!isDark" />
                <Sunny v-else />
              </el-icon>
            </el-tooltip>
            <el-tooltip v-if="!isMobile" :content="isFullscreen ? '退出全屏' : '全屏'" placement="bottom">
              <el-icon class="toolbar-icon" @click="toggleFullScreen">
                <FullScreen />
              </el-icon>
            </el-tooltip>
          </div>

          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-avatar :size="30" :src="avatarUrl" class="avatar" />
              <span v-if="!isMobile" class="nickname">{{ userInfo.username }}</span>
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
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { resetDynamicRoutes } from '@/router'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'
import { ElMessage } from 'element-plus'
import { Fold, Expand, ArrowDown, FullScreen, Moon, Sunny } from '@element-plus/icons-vue'
import { useDevice } from '@/composables/useDevice'
import { getAbsoluteUrl } from '@/utils/oss'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const appStore = useAppStore()
const { isMobile } = useDevice()

const breadcrumbs = ref([])
const isCollapse = ref(false)
const mobileMenuVisible = ref(false)

const userInfo = computed(() => userStore.userInfo)
const isDark = computed(() => appStore.isDark)
const isFullscreen = computed(() => appStore.isFullscreen)
const menuList = computed(() => appStore.menuList)

const activePath = computed(() => route.path)
const currentPageTitle = computed(() => route.meta?.title || 'Fiee Blog')
const avatarUrl = computed(() => getAbsoluteUrl(userInfo.value?.avatar))

let cleanupListeners = null

const handleUserInfoUpdate = () => {
  try {
    const cached = JSON.parse(localStorage.getItem('blog_userInfo') || '{}')
    userStore.setUserInfo(cached)
  } catch {
    // ignore invalid JSON
  }
}

const getBreadcrumbs = () => {
  let matched = route.matched.filter(item => item.meta && item.meta.title)
  const first = matched[0]
  if (first && first.path !== '/dashboard' && first.path !== '/') {
    matched = [{ path: '/', meta: { title: '首页' } }].concat(matched)
  }
  breadcrumbs.value = matched
}

watch(() => route.path, () => {
  getBreadcrumbs()
  if (isMobile.value) {
    mobileMenuVisible.value = false
  }
})

watch(isMobile, (mobile) => {
  if (!mobile) {
    mobileMenuVisible.value = false
  }
})

onMounted(async () => {
  getBreadcrumbs()
  cleanupListeners = appStore.initListeners()
  window.addEventListener('userInfoUpdated', handleUserInfoUpdate)

  try {
    await Promise.all([
      appStore.fetchMyMenus(),
      appStore.fetchOSSHost()
    ])
  } catch (e) {
    console.error('初始化应用基础数据失败:', e)
  }
})

onUnmounted(() => {
  if (cleanupListeners) cleanupListeners()
  window.removeEventListener('userInfoUpdated', handleUserInfoUpdate)
})

const toggleDark = () => appStore.toggleDark()
const toggleFullScreen = () => appStore.toggleFullScreen()

const toggleCollapse = () => {
  if (isMobile.value) {
    mobileMenuVisible.value = !mobileMenuVisible.value
  } else {
    isCollapse.value = !isCollapse.value
  }
}

const handleMobileMenuSelect = () => {
  mobileMenuVisible.value = false
}

const handleCommand = (command) => {
  if (command === 'logout') {
    userStore.clearAuth()
    resetDynamicRoutes()
    ElMessage.success('已成功退出登录')
    router.push('/login')
  } else if (command === 'profile') {
    router.push('/user/profile')
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  height: 100dvh;
  width: 100%;
  background-color: var(--el-bg-color-page);
  overflow: hidden;
}
.aside-menu {
  background-color: var(--el-bg-color-overlay);
  transition: width 0.3s ease;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--el-border-color-light);
}
.drawer-aside-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--el-bg-color-overlay);
}
:deep(.mobile-nav-drawer .el-drawer__body) {
  padding: 0;
}
.main-wrapper {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.logo-box {
  height: 60px;
  line-height: 60px;
  text-align: center;
  color: var(--el-text-color-primary);
  background-color: var(--el-bg-color-overlay);
  border-bottom: 1px solid var(--el-border-color-light);
  overflow: hidden;
  flex-shrink: 0;
}
.logo-text { font-size: 20px; font-weight: bold; letter-spacing: 1px; }
.logo-text-mini { font-size: 24px; font-weight: bold; }
.el-menu-vertical { border-right: none; flex: 1; overflow-y: auto; }
.top-header {
  height: 60px;
  background-color: var(--el-bg-color-overlay);
  box-shadow: 0 1px 4px var(--el-border-color-lighter);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  z-index: 10;
  flex-shrink: 0;
}
.header-left {
  display: flex;
  align-items: center;
  min-width: 0;
  flex: 1;
}
.collapse-btn {
  font-size: 24px;
  cursor: pointer;
  margin-right: 16px;
  color: var(--el-text-color-regular);
  transition: color 0.3s;
  flex-shrink: 0;
}
.collapse-btn:hover { color: var(--el-color-primary); }
.mobile-page-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.header-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.toolbar { display: flex; align-items: center; margin-right: 16px; }
.toolbar-icon {
  font-size: 20px;
  margin-right: 15px;
  cursor: pointer;
  color: var(--el-text-color-regular);
  transition: all 0.3s;
}
.toolbar-icon:last-child { margin-right: 0; }
.toolbar-icon:hover { color: var(--el-color-primary); transform: scale(1.1); }
.user-dropdown { display: flex; align-items: center; cursor: pointer; color: var(--el-text-color-primary); }
.avatar { margin-right: 8px; }
.nickname { font-size: 14px; margin-right: 5px; }
.main-content {
  padding: 20px;
  box-sizing: border-box;
  overflow-y: auto;
  overflow-x: hidden;
  flex: 1;
}

@media (max-width: 768px) {
  .top-header {
    height: 52px;
    padding: 0 12px;
  }
  .collapse-btn {
    margin-right: 10px;
  }
  .toolbar {
    margin-right: 10px;
  }
  .avatar {
    margin-right: 4px;
  }
  .main-content {
    padding: 10px;
  }
}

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
