import request from '@/utils/request'

/**
 * 获取全量分类列表（不分页，通常用于下拉框选择）
 * @returns {Promise<Array>} 分类VO集合
 */
export function getCategoryListAPI() {
    return request({
        url: '/category/list',
        method: 'get'
    })
}

/**
 * 分页查询分类列表（用于分类管理页面后台表格渲染）
 * @param {Object} params 包含 pageNum, pageSize, name
 */
export function getCategoryPageAPI(params) {
    return request({
        url: '/category/page',
        method: 'get',
        params
    })
}

/**
 * 新增或更新分类信息
 * @param {Object} data 分类实体DTO对象
 */
export function saveOrUpdateCategoryAPI(data) {
    return request({
        url: '/category/save',
        method: 'post',
        data
    })
}

/**
 * 根据分类 ID 删除分类
 * @param {Number} id 分类ID
 */
export function deleteCategoryAPI(id) {
    return request({
        url: `/category/${id}`,
        method: 'delete'
    })
}