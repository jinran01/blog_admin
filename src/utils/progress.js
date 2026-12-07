/**
 * 轻量级顶部路由加载进度条（零第三方依赖，适配编辑出版风暖赭石主色）
 */
let barEl = null
let trickleTimer = null
let hideTimer = null
let safetyTimer = null
let progress = 0
let active = false

function ensureBar() {
  if (typeof document === 'undefined') return null
  if (!barEl || !document.body.contains(barEl)) {
    barEl = document.createElement('div')
    barEl.id = 'ed-top-progress'
    barEl.setAttribute('aria-hidden', 'true')
    document.body.appendChild(barEl)
  }
  return barEl
}

function setProgress(val) {
  progress = Math.min(100, Math.max(0, val))
  const el = ensureBar()
  if (el) {
    el.style.width = `${progress}%`
  }
}

export function startProgress() {
  const el = ensureBar()
  if (!el) return

  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  if (trickleTimer) {
    clearInterval(trickleTimer)
    trickleTimer = null
  }
  if (safetyTimer) {
    clearTimeout(safetyTimer)
    safetyTimer = null
  }

  active = true
  el.classList.remove('is-done')
  el.classList.add('is-active')
  setProgress(14)

  // 平滑递增至 88%，等待路由加载完成后收尾
  trickleTimer = setInterval(() => {
    if (!active) return
    const step = progress < 45 ? 10 : progress < 72 ? 5 : 2
    if (progress < 88) {
      setProgress(progress + step)
    }
  }, 180)

  // 超时兜底：防止路由守卫返回 false 或异常中止导致进度条长期停留在 88%
  safetyTimer = setTimeout(() => {
    if (active) doneProgress()
  }, 15000)
}

export function doneProgress() {
  const el = ensureBar()
  if (!el) return

  active = false
  if (trickleTimer) {
    clearInterval(trickleTimer)
    trickleTimer = null
  }
  if (safetyTimer) {
    clearTimeout(safetyTimer)
    safetyTimer = null
  }

  setProgress(100)
  el.classList.add('is-done')

  hideTimer = setTimeout(() => {
    el.classList.remove('is-active', 'is-done')
    setProgress(0)
    hideTimer = null
  }, 260)
}
