import axios from 'axios';
import { ElMessage } from 'element-plus';
import router, { resetDynamicRoutes } from '@/router';
import { useUserStore } from '@/store/user';
import { normalizeDateTimeFields } from '@/utils/date';

const service = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
    timeout: 10000
});

// 防并发 401 重复弹窗与跳转
let isHandlingUnauthorized = false;

// 并发错误提示节流，避免同一时间多个请求失败刷屏弹窗
let lastErrorMsg = '';
let lastErrorTime = 0;
const ERROR_THROTTLE_MS = 1500;

const showErrorMessage = (msg) => {
    const now = Date.now();
    if (msg === lastErrorMsg && now - lastErrorTime < ERROR_THROTTLE_MS) {
        return;
    }
    lastErrorMsg = msg;
    lastErrorTime = now;
    ElMessage.error(msg);
};

// 判断是否为登录接口（不附带旧 Token，返回 401 属于账密校验失败）
const isLoginEndpoint = (config) => {
    const url = config?.url || '';
    return url.includes('/sys/login');
};

// 判断是否跳过全局 401 重定向与错误弹窗（如退出登录 /sys/logout 仍需携带 Token 注销服务端会话）
const shouldSkipAuthHandler = (config) => config?.skipAuthHandler === true;

// 统一的登录态失效处理
const handleUnauthorized = (msg) => {
    if (isHandlingUnauthorized) return;
    isHandlingUnauthorized = true;

    try {
        useUserStore().clearAuth();
    } catch {
        localStorage.removeItem('blog_token');
        localStorage.removeItem('blog_userInfo');
    }
    resetDynamicRoutes();

    showErrorMessage(msg || '您的登录已过期或凭证失效，请重新登录');

    const currentRoute = router?.currentRoute?.value;
    if (router && currentRoute?.path !== '/login') {
        const redirect = currentRoute?.fullPath;
        router
            .push({
                path: '/login',
                query: redirect && redirect !== '/' ? { redirect } : {}
            })
            .finally(() => {
                isHandlingUnauthorized = false;
            });
    } else {
        isHandlingUnauthorized = false;
    }
};

// 1. 请求拦截器
service.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('blog_token');
        if (token && !isLoginEndpoint(config)) {
            config.headers['Authorization'] = token;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// 2. 响应拦截器
service.interceptors.response.use(
    (response) => {
        // 文件流下载直接透传完整响应，避免按 JSON 业务码解析报错
        const responseType = response.config?.responseType;
        if (responseType === 'blob' || responseType === 'arraybuffer') {
            return response;
        }

        const res = response.data;

        if (res.code === 200) {
            return normalizeDateTimeFields(res.data);
        }

        // 业务码 401 处理
        if (res.code === 401) {
            if (shouldSkipAuthHandler(response.config)) {
                return Promise.reject(new Error(res.message || '未授权'));
            }
            if (isLoginEndpoint(response.config)) {
                showErrorMessage(res.message || '用户名或密码错误');
            } else {
                handleUnauthorized(res.message);
            }
            return Promise.reject(new Error(res.message || '未授权'));
        }

        if (!shouldSkipAuthHandler(response.config)) {
            showErrorMessage(res.message || '系统业务逻辑错误');
        }
        return Promise.reject(new Error(res.message || 'Error'));
    },
    (error) => {
        if (axios.isCancel(error)) {
            return Promise.reject(error);
        }

        if (shouldSkipAuthHandler(error.config)) {
            return Promise.reject(error);
        }

        if (error.response) {
            const { status, data } = error.response;
            const errMsg = data?.message;

            switch (status) {
                case 401:
                    if (isLoginEndpoint(error.config)) {
                        showErrorMessage(errMsg || '用户名或密码错误');
                    } else {
                        handleUnauthorized(errMsg);
                    }
                    break;
                case 403:
                    showErrorMessage(errMsg || '权限不足，拒绝访问');
                    break;
                case 500:
                    showErrorMessage(errMsg || '服务器内部错误');
                    break;
                default:
                    showErrorMessage(errMsg || `网络连接异常，状态码：${status}`);
            }
        } else {
            showErrorMessage('无法连接到服务器，请检查后端是否启动');
        }
        return Promise.reject(error);
    }
);

export default service;
