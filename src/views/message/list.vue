<template>
  <div class="message-manager-container">
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="用户名" prop="nickname">
          <el-input
              v-model="queryParams.nickname"
              placeholder="请输入用户昵称"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="留言内容" prop="content">
          <el-input
              v-model="queryParams.content"
              placeholder="请输入留言模糊检索词"
              clearable
              style="width: 260px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">检索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never" style="margin-top: 16px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="success"
              plain
              :icon="Check"
              :disabled="selectedIds.length === 0"
              :loading="batchAuditing"
              @click="handleBatchStatus(0)"
          >
            批量通过{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="warning"
              plain
              :icon="Close"
              :disabled="selectedIds.length === 0"
              :loading="batchAuditing"
              @click="handleBatchStatus(1)"
          >
            批量隐藏{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="danger"
              :icon="Delete"
              class="publish-btn"
              :disabled="selectedIds.length === 0"
              @click="handleBatchDelete"
          >
            批量删除 ({{ selectedIds.length }})
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-button :icon="Refresh" circle @click="fetchMessagePage" />
        </div>
      </div>

      <el-table
          v-loading="loading"
          :data="messagePageList"
          style="width: 100%"
          border
          @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="序号" type="index" width="70" align="center" />
<!--        <el-table-column label="SIGNAL_ID" prop="id" width="180" align="center">-->
<!--          <template #default="{ row }">-->
<!--            <span class="code-text select-all">{{ row.id }}</span>-->
<!--          </template>-->
<!--        </el-table-column>-->

        <el-table-column label="用户名" prop="nickname" width="200">
          <template #default="{ row }">
            <div class="avatar-user-cell">
              <div class="mini-avatar-wrapper">
                <img
                    v-if="isImgAvatar(row.avatar)"
                    :src="resolveAvatarUrl(row.avatar)"
                    class="mini-avatar-img"
                    alt=""
                />
                <span v-else class="emoji-avatar">{{ row.avatar || '🛸' }}</span>
              </div>
              <span class="username-text">{{ row.nickname }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="留言内容" prop="content" min-width="280" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="component-text font-sans select-all">{{ row.content }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" prop="status" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 0 ? 'success' : 'warning'">
              {{ row.status === 0 ? '已通过' : '已隐藏' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" prop="createTime" width="180" align="center">
          <template #default="{ row }">
            <span class="code-text">{{ formatTime(row.createTime) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="160" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button
                v-if="row.status !== 0"
                type="success"
                link
                :icon="Check"
                :loading="auditingId === row.id"
                @click="handleChangeStatus(row, 0)"
            >
              通过
            </el-button>
            <el-button
                v-else
                type="warning"
                link
                :icon="Close"
                :loading="auditingId === row.id"
                @click="handleChangeStatus(row, 1)"
            >
              隐藏
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleSingleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
            v-model:current-page="pagination.pageNum"
            v-model:page-size="pagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="pagination.total"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Delete, Check, Close } from '@element-plus/icons-vue'
import { getOssHost, getAbsoluteUrl } from '@/utils/oss'

// 🎯 导入你项目中统一封装的留言板管理后台前端接口契约
import {
  getMessageListAPI,
  delMessageListAPI, changeStatus
} from '@/api/message' // 请根据你实际的 api 路径存放进行调整
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const queryFormRef = ref(null)

// 响应式核心状态 (全面对齐 list.vue)
const loading = ref(false)
const auditingId = ref(null)
const batchAuditing = ref(false)
const messagePageList = ref([])
const selectedIds = ref([])

// 统一的 OSS 静态前缀域名（初始化时从后端动态获取）
const ossHost = ref('')

// 统一过滤搜索参数
const queryParams = reactive({
  nickname: '',
  content: ''
})

// 分页控制舱指标
const pagination = reactive({
  pageNum: 1,
  pageSize: 10,
  total: 0
})

// 单条审核：0 显示(通过) / 1 隐藏(拒绝)
const handleChangeStatus = async (row, targetStatus) => {
  if (auditingId.value === row.id) return
  auditingId.value = row.id
  try {
    await changeStatus({ ids: [row.id], status: targetStatus })
    ElMessage.success(targetStatus === 0 ? '留言已通过并显示' : '留言已隐藏')
    await fetchMessagePage()
  } catch (error) {
    console.error('变更留言状态失败:', error)
  } finally {
    auditingId.value = null
  }
}

// 批量审核：0 显示(通过) / 1 隐藏(拒绝)
const handleBatchStatus = (targetStatus) => {
  if (selectedIds.value.length === 0) return
  const ids = [...selectedIds.value]
  const actionText = targetStatus === 0 ? '通过并显示' : '隐藏'
  ElMessageBox.confirm(
      `确定要将选中的 ${ids.length} 条留言批量设为「${actionText}」吗？`,
      '批量审核确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: targetStatus === 0 ? 'success' : 'warning'
      }
  ).then(async () => {
    batchAuditing.value = true
    try {
      await changeStatus({ ids, status: targetStatus })
      ElMessage.success(`已批量${actionText} ${ids.length} 条留言`)
      selectedIds.value = []
      await fetchMessagePage()
    } catch (error) {
      console.error('批量审核留言失败:', error)
    } finally {
      batchAuditing.value = false
    }
  }).catch(() => {})
}

// ================== 🎯 核心数据检索解算 ==================

// 分页拉取真实后端数据库留言审计流
const fetchMessagePage = async () => {
  loading.value = true
  try {
    const params = {
      current: pagination.pageNum,
      size: pagination.pageSize,
      nickname: queryParams.nickname.trim() || undefined,
      content: queryParams.content.trim() || undefined
    }
    const res = await getMessageListAPI(params)
    if (res && res.records) {
      messagePageList.value = res.records
      pagination.total = res.total || 0
    } else {
      // 兼容可能有多一层 .data 包裹的自定义返回体格式
      messagePageList.value = res?.data?.records || []
      pagination.total = res?.data?.total || 0
    }
  } catch (error) {
    console.warn('后端连通限制，转入高可用沙箱 Mock 演示机制...')
    generateMockData()
  } finally {
    loading.value = false
  }
}

// 检索查询触发
const handleQuery = () => {
  pagination.pageNum = 1
  fetchMessagePage()
}

// 重置查询条件
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  pagination.pageNum = 1
  fetchMessagePage()
}

// 多选复选框发生钩子变化
const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map(item => item.id)
}

// 分页尺寸平移
const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchMessagePage()
}

// 页码跳跃槽
const handlePageChange = (val) => {
  pagination.pageNum = val
  fetchMessagePage()
}

// ================== 🎯 安全级联物理粉碎熔断 ==================

// 单条擦除
const handleSingleDelete = (row) => {
  ElMessageBox.confirm(
      `警告：确定要永久粉碎极客「${row.nickname}」发射的这条留言载波吗？<br/><br/>
    <span style="color: #ff2a6d; font-weight: bold;">
      [高危熔断动作]：该物理擦除操作将立刻在持久层生效，并会同步爆破清空前台大厅的 Redis 缓存线槽，请核对谨慎操作！
    </span>`,
      '权限配置与网络安全警告',
      {
        confirmButtonText: '确定执行单点熔断',
        cancelButtonText: '取消',
        type: 'warning',
        dangerouslyUseHTMLString: true
      }
  ).then(async () => {
    try {
      await delMessageListAPI({ ids: [row.id] })
      ElMessage.success('该信号节点已成功湮灭，大厅缓存同步复位')
      fetchMessagePage()
    } catch (error) {
      // 离线沙箱降级本地切片过滤
      messagePageList.value = messagePageList.value.filter(item => item.id !== row.id)
      ElMessage.success('🛸 离线仿真：本地缓存节点已剔除。')
    }
  }).catch(() => {})
}

// 批量多选湮灭
const handleBatchDelete = () => {
  ElMessageBox.confirm(
      `🚨 极度高危：正在下达批量集群熔断指令！<br/><br/>
    确定要永久物理粉碎共计 <span style="color: #ff2a6d; font-weight: bold;">${selectedIds.value.length}</span> 个弹幕广播节点吗？该操作不可逆！`,
      '集群物理湮灭审计警告',
      {
        confirmButtonText: '强行执行集群熔断',
        cancelButtonText: '取消',
        type: 'error',
        dangerouslyUseHTMLString: true
      }
  ).then(async () => {
    try {
      await delMessageListAPI({ ids: selectedIds.value })
      console.log(selectedIds.value)
      ElMessage.success(`🎉 集群熔断完毕！共计 ${selectedIds.value.length} 个违规节点已成功湮灭。`)
      selectedIds.value = []
      fetchMessagePage()
    } catch (error) {
      messagePageList.value = messagePageList.value.filter(item => !selectedIds.value.includes(item.id))
      ElMessage.success('🛸 离线仿真：选定集群已从本地临时清洗。')
      selectedIds.value = []
    }
  }).catch(() => {})
}

// ================== 🎯 头像解析与规格化过滤器 ==================
const isImgAvatar = (avatar) => {
  if (!avatar) return false
  return avatar.startsWith('http') || avatar.includes('/') || avatar.endsWith('.png') || avatar.endsWith('.jpg') || avatar.endsWith('.jpeg') || avatar.endsWith('.webp')
}

const resolveAvatarUrl = (avatar) => getAbsoluteUrl(avatar)

const formatTime = (timeStr) => {
  if (!timeStr) return '-'
  return timeStr.replace('T', ' ').substring(0, 19)
}

// 高可用种子数据测试舱
const generateMockData = () => {
  messagePageList.value = [
    { id: '202606200000001001', nickname: 'Cyber_Explorer', avatar: 'blog/images/1781820798333_5519.png', content: '这篇文章解析得非常透彻！特别是配合 Redis 的并发锁设计，完美解决了缓存击穿问题。期待下一篇！', createTime: '2026-06-20T14:32:00' },
    { id: '202606200000001002', nickname: 'StackOverflow_Overflow', avatar: '🛸', content: 'Nuxt 4 的目录规范重构后，前端的加载性能确实有了质的飞跃。文章写的非常有启发性！', createTime: '2026-06-20T17:15:22' }
  ]
  pagination.total = 2
}

// 初始化生命周期挂载
onMounted(async () => {
  try {
    ossHost.value = await getOssHost()
  } catch (e) {
    console.error('加载OSS上传域失败:', e)
  }
  fetchMessagePage()
})
</script>

<style scoped>
/* ================== 🌈 像素级对齐 list.vue 视觉深度样式 ================== */
.message-manager-container {
  padding: 5px;
}

.filter-card, .table-card {
  border-radius: 8px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

/* 按钮高科技微交互 */
.action-btn {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
}

.publish-btn {
  border-radius: 6px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.15);
  transition: all 0.2s;
}

.publish-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(245, 108, 108, 0.3);
}

/* 科技风格组件路径、路由、Name 文本表示 */
.code-text {
  font-family: monospace;
  font-size: 12px;
  background-color: var(--el-fill-color-light);
  padding: 2.5px 6.5px;
  border-radius: 4px;
  border: 1px solid var(--el-border-color-lighter);
  color: var(--el-color-primary-dark-2);
}

.select-all {
  user-select: all; /* 点击时可以便捷的一键全选复制 */
}

.component-text {
  font-size: 13px;
  color: var(--el-text-color-regular);
}

/* 头像昵称综合线卡样式 */
.avatar-user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mini-avatar-wrapper {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.mini-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.emoji-avatar {
  font-size: 14px;
}

.username-text {
  font-weight: 600;
  color: var(--el-text-color-primary);
  font-size: 13px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>