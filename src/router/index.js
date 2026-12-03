import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAppStore } from '@/store/app'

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
        name: 'Layout', // 核心：这是后台外壳容器
        component: () => import('@/views/layout/index.vue'), // ⚠️ 修改点：将外壳专属为一个独立的 layout 页面
        redirect: '/dashboard', // 登录后默认重定向到首页
        children: [
            // 动态获取的子路由（如文章列表、用户管理）稍后会被注入到这里！
        ]
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes: constantRoutes
})

// ================= 核心：动态路由解析机制 =================

// 获取 views 目录下所有的 .vue 文件，Vite 会自动帮我们懒加载打包
const modules = import.meta.glob('../views/**/*.vue')

// 标记动态路由是否已经加载过，防止死循环请求
let isDynamicRoutesLoaded = false
// 记录已注入的动态路由名称，登出或切换账号时统一清理
const dynamicRouteNames = []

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
    try {
        useAppStore().clearSystemState()
    } catch {
        // Pinia 尚未初始化时安全忽略
    }
}

// 将后端返回的菜单树，解析并挂载到路由容器中
function addDynamicRoutes(menuList) {
    menuList.forEach(menu => {
        // 如果有子菜单，递归解析
        if (menu.children && menu.children.length > 0) {
            addDynamicRoutes(menu.children)
        }

        // 如果是叶子节点（真正有页面的菜单），并且后端配了 component 路径
        if (menu.component && menu.component !== 'Layout') {
            // 容错处理：去掉首部可能多余的斜杠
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
                // 动态将这个页面注入到 'Layout' 容器的 children 中
                router.addRoute('Layout', route)
                dynamicRouteNames.push(routeName)
            } else {
                console.error(`前端未找到页面组件: src/${compPath}.vue，已跳过该路由注入。`)
            }
        }
    })
}

// ================= 路由全局守卫 (拦截器) =================

router.beforeEach(async (to, from, next) => {
    // const token = Cookie.get
    const token = localStorage.getItem('blog_token')
    // const token = Cookies.get('blog_token') ? Cookies.get('blog_token'):localStorage.getItem('blog_token')

    if (to.meta.title) {
        document.title = `${to.meta.title} - 博客管理系统`
    }

    if (token) {
        if (to.path === '/login') {
            next({ path: '/' })
        } else {
            if (isDynamicRoutesLoaded) {
                next()
            } else {
                try {
                    const appStore = useAppStore()
                    const menuList = await appStore.fetchMyMenus(true)

                    // 执行动态路由解析与注入
                    addDynamicRoutes(menuList)

                    // ⚠️ 核心修复：所有的动态菜单挂载完毕后，最后追加 404 兜底路由
                    router.addRoute({
                        path: '/:pathMatch(.*)*',
                        name: 'NotFound',
                        component: () => import('@/views/error/404.vue'),
                        meta: { title: '404 页面不存在' }
                    })

                    isDynamicRoutesLoaded = true

                    // 🎯 修复白屏/404的核心修改：
                    // 不要使用 { ...to }, 必须使用 path: to.fullPath 强制重新解析完整路径
                    next({ path: to.fullPath, replace: true })

                } catch (error) {
                    console.error('动态路由加载失败', error)
                    localStorage.removeItem('blog_token')
                    resetDynamicRoutes()
                    ElMessage.error('获取权限失败，请重新登录')
                    next('/login')
                }
            }
        }
    } else {
        if (to.path === '/login') {
            next()
        } else {
            next('/login')
        }
    }
})

export default router