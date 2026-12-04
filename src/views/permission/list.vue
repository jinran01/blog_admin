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
              style="width: 220px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">检索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与树形展示数据表格 -->
    <el-card class="table-card" shadow="never" style="margin-top: 16px">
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
          <el-button :icon="Refresh" circle @click="fetchPermissionTree" />
        </div>
      </div>

      <!-- 💡 树形表格核心： row-key="id" 自关联 Children 结构无级嵌套列表 -->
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
            <span class="code-text select-all" title="双击一键选中全部">{{ row.permissionCode }}</span>
          </template>
        </el-table-column>

        <!-- 🎯 新增展示：后端 API 请求拦截路径 -->
        <el-table-column label="后端 API 请求路径 (URI)" prop="uri" min-width="200" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="uri-text monospace-font" v-if="row.uri">{{ row.uri }}</span>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <!-- 🎯 新增展示：炫酷色彩高亮 HTTP Method 区分 -->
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

        <el-table-column label="创建时间" prop="createTime" width="160" align="center" />

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="220" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="primary" link :icon="Plus" @click="handleAddPermission(row)">
              新增子项
            </el-button>
            <el-button type="warning" link :icon="Edit" @click="handleEditPermission(row)">
              编辑
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleDeletePermission(row)">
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
                  :data="parentPermissionOptions"
                  :props="{ value: 'id', label: 'name', children: 'children' }"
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
            <el-form-item label="权限唯一标识 (Permission Code)" prop="permissionCode" required>
              <el-input v-model="permissionForm.permissionCode" placeholder="如：article:delete" maxlength="64" />
            </el-form-item>
          </el-col>

          <!-- 🎯 新增配置：请求路径 -->
          <el-col :xs="24" :sm="14">
            <el-form-item label="后端 API 请求路径 (URI)" prop="uri" required>
              <el-input v-model="permissionForm.uri" placeholder="如：/article/* (支持双星通配符)" maxlength="255" />
            </el-form-item>
          </el-col>

          <!-- 🎯 新增配置：请求方法 -->
          <el-col :xs="24" :sm="10">
            <el-form-item label="HTTP 请求方式" prop="method">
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
import { ref, reactive, onMounted, nextTick, h } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Sort } from '@element-plus/icons-vue'

// 导入对应的新版自关联接口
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
const submitLoading = ref(false)
const permissionTreeList = ref([])
const parentPermissionOptions = ref([])
const isExpandAll = ref(false)
const refreshTable = ref(true)

// 查询检索条件
const queryParams = reactive({
  name: '',
  permissionCode: ''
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

// 表单前端规则验证 (完美对应 tb_permission 长度约束)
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

// ================== 🎯 核心数据加载 ==================

// 加载多级嵌套权限树
const fetchPermissionTree = async () => {
  loading.value = true
  try {
    const res = await getPermissionTreeAPI(queryParams)
    permissionTreeList.value = res || []
  } catch (error) {
    console.error('获取系统权限资源树失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载供下拉树选择的数据源
const fetchParentPermissionTree = async () => {
  try {
    const res = await getParentPermissionTreeAPI()
    parentPermissionOptions.value = res || []
  } catch (error) {
    console.error('加载上级权限下拉数据源失败:', error)
  }
}

// 检索查询
const handleQuery = () => {
  fetchPermissionTree()
}

// 重置查询
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  fetchPermissionTree()
}

// 折叠或展开所有嵌套树节点
const toggleExpandAll = () => {
  refreshTable.value = false
  isExpandAll.value = !isExpandAll.value
  nextTick(() => {
    refreshTable.value = true
  })
}

// ================== 🎯 弹层增改操作 ==================

// 打开新增权限弹框
const handleAddPermission = async (parentRow) => {
  dialogTitle.value = '新增权限资源'
  await fetchParentPermissionTree()

  permissionForm.id = null
  permissionForm.parentId = parentRow ? parentRow.id : null
  permissionForm.name = ''
  permissionForm.permissionCode = ''
  permissionForm.uri = parentRow ? `${parentRow.uri.replace(/\/\*\*$/, '')}/*` : '/**'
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
  permissionForm.uri = row.uri
  permissionForm.method = row.method
  permissionForm.description = row.description

  dialogVisible.value = true
}

// 提交保存权限表单 (新增与更新合并)
const submitPermissionForm = () => {
  if (!permissionFormRef.value) return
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

// ================== 🎯 物理深度递归删除 ==================

const handleDeletePermission = (row) => {
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `警告：确定要物理级联删除权限节点「${row.name}」吗？`),
        h('p', { style: 'margin: 0; color: #ff2a6d; font-weight: bold;' }, '[高危级联影响]：由于自关联机制启用，该删除操作将会强制深度递归清理其名下的所有子权限、按钮级权限，请务必核实无误后再进行操作！')
      ]),
      '权限配置中心安全警告',
      {
        confirmButtonText: '确定递归级联删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await deletePermissionAPI(row.id)
      ElMessage.success('权限节点及其所有级联子权限已成功移除')
      fetchPermissionTree()
    } catch (error) {
      console.error('物理级联删除权限失败:', error)
    }
  }).catch(() => {})
}

// ================== 🎨 属性高亮与转换器 ==================

// HTTP 请求方式的炫酷色彩 Tags 过滤转换
const getMethodTagType = (method) => {
  if (!method) return 'info'
  switch (method.toUpperCase()) {
    case 'GET': return 'primary'
    case 'POST': return 'success'
    case 'PUT': return 'warning'
    case 'DELETE': return 'danger'
    case '*': return 'info'
    default: return ''
  }
}

// 挂载加载
onMounted(() => {
  fetchPermissionTree()
})
</script>

<style scoped>
/* ================== 🌈 容器与布局美化 ================== */
.permission-manager-container {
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
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
  transition: all 0.2s;
}

.publish-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(64, 158, 255, 0.3);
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
  user-select: all; /* 点击时可以便捷的一键全选复制，方便配置 */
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

.form-item-hint {
  font-size: 11px;
  color: var(--el-text-color-placeholder);
  margin: 6px 0 0 0;
  line-height: 1.4;
}

.form-item-hint code {
  background-color: var(--el-fill-color-light);
  padding: 1px 4px;
  border-radius: 3px;
  color: var(--el-color-danger);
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