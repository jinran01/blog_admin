<template>
  <div class="log-manager-container">
    <!-- 头部检索区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form">
        <el-form-item label="操作人" prop="operator">
          <el-input
              v-model="queryParams.operator"
              placeholder="请输入操作人账号"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="操作描述" prop="operation">
          <el-input
              v-model="queryParams.operation"
              placeholder="请输入操作描述"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="操作状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 150px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>

        <el-form-item label="操作时间">
          <el-date-picker
              v-model="dateRange"
              type="datetimerange"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              value-format="YYYY-MM-DD HH:mm:ss"
              style="width: 360px"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleQuery">查询</el-button>
          <el-button :icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与数据表格区域 -->
    <el-card class="table-card" shadow="never" style="margin-top: 15px">
      <!-- 顶部操作按钮 -->
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="danger"
              plain
              :icon="Delete"
              :disabled="multipleSelection.length === 0"
              @click="handleBatchDelete"
          >
            批量删除{{ multipleSelection.length > 0 ? ` (${multipleSelection.length})` : '' }}
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-button
              type="danger"
              plain
              size="small"
              :icon="WarnTriangleFilled"
              @click="handleClearAll"
          >
            清空全部日志
          </el-button>
          <el-button :icon="Refresh" circle @click="fetchLogList" />
        </div>
      </div>

      <!-- 数据表格 -->
      <el-table
          v-loading="loading"
          :data="logList"
          style="width: 100%"
          @selection-change="handleSelectionChange"
          border
          stripe
      >
        <el-table-column type="selection" width="55" align="center" />
<!--        <el-table-column label="日志ID" prop="id" width="80" align="center" />-->
        <el-table-column label="操作人" prop="operator" width="120" align="center" />
        <el-table-column label="操作描述" prop="operation" width="180" :show-overflow-tooltip="true" />
        <el-table-column label="请求方法" prop="httpMethod" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getHttpMethodTagType(row.httpMethod)">{{ row.httpMethod }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="请求URL" prop="url" :show-overflow-tooltip="true" />
        <el-table-column label="客户端IP" prop="ip" width="140" align="center" />
        <el-table-column label="执行耗时" prop="costTime" width="120" align="center">
          <template #default="{ row }">
            <span :class="row.costTime > 1000 ? 'text-danger' : 'text-success'">
              {{ row.costTime }} ms
            </span>
          </template>
        </el-table-column>
        <el-table-column label="状态" prop="status" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作时间" prop="createTime" width="180" align="center" />
        <el-table-column label="操作" width="120" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="primary" link :icon="Document" @click="handleViewDetail(row)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页组件 -->
      <div class="pagination-container">
        <el-pagination
            v-model:current-page="queryParams.current"
            v-model:page-size="queryParams.size"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 日志详情弹窗（Drawer抽屉式设计更易读代码） -->
    <el-drawer
        v-model="detailVisible"
        title="操作日志详细审计"
        size="600px"
        direction="rtl"
    >
      <el-descriptions :column="1" border class="log-detail-desc">
        <el-descriptions-item label="操作人员">{{ activeLog.operator }}</el-descriptions-item>
        <el-descriptions-item label="操作内容">{{ activeLog.operation }}</el-descriptions-item>
        <el-descriptions-item label="请求路径">
          <el-tag size="small" :type="getHttpMethodTagType(activeLog.httpMethod)">{{ activeLog.httpMethod }}</el-tag>
          <span style="margin-left: 10px">{{ activeLog.url }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="客户端IP">{{ activeLog.ip }}</el-descriptions-item>
        <el-descriptions-item label="调用方法">{{ activeLog.method }}</el-descriptions-item>
        <el-descriptions-item label="执行耗时">{{ activeLog.costTime }} 毫秒</el-descriptions-item>
        <el-descriptions-item label="记录时间">{{ activeLog.createTime }}</el-descriptions-item>
        <el-descriptions-item label="操作状态">
          <el-tag :type="activeLog.status === 1 ? 'success' : 'danger'">
            {{ activeLog.status === 1 ? '成功' : '失败' }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>

      <!-- 核心大文本信息格式化（参数、结果、错误堆栈） -->
      <div class="payload-box-group">
        <div class="payload-item">
          <div class="payload-header">
            <h4 class="payload-title">请求参数 (Request Parameters)</h4>
            <el-button type="primary" link size="small" :icon="CopyDocument" @click="handleCopyText(formatJson(activeLog.params), '请求参数')">
              复制
            </el-button>
          </div>
          <pre class="code-block">{{ formatJson(activeLog.params) }}</pre>
        </div>

        <div class="payload-item" v-if="activeLog.status === 1">
          <div class="payload-header">
            <h4 class="payload-title">返回结果 (Response Body)</h4>
            <el-button type="primary" link size="small" :icon="CopyDocument" @click="handleCopyText(formatJson(activeLog.result), '返回结果')">
              复制
            </el-button>
          </div>
          <pre class="code-block">{{ formatJson(activeLog.result) }}</pre>
        </div>

        <div class="payload-item error-trace" v-if="activeLog.status === 0">
          <div class="payload-header">
            <h4 class="payload-title text-danger">异常堆栈信息 (Exception Stack Trace)</h4>
            <el-button type="danger" link size="small" :icon="CopyDocument" @click="handleCopyText(activeLog.exceptionInfo, '异常堆栈')">
              复制
            </el-button>
          </div>
          <pre class="code-block error-block">{{ activeLog.exceptionInfo }}</pre>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Delete, Document, WarnTriangleFilled, CopyDocument } from '@element-plus/icons-vue'

// 💡 导入对应的日志 API
// 需要您确保已在 src/api/system.js 或对应接口文件中定义了相关接口
import { getSysLogListAPI,deleteLogByIdsAPI,cleanLogAPI} from '@/api/system'
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const queryFormRef = ref(null)
const loading = ref(false)
const logList = ref([])
const total = ref(0)
const multipleSelection = ref([])
const dateRange = ref([])

// 详情抽屉控制
const detailVisible = ref(false)
const activeLog = ref({})

// 查询过滤条件（继承自 BasePageParam）
const queryParams = reactive({
  current: 1,
  size: 10,
  operator: '',
  operation: '',
  status: null,
  startTime: '',
  endTime: ''
})

// 监听日期范围选择，拆分为后端的 startTime & endTime
watch(dateRange, (val) => {
  if (val && val.length === 2) {
    queryParams.startTime = val[0]
    queryParams.endTime = val[1]
  } else {
    queryParams.startTime = ''
    queryParams.endTime = ''
  }
})

// 获取操作日志列表数据
const fetchLogList = async () => {
  loading.value = true
  try {
    // 🎯 核心：因为拦截器已经直接剥离返回了 IPage，所以 res 直接就是 IPage 分页结构
    const res = await getSysLogListAPI(queryParams)
    logList.value = res.records || []
    total.value = res.total || 0
  } catch (error) {
    console.error('获取系统日志列表失败', error)
  } finally {
    loading.value = false
  }
}

// 查询操作
const handleQuery = () => {
  queryParams.current = 1
  fetchLogList()
}

// 重置查询条件
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  dateRange.value = []
  queryParams.startTime = ''
  queryParams.endTime = ''
  queryParams.current = 1
  fetchLogList()
}

// 分页每页条数变化
const handleSizeChange = (val) => {
  queryParams.size = val
  fetchLogList()
}

// 页码变化
const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchLogList()
}

// 记录表格多选勾选项
const handleSelectionChange = (val) => {
  multipleSelection.value = val
}

// 批量删除日志
const handleBatchDelete = () => {
  const ids = multipleSelection.value.map(item => item.id)
  if (ids.length === 0) return

  ElMessageBox.confirm(
      `确定要批量删除这 ${ids.length} 条操作日志吗？此操作无法撤销。`,
      '系统审计警告',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await deleteLogByIdsAPI(ids)
      ElMessage.success('批量删除成功')
      // 重新刷新列表，如果当前页空了则回到上一页
      if (logList.value.length === ids.length && queryParams.current > 1) {
        queryParams.current--
      }
      fetchLogList()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

// 一键清空所有日志
const handleClearAll = () => {
  ElMessageBox.confirm(
      '警告：一键清空日志将删除数据库中存储的全部系统审计记录！此操作极其危险，您确定要继续吗？',
      '高危安全警告',
      {
        confirmButtonText: '确定清空所有',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    try {
      await cleanLogAPI()
      ElMessage.success('系统操作日志已全部清空')
      queryParams.current = 1
      await fetchLogList()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

// 查看日志详细属性
const handleViewDetail = (row) => {
  activeLog.value = { ...row }
  detailVisible.value = true
}

// 工具函数：不同请求类型的高亮标签显示
const getHttpMethodTagType = (method) => {
  if (!method) return 'info'
  switch (method.toUpperCase()) {
    case 'GET': return 'info'
    case 'POST': return 'success'
    case 'PUT': return 'warning'
    case 'DELETE': return 'danger'
    default: return ''
  }
}

// 工具函数：JSON 字符串美化渲染
const formatJson = (str) => {
  if (!str) return '无'
  try {
    // 尝试解析后格式化为带缩进的 JSON 文本
    const obj = JSON.parse(str)
    return JSON.stringify(obj, null, 2)
  } catch (e) {
    // 如果不是合法 JSON 则直接原样输出
    return str
  }
}

// 一键复制日志详情内容
const handleCopyText = async (text, label) => {
  if (!text || text === '无') {
    ElMessage.warning(`${label}为空，无需复制`)
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success(`已复制${label}到剪贴板`)
  } catch {
    ElMessage.error('复制失败，请手动选中复制')
  }
}

// 挂载加载
onMounted(() => {
  fetchLogList()
})
</script>

<style scoped>
.log-manager-container {
  padding: 5px;
}

.filter-card, .table-card {
  border-radius: 4px;
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 15px;
}

.text-danger {
  color: #f56c6c;
  font-weight: 500;
}

.text-success {
  color: #67c23a;
}

/* 抽屉样式优化 */
.log-detail-desc {
  margin-bottom: 20px;
}

.payload-box-group {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.right-btn-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.payload-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.payload-title {
  margin: 0;
  font-size: 14px;
  color: var(--el-text-color-regular);
  border-left: 3px solid var(--el-color-primary);
  padding-left: 8px;
}

.payload-title.text-danger {
  border-left-color: var(--el-color-danger);
}

.code-block {
  margin: 0;
  padding: 12px;
  background-color: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
  max-height: 250px;
  overflow-y: auto;
  color: var(--el-text-color-primary);
}

.error-block {
  background-color: var(--el-color-danger-light-9);
  border-color: var(--el-color-danger-light-7);
  color: var(--el-color-danger);
  max-height: 350px;
}
</style>