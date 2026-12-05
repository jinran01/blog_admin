<template>
  <div class="category-manager-container">
    <!-- 顶部条件搜索区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="分类名称" prop="categoryName">
          <el-input
              v-model="queryParams.categoryName"
              placeholder="请输入分类名称"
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

    <!-- 工具栏与数据表格区域 -->
    <el-card class="table-card" shadow="never" style="margin-top: 16px">
      <!-- 顶部操作按钮 -->
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="primary"
              :icon="Plus"
              class="publish-btn"
              @click="handleAddCategory"
          >
            新增分类
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-button :icon="Refresh" circle @click="fetchCategoryList" />
        </div>
      </div>

      <!-- 分类数据展示表格 -->
      <el-table
          v-loading="loading"
          :data="categoryList"
          style="width: 100%"
          border
          stripe
      >
<!--        <el-table-column label="分类ID" prop="id" width="100" align="center" />-->
        <el-table-column label="序号" type="index" width="70" align="center" />
        <el-table-column label="分类名称" prop="categoryName" min-width="180">
          <template #default="{ row }">
            <span class="category-name-text">{{ row.categoryName }}</span>
          </template>
        </el-table-column>

        <el-table-column label="创建时间" prop="createTime" width="220" align="center">
          <template #default="{ row }">
            <span>{{ row.createTime }}</span>
          </template>
        </el-table-column>

        <el-table-column label="最后修改时间" prop="updateTime" width="220" align="center">
          <template #default="{ row }">
            <span>{{ row.updateTime || '-' }}</span>
          </template>
        </el-table-column>

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="200" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="warning" link :icon="Edit" @click="handleEditCategory(row)">
              编辑
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleDeleteCategory(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页控制栏 -->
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

    <!-- 分类新增/编辑弹窗 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="450px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="categoryFormRef"
          :model="categoryForm"
          :rules="categoryRules"
          label-position="top"
          @submit.prevent="submitCategoryForm"
      >
        <el-form-item label="分类名称" prop="categoryName" required>
          <el-input
              v-model="categoryForm.categoryName"
              placeholder="请输入唯一的分类名称，首尾空格将自动修剪"
              maxlength="30"
              show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitCategoryForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, h } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete } from '@element-plus/icons-vue'

// 🎯 导入分类相关的 API 模块
import {
  getCategoryPageAPI,
  saveOrUpdateCategoryAPI,
  deleteCategoryAPI,
  getCategoryListAPI
} from '@/api/category'
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const queryFormRef = ref(null)
const categoryFormRef = ref(null)

// 响应式状态控制
const loading = ref(false)
const submitLoading = ref(false)
const categoryList = ref([])
const total = ref(0)

// 全量分类名称暂存库（用于前端实时查重，不区分大小写）
const allCategoryNames = ref([])
// 正在编辑的分类原始名称（编辑时排除自身名称干预校验）
let editingOriginalName = ''

// 🎯 核心：前端分类重名自定义即时校验
const validateUniqueCategoryName = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入分类名称'))
  }
  const trimmedValue = value.trim()

  // 如果是编辑模式且未更改名称，直接放行
  if (editingOriginalName && trimmedValue.toLowerCase() === editingOriginalName.toLowerCase()) {
    return callback()
  }

  // 匹配系统全量分类库进行去重比对
  const isDuplicate = allCategoryNames.value.some(
      item => item.categoryName.toLowerCase() === trimmedValue.toLowerCase()
  )

  if (isDuplicate) {
    callback(new Error('该分类名称已存在，请尝试其他名称'))
  } else {
    callback()
  }
}

// 弹窗表单控制
const dialogVisible = ref(false)
const dialogTitle = ref('新增分类')
const categoryForm = reactive({
  id: null,
  categoryName: ''
})

// 表单前端规则验证
const categoryRules = reactive({
  categoryName: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 1, max: 20, message: '分类名称长度应在 1 至 20 个字符之间', trigger: 'blur' },
    { validator: validateUniqueCategoryName, trigger: ['blur', 'change'] } // 双向即时去重校验
  ]
})

// 统一过滤条件，与后端的 CategoryQueryParam 完美匹配
const queryParams = reactive({
  current: 1,
  size: 10,
  categoryName: ''
})

// ================== 🎯 核心业务检索 ==================

// 分页拉取分类数据
const fetchCategoryList = async () => {
  loading.value = true
  try {
    const res = await getCategoryPageAPI(queryParams)
    categoryList.value = res.records || []
    total.value = res.total || 0
  } catch (error) {
    console.error('获取分类分页列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 获取系统全局不分页的分类集合（用于前端去重）
const fetchAllCategoryNames = async () => {
  try {
    const res = await getCategoryListAPI()
    allCategoryNames.value = res || []
  } catch (error) {
    console.error('获取全量分类失败:', error)
  }
}

// 查询操作
const handleQuery = () => {
  queryParams.current = 1
  fetchCategoryList()
}

// 重置操作
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.current = 1
  fetchCategoryList()
}

// 每页展现数变化
const handleSizeChange = (val) => {
  queryParams.size = val
  queryParams.current = 1
  fetchCategoryList()
}

// 页码变化
const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchCategoryList()
}

// ================== 🎯 弹窗操作与存储 ==================

// 打开新增分类弹窗
const handleAddCategory = () => {
  dialogTitle.value = '新增分类'
  editingOriginalName = '' // 清理编辑缓存
  categoryForm.id = null
  categoryForm.categoryName = ''
  dialogVisible.value = true
}

// 打开编辑分类弹窗
const handleEditCategory = (row) => {
  dialogTitle.value = '编辑分类'

  editingOriginalName = row.categoryName // 缓存原始名称防自冲突
  categoryForm.id = row.id
  categoryForm.categoryName = row.categoryName
  dialogVisible.value = true
}

// 提交保存或更新
const submitCategoryForm = () => {
  if (!categoryFormRef.value) return
  categoryFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        await saveOrUpdateCategoryAPI(categoryForm)
        ElMessage.success(`${dialogTitle.value}成功`)
        dialogVisible.value = false

        // 闭环刷新列表和比对库
        fetchCategoryList()
        fetchAllCategoryNames()
      } catch (error) {
        console.error(error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// ================== 🎯 安全删除分类 ==================

const handleDeleteCategory = (row) => {
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `警告：您确定要永久删除分类「${row.categoryName}」吗？`),
        h('p', { style: 'margin: 0; color: var(--el-color-danger); font-weight: bold;' }, '[安全限制]：删除分类属于高危物理操作，若该分类下依然绑定有发布中的文章，系统为了防止前台出现碎裂将强制拦截。')
      ]),
      '高危删除确认',
      {
        confirmButtonText: '确定物理删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      // 发送删除请求
      await deleteCategoryAPI(row.id)
      ElMessage.success('分类已安全移除')

      // 防空降级处理
      if (categoryList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }

      fetchCategoryList()
      fetchAllCategoryNames()
    } catch (error) {
      // 捕获后端 Service 抛出的异常（如：该分类下仍绑定有N篇文章，请先调整相关文章...）
      // request.js 响应拦截器通常会自动以 Message 或 Notify 展示给用户
      console.error('分类级联拦截异常:', error)
    }
  }).catch(() => {})
}

// 生命周期初始化
onMounted(() => {
  fetchCategoryList()
  fetchAllCategoryNames()
})
</script>

<style scoped>
/* ================== 🌈 整体框架美化 ================== */
.category-manager-container {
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

/* 按钮统一微动效 */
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

/* 文本与对齐优化 */
.category-name-text {
  font-weight: 600;
  color: var(--el-text-color-regular);
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 弹窗及页脚定制 */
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