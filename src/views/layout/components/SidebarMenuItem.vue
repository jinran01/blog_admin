<template>
  <el-sub-menu
      v-if="item.children && item.children.length > 0"
      :index="item.path || String(item.id)"
  >
    <template #title>
      <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
      <span>{{ item.title }}</span>
    </template>
    <SidebarMenuItem
        v-for="child in item.children"
        :key="child.id"
        :item="child"
    />
  </el-sub-menu>

  <el-menu-item v-else :index="item.path || String(item.id)">
    <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
    <template #title>{{ item.title }}</template>
  </el-menu-item>
</template>

<script setup>
defineOptions({
  name: 'SidebarMenuItem'
})

defineProps({
  item: {
    type: Object,
    required: true
  }
})
</script>
