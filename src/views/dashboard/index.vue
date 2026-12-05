<template>
  <div class="dashboard-container">
    <!-- 1. 欢迎问候语区 -->
    <div class="welcome-section">
      <div class="welcome-text">
        <h2>{{ greeting }}，{{ userStore.userInfo.nickname }}</h2>
        <p>今日阳光正好，快来发布一篇新的博文吧！</p>
      </div>
      <!-- 时钟与日期纵向排列，显示更高大上的实时动态时钟 -->
<!--      <div class="weather-box">-->
<!--        <span class="date-text">{{ currentDate }} </span>-->
<!--        <span class="time-text">{{ currentTimeStr }}</span>-->
<!--      </div>-->
      <div class="welcome-right">
        <div class="digital-clock-box">
          <div class="clock-date">{{ currentDate }}</div>
          <div class="clock-time">
            <span>{{ currentTimeStr }}</span>
          </div>
        </div>
        <el-button
            :icon="Refresh"
            :loading="refreshing"
            size="small"
            plain
            @click="handleRefreshDashboard"
        >
          刷新数据
        </el-button>
      </div>

    </div>

    <!-- 2. 核心指标卡片 -->
    <el-row :gutter="20" class="metrics-row">
      <el-col :xs="24" :sm="12" :lg="6" v-for="card in metricCards" :key="card.title">
        <el-card shadow="hover" class="metric-card">
          <div class="card-content">
            <div class="card-left">
              <div class="icon-box" :style="{ backgroundColor: card.bgColor, color: card.color }">
                <el-icon><component :is="card.icon" /></el-icon>
              </div>
            </div>
            <div class="card-right">
              <div class="card-title">{{ card.title }}</div>
              <div class="card-value">{{ card.value }}</div>
<!--              <div class="card-trend">-->
<!--                <span class="trend-up" v-if="card.growth">{{ card.growth }}</span>-->
<!--                <span class="trend-label">较昨日</span>-->
<!--              </div>-->
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 3. 图表分析区 (趋势与分类) -->
    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :lg="16">
        <el-card shadow="never" header="内容发布与访问趋势 (近七天)">
          <div id="trend-chart" class="chart-box"></div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" header="分类内容占比">
          <div id="category-chart" class="chart-box"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 🎯 4. 新增：全国访问者分布地图区域 -->
    <el-row :gutter="20" class="map-row" style="margin-bottom: 20px;">
      <el-col :span="24">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <span class="header-tag"></span>
              <span class="header-text">访问者地域分布 (全国)</span>
            </div>
          </template>

          <el-row :gutter="20">
            <!-- 左侧：中国地图渲染区域 -->
            <el-col :xs="24" :lg="16" class="map-col">
              <div v-loading="mapLoading" element-loading-text="正在加载全国访问数据..." class="map-container">
                <div id="china-map-chart" class="map-chart-box"></div>
              </div>
            </el-col>

            <!-- 右侧：热门省份/直辖市排行进度条 -->
            <el-col :xs="24" :lg="8" class="rank-col">
              <div class="rank-list-wrapper">
                <h4 class="rank-title">活跃地域排行榜 Top 5</h4>
                <div class="rank-items">
                  <div v-for="(item, index) in topProvinces" :key="item.name" class="rank-item">
                    <div class="rank-item-meta">
                      <span class="rank-num" :class="'num-' + (index + 1)">{{ index + 1 }}</span>
                      <span class="rank-name">{{ item.name }}</span>
                      <span class="rank-count">{{ item.value.toLocaleString() }} 次访问</span>
                    </div>
                    <el-progress
                        :percentage="calculatePercent(item.value)"
                        :show-text="false"
                        :stroke-width="8"
                        :color="getRankColor(index)"
                        class="rank-progress"
                    />
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
    </el-row>

    <!-- 5. 底部动态与快捷入口 -->
    <el-row :gutter="20" class="bottom-row">
      <el-col :xs="24" :lg="16">
        <el-card shadow="never">
          <template #header>
            <div class="card-header-between">
              <span class="header-text">最近发布的文章</span>
              <el-button type="primary" link size="small" @click="$router.push('/article/list')">
                查看全部 →
              </el-button>
            </div>
          </template>
          <el-table :data="recentArticles" style="width: 100%" stripe>
            <el-table-column prop="title" label="文章标题" min-width="200" show-overflow-tooltip />
            <el-table-column prop="category" label="分类" width="120" align="center">
              <template #default="{ row }">
                <el-tag size="small">{{ row.category }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="views" label="阅读量" width="100" align="right" />
            <el-table-column prop="time" label="发布时间" width="150" align="center" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" header="快捷操作">
          <div class="quick-nav">
            <div class="nav-item" @click="$router.push('/article/create')">
              <el-icon class="nav-icon purple"><EditPen /></el-icon>
              <span>发布文章</span>
            </div>
            <div class="nav-item" @click="$router.push('/system/site')">
              <el-icon class="nav-icon orange"><Setting /></el-icon>
              <span>站点设置</span>
            </div>
            <div class="nav-item" @click="$router.push('/auth/user')">
              <el-icon class="nav-icon blue"><User /></el-icon>
              <span>用户管理</span>
            </div>
            <div class="nav-item" @click="$router.push('/interaction/comment')">
              <el-icon class="nav-icon green"><ChatDotRound /></el-icon>
              <span>评论审核</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'
import { getDashboardStatsAPI } from '@/api/dashboard'
import { ElMessage } from 'element-plus'
import { Document, View, ChatLineSquare, UserFilled, EditPen, Setting, ChatDotRound, User, Refresh } from '@element-plus/icons-vue'

// 按需引入 ECharts（大幅减小打包体积）
import echarts from '@/utils/echarts'

const userStore = useUserStore()
const appStore = useAppStore()
const mapLoading = ref(false)
const refreshing = ref(false)

// 存储图表实例与容器观察器，便于销毁，防止内存泄漏
let trendChartInstance = null
let categoryChartInstance = null
let mapChartInstance = null
let chartResizeObserver = null
let isMapFallbackBar = false

// 🎯 实时时钟核心状态定义
const now = ref(new Date())
let clockTimer = null

// 响应式数据
const metricCards = ref([
  { title: '文章总数', value: '0',  icon: Document, bgColor: 'rgba(180, 83, 9, 0.12)', color: '#b45309' },
  { title: '全站访问', value: '0',  icon: View, bgColor: 'rgba(217, 119, 6, 0.12)', color: '#d97706' },
  { title: '累计评论', value: '0',  icon: ChatLineSquare, bgColor: 'rgba(63, 130, 82, 0.12)', color: '#3f8252' },
  { title: '活跃用户', value: '0', icon: UserFilled, bgColor: 'rgba(159, 62, 82, 0.12)', color: '#9f3e52' }
])

const recentArticles = ref([])

const visitorData = ref([])

// 🎯 计算属性：获取活跃前五名省份
const topProvinces = computed(() => {
  return [...visitorData.value]
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
})

// 计算属性：问候语
const greeting = computed(() => {
  const hour = now.value.getHours()
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

// 计算属性：日期显示
const currentDate = computed(() => {
  return now.value.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })
})

// 计算属性：高科技风动态秒钟显示 (24小时制)
const currentTimeStr = computed(() => {
  const hours = String(now.value.getHours()).padStart(2, '0')
  const minutes = String(now.value.getMinutes()).padStart(2, '0')
  const seconds = String(now.value.getSeconds()).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
})

// 🎯 进度条百分比算法：以第一名的访问量作为 100% 满额基准比例自适应折算
const calculatePercent = (value) => {
  if (topProvinces.value.length === 0 || !topProvinces.value[0].value) return 0
  const maxVal = topProvinces.value[0].value
  return Math.round((value / maxVal) * 100)
}

// 🎯 排行榜进度条主题配色自适应
const getRankColor = (index) => {
  const colors = ['#b45309', '#d97706', '#3f8252', '#7c6a56', '#9f3e52']
  return colors[index] || '#a8a29e'
}

// 响应容器尺寸变化（含侧边栏折叠/展开）
const handleResize = () => {
  if (trendChartInstance) trendChartInstance.resize()
  if (categoryChartInstance) categoryChartInstance.resize()
  if (mapChartInstance) mapChartInstance.resize()
}

// 动态同步暗黑/亮色主题到所有 ECharts 实例
const applyChartsTheme = () => {
  const isDark = appStore.isDark
  const textColor = isDark ? '#d6d0c6' : '#78716c'
  const splitLineColor = isDark ? '#2d2a25' : '#f0ebe2'

  if (trendChartInstance) {
    trendChartInstance.setOption({
      legend: { textStyle: { color: textColor } },
      xAxis: { axisLabel: { color: textColor } },
      yAxis: {
        axisLabel: { color: textColor },
        splitLine: { lineStyle: { color: splitLineColor } }
      }
    })
  }

  if (categoryChartInstance) {
    categoryChartInstance.setOption({
      series: [{
        itemStyle: { borderColor: isDark ? '#1d1b18' : '#fff' }
      }]
    })
  }

  if (mapChartInstance && !isMapFallbackBar) {
    mapChartInstance.setOption({
      visualMap: {
        inRange: {
          color: isDark
              ? ['#2d2216', '#6b3a10', '#b45309', '#f59e0b']
              : ['#fdf4e7', '#f5d5a7', '#d97706', '#92400e']
        },
        textStyle: { color: isDark ? '#d6d0c6' : '#78716c' }
      },
      series: [{
        label: { color: isDark ? '#a8a29e' : '#57534e' },
        itemStyle: {
          borderColor: isDark ? 'rgba(217, 119, 6, 0.25)' : '#fff',
          areaColor: isDark ? '#24211d' : '#f3efe8'
        }
      }]
    })
  }
}

watch(() => appStore.isDark, applyChartsTheme)

// 图表初始化
const initCharts = () => {
  const isDark = appStore.isDark
  const textColor = isDark ? '#d6d0c6' : '#78716c'
  const splitLineColor = isDark ? '#2d2a25' : '#f0ebe2'

  // 1. 趋势折线图安全初始化
  const trendDom = document.getElementById('trend-chart')
  if (trendDom) {
    if (trendChartInstance) {
      trendChartInstance.dispose()
    }
    trendChartInstance = echarts.init(trendDom)
    trendChartInstance.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['文章发布', '页面浏览'], textStyle: { color: textColor } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', boundaryGap: false, data: [], axisLabel: { color: textColor } },
      yAxis: { type: 'value', axisLabel: { color: textColor }, splitLine: { lineStyle: { color: splitLineColor } } },
      series: [
        { name: '文章发布', type: 'line', smooth: true, data: [], itemStyle: { color: '#b45309' } },
        { name: '页面浏览', type: 'line', smooth: true, data: [], itemStyle: { color: '#3f8252' } }
      ]
    })
  }

  // 2. 分类占比饼图安全初始化
  const categoryDom = document.getElementById('category-chart')
  if (categoryDom) {
    if (categoryChartInstance) {
      categoryChartInstance.dispose()
    }
    categoryChartInstance = echarts.init(categoryDom)
    categoryChartInstance.setOption({
      tooltip: { trigger: 'item' },
      series: [
        {
          name: '内容分类',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: isDark ? '#1d1b18' : '#fff', borderWidth: 2 },
          label: { show: false, position: 'center' },
          data: []
        }
      ]
    })
  }

  if (typeof ResizeObserver !== 'undefined') {
    chartResizeObserver = new ResizeObserver(handleResize)
    if (trendDom) chartResizeObserver.observe(trendDom)
    if (categoryDom) chartResizeObserver.observe(categoryDom)
  } else {
    window.addEventListener('resize', handleResize)
  }
}

// 🎯 3. 中国地图按需载入并渲染
const initChinaMap = async () => {
  const mapDom = document.getElementById('china-map-chart')
  if (!mapDom) return

  mapLoading.value = true
  try {
    const response = await fetch('/static/china.json')
    if (!response.ok) {
      throw new Error(`地图资源加载失败: ${response.status}`)
    }
    const chinaGeoJSON = await response.json()
    echarts.registerMap('china', chinaGeoJSON)

    if (mapChartInstance) {
      mapChartInstance.dispose()
    }
    isMapFallbackBar = false
    mapChartInstance = echarts.init(mapDom)
    if (chartResizeObserver) {
      chartResizeObserver.observe(mapDom)
    }

    const isDarkTheme = appStore.isDark
    const maxVisitor = visitorData.value.reduce((max, item) => Math.max(max, Number(item.value) || 0), 100)

    mapChartInstance.setOption({
      tooltip: {
        trigger: 'item',
        formatter: function (params) {
          let value = params.value
          if (value === undefined || value === null || isNaN(value)) {
            value = 0
          }
          return `${params.name}<br/>访问热度：${value} 次`
        }
      },
      visualMap: {
        min: 0,
        max: maxVisitor,
        left: 'left',
        top: 'bottom',
        text: ['高', '低'],
        calculable: true,
        inRange: {
          color: isDarkTheme
              ? ['#2d2216', '#6b3a10', '#b45309', '#f59e0b']
              : ['#fdf4e7', '#f5d5a7', '#d97706', '#92400e']
        },
        textStyle: {
          color: isDarkTheme ? '#d6d0c6' : '#78716c'
        }
      },
      series: [
        {
          name: '全国访客分布',
          type: 'map',
          map: 'china',
          roam: true,
          nameMap: {
            '北京市': '北京',
            '天津市': '天津',
            '上海市': '上海',
            '重庆市': '重庆',
            '河北省': '河北',
            '山西省': '山西',
            '辽宁省': '辽宁',
            '吉林省': '吉林',
            '黑龙江省': '黑龙江',
            '江苏省': '江苏',
            '浙江省': '浙江',
            '安徽省': '安徽',
            '福建省': '福建',
            '江西省': '江西',
            '山东省': '山东',
            '河南省': '河南',
            '湖北省': '湖北',
            '湖南省': '湖南',
            '广东省': '广东',
            '海南省': '海南',
            '四川省': '四川',
            '贵州省': '贵州',
            '云南省': '云南',
            '陕西省': '陕西',
            '甘肃省': '甘肃',
            '青海省': '青海',
            '台湾省': '台湾',
            '内蒙古自治区': '内蒙古',
            '广西壮族自治区': '广西',
            '西藏自治区': '西藏',
            '宁夏回族自治区': '宁夏',
            '新疆维吾尔自治区': '新疆',
            '香港特别行政区': '香港',
            '澳门特别行政区': '澳门'
          },
          label: {
            show: true,
            fontSize: 10,
            color: isDarkTheme ? '#a8a29e' : '#57534e'
          },
          zoom: 1.2,
          top: '10%',
          bottom: '5%',
          itemStyle: {
            borderColor: isDarkTheme ? 'rgba(217, 119, 6, 0.25)' : '#fff',
            areaColor: isDarkTheme ? '#24211d' : '#f3efe8'
          },
          emphasis: {
            label: {
              show: true,
              color: '#fff',
              fontWeight: 'bold'
            },
            itemStyle: {
              areaColor: '#fa8c16'
            }
          },
          data: visitorData.value
        }
      ]
    })
  } catch (error) {
    console.error('加载中国地图 GeoJSON 数据失败，执行降级视图:', error)
    if (mapChartInstance) {
      mapChartInstance.dispose()
    }
    isMapFallbackBar = true
    mapChartInstance = echarts.init(mapDom)
    if (chartResizeObserver) {
      chartResizeObserver.observe(mapDom)
    }
    mapChartInstance.setOption({
      title: { text: '全国访客热度汇总 (降级视图)', left: 'center', textStyle: { fontSize: 14 } },
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: visitorData.value.map(d => d.name) },
      series: [{ name: '访问次数', type: 'bar', data: visitorData.value.map(d => d.value), itemStyle: { color: '#b45309', borderRadius: [0, 4, 4, 0] } }]
    })
  } finally {
    mapLoading.value = false
  }
}

// 加载数据
const loadDashboardData = async () => {
  try {
    const res = await getDashboardStatsAPI()
    if (res) {
      const data = res
      // 1. 替换指标卡片
      if (data.metrics) {
        metricCards.value[0].value = data.metrics.articleCount
        metricCards.value[1].value = data.metrics.viewCount
        metricCards.value[2].value = data.metrics.commentCount
        metricCards.value[3].value = data.metrics.userCount
      }

      // 2. 替换全国访客数据 (用于地图和排行榜)
      if (data.visitorData) {
        visitorData.value = data.visitorData
        if (mapChartInstance) {
          if (isMapFallbackBar) {
            mapChartInstance.setOption({
              yAxis: { data: visitorData.value.map(d => d.name) },
              series: [{ data: visitorData.value.map(d => d.value) }]
            })
          } else {
            const maxVisitor = visitorData.value.reduce((max, item) => Math.max(max, Number(item.value) || 0), 100)
            mapChartInstance.setOption({
              visualMap: { max: maxVisitor },
              series: [{
                name: '全国访客分布',
                data: visitorData.value
              }]
            })
          }
        }
      }
      // 3. 替换最近文章列表
      if (data.recentArticles) {
        recentArticles.value = data.recentArticles
      }
      // 4. 更新分类饼图
      if (data.categoryData && categoryChartInstance) {
        categoryChartInstance.setOption({
          series: [{ data: data.categoryData }]
        })
      }
      // 5. 更新趋势折线图
      if (data.trendData && trendChartInstance) {
        trendChartInstance.setOption({
          xAxis: { type: 'category', boundaryGap: false, data: data.trendData.dates },
          series: [
            { name: '文章发布', type: 'line', smooth: true, data: data.trendData.publishCounts, itemStyle: { color: '#b45309' } },
            { name: '页面浏览', type: 'line', smooth: true, data: data.trendData.viewCounts, itemStyle: { color: '#3f8252' } }
          ]
        })
      }
    }
  } catch (e) {
    console.error('获取首页数据失败:', e)
  }
}

const handleRefreshDashboard = async () => {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await loadDashboardData()
    ElMessage.success('看板数据已刷新')
  } finally {
    refreshing.value = false
  }
}

onMounted(async () => {
  initCharts()
  // 启动实时时钟
  clockTimer = setInterval(() => {
    now.value = new Date()
  }, 1000)

  // 并行加载地图资源与业务统计数据，缩短首屏等待时间
  await Promise.all([
    initChinaMap(),
    loadDashboardData()
  ])
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (chartResizeObserver) {
    chartResizeObserver.disconnect()
    chartResizeObserver = null
  }
  if (trendChartInstance) trendChartInstance.dispose()
  if (categoryChartInstance) categoryChartInstance.dispose()
  if (mapChartInstance) mapChartInstance.dispose()

  if (clockTimer) {
    clearInterval(clockTimer)
  }
})
</script>

<style scoped>
.dashboard-container { padding: 5px; }

/* 欢迎区 */
.welcome-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  background: linear-gradient(to right, var(--el-color-primary-light-9), transparent);
  padding: 20px;
  border-radius: 12px;
}
.welcome-text h2 { margin: 0 0 8px 0; color: var(--el-text-color-primary); }
.welcome-text p { margin: 0; color: var(--el-text-color-secondary); font-size: 14px; }
.date-text { font-weight: bold; color: var(--el-color-primary); }

/* 指标卡片 */
.metric-card { border: none; border-radius: 12px; margin-bottom: 20px; }
.card-content { display: flex; align-items: center; padding: 10px 0; }
.icon-box {
  width: 56px; height: 56px; border-radius: 12px;
  display: flex; justify-content: center; align-items: center;
  font-size: 28px; margin-right: 16px;
}
.card-title { font-size: 14px; color: var(--el-text-color-secondary); margin-bottom: 8px; }
.card-value { font-size: 24px; font-weight: bold; color: var(--el-text-color-primary); }
.card-trend { margin-top: 8px; font-size: 12px; }
.trend-up { color: #52c41a; font-weight: bold; margin-right: 4px; }
.trend-label { color: var(--el-text-color-placeholder); }

/* 图表区 */
.chart-row { margin-bottom: 20px; }
.chart-box { height: 350px; width: 100%; }

/* 🎯 4. 新增：全国地图特定样式 */
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.header-tag {
  width: 4px;
  height: 16px;
  background-color: var(--el-color-primary);
  border-radius: 2px;
}
.header-text {
  font-weight: 600;
  font-size: 15px;
  color: var(--el-text-color-primary);
}
.map-container {
  background-color: var(--el-fill-color-light);
  border-radius: 8px;
  padding: 10px;
  border: 1px solid var(--el-border-color-lighter);
}
.map-chart-box {
  height: 400px;
  width: 100%;
}

/* 排行榜样式 */
.rank-list-wrapper {
  padding: 10px 5px;
}
.rank-title {
  margin: 0 0 20px 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.rank-items {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.rank-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rank-item-meta {
  display: flex;
  align-items: center;
  font-size: 13px;
}
.rank-num {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  font-size: 11px;
  font-weight: bold;
  color: #fff;
  margin-right: 12px;
  background-color: #bfbfbf;
}
.rank-num.num-1 { background-color: #ff4d4f; }
.rank-num.num-2 { background-color: #ff7a45; }
.rank-num.num-3 { background-color: #ffc53d; }

.rank-name {
  color: var(--el-text-color-regular);
  font-weight: 500;
}
.rank-count {
  margin-left: auto;
  color: var(--el-text-color-placeholder);
  font-family: monospace;
}

/* 快捷操作 */
.quick-nav {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}
.nav-item {
  display: flex; flex-direction: column; align-items: center;
  padding: 20px; border-radius: 8px; cursor: pointer;
  transition: all 0.3s; background-color: var(--el-fill-color-light);
}
.nav-item:hover { transform: translateY(-3px); background-color: var(--el-color-primary-light-9); }
.nav-icon { font-size: 24px; margin-bottom: 10px; }
.nav-icon.purple { color: #722ed1; }
.nav-icon.orange { color: #fa8c16; }
.nav-icon.blue { color: #1890ff; }
.nav-icon.green { color: #52c41a; }
.nav-item span { font-size: 13px; font-weight: 500; }
.welcome-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.card-header-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.digital-clock-box {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
}

.clock-date {
  font-size: 14px;
  color: var(--el-text-color-secondary);
  font-weight: 500;
  letter-spacing: 1px;
  margin-bottom: 4px;
}

.clock-time {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 2px;
  font-variant-numeric: tabular-nums;
  background: linear-gradient(135deg, #92400e, #b45309, #d97706);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 2px 6px rgba(180, 83, 9, 0.16));
}

@media (max-width: 768px) {
  .dashboard-container {
    padding: 0;
  }
  .welcome-section {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 14px;
    margin-bottom: 16px;
  }
  .welcome-text h2 {
    font-size: 18px;
  }
  .welcome-right {
    width: 100%;
    justify-content: space-between;
  }
  .digital-clock-box {
    align-items: flex-start;
  }
  .clock-time {
    font-size: 24px;
  }
  .metric-card {
    margin-bottom: 12px;
  }
  .chart-row > .el-col:first-child,
  .bottom-row > .el-col:first-child {
    margin-bottom: 16px;
  }
  .chart-box {
    height: 260px;
  }
  .map-chart-box {
    height: 280px;
  }
  .rank-col {
    margin-top: 12px;
  }
}
</style>