import DefaultTheme from 'vitepress/theme'
import './custom.css'

let observer: IntersectionObserver | null = null
const tracked = new WeakSet<Element>()

function ensureObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-visible')
        observer?.unobserve(entry.target)
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  )
}

// 扫描当前页面里的区块，新出现的节点挂上观察器
function scan() {
  const sections = document.querySelectorAll<HTMLElement>('.zl-section, .zl-band')
  if (!sections.length) return

  document.documentElement.classList.add('zl-anim')
  ensureObserver()

  sections.forEach((el) => {
    if (tracked.has(el)) return
    tracked.add(el)
    el.classList.remove('is-visible')
    if (observer) observer.observe(el)
    else el.classList.add('is-visible')
  })
}

// 兜底：已经进入视口却仍然隐藏的区块直接显示，避免节点被替换后永久空白
function revealInView() {
  const hidden = document.querySelectorAll<HTMLElement>(
    '.zl-section:not(.is-visible), .zl-band:not(.is-visible)'
  )
  hidden.forEach((el) => {
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      el.classList.add('is-visible')
    }
  })
}

// 页面是异步挂载的，路由切换后短时间内多次扫描，确保不漏节点
function startWatch() {
  if (typeof window === 'undefined') return

  scan()

  let tries = 0
  const timer = window.setInterval(() => {
    scan()
    if (++tries > 20) window.clearInterval(timer)
  }, 150)
}

export default {
  extends: DefaultTheme,
  enhanceApp({ router }) {
    startWatch()
    router.onAfterRouteChanged?.(() => startWatch())

    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', revealInView, { passive: true })
      window.addEventListener('resize', revealInView)
    }
  }
}
