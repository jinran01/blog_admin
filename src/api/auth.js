import request from '@/utils/request';

/**
 * 用户登录 API
 * @param {Object} data 包含 username 和 password
 * @returns Promise 对象
 */
export function loginAPI(data) {
    return request({
        url: '/sys/login',
        method: 'post',
        data: data
    });
}

/**
 * 退出登录（注销服务端 Sa-Token 会话）
 * @returns Promise 对象
 */
export function logoutAPI() {
    return request({
        url: '/sys/logout',
        method: 'post',
        skipAuthHandler: true
    });
}