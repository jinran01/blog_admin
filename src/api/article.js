import request from '@/utils/request'

/**
 * 获取文章分类列表（用于下拉选择框）
 * 经过响应拦截器剥离后直接返回分类列表: List<CategoryVO>
 */
export function getCategoryListAPI() {
    return request({
        url: '/category/list',
        method: 'get'
    })
}
/**
 * 🎯 新增：保存或更新文章草稿
 * @param {Object} data 包含文章标题、OSS正文相对路径、分类、封面图、摘要、标签
 * @returns {Promise<Long>} 返回草稿保存成功后的文章ID
 */
export function saveDraftAPI(data) {
    return request({
        url: '/article/draft',
        method: 'post',
        data
    })
}
/**
 * 发布或修改保存文章
 * @param {Object} data 包含文章标题、OSS正文相对路径、分类、封面图、摘要、标签
 * @returns {Promise<Long>} 返回保存成功后的文章ID
 */
export function publishArticleAPI(data) {
    return request({
        url: '/article/publish',
        method: 'post',
        data
    })
}

/**
 * 根据文章 ID 获取文章详细属性及正文相对路径
 * @param {Number} id 文章ID
 * @returns {Promise<Object>} 返回文章的表单反显模型数据
 */
export function getArticleDetailAPI(id) {
    return request({
        url: `/article/detail/${id}`,
        method: 'get'
    })
}

/**
 * 根据文章 ID 获取文章详细属性及正文相对路径
 * @param {param} param 查询条件
 * @returns {Promise<Object>} 返回文章的列表
 */
export function getArticleListAPI(param) {
    return request({
        url: `/article/list`,
        method: 'get',
        params:param
    })
}
/**
 * 单篇移入回收站（逻辑软删除，可恢复）
 * @param {Number} id 文章ID
 */
export function deleteArticleAPI(id) {
    return request({
        url: `/article/delete/${id}`,
        method: 'delete',
    })
}

/**
 * 批量移入回收站（逻辑软删除，可恢复）
 * @param {Array<Number>} ids 文章 ID 数组
 */
export function batchDeleteArticlesAPI(ids) {
    return request({
        url: '/article/delete/batch',
        method: 'delete',
        data: ids
    })
}

/**
 * 单篇从回收站恢复（原已发布文章会自动重建 ES 索引）
 * @param {Number} id 文章ID
 */
export function restoreArticleAPI(id) {
    return request({
        url: `/article/restore/${id}`,
        method: 'put'
    })
}

/**
 * 批量从回收站恢复
 * @param {Array<Number>} ids 文章 ID 数组
 */
export function batchRestoreArticlesAPI(ids) {
    return request({
        url: '/article/restore/batch',
        method: 'put',
        data: ids
    })
}

/**
 * 单篇彻底清除（物理删除，不可逆，仅限回收站中的文章）
 * @param {Number} id 文章ID
 */
export function purgeArticleAPI(id) {
    return request({
        url: `/article/purge/${id}`,
        method: 'delete'
    })
}

/**
 * 批量彻底清除（物理删除，不可逆）
 * @param {Array<Number>} ids 文章 ID 数组
 */
export function batchPurgeArticlesAPI(ids) {
    return request({
        url: '/article/purge/batch',
        method: 'delete',
        data: ids
    })
}

/**
 * 快捷切换文章发布/草稿状态
 * @param {Number} id 文章ID
 * @param {Number} status 0:草稿 / 1:发布
 */
export function updateArticleStatusAPI(id, status) {
    return request({
        url: `/article/${id}/status/${status}`,
        method: 'put'
    })
}

/**
 * 快捷切换文章置顶状态
 * @param {Number} id 文章ID
 * @param {Number} isTop 0:取消置顶 / 1:置顶
 */
export function updateArticleTopAPI(id, isTop) {
    return request({
        url: `/article/${id}/top/${isTop}`,
        method: 'put'
    })
}