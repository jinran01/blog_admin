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
          active-text-color="var(--el-color-primary)"
          router
          unique-opened
      >
        <SidebarMenuItem
            v-for="item in menuList"
            :key="item.id"
            :item="item"
        />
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
            active-text-color="var(--el-color-primary)"
            router
            unique-opened
            @select="handleMobileMenuSelect"
        >
          <SidebarMenuItem
              v-for="item in menuList"
              :key="item.id"
              :item="item"
          />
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
            <!-- 顶部待办提醒小铃铛 -->
            <el-popover
                v-model:visible="todoPopoverVisible"
                placement="bottom-end"
                :width="300"
                trigger="click"
            >
              <template #reference>
                <span class="toolbar-bell-trigger" :title="hasPendingTodo ? `有 ${todoStore.total} 项待办未处理` : '待办提醒'">
                  <el-badge
                      is-dot
                      :hidden="!hasPendingTodo"
                      class="todo-badge"
                  >
                    <el-icon class="toolbar-icon bell-icon">
                      <Bell />
                    </el-icon>
                  </el-badge>
                </span>
              </template>

              <div class="todo-popover">
                <div class="todo-popover-header">
                  <span class="todo-popover-title">
                    待办提醒
                    <el-tag v-if="hasPendingTodo" size="small" type="danger" round>
                      {{ todoStore.total }}
                    </el-tag>
                  </span>
                  <el-button
                      link
                      size="small"
                      :icon="Refresh"
                      :loading="todoStore.loading"
                      @click="todoStore.fetchTodoSummary()"
                  >
                    刷新
                  </el-button>
                </div>

                <div class="todo-list">
                  <div
                      v-for="item in todoItems"
                      :key="item.key"
                      class="todo-item"
                      :class="{ 'has-pending': item.count > 0 }"
                      @click="handleClickTodoItem(item)"
                  >
                    <div class="todo-item-left">
                      <el-icon class="todo-item-icon" :style="{ color: item.color }">
                        <component :is="item.icon" />
                      </el-icon>
                      <div class="todo-item-text">
                        <span class="todo-item-label">{{ item.label }}</span>
                        <span class="todo-item-desc">{{ item.desc }}</span>
                      </div>
                    </div>
                    <el-tag
                        size="small"
                        :type="item.count > 0 ? item.tagType : 'info'"
                        :effect="item.count > 0 ? 'dark' : 'plain'"
                        round
                    >
                      {{ item.count }}
                    </el-tag>
                  </div>
                </div>

                <div v-if="!hasPendingTodo" class="todo-all-clear">
                  所有待办已处理完毕
                </div>
              </div>
            </el-popover>

            <el-tooltip content="访问博客前台" placement="bottom">
              <el-icon class="toolbar-icon" @click="openBlogFrontend">
                <Promotion />
              </el-icon>
            </el-tooltip>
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

      <!-- 顶部多标签页栏（桌面端展示） -->
      <TabsView v-if="!isMobile" @refresh-view="handleRefreshView" />

      <!-- 内容展示栏 -->
      <el-main class="main-content">
        <router-view v-slot="{ Component, route: currentRoute }">
          <transition name="fade-transform" mode="out-in">
            <keep-alive :include="cachedViews">
              <component
                  v-if="Component"
                  :is="wrapRouteComponent(Component, currentRoute)"
                  :key="getRouteViewKey(currentRoute)"
              />
            </keep-alive>
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, watch, h, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { resetDynamicRoutes } from '@/router'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'
import { useTabsStore } from '@/store/tabs'
import { useTodoStore } from '@/store/todo'
import { ElMessage } from 'element-plus'
import { Fold, Expand, ArrowDown, FullScreen, Moon, Sunny, Promotion, Bell, Refresh, ChatDotRound, Link, Document, Message } from '@element-plus/icons-vue'
import { getConfig } from '@/api/system'
import { logoutAPI } from '@/api/auth'
import { useDevice } from '@/composables/useDevice'
import { getAbsoluteUrl } from '@/utils/oss'
import SidebarMenuItem from './components/SidebarMenuItem.vue'
import TabsView from './components/TabsView.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const appStore = useAppStore()
const tabsStore = useTabsStore()
const todoStore = useTodoStore()
const { isMobile } = useDevice()

const todoPopoverVisible = ref(false)
const hasPendingTodo = computed(() => todoStore.total > 0)

// 从当前用户动态菜单树中查找匹配路由路径，避免硬编码路径与后端菜单配置不一致
const findMenuPathByKeyword = (keyword, fallback) => {
  const walk = (list = []) => {
    for (const item of list) {
      const comp = String(item?.component || '').toLowerCase()
      const path = String(item?.path || '')
      if (comp.includes(keyword) || path.toLowerCase().includes(keyword)) {
        if (path && item.component && item.component !== 'Layout') {
          return path
        }
      }
      if (item?.children?.length) {
        const found = walk(item.children)
        if (found) return found
      }
    }
    return ''
  }
  return walk(appStore.menuList) || fallback
}

const todoItems = computed(() => [
  {
    key: 'comments',
    label: '待审核评论',
    desc: '需要人工审核的读者评论',
    count: todoStore.pendingComments,
    icon: ChatDotRound,
    color: '#f56c6c',
    tagType: 'danger',
    keyword: 'comment',
    fallbackPath: '/interaction/comment',
    query: { status: '0' }
  },
  {
    key: 'links',
    label: '待审核友链',
    desc: '等待审批的友链申请',
    count: todoStore.pendingLinks,
    icon: Link,
    color: '#e6a23c',
    tagType: 'warning',
    keyword: 'link',
    fallbackPath: '/system/link',
    query: { status: '0' }
  },
  {
    key: 'drafts',
    label: '草稿箱文章',
    desc: '尚未发布的文章草稿',
    count: todoStore.draftArticles,
    icon: Document,
    color: 'var(--el-color-primary)',
    tagType: 'primary',
    keyword: 'article/list',
    fallbackPath: '/article/list',
    query: { status: '0' }
  },
  {
    key: 'messages',
    label: '隐藏/待审留言',
    desc: '当前处于隐藏状态的留言',
    count: todoStore.hiddenMessages,
    icon: Message,
    color: '#909399',
    tagType: 'warning',
    keyword: 'message',
    fallbackPath: '/interaction/message',
    query: { status: '1' }
  }
])

const handleClickTodoItem = (item) => {
  todoPopoverVisible.value = false
  const targetPath = findMenuPathByKeyword(item.keyword, item.fallbackPath)
  router.push({
    path: targetPath,
    query: item.count > 0 ? item.query : {}
  })
}

const cachedViews = computed(() => tabsStore.cachedViews)
const refreshKeyMap = reactive({})

const getRouteViewKey = (currentRoute) => {
  const baseKey = currentRoute.path === '/article/create' ? currentRoute.fullPath : currentRoute.path
  return `${baseKey}:${refreshKeyMap[currentRoute.path] || 0}`
}

// 按路由 path 生成唯一 name 的薄包装组件，解决多个 list.vue 同名导致 keep-alive 冲突的问题
const routeWrapperMap = new Map()
const wrapRouteComponent = (component, currentRoute) => {
  if (!component || !currentRoute?.path) return component
  const wrapperName = currentRoute.path
  if (routeWrapperMap.has(wrapperName)) {
    return routeWrapperMap.get(wrapperName)
  }
  const wrapper = {
    name: wrapperName,
    render() {
      return h(component)
    }
  }
  routeWrapperMap.set(wrapperName, wrapper)
  return wrapper
}

const handleRefreshView = async (path) => {
  tabsStore.delCachedView(path)
  await nextTick()
  refreshKeyMap[path] = (refreshKeyMap[path] || 0) + 1
  tabsStore.addCachedView(path)
}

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
  todoStore.startPolling(60000)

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
  todoStore.stopPolling()
  routeWrapperMap.clear()
})

const toggleDark = () => appStore.toggleDark()
const toggleFullScreen = () => appStore.toggleFullScreen()

const cachedSiteDomain = ref('')
const openBlogFrontend = async () => {
  try {
    if (!cachedSiteDomain.value) {
      const config = await getConfig()
      cachedSiteDomain.value = config?.siteDomain || ''
    }
    if (cachedSiteDomain.value) {
      window.open(cachedSiteDomain.value, '_blank', 'noopener,noreferrer')
    } else {
      ElMessage.warning('尚未配置站点域名，请先在「站点设置」中配置')
      router.push('/system/site')
    }
  } catch {
    ElMessage.error('获取站点域名失败')
  }
}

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

let isLoggingOut = false
const handleCommand = async (command) => {
  if (command === 'logout') {
    if (isLoggingOut) return
    isLoggingOut = true
    try {
      await logoutAPI()
    } catch (error) {
      console.warn('调用服务端登出接口失败，继续清理本地会话:', error)
    } finally {
      todoStore.resetTodo()
      tabsStore.resetTabs()
      userStore.clearAuth()
      resetDynamicRoutes()
      isLoggingOut = false
      ElMessage.success('已成功退出登录')
      router.replace('/login')
    }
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
.logo-text { font-family: var(--ed-serif-font); font-size: 20px; font-weight: bold; letter-spacing: 0.8px; }
.logo-text-mini { font-family: var(--ed-serif-font); font-size: 24px; font-weight: bold; }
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
.toolbar-bell-trigger {
  display: inline-flex;
  align-items: center;
  margin-right: 15px;
  cursor: pointer;
}
.toolbar-bell-trigger .bell-icon {
  margin-right: 0;
}
.todo-badge :deep(.el-badge__content.is-fixed) {
  top: 2px;
  right: 4px;
}
.todo-popover-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.todo-popover-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.todo-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 9px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
}
.todo-item:hover {
  background-color: var(--el-fill-color-light);
}
.todo-item.has-pending {
  background-color: var(--el-color-primary-light-9);
}
.todo-item-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.todo-item-icon {
  font-size: 18px;
  flex-shrink: 0;
}
.todo-item-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.todo-item-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}
.todo-item-desc {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
}
.todo-all-clear {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--el-border-color-lighter);
  text-align: center;
  font-size: 12px;
  color: var(--el-color-success);
}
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
