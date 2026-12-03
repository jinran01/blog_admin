<template>
  <div class="monitor-container">
    <!-- 1. 顶部监控状态与控制栏 -->
    <div class="monitor-header">
      <div class="header-left">
        <h3 class="page-title">系统运行期监控控制台</h3>
        <span class="health-status" :class="systemStatusClass">
          <span class="status-dot animate-pulse"></span>
          {{ systemStatusText }}
        </span>
      </div>
      <div class="header-right">
        <!-- 自动刷新控制 -->
        <div class="refresh-control">
          <span class="control-label">自动刷新：</span>
          <el-select v-model="refreshInterval" style="width: 110px" size="small" @change="handleIntervalChange">
            <el-option label="禁用" :value="0" />
            <el-option label="2 秒" :value="2000" />
            <el-option label="5 秒" :value="5000" />
            <el-option label="10 秒" :value="10000" />
          </el-select>
        </div>
        <el-button :icon="Refresh" :loading="refreshing" class="action-btn" size="small" @click="handleManualRefresh">
          立即刷新
        </el-button>
        <el-button type="danger" plain :icon="Delete" class="action-btn" size="small" :disabled="isOffline" @click="triggerGC">
          释放 JVM 内存 (GC)
        </el-button>
      </div>
    </div>

    <!-- 2. 核心硬件负载环形看板 -->
    <el-row :gutter="20" class="metrics-row">
      <!-- CPU 监控 -->
      <el-col :xs="24" :sm="12" :lg="8">
        <el-card shadow="never" class="metric-card">
          <div class="card-inner">
            <div class="metric-gauge-wrapper">
              <el-progress
                  type="dashboard"
                  :percentage="serverMetrics.cpuUsage"
                  :color="getProgressColor(serverMetrics.cpuUsage)"
                  :stroke-width="10"
                  :width="140"
              >
                <!-- 优化：使用自定义作用域插槽控制圆环内部，使图标居上、百分比文字居下 -->
                <template #default="{ percentage }">
                  <div class="gauge-custom-content">
                    <el-icon class="gauge-icon cpu-color"><Cpu /></el-icon>
                    <span class="gauge-percentage">{{ percentage }}%</span>
                  </div>
                </template>
              </el-progress>
            </div>
            <div class="metric-details">
              <h4>CPU 处理器</h4>
              <div class="detail-item">
                <span class="item-label">当前使用率</span>
                <span class="item-value monospace">{{ serverMetrics.cpuUsage }}%</span>
              </div>
              <div class="detail-item">
                <span class="item-label">核心数 / 线程</span>
                <span class="item-value">{{ serverMetrics.cpuCores || 8 }} 核 / {{ (serverMetrics.cpuCores || 8) * 2 }} 线程</span>
              </div>
              <div class="detail-item">
                <span class="item-label">系统空闲率</span>
                <span class="item-value monospace">{{ (100 - serverMetrics.cpuUsage).toFixed(1) }}%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 物理内存 RAM -->
      <el-col :xs="24" :sm="12" :lg="8">
        <el-card shadow="never" class="metric-card">
          <div class="card-inner">
            <div class="metric-gauge-wrapper">
              <el-progress
                  type="dashboard"
                  :percentage="ramPercentage"
                  :color="getProgressColor(ramPercentage)"
                  :stroke-width="10"
                  :width="140"
              >
                <!-- 优化：使用自定义作用域插槽控制圆环内部，使图标居上、百分比文字居下 -->
                <template #default="{ percentage }">
                  <div class="gauge-custom-content">
                    <el-icon class="gauge-icon ram-color"><Odometer /></el-icon>
                    <span class="gauge-percentage">{{ percentage }}%</span>
                  </div>
                </template>
              </el-progress>
            </div>
            <div class="metric-details">
              <h4>物理内存 (RAM)</h4>
              <div class="detail-item">
                <span class="item-label">已用空间</span>
                <span class="item-value monospace">{{ serverMetrics.ramUsed.toFixed(2) }} GB</span>
              </div>
              <div class="detail-item">
                <span class="item-label">总物理内存</span>
                <span class="item-value monospace">{{ serverMetrics.ramTotal || 16.00 }} GB</span>
              </div>
              <div class="detail-item">
                <span class="item-label">当前剩余</span>
                <span class="item-value monospace">{{ ((serverMetrics.ramTotal || 16) - serverMetrics.ramUsed).toFixed(2) }} GB</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- JVM 堆内存 -->
      <el-col :xs="24" :sm="24" :lg="8">
        <el-card shadow="never" class="metric-card">
          <div class="card-inner">
            <div class="metric-gauge-wrapper">
              <el-progress
                  type="dashboard"
                  :percentage="jvmPercentage"
                  :color="getProgressColor(jvmPercentage)"
                  :stroke-width="10"
                  :width="140"
              >
                <!-- 优化：使用自定义作用域插槽控制圆环内部，使图标居上、百分比文字居下 -->
                <template #default="{ percentage }">
                  <div class="gauge-custom-content">
                    <el-icon class="gauge-icon jvm-color"><Platform /></el-icon>
                    <span class="gauge-percentage">{{ percentage }}%</span>
                  </div>
                </template>
              </el-progress>
            </div>
            <div class="metric-details">
              <h4>JVM 堆内存 (Heap)</h4>
              <div class="detail-item">
                <span class="item-label">JVM 已分配</span>
                <span class="item-value monospace">{{ serverMetrics.jvmUsed }} MB</span>
              </div>
              <div class="detail-item">
                <span class="item-label">JVM 最大允许</span>
                <span class="item-value monospace">{{ serverMetrics.jvmMax || 2048 }} MB</span>
              </div>
              <div class="detail-item">
                <span class="item-label">JVM 剩余可用</span>
                <span class="item-value monospace">{{ (serverMetrics.jvmMax || 2048) - serverMetrics.jvmUsed }} MB</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 3. JVM 参数透视与网络负荷图表 -->
    <el-row :gutter="20" class="chart-row">
      <!-- 网络吞吐/并发负荷实时折线图 -->
      <el-col :xs="24" :lg="16">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <span class="header-tag"></span>
              <span class="header-text">服务器运行期负荷变化曲线 (Real-time Trends)</span>
            </div>
          </template>
          <div id="net-chart" class="chart-box"></div>
        </el-card>
      </el-col>

      <!-- JVM 特性精细审计 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="jvm-specs-card" style="height: 100%">
          <template #header>
            <div class="card-header">
              <span class="header-tag warning"></span>
              <span class="header-text">JVM 运行期核心审计 (Java Runtime)</span>
            </div>
          </template>
          <div class="jvm-audit-items">
            <div class="audit-item">
              <span class="audit-label">活动线程总数</span>
              <el-tag size="small" type="primary" class="audit-value monospace">{{ serverMetrics.jvmThreads }}</el-tag>
            </div>
            <div class="audit-item">
              <span class="audit-label">已加载类总量</span>
              <span class="audit-value monospace">{{ serverMetrics.loadedClasses }} 个</span>
            </div>
            <div class="audit-item">
              <span class="audit-label">非堆内存占用 (Metaspace)</span>
              <span class="audit-value monospace">{{ serverMetrics.nonHeapUsed }} MB</span>
            </div>
            <div class="audit-item">
              <span class="audit-label">GC 垃圾回收累计次数</span>
              <el-tag size="small" type="warning" class="audit-value monospace">{{ serverMetrics.gcCount }} 次</el-tag>
            </div>
            <div class="audit-item">
              <span class="audit-label">安全框架</span>
              <span class="audit-value font-semibold">Sa-Token v1.37.0</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 4. 硬盘分区占用与系统基本信息 -->
    <el-row :gutter="20" class="bottom-row">
      <!-- 磁盘分区 -->
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="disk-card">
          <template #header>
            <div class="card-header">
              <span class="header-tag primary"></span>
              <span class="header-text">服务器物理磁盘挂载 (Mounted Disks)</span>
            </div>
          </template>
          <div class="disk-progress-list">
            <!-- 系统盘 -->
            <div class="disk-item">
              <div class="disk-meta">
                <span class="disk-path monospace">系统盘 [ {{ serverMetrics.diskSystemPath || '/' }} ]</span>
                <span class="disk-desc">{{ serverMetrics.diskSystemFree || 120 }} GB / {{ serverMetrics.diskSystemTotal || 250 }} GB 可用</span>
              </div>
              <el-progress :percentage="serverMetrics.diskSystemUsage || 52" :stroke-width="12" color="#2f54eb" />
            </div>
            <!-- 数据盘 -->
            <div class="disk-item">
              <div class="disk-meta">
                <span class="disk-path monospace">数据存储 [ {{ serverMetrics.diskDataPath || '/data' }} ]</span>
                <span class="disk-desc">{{ serverMetrics.diskDataFree || 840 }} GB / {{ serverMetrics.diskDataTotal || 1024 }} GB 可用</span>
              </div>
              <el-progress :percentage="serverMetrics.diskDataUsage || 18" :stroke-width="12" color="#52c41a" />
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 系统环境 -->
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="env-card">
          <template #header>
            <div class="card-header">
              <span class="header-tag success"></span>
              <span class="header-text">服务器环境配置 (Server Environment)</span>
            </div>
          </template>
          <el-descriptions :column="isMobile ? 1 : 2" border size="small">
            <el-descriptions-item label="系统架构" label-align="right" align="center">
              {{ serverMetrics.osArch || 'Linux x86_64' }}
            </el-descriptions-item>
            <el-descriptions-item label="操作系统" label-align="right" align="center">
              {{ serverMetrics.osName || 'Ubuntu 22.04' }}
            </el-descriptions-item>
            <el-descriptions-item label="主机 IP" label-align="right" align="center" :span="2">
              <span class="monospace">{{ serverMetrics.ip || '127.0.0.1' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="Java 版本" label-align="right" align="center">
              <span class="monospace">{{ serverMetrics.jvmVersion || 'OpenJDK 21.0.2' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="Spring Boot" label-align="right" align="center">
              <span class="monospace">{{ serverMetrics.springVersion || 'v3.4.1' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="运行时间" label-align="right" align="center" :span="2">
              <div class="uptime-box">
                <el-icon class="uptime-icon"><Timer /></el-icon>
                <span>{{ serverMetrics.uptime || '7 天 14 小时 28 分' }}</span>
              </div>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Cpu, Odometer, Platform, Refresh, Delete, Timer } from '@element-plus/icons-vue'
import echarts from '@/utils/echarts'

import { getSystemMetricsAPI, triggerBackendGCAPI } from '@/api/monitor'
import { useDevice } from '@/composables/useDevice'
import { useAppStore } from '@/store/app'

const { isMobile } = useDevice()
const appStore = useAppStore()

// 运行期硬件度量对象（默认空值，等待后端真实数据）
const serverMetrics = reactive({
  cpuUsage: 0,
  cpuCores: 0,
  ramUsed: 0,
  ramTotal: 0,
  jvmUsed: 0,
  jvmMax: 0,
  jvmThreads: 0,
  loadedClasses: 0,
  nonHeapUsed: 0,
  gcCount: 0,
  diskSystemPath: '/',
  diskSystemFree: 0,
  diskSystemTotal: 0,
  diskSystemUsage: 0,
  diskDataPath: '/data',
  diskDataFree: 0,
  diskDataTotal: 0,
  diskDataUsage: 0,
  osArch: '-',
  osName: '-',
  ip: '-',
  jvmVersion: '-',
  springVersion: '-',
  uptime: '-'
})

const refreshing = ref(false)
const isOffline = ref(false)
const refreshInterval = ref(5000)

// 动态图表历史系列缓存
const timelineX = ref([])
const cpuSeriesY = ref([])
const jvmSeriesY = ref([])

let autoRefreshTimer = null
let gcRefreshTimer = null
let netChartInstance = null
let chartResizeObserver = null
let isUnmounted = false

// 计算属性：物理内存占用百分比 (RAM)
const ramPercentage = computed(() => {
  const total = serverMetrics.ramTotal
  if (!total) return 0
  return Math.min(100, Math.max(0, Math.round((serverMetrics.ramUsed / total) * 100)))
})

// 计算属性：JVM 堆占比
const jvmPercentage = computed(() => {
  const max = serverMetrics.jvmMax
  if (!max) return 0
  return Math.min(100, Math.max(0, Math.round((serverMetrics.jvmUsed / max) * 100)))
})

// 计算属性：根据连接状态及服务器负荷评测系统状态
const systemStatusText = computed(() => {
  if (isOffline.value) {
    return '连接中断 (OFFLINE)'
  }
  if (serverMetrics.cpuUsage > 85 || ramPercentage.value > 90) {
    return '负荷警戒 (HIGH LOAD)'
  }
  return '运行健康 (SYSTEM HEALTHY)'
})

const systemStatusClass = computed(() => {
  if (isOffline.value || serverMetrics.cpuUsage > 85 || ramPercentage.value > 90) {
    return 'status-warning'
  }
  return 'status-healthy'
})

// ================== 🎨 环形指标条配色自适应转换 ==================
const getProgressColor = (percent) => {
  if (percent < 50) return '#52c41a'
  if (percent < 80) return '#fa8c16'
  return '#f5222d'
}

// ================== 🎯 核心：获取后端实时监控数据 ==================
const fetchRealMetrics = async () => {
  try {
    const res = await getSystemMetricsAPI()
    if (res) {
      Object.assign(serverMetrics, res)
      isOffline.value = false
      return true
    }
    isOffline.value = true
    return false
  } catch (error) {
    console.error('获取服务器监控指标失败:', error)
    isOffline.value = true
    return false
  }
}

// ================== 📈 ECharts 实时图表流控制 ==================
const formatTimeStr = (date) => {
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

const generateInitialChartData = () => {
  const times = []
  const cpus = []
  const jvms = []
  const nowTime = new Date()

  for (let i = 6; i >= 0; i--) {
    const temp = new Date(nowTime.getTime() - i * 5000)
    times.push(formatTimeStr(temp))
    cpus.push(serverMetrics.cpuUsage)
    jvms.push(jvmPercentage.value)
  }
  timelineX.value = times
  cpuSeriesY.value = cpus
  jvmSeriesY.value = jvms
}

const appendRealtimeChartData = () => {
  timelineX.value.push(formatTimeStr(new Date()))
  cpuSeriesY.value.push(serverMetrics.cpuUsage)
  jvmSeriesY.value.push(jvmPercentage.value)

  if (timelineX.value.length > 7) {
    timelineX.value.shift()
    cpuSeriesY.value.shift()
    jvmSeriesY.value.shift()
  }

  if (netChartInstance) {
    netChartInstance.setOption({
      xAxis: { data: timelineX.value },
      series: [
        { data: cpuSeriesY.value },
        { data: jvmSeriesY.value }
      ]
    })
  }
}

const applyNetChartTheme = () => {
  if (!netChartInstance) return
  const isDark = appStore.isDark
  netChartInstance.setOption({
    tooltip: {
      backgroundColor: isDark ? '#141414' : '#fff',
      borderColor: isDark ? '#303030' : '#e8e8e8',
      textStyle: { color: isDark ? '#fff' : '#666' }
    },
    legend: {
      textStyle: { color: isDark ? '#99a9bf' : '#666' }
    },
    xAxis: {
      axisLabel: { color: isDark ? '#8c8c8c' : '#666' }
    },
    yAxis: {
      axisLabel: { color: isDark ? '#8c8c8c' : '#666' },
      splitLine: { lineStyle: { color: isDark ? '#262626' : '#f0f0f0' } }
    }
  })
}

watch(() => appStore.isDark, applyNetChartTheme)

const initNetChart = () => {
  const chartDom = document.getElementById('net-chart')
  if (!chartDom) return

  if (netChartInstance) {
    netChartInstance.dispose()
  }

  netChartInstance = echarts.init(chartDom)
  const isDark = appStore.isDark

  netChartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: isDark ? '#141414' : '#fff',
      borderColor: isDark ? '#303030' : '#e8e8e8',
      textStyle: { color: isDark ? '#fff' : '#666' }
    },
    legend: {
      data: ['CPU 使用率 (%)', 'JVM 堆内存占比 (%)'],
      textStyle: { color: isDark ? '#99a9bf' : '#666' }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: timelineX.value,
      axisLabel: { color: isDark ? '#8c8c8c' : '#666' }
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      axisLabel: { color: isDark ? '#8c8c8c' : '#666' },
      splitLine: { lineStyle: { color: isDark ? '#262626' : '#f0f0f0' } }
    },
    series: [
      {
        name: 'CPU 使用率 (%)',
        type: 'line',
        smooth: true,
        data: cpuSeriesY.value,
        itemStyle: { color: '#1890ff' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(24, 144, 255, 0.3)' },
            { offset: 1, color: 'rgba(24, 144, 255, 0)' }
          ])
        }
      },
      {
        name: 'JVM 堆内存占比 (%)',
        type: 'line',
        smooth: true,
        data: jvmSeriesY.value,
        itemStyle: { color: '#fa8c16' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(250, 140, 22, 0.3)' },
            { offset: 1, color: 'rgba(250, 140, 22, 0)' }
          ])
        }
      }
    ]
  })

  if (typeof ResizeObserver !== 'undefined') {
    chartResizeObserver = new ResizeObserver(handleResize)
    chartResizeObserver.observe(chartDom)
  } else {
    window.addEventListener('resize', handleResize)
  }
}

// ================== 🔄 递归轮询与手动更新控制 ==================

const stopPolling = () => {
  if (autoRefreshTimer) {
    clearTimeout(autoRefreshTimer)
    autoRefreshTimer = null
  }
}

const scheduleNextTick = () => {
  stopPolling()
  if (isUnmounted || refreshInterval.value <= 0 || document.hidden) return
  autoRefreshTimer = setTimeout(async () => {
    const ok = await fetchRealMetrics()
    if (ok && !isUnmounted) {
      appendRealtimeChartData()
    }
    scheduleNextTick()
  }, refreshInterval.value)
}

const handleVisibilityChange = async () => {
  if (document.hidden) {
    stopPolling()
  } else if (refreshInterval.value > 0) {
    const ok = await fetchRealMetrics()
    if (ok && !isUnmounted) {
      appendRealtimeChartData()
    }
    scheduleNextTick()
  }
}

// 手动强制同步刷新
const handleManualRefresh = async () => {
  refreshing.value = true
  try {
    const success = await fetchRealMetrics()
    if (success) {
      appendRealtimeChartData()
      ElMessage.success('服务器监控指标同步成功')
    } else {
      ElMessage.error('监控接口暂不可达，请检查后端服务状态')
    }
  } finally {
    refreshing.value = false
  }
}

// 🎯 触发后端 JVM GC 垃圾回收
const triggerGC = async () => {
  if (refreshing.value || isOffline.value) return
  refreshing.value = true

  ElMessage.warning('正在向后端发送 JVM 垃圾回收指令...')

  try {
    await triggerBackendGCAPI()
    gcRefreshTimer = setTimeout(async () => {
      if (isUnmounted) return
      const ok = await fetchRealMetrics()
      if (ok) {
        appendRealtimeChartData()
        ElMessage.success('后端 JVM 垃圾回收已完成，指标已更新')
      }
      refreshing.value = false
    }, 1000)
  } catch (error) {
    console.error('触发后端 JVM GC 失败:', error)
    ElMessage.error('触发 JVM 垃圾回收失败，请检查后端服务状态')
    refreshing.value = false
  }
}

// 调节刷新频率
const handleIntervalChange = (val) => {
  if (val > 0) {
    scheduleNextTick()
    ElMessage.success(`自动刷新频率已调整为每 ${val / 1000} 秒`)
  } else {
    stopPolling()
    ElMessage.info('已暂停自动刷新，切换为手动刷新模式')
  }
}

const handleResize = () => {
  if (netChartInstance) {
    netChartInstance.resize()
  }
}

onMounted(async () => {
  isUnmounted = false
  await fetchRealMetrics()
  generateInitialChartData()
  initNetChart()

  document.addEventListener('visibilitychange', handleVisibilityChange)
  scheduleNextTick()
})

onUnmounted(() => {
  isUnmounted = true
  stopPolling()
  if (gcRefreshTimer) clearTimeout(gcRefreshTimer)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('resize', handleResize)
  if (chartResizeObserver) {
    chartResizeObserver.disconnect()
    chartResizeObserver = null
  }
  if (netChartInstance) {
    netChartInstance.dispose()
  }
})
</script>

<style scoped>
/* ================== 🌈 容器与布局面板 ================== */
.monitor-container {
  padding: 5px;
}

.monitor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  background-color: var(--el-bg-color-overlay);
  padding: 14px 24px;
  border-radius: 12px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
}

.page-title {
  margin: 0 0 6px 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.health-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  padding: 2.5px 10px;
  border-radius: 20px;
  border: 1px solid transparent;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.status-healthy {
  background-color: var(--el-color-success-light-9);
  color: var(--el-color-success);
  border-color: var(--el-color-success-light-7);
}

.status-healthy .status-dot {
  background-color: var(--el-color-success);
}

.status-warning {
  background-color: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  border-color: var(--el-color-danger-light-7);
}

.status-warning .status-dot {
  background-color: var(--el-color-danger);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.refresh-control {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: var(--el-text-color-regular);
}

.action-btn {
  border-radius: 6px;
  font-weight: 500;
}

/* ================== ⚙️ 硬件环形卡片 ================== */
.metrics-row {
  margin-bottom: 20px;
}

.metric-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
}

.card-inner {
  display: flex;
  align-items: center;
  padding: 12px 10px;
}

.metric-gauge-wrapper {
  position: relative;
  width: 140px;
  height: 140px;
  flex-shrink: 0;
  margin-right: 20px;
}

/* 优化：将原先绝对定位的 .center-icon 样式移除，改为标准的 Flex 容器布局，让图标和数字垂直排列 */
.gauge-custom-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-top: -10px; /* 控制台圆环非满圆有底部缺口，进行微调使其视觉上垂直居中 */
}

.gauge-icon {
  font-size: 28px;
  margin-bottom: 6px; /* 增加底部间距，使下方的百分比数值明显往下移，不再重叠拥挤 */
}

.gauge-percentage {
  font-size: 16px;
  font-weight: bold;
  color: var(--el-text-color-primary);
}

.cpu-color { color: var(--el-color-primary); }
.ram-color { color: var(--el-color-success); }
.jvm-color { color: var(--el-color-warning); }

.metric-details {
  flex: 1;
}

.metric-details h4 {
  margin: 0 0 14px 0;
  font-size: 15px;
  color: var(--el-text-color-primary);
  font-weight: 700;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  margin-bottom: 8px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.item-label {
  color: var(--el-text-color-secondary);
}

.item-value {
  color: var(--el-text-color-primary);
  font-weight: 600;
}

.monospace {
  font-family: monospace;
}

/* ================== 📈 图表与 JVM 审计 ================== */
.chart-row {
  margin-bottom: 20px;
  align-items: stretch;
}

.chart-box {
  height: 280px;
  width: 100%;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-tag {
  width: 4px;
  height: 15px;
  background-color: var(--el-color-primary);
  border-radius: 2px;
}

.header-tag.warning { background-color: var(--el-color-warning); }
.header-tag.primary { background-color: var(--el-color-primary); }
.header-tag.success { background-color: var(--el-color-success); }

.header-text {
  font-weight: 600;
  font-size: 14px;
  color: var(--el-text-color-primary);
}

/* JVM 特性审计列表 */
.jvm-specs-card :deep(.el-card__body) {
  height: calc(100% - 55px);
  box-sizing: border-box;
}

.jvm-audit-items {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  height: 100%;
  padding: 10px 6px;
  box-sizing: border-box;
  min-height: 250px;
}

.audit-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  padding-bottom: 12px;
}

.audit-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.audit-label {
  color: var(--el-text-color-regular);
  font-weight: 500;
}

.audit-value {
  color: var(--el-text-color-primary);
  font-weight: 600;
}

/* ================== 📃 磁盘挂载与系统配置 ================== */
.bottom-row {
  align-items: stretch;
}

.disk-card, .env-card {
  height: 100%;
  border-radius: 8px;
  border: 1px solid var(--el-border-color-light);
}

.disk-progress-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 10px 4px;
}

.disk-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.disk-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
}

.disk-path {
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.disk-desc {
  color: var(--el-text-color-placeholder);
}

/* 在线时长 */
.uptime-box {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--el-color-success-dark-2);
  font-weight: 600;
}

.uptime-icon {
  font-size: 15px;
}

@media (max-width: 768px) {
  .monitor-container {
    padding: 0;
  }
  .monitor-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
    margin-bottom: 16px;
  }
  .header-right {
    width: 100%;
    flex-wrap: wrap;
    gap: 8px;
  }
  .metric-card {
    margin-bottom: 12px;
  }
  .card-inner {
    flex-direction: column;
    gap: 12px;
    padding: 8px 4px;
  }
  .metric-gauge-wrapper {
    margin-right: 0;
  }
  .metric-details {
    width: 100%;
  }
  .chart-row > .el-col:first-child,
  .bottom-row > .el-col:first-child {
    margin-bottom: 16px;
  }
  .chart-box {
    height: 240px;
  }
  .disk-meta {
    flex-direction: column;
    gap: 4px;
  }
}
</style>