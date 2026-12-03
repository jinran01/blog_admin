import axios from 'axios';
import { ElMessage } from 'element-plus';
import router from '@/router';

const service = axios.create({
    baseURL: '/api/v1',
    timeout: 10000
});

// 防并发 401 重复弹窗与跳转
let isHandlingUnauthorized = false;

// 判断是否为登录/认证类接口（返回 401 属于认证失败，而非 Token 过期）
const isAuthEndpoint = (config) => {
    const url = config?.url || '';
    return config?.skipAuthHandler === true || url.includes('/sys/login');
};

// 统一的登录态失效处理
const handleUnauthorized = (msg) => {
    if (isHandlingUnauthorized) return;
    isHandlingUnauthorized = true;

    localStorage.removeItem('blog_token');
    localStorage.removeItem('blog_userInfo');

    ElMessage.error(msg || '您的登录已过期或凭证失效，请重新登录');

    const redirect = () => {
        if (router && router.currentRoute.value.path !== '/login') {
            router.push('/login').finally(() => {
                isHandlingUnauthorized = false;
            });
        } else {
            isHandlingUnauthorized = false;
        }
    };
    redirect();
};

// 1. 请求拦截器
service.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('blog_token');
        // 登录接口不需要携带旧 Token
        if (token && !isAuthEndpoint(config)) {
            config.headers['Authorization'] = token;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// 2. 响应拦截器
service.interceptors.response.use(
    (response) => {
        const res = response.data;

        if (res.code === 200) {
            return res.data;
        }

        // 业务码 401 处理
        if (res.code === 401) {
            if (isAuthEndpoint(response.config)) {
                // 登录时账号密码错误等情况：直接展示后端提示
                ElMessage.error(res.message || '用户名或密码错误');
            } else {
                handleUnauthorized(res.message);
            }
            return Promise.reject(new Error(res.message || '未授权'));
        }

        ElMessage.error(res.message || '系统业务逻辑错误');
        return Promise.reject(new Error(res.message || 'Error'));
    },
    (error) => {
        if (error.response) {
            const { status, data } = error.response;
            const errMsg = data?.message;

            switch (status) {
                case 401:
                    if (isAuthEndpoint(error.config)) {
                        ElMessage.error(errMsg || '用户名或密码错误');
                    } else {
                        handleUnauthorized(errMsg);
                    }
                    break;
                case 403:
                    ElMessage.error(errMsg || '权限不足，拒绝访问');
                    break;
                case 500:
                    ElMessage.error(errMsg || '服务器内部错误');
                    break;
                default:
                    ElMessage.error(errMsg || `网络连接异常，状态码：${status}`);
            }
        } else {
            ElMessage.error('无法连接到服务器，请检查后端是否启动');
        }
        return Promise.reject(error);
    }
);

export default service;
