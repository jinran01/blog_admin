<template>
  <div class="app-container">
    <el-card class="filter-container" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef">
        <el-form-item label="站点状态">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 150px">
            <el-option label="待审核" :value="0" />
            <el-option label="已通过" :value="1" />
            <el-option label="已拒绝" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="queryParams.keywords" placeholder="请输入网站名称或简介" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-container" shadow="never" style="margin-top: 15px">
      <div class="table-toolbar">
        <div class="left-btn-group"></div>
        <div class="right-btn-group">
          <el-tooltip content="刷新列表" placement="top">
            <el-button icon="Refresh" circle :loading="loading" @click="getList" />
          </el-tooltip>
        </div>
      </div>

      <el-table :data="linkList" v-loading="loading" border stripe>
        <el-table-column label="图标" width="80" align="center">
          <template #default="scope">
            <el-avatar :size="40" :src="scope.row.linkAvatar" icon="UserFilled" />
          </template>
        </el-table-column>
        <el-table-column label="网站名称" prop="linkName" width="180" show-overflow-tooltip />
        <el-table-column label="网站链接" prop="linkUrl" min-width="200">
          <template #default="scope">
            <el-link type="primary" :href="scope.row.linkUrl" target="_blank">{{ scope.row.linkUrl }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="网站简介" prop="linkIntro" show-overflow-tooltip />
        <el-table-column label="排序权重" prop="sort" width="100" align="center" />
        <el-table-column label="原因" prop="reason" show-overflow-tooltip align="center" />
        <el-table-column label="状态" width="110" align="center">
          <template #default="scope">
            <el-tag :type="statusMap[scope.row.status]?.type || 'info'">
              {{ statusMap[scope.row.status]?.text || '未知' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" prop="createTime" width="170" align="center" />

        <el-table-column label="操作" width="200" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="scope">
            <template v-if="scope.row.status === 0">
              <el-button type="success" link icon="Check" @click="handleApprove(scope.row, 1)">通过</el-button>
              <el-button type="warning" link icon="Close" @click="handleApprove(scope.row, 2)">拒绝</el-button>
              <el-button type="danger" link icon="Delete" @click="handleDelete(scope.row)">删除</el-button>
            </template>
            <template v-else>
              <el-button type="primary" link icon="Edit" @click="handleEdit(scope.row)">编辑</el-button>
              <el-button type="danger" link icon="Delete" @click="handleDelete(scope.row)">删除</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container-flex">
        <el-pagination
            v-model:current-page="queryParams.current"
            v-model:page-size="queryParams.size"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="getList"
            @current-change="getList"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form :model="form" ref="formRef" :rules="rules" label-width="100px">
        <el-form-item label="网站名称" prop="linkName">
          <el-input v-model="form.linkName" />
        </el-form-item>
        <el-form-item label="网站链接" prop="linkUrl">
          <el-input v-model="form.linkUrl" />
        </el-form-item>
        <el-form-item label="网站Logo" prop="linkAvatar">
          <el-input v-model="form.linkAvatar" placeholder="请输入图片URL或直传OSS路径" />
        </el-form-item>
        <el-form-item label="排序权重" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item label="审核说明" prop="reason">
          <el-input v-model="form.reason" type="textarea" placeholder="填写审批通过寄语或拒绝原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialog.visible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {deleteLinkAPI, getLinkPageAPI, updateLinkAPI} from "@/api/friendLink.js";
import { useDevice } from '@/composables/useDevice'
import { useTodoStore } from '@/store/todo'

const route = useRoute()
const todoStore = useTodoStore()
const { isMobile } = useDevice()

// 状态映射表
const statusMap = {
  0: { text: '待审核', type: 'info' },
  1: { text: '已通过', type: 'success' },
  2: { text: '已拒绝', type: 'danger' }
}

const formRef = ref(null)
const loading = ref(false)
const submitLoading = ref(false)
const linkList = ref([])
const total = ref(0)

const rules = reactive({
  linkName: [{ required: true, message: '请输入网站名称', trigger: 'blur' }],
  linkUrl: [
    { required: true, message: '请输入网站链接', trigger: 'blur' },
    { type: 'url', message: '请输入合法的 URL 地址', trigger: 'blur' }
  ]
})

// 对应后端的 LinkQueryParam 分页传参
const queryParams = reactive({
  current: 1,
  size: 10,
  status: null,
  keywords: ''
})

const dialog = reactive({
  visible: false,
  title: '',
  type: '' // 'edit' 或者是 'approve'
})

const form = ref({
  id: null,
  linkName: '',
  linkUrl: '',
  linkAvatar: '',
  sort: 0,
  status: 1,
  linkIntro: '',
  reason:''
})


// 1. 获取分页列表（改用模块化 API）
const getList = async () => {
  loading.value = true
  try {
    const res = await getLinkPageAPI(queryParams) // ✨ 变得极度清爽
    linkList.value = res.records
    total.value = res.total

  } catch (err) {
    ElMessage.error('网络请求异常')
  } finally {
    loading.value = false
  }
}

// 搜索 & 重置
const handleQuery = () => {
  queryParams.current = 1
  getList()
}
const resetQuery = () => {
  queryParams.status = null
  queryParams.keywords = ''
  handleQuery()
}

// 2. ⚡ 核心功能：一键快速审批（通过/拒绝）
const handleApprove = (row, statusTarget) => {
  dialog.type = 'approve'
  dialog.title = statusTarget === 1 ? '审批【通过】确认' : '审批【拒绝】确认'
  form.value = { ...row, status: statusTarget }
  // 预设邮件默认寄语
  form.value.reason = statusTarget === 1
      ? '互访链接已检测成功，已自动上架，祝贵站越办越好！'
      : '未能检测到双向友情链接，请添加本站链接后重新申请。'
  dialog.visible = true
}

// 3. 弹出编辑框
const handleEdit = (row) => {
  dialog.type = 'edit'
  dialog.title = '修改友情链接'
  form.value = { ...row }
  dialog.visible = true
}

// 2. 提交审批或编辑
const submitForm = async () => {
  if (submitLoading.value) return
  if (formRef.value) {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
  }
  submitLoading.value = true
  try {
    await updateLinkAPI(form.value) // ✨ 变得极度清爽
    ElMessage.success('操作成功！')
    dialog.visible = false
    await getList()
    todoStore.fetchTodoSummary()
  } catch (err) {
    ElMessage.error('操作失败')
  } finally {
    submitLoading.value = false
  }
}

// 5. 删除友链
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要永久删除友链【${row.linkName}】吗？`, '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await deleteLinkAPI(row.id)
    ElMessage.success("操作成功")
    await getList()
    todoStore.fetchTodoSummary()
  }).catch(() => {})
}

const syncStatusFromQuery = () => {
  if (route.query.status !== undefined && route.query.status !== '') {
    const parsed = Number(route.query.status)
    if (!Number.isNaN(parsed)) {
      queryParams.status = parsed
      queryParams.current = 1
      return true
    }
  }
  return false
}

watch(
  () => route.query.status,
  () => {
    if (syncStatusFromQuery()) {
      getList()
    }
  }
)

onMounted(() => {
  syncStatusFromQuery()
  getList()
})
</script>

<style scoped>
.app-container {
  padding: 20px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 84px);
}
.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
/* 🎨 仅放在表格卡片内部的右下角 */
.pagination-container-flex {
  display: flex;
  justify-content: flex-end; /* 水平方向：靠最右对齐 */
  margin-top: 20px;          /* 与上方表格拉开 20px 的视觉安全间距 */
  padding-bottom: 10px;      /* 距离卡片最底部留出 10px 呼吸空间 */
}
</style>