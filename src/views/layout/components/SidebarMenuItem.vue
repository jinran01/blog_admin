<template>
  <el-sub-menu
      v-if="item.children && item.children.length > 0"
      :index="item.path || String(item.id)"
  >
    <template #title>
      <el-icon v-if="resolvedIcon"><component :is="resolvedIcon" /></el-icon>
      <span>{{ item.title }}</span>
    </template>
    <SidebarMenuItem
        v-for="child in item.children"
        :key="child.id"
        :item="child"
    />
  </el-sub-menu>

  <el-menu-item v-else :index="item.path || String(item.id)">
    <el-icon v-if="resolvedIcon"><component :is="resolvedIcon" /></el-icon>
    <template #title>{{ item.title }}</template>
  </el-menu-item>
</template>

<script setup>
import { shallowRef, watch } from 'vue'
import { COMMON_MENU_ICONS, loadAllElementIcons } from '@/utils/icons'

defineOptions({
  name: 'SidebarMenuItem'
})

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const resolvedIcon = shallowRef(null)

// 优先从首屏白名单同步命中；若后端配置了冷门图标，再异步懒加载全量图标兜底
watch(
  () => props.item?.icon,
  async (iconName) => {
    if (!iconName) {
      resolvedIcon.value = null
      return
    }
    if (COMMON_MENU_ICONS[iconName]) {
      resolvedIcon.value = COMMON_MENU_ICONS[iconName]
      return
    }
    try {
      const allIcons = await loadAllElementIcons()
      resolvedIcon.value = allIcons[iconName] || null
    } catch {
      resolvedIcon.value = null
    }
  },
  { immediate: true }
)
</script>
