<template>
  <div class="tag-manager-container">
    <!-- 顶部条件搜索区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="标签名称" prop="tagName">
          <el-input
              v-model="queryParams.tagName"
              placeholder="请输入标签名称"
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
              @click="handleAddTag"
          >
            新增标签
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-button :icon="Refresh" circle @click="fetchTagList" />
        </div>
      </div>

      <!-- 标签数据展示表格 -->
      <el-table
          v-loading="loading"
          :data="tagList"
          style="width: 100%"
          border
          stripe
      >
<!--        <el-table-column label="标签ID" prop="id" width="100" align="center" />-->
        <el-table-column label="序号" type="index" width="70" align="center" />
        <el-table-column label="标签名称" prop="tagName" min-width="180">
          <template #default="{ row }">
            <el-tag effect="light" class="tag-display" round>
              {{ row.tagName }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="创建时间" prop="createTime" width="220" align="center">
          <template #default="{ row }">
            <span>{{ row.createTime }}</span>
          </template>
        </el-table-column>

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="200" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="warning" link :icon="Edit" @click="handleEditTag(row)">
              编辑
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleDeleteTag(row)">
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

    <!-- 标签新增/编辑弹窗 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="450px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="tagFormRef"
          :model="tagForm"
          :rules="tagRules"
          label-position="top"
          @submit.prevent="submitTagForm"
      >
        <el-form-item label="标签名称" prop="tagName" required>
          <el-input
              v-model="tagForm.tagName"
              placeholder="请输入唯一的标签名称，首尾空格将自动修剪"
              maxlength="30"
              show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitTagForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete } from '@element-plus/icons-vue'

// 🎯 导入前端标签 API 模块，加入 getTagsAPI 用于获取全量标签比对
import { getTagPageAPI, saveOrUpdateTagAPI, deleteTagAPI, getTagsAPI } from '@/api/tag'
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const queryFormRef = ref(null)
const tagFormRef = ref(null)

// 响应式状态控制
const loading = ref(false)
const submitLoading = ref(false)
const tagList = ref([])
const total = ref(0)

// 全量标签名称暂存库（用于实时查重比对）
const allTagNames = ref([])
// 正在编辑的标签原始名称（用于编辑时排除自身的重名校验干扰）
let editingOriginalName = ''

// 🎯 核心：前端重名自定义校验逻辑
const validateUniqueTagName = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入标签名称'))
  }
  const trimmedValue = value.trim()

  // 编辑状态下，如果用户没有修改名称，直接通过校验
  if (editingOriginalName && trimmedValue.toLowerCase() === editingOriginalName.toLowerCase()) {
    return callback()
  }

  // 比对全局标签库，进行不区分大小写的去重校验
  const isDuplicate = allTagNames.value.some(
      name => name.toLowerCase() === trimmedValue.toLowerCase()
  )

  if (isDuplicate) {
    callback(new Error('该标签名称已存在，请勿重复创建'))
  } else {
    callback()
  }
}

// 弹窗表单状态控制
const dialogVisible = ref(false)
const dialogTitle = ref('新增标签')
const tagForm = reactive({
  id: null,
  tagName: ''
})

// 表单前端规则验证
const tagRules = reactive({
  tagName: [
    { required: true, message: '请输入标签名称', trigger: 'blur' },
    { min: 1, max: 20, message: '标签长度应在 1 至 20 个字符之间', trigger: 'blur' },
    { validator: validateUniqueTagName, trigger: ['blur', 'change'] } // 🎯 挂载查重校验器，支持失焦与实时输入变更校验
  ]
})

// 查询检索条件（完美契合后端的 TagQueryParam）
const queryParams = reactive({
  current: 1,
  size: 10,
  tagName: ''
})

// ================== 🎯 核心业务检索 ==================

// 获取分页标签数据列表
const fetchTagList = async () => {
  loading.value = true
  try {
    const res = await getTagPageAPI(queryParams)
    tagList.value = res.records || []
    total.value = res.total || 0
  } catch (error) {
    console.error('获取标签分页列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 获取全量已存在的标签名（用于前端实时查重，不分页）
const fetchAllTagNames = async () => {
  try {
    const res = await getTagsAPI()
    allTagNames.value = res || []
  } catch (error) {
    console.error('加载系统全局标签名失败:', error)
  }
}

// 检索查询
const handleQuery = () => {
  queryParams.current = 1
  fetchTagList()
}

// 重置查询
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.current = 1
  fetchTagList()
}

// 每页展现数发生变化
const handleSizeChange = (val) => {
  queryParams.size = val
  queryParams.current = 1
  fetchTagList()
}

// 当前页发生变化
const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchTagList()
}

// ================== 🎯 弹窗增改操作 ==================

// 打开新增弹窗
const handleAddTag = () => {
  dialogTitle.value = '新增标签'
  editingOriginalName = '' // 清空编辑状态缓存
  tagForm.id = null
  tagForm.tagName = ''
  dialogVisible.value = true
}

// 打开编辑弹窗
const handleEditTag = (row) => {
  dialogTitle.value = '编辑标签'
  editingOriginalName = row.tagName // 缓存原始名称，防止编辑保存时校验自身重名
  tagForm.id = row.id
  tagForm.tagName = row.tagName
  dialogVisible.value = true
}

// 提交标签表单（新增/修改）
const submitTagForm = () => {
  if (!tagFormRef.value) return
  tagFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        // 调用后端 saveOrUpdate 接口
        await saveOrUpdateTagAPI(tagForm)
        ElMessage.success(`${dialogTitle.value}成功`)
        dialogVisible.value = false

        // 🎯 成功后，同步更新分页数据和全局去重缓存库
        fetchTagList()
        fetchAllTagNames()
      } catch (error) {
        console.error(error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// ================== 🎯 级联物理删除 ==================

// 删除特定标签项
const handleDeleteTag = (row) => {
  ElMessageBox.confirm(
      `警告：确定要永久删除标签「${row.tagName}」吗？该删除动作属于级联物理删除，会同步切断与其绑定文章的全部标签映射关系！`,
      '高危安全警示',
      {
        confirmButtonText: '确定物理删除',
        cancelButtonText: '取消',
        type: 'warning',
        buttonSize: 'default'
      }
  ).then(async () => {
    try {
      await deleteTagAPI(row.id)
      ElMessage.success('标签已成功安全移除，关联关系已解除')
      // 容错降级
      if (tagList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }

      // 🎯 删除成功后刷新分页数据和全量查重库
      fetchTagList()
      fetchAllTagNames()
    } catch (error) {
      console.error('标签级联删除失败:', error)
    }
  }).catch(() => {})
}

// 页面挂载初始化
onMounted(() => {
  fetchTagList()
  fetchAllTagNames() // 🎯 初始化载入全量标签库
})
</script>

<style scoped>
/* ================== 🌈 容器与布局美化 ================== */
.tag-manager-container {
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

/* 按钮微动效与样式适配 */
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

/* 标签样式优化 */
.tag-display {
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 500;
  border-radius: 20px;
  letter-spacing: 0.5px;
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