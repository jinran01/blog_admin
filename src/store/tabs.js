import { defineStore } from 'pinia'
import { ref } from 'vue'

// 不参与 keep-alive 缓存的路由路径（编辑表单页、实时轮询监控页、404 等）
const NO_CACHE_PATHS = new Set(['/article/create', '/monitor', '/monitor/server'])

export const isCacheablePath = (path) => {
    if (!path || path === '/login' || path === '/') return false
    return !NO_CACHE_PATHS.has(path)
}

/**
 * 全局多标签页（TabsView）与 keep-alive 缓存管理 Store
 */
export const useTabsStore = defineStore('tabs', () => {
    /** @type {import('vue').Ref<Array<{ path: string, fullPath: string, title: string, affix?: boolean }>>} */
    const visitedViews = ref([])
    /** @type {import('vue').Ref<string[]>} */
    const cachedViews = ref([])

    const addView = (route) => {
        if (!route?.path || route.path === '/login' || route.path === '/' || route.name === 'NotFound') {
            return
        }
        const title = route.meta?.title
        if (!title) return

        const existing = visitedViews.value.find((v) => v.path === route.path)
        if (existing) {
            existing.fullPath = route.fullPath
            existing.title = title
        } else {
            const isDashboard = route.path === '/dashboard'
            const tab = {
                path: route.path,
                fullPath: route.fullPath,
                title,
                affix: isDashboard
            }
            if (isDashboard) {
                visitedViews.value.unshift(tab)
            } else {
                visitedViews.value.push(tab)
            }
        }

        if (isCacheablePath(route.path) && !cachedViews.value.includes(route.path)) {
            cachedViews.value.push(route.path)
        }
    }

    const delCachedView = (path) => {
        const idx = cachedViews.value.indexOf(path)
        if (idx > -1) {
            cachedViews.value.splice(idx, 1)
        }
    }

    const addCachedView = (path) => {
        if (isCacheablePath(path) && !cachedViews.value.includes(path)) {
            cachedViews.value.push(path)
        }
    }

    const delView = (path) => {
        const idx = visitedViews.value.findIndex((v) => v.path === path)
        if (idx > -1 && !visitedViews.value[idx].affix) {
            visitedViews.value.splice(idx, 1)
        }
        delCachedView(path)
    }

    const delOtherViews = (path) => {
        visitedViews.value = visitedViews.value.filter((v) => v.affix || v.path === path)
        const keptSet = new Set(visitedViews.value.map((v) => v.path))
        cachedViews.value = cachedViews.value.filter((p) => keptSet.has(p))
    }

    const delRightViews = (path) => {
        const idx = visitedViews.value.findIndex((v) => v.path === path)
        if (idx === -1) return
        visitedViews.value = visitedViews.value.filter((v, i) => i <= idx || v.affix)
        const keptSet = new Set(visitedViews.value.map((v) => v.path))
        cachedViews.value = cachedViews.value.filter((p) => keptSet.has(p))
    }

    const delAllViews = (fallbackPath) => {
        const affixViews = visitedViews.value.filter((v) => v.affix)
        if (affixViews.length > 0) {
            visitedViews.value = affixViews
        } else if (fallbackPath) {
            visitedViews.value = visitedViews.value.filter((v) => v.path === fallbackPath)
        } else {
            visitedViews.value = []
        }
        const keptSet = new Set(visitedViews.value.map((v) => v.path))
        cachedViews.value = cachedViews.value.filter((p) => keptSet.has(p))
    }

    const resetTabs = () => {
        visitedViews.value = []
        cachedViews.value = []
    }

    return {
        visitedViews,
        cachedViews,
        addView,
        delView,
        delCachedView,
        addCachedView,
        delOtherViews,
        delRightViews,
        delAllViews,
        resetTabs
    }
})
