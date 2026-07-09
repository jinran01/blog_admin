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