import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getTodoSummaryAPI } from '@/api/system'

/**
 * 全局顶部待办提醒 Store
 * 负责拉取待审核评论/友链、草稿文章、隐藏留言数量，并支持后台标签页自动暂停的低频轮询
 */
export const useTodoStore = defineStore('todo', () => {
    const total = ref(0)
    const pendingComments = ref(0)
    const pendingLinks = ref(0)
    const draftArticles = ref(0)
    const hiddenMessages = ref(0)
    const loading = ref(false)

    let pollTimer = null
    let pollingActive = false
    let pollIntervalMs = 60000
    let visibilityListenerBound = false

    const applySummary = (data = {}) => {
        pendingComments.value = Number(data.pendingComments) || 0
        pendingLinks.value = Number(data.pendingLinks) || 0
        draftArticles.value = Number(data.draftArticles) || 0
        hiddenMessages.value = Number(data.hiddenMessages) || 0
        const itemSum =
            pendingComments.value +
            pendingLinks.value +
            draftArticles.value +
            hiddenMessages.value
        total.value = Math.max(Number(data.total) || 0, itemSum)
    }

    const fetchTodoSummary = async () => {
        if (!localStorage.getItem('blog_token')) return
        loading.value = true
        try {
            const res = await getTodoSummaryAPI()
            if (res) {
                applySummary(res)
            }
        } catch (error) {
            console.warn('获取待办汇总失败:', error)
        } finally {
            loading.value = false
        }
    }

    const clearTimer = () => {
        if (pollTimer) {
            clearTimeout(pollTimer)
            pollTimer = null
        }
    }

    const scheduleNext = () => {
        clearTimer()
        if (!pollingActive || document.hidden) return
        pollTimer = setTimeout(async () => {
            await fetchTodoSummary()
            scheduleNext()
        }, pollIntervalMs)
    }

    const handleVisibilityChange = async () => {
        if (!pollingActive) return
        if (document.hidden) {
            clearTimer()
        } else {
            await fetchTodoSummary()
            scheduleNext()
        }
    }

    const startPolling = (intervalMs = 60000) => {
        pollIntervalMs = intervalMs
        pollingActive = true
        if (!visibilityListenerBound && typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleVisibilityChange)
            visibilityListenerBound = true
        }
        fetchTodoSummary().finally(() => {
            scheduleNext()
        })
    }

    const stopPolling = () => {
        pollingActive = false
        clearTimer()
        if (visibilityListenerBound && typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            visibilityListenerBound = false
        }
    }

    const resetTodo = () => {
        stopPolling()
        total.value = 0
        pendingComments.value = 0
        pendingLinks.value = 0
        draftArticles.value = 0
        hiddenMessages.value = 0
    }

    return {
        total,
        pendingComments,
        pendingLinks,
        draftArticles,
        hiddenMessages,
        loading,
        fetchTodoSummary,
        startPolling,
        stopPolling,
        resetTodo
    }
})
