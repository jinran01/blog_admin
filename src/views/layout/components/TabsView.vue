<template>
  <div class="tabs-view-bar" @contextmenu.prevent>
    <div ref="scrollContainerRef" class="tabs-scroll-container" @wheel.prevent="handleWheel">
      <div
          v-for="tab in visitedViews"
          :key="tab.path"
          class="tab-item"
          :class="{ 'is-active': isActive(tab) }"
          @click="handleClickTab(tab)"
          @contextmenu.prevent="openContextMenu(tab, $event)"
      >
        <span class="tab-dot" />
        <span class="tab-title">{{ tab.title }}</span>
        <el-icon
            v-if="!tab.affix && visitedViews.length > 1"
            class="tab-close"
            @click.stop="handleCloseTab(tab)"
        >
          <Close />
        </el-icon>
      </div>
    </div>

    <!-- 右侧快捷操作菜单 -->
    <el-dropdown trigger="click" @command="handleDropdownCommand">
      <div class="tabs-more-btn" title="标签页操作">
        <el-icon><ArrowDown /></el-icon>
      </div>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="refresh" :icon="Refresh">刷新当前页</el-dropdown-item>
          <el-dropdown-item command="closeOthers" :icon="Close" divided>关闭其他标签</el-dropdown-item>
          <el-dropdown-item command="closeRight" :icon="Right">关闭右侧标签</el-dropdown-item>
          <el-dropdown-item command="closeAll" :icon="Delete">关闭全部标签</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>

    <!-- 右键上下文菜单 -->
    <ul
        v-show="contextMenu.visible"
        :style="{ left: `${contextMenu.left}px`, top: `${contextMenu.top}px` }"
        class="tab-context-menu"
    >
      <li @click="handleRefreshTab(contextMenu.tab)">
        <el-icon><Refresh /></el-icon>
        <span>刷新页面</span>
      </li>
      <li
          v-if="contextMenu.tab && !contextMenu.tab.affix && visitedViews.length > 1"
          @click="handleCloseTab(contextMenu.tab)"
      >
        <el-icon><Close /></el-icon>
        <span>关闭当前</span>
      </li>
      <li @click="handleCloseOthers(contextMenu.tab)">
        <el-icon><Close /></el-icon>
        <span>关闭其他</span>
      </li>
      <li @click="handleCloseRight(contextMenu.tab)">
        <el-icon><Right /></el-icon>
        <span>关闭右侧</span>
      </li>
      <li @click="handleCloseAll">
        <el-icon><Delete /></el-icon>
        <span>关闭全部</span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Close, ArrowDown, Refresh, Delete, Right } from '@element-plus/icons-vue'
import { useTabsStore } from '@/store/tabs'

const emit = defineEmits(['refresh-view'])

const route = useRoute()
const router = useRouter()
const tabsStore = useTabsStore()

const scrollContainerRef = ref(null)
const visitedViews = computed(() => tabsStore.visitedViews)

const contextMenu = reactive({
  visible: false,
  left: 0,
  top: 0,
  tab: null
})

const isActive = (tab) => tab.path === route.path

const handleWheel = (e) => {
  if (!scrollContainerRef.value) return
  scrollContainerRef.value.scrollLeft += e.deltaY || e.deltaX
}

const handleClickTab = (tab) => {
  if (tab.fullPath !== route.fullPath) {
    router.push(tab.fullPath)
  }
}

const navigateToFallback = () => {
  const latest = visitedViews.value[visitedViews.value.length - 1]
  if (latest) {
    router.push(latest.fullPath)
  } else {
    router.push('/')
  }
}

const handleCloseTab = (tab) => {
  if (!tab || tab.affix) return
  const closingActive = isActive(tab)
  tabsStore.delView(tab.path)
  closeContextMenu()
  if (closingActive) {
    navigateToFallback()
  }
}

const handleRefreshTab = (tab) => {
  const target = tab || visitedViews.value.find((v) => v.path === route.path)
  closeContextMenu()
  if (!target) return
  if (!isActive(target)) {
    router.push(target.fullPath).then(() => {
      emit('refresh-view', target.path)
    })
  } else {
    emit('refresh-view', target.path)
  }
}

const handleCloseOthers = (tab) => {
  const target = tab || visitedViews.value.find((v) => v.path === route.path)
  closeContextMenu()
  if (!target) return
  tabsStore.delOtherViews(target.path)
  if (!isActive(target)) {
    router.push(target.fullPath)
  }
}

const handleCloseRight = (tab) => {
  const target = tab || visitedViews.value.find((v) => v.path === route.path)
  closeContextMenu()
  if (!target) return
  tabsStore.delRightViews(target.path)
  if (!visitedViews.value.some((v) => v.path === route.path)) {
    router.push(target.fullPath)
  }
}

const handleCloseAll = () => {
  closeContextMenu()
  tabsStore.delAllViews(route.path)
  if (!visitedViews.value.some((v) => v.path === route.path)) {
    navigateToFallback()
  }
}

const handleDropdownCommand = (cmd) => {
  const current = visitedViews.value.find((v) => v.path === route.path)
  if (cmd === 'refresh') handleRefreshTab(current)
  else if (cmd === 'closeOthers') handleCloseOthers(current)
  else if (cmd === 'closeRight') handleCloseRight(current)
  else if (cmd === 'closeAll') handleCloseAll()
}

const openContextMenu = (tab, e) => {
  contextMenu.tab = tab
  contextMenu.left = Math.min(e.clientX, window.innerWidth - 140)
  contextMenu.top = e.clientY + 6
  contextMenu.visible = true
}

const closeContextMenu = () => {
  contextMenu.visible = false
}

watch(
  () => route.fullPath,
  () => {
    tabsStore.addView(route)
  },
  { immediate: true }
)

onMounted(() => {
  document.addEventListener('click', closeContextMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', closeContextMenu)
})
</script>

<style scoped>
.tabs-view-bar {
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--el-bg-color-overlay);
  border-bottom: 1px solid var(--el-border-color-light);
  padding: 0 12px;
  flex-shrink: 0;
  user-select: none;
  gap: 8px;
}

.tabs-scroll-container {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs-scroll-container::-webkit-scrollbar {
  display: none;
}

.tab-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border-radius: 5px;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  background-color: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.tab-item:hover {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-5);
}

.tab-item.is-active {
  color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  font-weight: 600;
}

.tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--el-text-color-placeholder);
  flex-shrink: 0;
}

.tab-item.is-active .tab-dot {
  background-color: var(--el-color-primary);
}

.tab-close {
  font-size: 12px;
  border-radius: 50%;
  padding: 2px;
  transition: background-color 0.2s, color 0.2s;
}

.tab-close:hover {
  background-color: var(--el-color-primary);
  color: #fff;
}

.tabs-more-btn {
  width: 26px;
  height: 26px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
  transition: all 0.2s;
}

.tabs-more-btn:hover {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-5);
}

.tab-context-menu {
  position: fixed;
  z-index: 3000;
  margin: 0;
  padding: 5px 0;
  list-style: none;
  min-width: 124px;
  background-color: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.14);
}

.tab-context-menu li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}

.tab-context-menu li:hover {
  background-color: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}
</style>
