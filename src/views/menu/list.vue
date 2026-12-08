<template>
  <div class="menu-manager-container">
    <!-- 顶部检索过滤区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="菜单标题" prop="menuName">
          <el-input
              v-model="queryParams.menuName"
              placeholder="请输入菜单标题"
              clearable
              style="width: 220px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="侧栏显示" prop="status">
          <el-select
              v-model="queryParams.status"
              placeholder="全部状态"
              clearable
              style="width: 140px"
              @change="handleQuery"
          >
            <el-option label="显示" :value="0" />
            <el-option label="隐藏" :value="1" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">搜索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与树形数据表格 -->
    <el-card class="table-card" shadow="never" style="margin-top: 15px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="primary"
              :icon="Plus"
              class="publish-btn"
              @click="handleAddMenu(null)"
          >
            新增根菜单
          </el-button>
          <el-button :icon="Sort" class="action-btn" @click="toggleExpandAll">
            {{ isExpandAll ? '折叠全部' : '展开全部' }}
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新菜单树" placement="top">
            <el-button :icon="Refresh" circle :loading="loading" @click="fetchMenuTree" />
          </el-tooltip>
        </div>
      </div>

      <el-table
          v-if="refreshTable"
          v-loading="loading"
          :data="menuTreeList"
          row-key="id"
          :default-expand-all="isExpandAll"
          :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
          style="width: 100%"
          border
      >
        <el-table-column label="菜单标题 (左侧显示)" prop="title" min-width="160" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span style="font-weight: 500;">{{ row.title }}</span>
          </template>
        </el-table-column>

        <el-table-column label="图标" prop="icon" width="80" align="center">
          <template #default="{ row }">
            <el-icon v-if="getIconComponent(row.icon)" class="menu-table-icon">
              <component :is="getIconComponent(row.icon)" />
            </el-icon>
            <span v-else class="text-placeholder">{{ row.icon || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="路由名称" prop="name" min-width="140" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="code-text select-all" v-if="row.name">{{ row.name }}</span>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <el-table-column label="路由路径" prop="path" min-width="150" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="code-text" v-if="row.path">{{ row.path }}</span>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <el-table-column label="组件路径" prop="component" min-width="200" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span class="component-text" v-if="row.component">{{ row.component }}</span>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <el-table-column label="排序" prop="sortNum" width="80" align="center" />

        <el-table-column label="侧栏显示" prop="isHidden" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.isHidden === 0 ? 'success' : 'info'" size="small">
              {{ row.isHidden === 0 ? '显示' : '隐藏' }}
            </el-tag>
          </template>
        </el-table-column>

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="220" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button
                type="primary"
                link
                :icon="Plus"
                @click="handleAddMenu(row)"
            >
              新增子项
            </el-button>
            <el-button type="warning" link :icon="Edit" @click="handleEditMenu(row)">
              编辑
            </el-button>
            <el-button
                type="danger"
                link
                :icon="Delete"
                :loading="deletingId === row.id"
                @click="handleDeleteMenu(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 菜单新增/编辑弹窗 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="580px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="menuFormRef"
          :model="menuForm"
          :rules="menuRules"
          :label-width="isMobile ? undefined : '110px'"
          :label-position="isMobile ? 'top' : 'right'"
          @submit.prevent="submitMenuForm"
      >
        <el-row :gutter="15">
          <!-- 上级菜单树型下拉选择 -->
          <el-col :span="24">
            <el-form-item label="上级菜单" prop="parentId">
              <el-tree-select
                  v-model="menuForm.parentId"
                  :data="selectableParentMenuOptions"
                  :props="{ value: 'id', label: 'title', children: 'children', disabled: 'disabled' }"
                  value-key="id"
                  placeholder="选择上级菜单 (留空则默认为顶级菜单目录)"
                  check-strictly
                  clearable
                  style="width: 100%"
              />
            </el-form-item>
          </el-col>

          <!-- 菜单标题 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="菜单标题" prop="title">
              <el-input v-model="menuForm.title" placeholder="如：文章列表" maxlength="50" />
            </el-form-item>
          </el-col>

          <!-- 路由唯一 Name 属性 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="路由名称" prop="name">
              <el-input v-model="menuForm.name" placeholder="前端路由名称，如：ArticleList" />
            </el-form-item>
          </el-col>

          <!-- 路由路径 (Path) -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="路由路径" prop="path">
              <el-input v-model="menuForm.path" placeholder="如：/article/list" />
            </el-form-item>
          </el-col>

          <!-- 物理页面组件路径 (Component) -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="组件物理路径" prop="component">
              <el-input v-model="menuForm.component" placeholder="如：views/article/list" />
            </el-form-item>
          </el-col>

          <!-- 排序权重数字 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="显示排序" prop="sortNum">
              <el-input-number v-model="menuForm.sortNum" :min="0" :max="9999" style="width: 100%" />
            </el-form-item>
          </el-col>

          <!-- 状态：是否在侧边栏显示 (is_hidden) -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="侧栏显示" prop="isHidden">
              <el-radio-group v-model="menuForm.isHidden">
                <el-radio :value="0">显示</el-radio>
                <el-radio :value="1">隐藏</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>

          <!-- 菜单图标选择 -->
          <el-col :span="24">
            <el-form-item label="菜单图标" prop="icon">
              <el-popover
                  v-model:visible="iconPopoverVisible"
                  placement="bottom-start"
                  :width="isMobile ? 310 : 460"
                  trigger="click"
              >
                <template #reference>
                  <el-input
                      v-model="menuForm.icon"
                      placeholder="点击选择图标，或直接输入图标名称"
                      clearable
                      style="width: 100%"
                  >
                    <template #prefix>
                      <el-icon v-if="getIconComponent(menuForm.icon)" class="selected-icon-preview">
                        <component :is="getIconComponent(menuForm.icon)" />
                      </el-icon>
                      <el-icon v-else><Search /></el-icon>
                    </template>
                  </el-input>
                </template>

                <div v-if="iconPopoverVisible" class="icon-picker-panel">
                  <div class="icon-picker-header">
                    <el-input
                        v-model="iconSearchKeyword"
                        placeholder="搜索图标（如 User、Edit、Chat、Setting...）"
                        clearable
                        size="small"
                        :prefix-icon="Search"
                    />
                    <span class="icon-count-text">{{ filteredIcons.length }} 个</span>
                  </div>
                  <div v-if="filteredIcons.length > 0" class="icon-picker-grid">
                    <div
                        v-for="name in filteredIcons"
                        :key="name"
                        class="icon-grid-item"
                        :class="{ 'is-active': menuForm.icon === name }"
                        :title="name"
                        @click="handleSelectIcon(name)"
                    >
                      <el-icon class="grid-icon"><component :is="getIconComponent(name)" /></el-icon>
                      <span class="grid-icon-name">{{ name }}</span>
                    </div>
                  </div>
                  <div v-else class="icon-empty">未找到匹配的图标</div>
                </div>
              </el-popover>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitMenuForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, shallowRef, watch, onMounted, nextTick, h } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Sort } from '@element-plus/icons-vue'
import { COMMON_MENU_ICONS, loadAllElementIcons } from '@/utils/icons'
import {
  getMenuTreeListAPI,
  getParentMenuTreeAPI,
  saveOrUpdateMenuAPI,
  deleteMenuAPI
} from '@/api/menu'
import { useDevice } from '@/composables/useDevice'
import { useAppStore } from '@/store/app'

const { isMobile } = useDevice()
const appStore = useAppStore()

const queryFormRef = ref(null)
const menuFormRef = ref(null)

// 响应式核心状态
const loading = ref(false)
const deletingId = ref(null)
const submitLoading = ref(false)
const menuTreeList = ref([])
const parentMenuOptions = ref([])
const isExpandAll = ref(false)
const refreshTable = ref(true)

// 全量 Element Plus 图标池（按需异步加载）
const iconMap = shallowRef({ ...COMMON_MENU_ICONS })
const allIconNames = computed(() => Object.keys(iconMap.value))
const iconPopoverVisible = ref(false)
const iconSearchKeyword = ref('')

const ensureAllIconsLoaded = async () => {
  try {
    iconMap.value = await loadAllElementIcons()
  } catch (error) {
    console.error('按需加载全量图标失败:', error)
  }
}

watch(iconPopoverVisible, (visible) => {
  if (visible) {
    if (Object.keys(iconMap.value).length <= Object.keys(COMMON_MENU_ICONS).length) {
      ensureAllIconsLoaded()
    }
  } else {
    iconSearchKeyword.value = ''
  }
})

const filteredIcons = computed(() => {
  const kw = iconSearchKeyword.value.trim().toLowerCase()
  if (!kw) return allIconNames.value
  return allIconNames.value.filter((name) => name.toLowerCase().includes(kw))
})

const getIconComponent = (name) => (name ? iconMap.value[name] || null : null)

const handleSelectIcon = (name) => {
  menuForm.icon = name
  iconPopoverVisible.value = false
}

// 统一过滤搜索参数
const queryParams = reactive({
  menuName: '',
  status: null
})

// 弹窗状态与表单
const dialogVisible = ref(false)
const dialogTitle = ref('新增菜单')
const menuForm = reactive({
  id: null,
  parentId: null,
  name: '',
  title: '',
  path: '',
  component: '',
  icon: '',
  sortNum: 0,
  isHidden: 0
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

const selectableParentMenuOptions = computed(() => {
  if (menuForm.id == null) return parentMenuOptions.value
  return markDisabledSelfAndChildren(parentMenuOptions.value, menuForm.id)
})

// 表单校验
const menuRules = reactive({
  title: [{ required: true, message: '请输入左侧导航栏显示的文字', trigger: 'blur' }],
  name: [{ required: true, message: '请输入唯一的路由名称', trigger: 'blur' }],
  path: [{ required: true, message: '请输入路由路径', trigger: 'blur' }],
  sortNum: [{ required: true, message: '请输入排序数字', trigger: 'blur' }]
})

const hasNonCommonIcon = (list = []) => {
  for (const item of list) {
    if (item?.icon && !iconMap.value[item.icon]) return true
    if (item?.children?.length && hasNonCommonIcon(item.children)) return true
  }
  return false
}

const setTableExpanded = (expanded) => {
  if (isExpandAll.value === expanded) return
  refreshTable.value = false
  isExpandAll.value = expanded
  nextTick(() => {
    refreshTable.value = true
  })
}

// 获取全量嵌套菜单路由树
const fetchMenuTree = async () => {
  loading.value = true
  try {
    const params = {
      menuName: queryParams.menuName.trim() || undefined,
      status: queryParams.status !== null && queryParams.status !== '' ? queryParams.status : undefined
    }
    const res = await getMenuTreeListAPI(params)
    menuTreeList.value = res || []
    if (hasNonCommonIcon(menuTreeList.value)) {
      ensureAllIconsLoaded()
    }
    // 有筛选条件时自动展开，便于直接看到深层匹配项
    if (params.menuName || params.status !== undefined) {
      setTableExpanded(true)
    }
  } catch (error) {
    console.error('加载系统菜单树失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchParentMenuTree = async () => {
  try {
    const res = await getParentMenuTreeAPI()
    parentMenuOptions.value = res || []
  } catch (error) {
    console.error('加载上级菜单数据源失败:', error)
  }
}

const handleQuery = () => {
  fetchMenuTree()
}

const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.menuName = ''
  queryParams.status = null
  fetchMenuTree()
}

const toggleExpandAll = () => {
  setTableExpanded(!isExpandAll.value)
}

// 打开新增菜单弹框
const handleAddMenu = async (parentRow) => {
  dialogTitle.value = '新增菜单'
  await fetchParentMenuTree()

  menuForm.id = null
  menuForm.parentId = parentRow ? parentRow.id : null
  menuForm.name = ''
  menuForm.title = ''
  menuForm.path = ''
  menuForm.component = ''
  menuForm.icon = ''
  menuForm.sortNum = 10
  menuForm.isHidden = 0

  dialogVisible.value = true
}

// 打开编辑菜单弹框
const handleEditMenu = async (row) => {
  dialogTitle.value = '编辑菜单'
  await fetchParentMenuTree()

  menuForm.id = row.id
  menuForm.parentId = row.parentId === 0 ? null : row.parentId
  menuForm.name = row.name
  menuForm.title = row.title
  menuForm.path = row.path
  menuForm.component = row.component
  menuForm.icon = row.icon
  menuForm.sortNum = row.sortNum
  menuForm.isHidden = row.isHidden

  dialogVisible.value = true
}

// 提交保存菜单表单
const submitMenuForm = () => {
  if (!menuFormRef.value || submitLoading.value) return
  menuFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const postData = { ...menuForm }
        if (postData.parentId === null || postData.parentId === undefined) {
          postData.parentId = 0
        }
        await saveOrUpdateMenuAPI(postData)
        ElMessage.success(`${dialogTitle.value}成功`)
        dialogVisible.value = false
        fetchMenuTree()
        appStore.fetchMyMenus(true).catch(() => {})
      } catch (error) {
        console.error('保存菜单配置失败:', error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 安全级联物理删除
const handleDeleteMenu = (row) => {
  if (deletingId.value === row.id) return
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `警告：确定要永久删除菜单「${row.title}」吗？`),
        h('p', { style: 'margin: 0; color: var(--el-color-danger); font-weight: bold;' }, '[高危级联动作]：如果该菜单包含下级子项，该删除操作将会一并递归清理其下的所有子菜单和后代路由，请务必核对谨慎操作！')
      ]),
      '权限配置安全警告',
      {
        confirmButtonText: '确定递归级联删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    deletingId.value = row.id
    try {
      await deleteMenuAPI(row.id)
      ElMessage.success('菜单及其所有子后代项已成功移除')
      await fetchMenuTree()
      appStore.fetchMyMenus(true).catch(() => {})
    } catch (error) {
      console.error('删除菜单路由失败:', error)
    } finally {
      deletingId.value = null
    }
  }).catch(() => {})
}

onMounted(() => {
  fetchMenuTree()
})
</script>

<style scoped>
.menu-manager-container {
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

.select-all {
  user-select: all;
}

.component-text {
  font-family: monospace;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
}

.menu-table-icon {
  font-size: 18px;
  vertical-align: middle;
  color: var(--el-text-color-regular);
}

.text-placeholder {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.selected-icon-preview {
  color: var(--el-color-primary);
  font-size: 16px;
}

.icon-picker-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.icon-picker-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-count-text {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

.icon-picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
  gap: 6px;
  max-height: 280px;
  overflow-y: auto;
  padding: 2px;
}

.icon-grid-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 4px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  color: var(--el-text-color-regular);
  transition: all 0.15s ease;
}

.icon-grid-item:hover {
  background-color: var(--el-fill-color-light);
  border-color: var(--el-border-color);
  color: var(--el-color-primary);
}

.icon-grid-item.is-active {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}

.grid-icon {
  font-size: 18px;
}

.grid-icon-name {
  font-size: 11px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-empty {
  text-align: center;
  padding: 24px 0;
  font-size: 13px;
  color: var(--el-text-color-placeholder);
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
