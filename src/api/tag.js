import request from '@/utils/request'

/**
 * 获取系统全量标签名称列表（通常用于发布文章页面的多选/搜索下拉框）
 * @returns {Promise<Array>} 标签名称String集合
 */
export function getTagsAPI() {
    return request({
        url: '/tag/list',
        method: 'get'
    })
}

/**
 * 分页查询系统标签列表（用于后台标签管理页面表格渲染）
 * @param {Object} params 包含 pageNum, pageSize, tagName
 */
export function getTagPageAPI(params) {
    return request({
        url: '/tag/page',
        method: 'get',
        params
    })
}

/**
 * 新增或更新标签
 * @param {Object} data 标签对象
 */
export function saveOrUpdateTagAPI(data) {
    return request({
        url: '/tag/save',
        method: 'post',
        data
    })
}

/**
 * 根据标签 ID 物理或逻辑删除标签
 * @param {Number} id 标签ID
 */
export function deleteTagAPI(id) {
    return request({
        url: `/tag/${id}`,
        method: 'delete'
    })
}