<template>
  <div class="permission-manager-container">
    <!-- 顶部检索过滤区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="权限名称" prop="name">
          <el-input
              v-model="queryParams.name"
              placeholder="请输入权限名称"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="权限标识" prop="permissionCode">
          <el-input
              v-model="queryParams.permissionCode"
              placeholder="如：system:user:query"
              clearable
              style="width: 190px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="接口路径" prop="uri">
          <el-input
              v-model="queryParams.uri"
              placeholder="如：/article、/sys/oss"
              clearable
              style="width: 190px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="请求方式" prop="method">
          <el-select
              v-model="queryParams.method"
              placeholder="全部方式"
              clearable
              style="width: 130px"
              @change="handleQuery"
          >
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
            <el-option label="PUT" value="PUT" />
            <el-option label="DELETE" value="DELETE" />
            <el-option label="全部 (*)" value="*" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">搜索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与树形展示数据表格 -->
    <el-card class="table-card" shadow="never" style="margin-top: 15px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="primary"
              :icon="Plus"
              class="publish-btn"
              @click="handleAddPermission(null)"
          >
            新增根权限
          </el-button>
          <el-button :icon="Sort" class="action-btn" @click="toggleExpandAll">
            {{ isExpandAll ? '折叠全部' : '展开全部' }}
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新权限树" placement="top">
            <el-button :icon="Refresh" circle :loading="loading" @click="fetchPermissionTree" />
          </el-tooltip>
        </div>
      </div>

      <el-table
          v-if="refreshTable"
          v-loading="loading"
          :data="permissionTreeList"
          row-key="id"
          :default-expand-all="isExpandAll"
          :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
          style="width: 100%"
          border
      >
        <el-table-column label="权限名称" prop="name" min-width="180" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span style="font-weight: 600; color: var(--el-text-color-primary);">{{ row.name }}</span>
          </template>
        </el-table-column>

        <el-table-column label="权限唯一标识" prop="permissionCode" min-width="180" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="code-text select-all" title="点击可选中复制">{{ row.permissionCode }}</span>
          </template>
        </el-table-column>

        <el-table-column label="接口请求路径" prop="uri" min-width="200" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="uri-text monospace-font" v-if="row.uri">{{ row.uri }}</span>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <el-table-column label="请求方式" prop="method" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getMethodTagType(row.method)" effect="dark" size="small" class="method-tag">
              {{ row.method || '*' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="描述说明" prop="description" min-width="180" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span v-if="row.description" class="desc-text">{{ row.description }}</span>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <el-table-column label="创建时间" prop="createTime" width="170" align="center">
          <template #default="{ row }">
            <span>{{ row.createTime || '-' }}</span>
          </template>
        </el-table-column>

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="220" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="primary" link :icon="Plus" @click="handleAddPermission(row)">
              新增子项
            </el-button>
            <el-button type="warning" link :icon="Edit" @click="handleEditPermission(row)">
              编辑
            </el-button>
            <el-button
                type="danger"
                link
                :icon="Delete"
                :loading="deletingId === row.id"
                @click="handleDeletePermission(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 权限新增/编辑弹窗 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="520px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="permissionFormRef"
          :model="permissionForm"
          :rules="permissionRules"
          label-position="top"
          @submit.prevent="submitPermissionForm"
      >
        <el-row :gutter="15">
          <!-- 上级选择器 -->
          <el-col :span="24">
            <el-form-item label="上级权限节点" prop="parentId">
              <el-tree-select
                  v-model="permissionForm.parentId"
                  :data="selectableParentPermissionOptions"
                  :props="{ value: 'id', label: 'name', children: 'children', disabled: 'disabled' }"
                  value-key="id"
                  placeholder="请选择上级节点 (留空则代表创建顶级权限)"
                  check-strictly
                  clearable
                  style="width: 100%"
              />
            </el-form-item>
          </el-col>

          <!-- 权限名称 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="权限展示名称" prop="name" required>
              <el-input v-model="permissionForm.name" placeholder="如：文章物理删除" maxlength="50" />
            </el-form-item>
          </el-col>

          <!-- 权限标识代码 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="权限唯一标识" prop="permissionCode" required>
              <el-input v-model="permissionForm.permissionCode" placeholder="如：article:delete" maxlength="64" />
            </el-form-item>
          </el-col>

          <!-- 请求路径 -->
          <el-col :xs="24" :sm="14">
            <el-form-item label="接口请求路径" prop="uri" required>
              <el-input v-model="permissionForm.uri" placeholder="如：/article/* (支持双星通配符)" maxlength="255" />
            </el-form-item>
          </el-col>

          <!-- 请求方法 -->
          <el-col :xs="24" :sm="10">
            <el-form-item label="请求方式" prop="method">
              <el-select v-model="permissionForm.method" placeholder="不限制 (*)" style="width: 100%">
                <el-option label="所有方式 (*)" value="*" />
                <el-option label="GET (查询)" value="GET" />
                <el-option label="POST (新增)" value="POST" />
                <el-option label="PUT (修改)" value="PUT" />
                <el-option label="DELETE (删除)" value="DELETE" />
              </el-select>
            </el-form-item>
          </el-col>

          <!-- 描述说明 -->
          <el-col :span="24">
            <el-form-item label="权限功能描述" prop="description">
              <el-input
                  v-model="permissionForm.description"
                  type="textarea"
                  :rows="3"
                  placeholder="请输入权限保护说明或安全审计边界"
                  maxlength="200"
                  show-word-limit
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitPermissionForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick, h } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Sort } from '@element-plus/icons-vue'
import {
  getPermissionTreeAPI,
  getParentPermissionTreeAPI,
  saveOrUpdatePermissionAPI,
  deletePermissionAPI
} from '@/api/permission'
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const queryFormRef = ref(null)
const permissionFormRef = ref(null)

// 响应式核心状态
const loading = ref(false)
const deletingId = ref(null)
const submitLoading = ref(false)
const permissionTreeList = ref([])
const parentPermissionOptions = ref([])
const isExpandAll = ref(false)
const refreshTable = ref(true)

// 查询检索条件
const queryParams = reactive({
  name: '',
  permissionCode: '',
  uri: '',
  method: ''
})

// 弹框表单数据
const dialogVisible = ref(false)
const dialogTitle = ref('新增权限')
const permissionForm = reactive({
  id: null,
  parentId: null,
  name: '',
  permissionCode: '',
  uri: '/**',
  method: '*',
  description: ''
})

// 编辑时递归禁用当前节点及其所有后代节点，防止环形引用
const markDisabledSelfAndChildren = (nodes = [], targetId, parentDisabled = false) => {
  return nodes.map((node) => {
    const disabled = parentDisabled || node.id === targetId
    return {
      ...node,
      disabled,
      children: Array.isArray(node.children) && node.children.length > 0
        ? markDisabledSelfAndChildren(node.children, targetId, disabled)
        : node.children
    }
  })
}

const selectableParentPermissionOptions = computed(() => {
  if (permissionForm.id == null) return parentPermissionOptions.value
  return markDisabledSelfAndChildren(parentPermissionOptions.value, permissionForm.id)
})

// 表单验证规则
const permissionRules = reactive({
  name: [
    { required: true, message: '请输入权限展示名称', trigger: 'blur' },
    { max: 64, message: '名称不能超过 64 个字符', trigger: 'blur' }
  ],
  permissionCode: [
    { required: true, message: '请输入权限唯一标识 (Code)', trigger: 'blur' },
    { max: 64, message: '标识代码不能超过 64 个字符', trigger: 'blur' }
  ],
  uri: [
    { required: true, message: '请输入对应的后端 API 请求路径', trigger: 'blur' },
    { max: 255, message: '请求路径不能超过 255 个字符', trigger: 'blur' }
  ]
})

const setTableExpanded = (expanded) => {
  if (isExpandAll.value === expanded) return
  refreshTable.value = false
  isExpandAll.value = expanded
  nextTick(() => {
    refreshTable.value = true
  })
}

// 加载多级嵌套权限树
const fetchPermissionTree = async () => {
  loading.value = true
  try {
    const params = {
      name: queryParams.name.trim() || undefined,
      permissionCode: queryParams.permissionCode.trim() || undefined,
      uri: queryParams.uri.trim() || undefined,
      method: queryParams.method || undefined
    }
    const res = await getPermissionTreeAPI(params)
    permissionTreeList.value = res || []
    if (params.name || params.permissionCode || params.uri || params.method) {
      setTableExpanded(true)
    }
  } catch (error) {
    console.error('获取系统权限资源树失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchParentPermissionTree = async () => {
  try {
    const res = await getParentPermissionTreeAPI()
    parentPermissionOptions.value = res || []
  } catch (error) {
    console.error('加载上级权限下拉数据源失败:', error)
  }
}

const handleQuery = () => {
  fetchPermissionTree()
}

const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.name = ''
  queryParams.permissionCode = ''
  queryParams.uri = ''
  queryParams.method = ''
  fetchPermissionTree()
}

const toggleExpandAll = () => {
  setTableExpanded(!isExpandAll.value)
}

// 打开新增权限弹框
const handleAddPermission = async (parentRow) => {
  dialogTitle.value = '新增权限资源'
  await fetchParentPermissionTree()

  const parentUri = (parentRow?.uri || '').trim()
  permissionForm.id = null
  permissionForm.parentId = parentRow ? parentRow.id : null
  permissionForm.name = ''
  permissionForm.permissionCode = ''
  permissionForm.uri = parentUri ? `${parentUri.replace(/\/\*\*$/, '')}/*` : '/**'
  permissionForm.method = '*'
  permissionForm.description = ''

  dialogVisible.value = true
}

// 打开编辑权限弹框
const handleEditPermission = async (row) => {
  dialogTitle.value = '编辑权限资源'
  await fetchParentPermissionTree()

  permissionForm.id = row.id
  permissionForm.parentId = row.parentId === 0 ? null : row.parentId
  permissionForm.name = row.name
  permissionForm.permissionCode = row.permissionCode
  permissionForm.uri = row.uri || ''
  permissionForm.method = row.method || '*'
  permissionForm.description = row.description || ''

  dialogVisible.value = true
}

// 提交保存权限表单
const submitPermissionForm = () => {
  if (!permissionFormRef.value || submitLoading.value) return
  permissionFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const postData = { ...permissionForm }
        if (postData.parentId === null || postData.parentId === undefined) {
          postData.parentId = 0
        }
        await saveOrUpdatePermissionAPI(postData)
        ElMessage.success(`${dialogTitle.value}成功`)
        dialogVisible.value = false
        fetchPermissionTree()
      } catch (error) {
        console.error('保存权限失败:', error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 物理深度递归删除
const handleDeletePermission = (row) => {
  if (deletingId.value === row.id) return
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `警告：确定要物理级联删除权限节点「${row.name}」吗？`),
        h('p', { style: 'margin: 0; color: var(--el-color-danger); font-weight: bold;' }, '[高危级联影响]：由于自关联机制启用，该删除操作将会强制深度递归清理其名下的所有子权限、按钮级权限，请务必核实无误后再进行操作！')
      ]),
      '权限配置中心安全警告',
      {
        confirmButtonText: '确定递归级联删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    deletingId.value = row.id
    try {
      await deletePermissionAPI(row.id)
      ElMessage.success('权限节点及其所有级联子权限已成功移除')
      await fetchPermissionTree()
    } catch (error) {
      console.error('物理级联删除权限失败:', error)
    } finally {
      deletingId.value = null
    }
  }).catch(() => {})
}

// HTTP 请求方式标签样式
const getMethodTagType = (method) => {
  if (!method) return 'info'
  switch (method.toUpperCase()) {
    case 'GET': return 'primary'
    case 'POST': return 'success'
    case 'PUT': return 'warning'
    case 'DELETE': return 'danger'
    case '*': return 'info'
    default: return 'info'
  }
}

onMounted(() => {
  fetchPermissionTree()
})
</script>

<style scoped>
.permission-manager-container {
  padding: 16px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 84px);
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
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.left-btn-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.left-btn-group :deep(.el-button + .el-button) {
  margin-left: 0;
}

.action-btn {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
}

.publish-btn {
  border-radius: 6px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(180, 83, 9, 0.15);
  transition: all 0.2s;
}

.publish-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(180, 83, 9, 0.28);
}

.code-text {
  font-family: monospace;
  font-size: 12px;
  background-color: var(--el-fill-color-light);
  padding: 2.5px 6.5px;
  border-radius: 4px;
  border: 1px solid var(--el-border-color-lighter);
  color: var(--el-color-primary-dark-2);
}

.uri-text {
  font-family: monospace;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
}

.desc-text {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.select-all {
  user-select: all;
}

.text-placeholder {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.method-tag {
  font-weight: bold;
  border-radius: 4px;
  min-width: 60px;
}

.custom-dialog {
  border-radius: 12px;
  overflow: hidden;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
