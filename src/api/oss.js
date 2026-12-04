import request from '@/utils/request'

/**
 * MD5 秒传校验
 * @param {string} md5 32位小写文件 MD5
 * @param {'image'|'text'} bizType 业务类型
 */
export function checkOssFileAPI(md5, bizType = 'image') {
    return request({
        url: '/sys/oss/check',
        method: 'get',
        params: { md5, bizType },
        timeout: 2500 // 秒传校验采用短超时，超时直接降级走正常直传
    })
}

/**
 * 直传 OSS 成功后登记入库
 * @param {Object} data { fileMd5, fileKey, fileUrl, originalName, fileSize, contentType, bizType }
 */
export function recordOssFileAPI(data) {
    return request({
        url: '/sys/oss/record',
        method: 'post',
        data
    })
}

/**
 * 分页查询 OSS 素材列表
 * @param {Object} params { current, size, bizType, keyword }
 */
export function getOssFilePageAPI(params) {
    return request({
        url: '/sys/oss/page',
        method: 'get',
        params
    })
}

/**
 * 单条 / 批量删除 OSS 素材
 * @param {Array<number>} ids tb_oss_file 主键 ID 数组
 */
export function deleteOssFilesAPI(ids) {
    return request({
        url: '/sys/oss/delete',
        method: 'delete',
        data: ids
    })
}

/**
 * 一键同步 OSS 历史存量文件到数据库
 * @param {Object} [data] 可选 { prefixes: ['blog/images/', 'blog/texts/'] }
 */
export function syncOssFilesAPI(data) {
    return request({
        url: '/sys/oss/sync',
        method: 'post',
        data
    })
}

/**
 * 扫描未被任何业务引用的孤儿素材
 * @param {'image'|'text'|''} [bizType] 可选业务类型，不传查全部
 */
export function scanOrphanOssFilesAPI(bizType) {
    return request({
        url: '/sys/oss/orphans',
        method: 'get',
        params: bizType ? { bizType } : {},
        timeout: 60000 // 扫描包含拉取文章 .md 正文，适当放宽超时时间
    })
}
