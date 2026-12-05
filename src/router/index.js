import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAppStore } from '@/store/app'
import { useUserStore } from '@/store/user'
import { useTabsStore } from '@/store/tabs'
import { useTodoStore } from '@/store/todo'
import { startProgress, doneProgress } from '@/utils/progress'

// 1. 静态路由：所有人（包括未登录）都可以直接访问的基础页面
const constantRoutes = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('@/views/login/index.vue'),
        meta: { title: '系统登录' }
    },
    {
        path: '/',
        name: 'Layout', // 后台外壳容器
        component: () => import('@/views/layout/index.vue'),
        children: [
            // 动态获取的子路由（如仪表盘、文章列表、用户管理）会注入到这里
        ]
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes: constantRoutes
})

// ================= 核心：动态路由解析机制 =================

// 获取 views 目录下所有的 .vue 文件，Vite 会自动懒加载打包
const modules = import.meta.glob('../views/**/*.vue')

// 标记动态路由是否已经加载过，防止死循环请求
let isDynamicRoutesLoaded = false
// 记录已注入的动态路由名称，登出或切换账号时统一清理
const dynamicRouteNames = []
// 记录当前用户可访问的默认首页路径（优先 /dashboard，否则取第一个有效动态路由）
let defaultHomePath = ''

// 重置动态路由（登出 / 401 失效时调用，防止切换账号残留上一用户的路由权限）
export function resetDynamicRoutes() {
    while (dynamicRouteNames.length > 0) {
        const name = dynamicRouteNames.pop()
        if (router.hasRoute(name)) {
            router.removeRoute(name)
        }
    }
    if (router.hasRoute('NotFound')) {
        router.removeRoute('NotFound')
    }
    isDynamicRoutesLoaded = false
    defaultHomePath = ''
    try {
        useAppStore().clearSystemState()
        useTabsStore().resetTabs()
        useTodoStore().resetTodo()
    } catch {
        // Pinia 尚未初始化时安全忽略
    }
}

// 将后端返回的菜单树，解析并挂载到路由容器中
function addDynamicRoutes(menuList) {
    let firstValidPath = ''
    let hasDashboard = false

    const walk = (list) => {
        list.forEach(menu => {
            // 如果是叶子节点（真正有页面的菜单），并且后端配了 component 路径
            if (menu.component && menu.component !== 'Layout') {
                const compPath = menu.component.replace(/^\/+/, '')
                const componentFn = modules[`../${compPath}.vue`]

                if (componentFn) {
                    const routeName = menu.name || menu.path.replace(/\//g, '_')
                    const route = {
                        path: menu.path,
                        name: routeName,
                        component: componentFn,
                        meta: {
                            title: menu.title,
                            icon: menu.icon
                        }
                    }
                    router.addRoute('Layout', route)
                    dynamicRouteNames.push(routeName)

                    if (!firstValidPath && menu.path) {
                        firstValidPath = menu.path
                    }
                    if (menu.path === '/dashboard') {
                        hasDashboard = true
                    }
                } else {
                    console.error(`前端未找到页面组件: src/${compPath}.vue，已跳过该路由注入。`)
                }
            }

            if (menu.children && menu.children.length > 0) {
                walk(menu.children)
            }
        })
    }

    walk(menuList || [])
    defaultHomePath = hasDashboard ? '/dashboard' : firstValidPath
}

// ================= 路由全局守卫 (拦截器) =================

router.beforeEach(async (to, from, next) => {
    startProgress()
    const token = localStorage.getItem('blog_token')

    if (to.meta.title) {
        document.title = `${to.meta.title} - 博客管理系统`
    }

    if (token) {
        if (to.path === '/login') {
            next({ path: '/' })
        } else {
            if (isDynamicRoutesLoaded) {
                if (to.path === '/' && defaultHomePath) {
                    next({ path: defaultHomePath, replace: true })
                } else {
                    next()
                }
            } else {
                try {
                    const appStore = useAppStore()
                    const menuList = await appStore.fetchMyMenus(true)

                    // 执行动态路由解析与注入
                    addDynamicRoutes(menuList)

                    // 所有的动态菜单挂载完毕后，最后追加 404 兜底路由
                    router.addRoute({
                        path: '/:pathMatch(.*)*',
                        name: 'NotFound',
                        component: () => import('@/views/error/404.vue'),
                        meta: { title: '404 页面不存在' }
                    })

                    isDynamicRoutesLoaded = true

                    // 访问根路径时重定向至当前用户默认首页，避免无 /dashboard 权限时落入 404
                    if (to.path === '/' && defaultHomePath) {
                        next({ path: defaultHomePath, replace: true })
                    } else {
                        next({ path: to.fullPath, replace: true })
                    }
                } catch (error) {
                    console.error('动态路由加载失败', error)
                    try {
                        useUserStore().clearAuth()
                    } catch {
                        localStorage.removeItem('blog_token')
                        localStorage.removeItem('blog_userInfo')
                    }
                    resetDynamicRoutes()
                    ElMessage.error('获取权限失败，请重新登录')
                    next({
                        path: '/login',
                        query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {}
                    })
                }
            }
        }
    } else {
        if (to.path === '/login') {
            next()
        } else {
            next({
                path: '/login',
                query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {}
            })
        }
    }
})

router.afterEach(() => {
    doneProgress()
})

router.onError(() => {
    doneProgress()
})

export default router
