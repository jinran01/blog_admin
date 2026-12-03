<template>
  <el-config-provider :locale="zhCn">
    <router-view />
  </el-config-provider>
</template>

<script setup>
import zhCn from 'element-plus/es/locale/lang/zh-cn'
</script>

<style>
/* 消除浏览器的默认边距，防止页面出现白边 */
body {
  margin: 0;
  padding: 0;
}
</style>
