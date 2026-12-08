import request from '@/utils/request';

/**
 * 用户登录 API
 * @returns Promise 对象
 * @param param
 */
export function getUserListAPI(param) {
    return request({
        url: `/sys/user/list`,
        method: 'get',
        params:param
    });
}
/**
 * 分页获取用户列表
 * @param {Object} params 过滤查询参数 (pageNum, pageSize, username, status)
 * @returns {Promise<Object>} 返回分页数据大对象 (IPage)
 */
export function getUserPageAPI(params) {
    return request({
        url: '/sys/user/list',
        method: 'get',
        params
    })
}

/**
 * 🎯 新增：重置指定用户的登录密码
 * @param {Number} id 用户ID
 * @param {String} password 新密码明文
 * @returns {Promise<any>}
 */
export function resetUserPasswordAPI(id, password) {
    return request({
        url: '/sys/user/password/reset',
        method: 'put',
        data: {
            id,
            password
        }
    })
}
/**
 * 新增或修改保存用户信息
 * @param {Object} data 用户表单实体数据 (id, username, nickname, password, avatar, roleId)
 * @returns {Promise<any>}
 */
export function saveOrUpdateUserAPI(data) {
    return request({
        url: '/sys/user/update',
        method: 'post',
        data
    })
}

/**
 * 根据用户 ID 物理/逻辑注销删除用户
 * @param {Number} id 用户ID
 * @returns {Promise<any>}
 */
export function deleteUserAPI(id) {
    return request({
        url: `/sys/user/${id}`,
        method: 'delete'
    })
}

/**
 * 快速修改用户启用或禁用状态
 * @param {Number} id 用户ID
 * @param {Number} status 目标状态值 (1:正常, 0:禁用)
 * @returns {Promise<any>}
 */
export function changeUserStatusAPI(id, status) {
    return request({
        url: `/sys/user/${id}/status/${status}`,
        method: 'put',
    })
}

/**
 * 管理员强制踢出指定用户的在线会话（Sa-Token kickout）
 * @param {Number} id 目标用户ID
 * @returns {Promise<Boolean>}
 */
export function kickoutUserAPI(id) {
    return request({
        url: `/sys/user/${id}/kickout`,
        method: 'post'
    })
}
/**
 * 获取当前登录用户的详细个人资料
 * @returns {Promise<Object>} 用户详细资料
 */
export function getUserProfileAPI() {
    return request({
        url: '/sys/user/profile',
        method: 'get'
    })
}

/**
 * 更新当前登录用户的个人基本资料
 * @param {Object} data 包含昵称、头像、手机号、邮箱等属性
 */
export function updateProfileAPI(data) {
    return request({
        url: '/sys/user/profile/update',
        method: 'post',
        data
    })
}

/**
 * 安全修改个人密码
 * @param {Object} data 包含 oldPassword（原密码）、newPassword（新密码）
 */
export function updatePasswordAPI(data) {
    return request({
        url: '/sys/user/profile/password',
        method: 'post',
        data
    })
}

/**
 * 第三方登录用户首次设置登录账号与初始密码（免原密码）
 * @param {Object} data { username?: string, newPassword: string }
 */
export function setupInitialCredentialsAPI(data) {
    return request({
        url: '/sys/user/profile/credentials',
        method: 'post',
        data
    })
}

/**
 * 发送换绑/绑定邮箱验证码（6位数字，60s频控，5分钟有效）
 * @param {String} email 目标新邮箱
 */
export function sendEmailCodeAPI(email) {
    return request({
        url: '/sys/user/profile/email/code',
        method: 'post',
        data: { email }
    })
}

/**
 * 校验验证码并更新当前用户密保邮箱
 * @param {Object} data { email, code }
 */
export function updateProfileEmailAPI(data) {
    return request({
        url: '/sys/user/profile/email',
        method: 'post',
        data
    })
}

