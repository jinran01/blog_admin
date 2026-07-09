import axios from 'axios';
import { ElMessage } from 'element-plus';
import router from '@/router'; // 🎯 引入前端路由，实现精确优雅跳转，避免 reload() 带来的闪烁或死循环

// 1. 创建 Axios 实例
const service = axios.create({
    baseURL: '/api/v1',
    timeout: 10000
});

// 提取统一的登出跳转逻辑（避免重复代码）
const handleUnauthorized = () => {
    localStorage.removeItem('blog_token');
    localStorage.removeItem('blog_userInfo');

    ElMessage.error('您的登录已过期或凭证失效，请重新登录');

    // 🎯 优先使用 vue-router 精确重定向到登录页
    if (router) {
        router.push('/login');
    } else {
        window.location.href = '/login'; // 备用方案
    }
};

// 2. 请求拦截器
service.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('blog_token');
        if (token) {
            config.headers['Authorization'] = token;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 3. 响应拦截器
service.interceptors.response.use(
    (response) => {
        const res = response.data; // 获取后端统一返回体 Result

        // 情况 A：业务成功
        if (res.code === 200) {
            return res.data;
        }

        // 🎯 防线一：处理后端返回 HTTP 200 成功，但业务 JSON 里面是 401 (未登录/凭证失效) 的情况
        if (res.code === 401) {
            handleUnauthorized();
            return Promise.reject(new Error(res.message || '未授权'));
        }

        // 处理其他业务报错
        ElMessage.error(res.message || '系统业务逻辑错误');
        return Promise.reject(new Error(res.message || 'Error'));
    },
    (error) => {
        // 🎯 防线二：处理后端拦截器抛出的非 200 HTTP 状态码错误
        if (error.response) {
            const status = error.response.status;
            const data = error.response.data;

            switch (status) {
                case 401: // HTTP 标准 401 未授权
                    handleUnauthorized();
                    break;
                case 403:
                    ElMessage.error(data.message || '权限不足，拒绝访问');
                    break;
                case 500:
                    // 💡 注意：如果后端未配置好 ExceptionHandler，未登录可能会变成 500，这里需要根据后端提示检查
                    ElMessage.error(data.message || '服务器内部错误');
                    break;
                default:
                    ElMessage.error('网络连接异常，状态码：' + status);
            }
        } else {
            ElMessage.error('无法连接到服务器，请检查后端是否启动');
        }
        return Promise.reject(error);
    }
);

export default service;