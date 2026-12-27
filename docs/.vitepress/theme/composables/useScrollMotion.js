import { nextTick, onBeforeUnmount, onMounted } from 'vue'

const REVEAL_SELECTORS = [
  '.archive-year',
  '.dir-item',
  '.home-list__item',
  '.home-explore',
  '.tags-list__item',
  '.article-footer',
  '.vp-doc img',
  ".vp-doc div[class*='language-']",
  '.vp-doc blockquote'
].join(', ')

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useScrollMotion() {
  let observer = null
  let staggerTimers = []
  let scrollRaf = null

  function clearStaggerTimers() {
    for (const id of staggerTimers) {
      clearTimeout(id)
    }
    staggerTimers = []
  }

  function clearStaggerClasses() {
    clearStaggerTimers()
    if (typeof document === 'undefined') return
    document.querySelectorAll('.blog-stagger-list.is-stagger-active').forEach((el) => {
      el.classList.remove('is-stagger-active')
    })
  }

  function disconnectObserver() {
    if (observer) {
      observer.disconnect()
      observer = null
    }
  }

  function syncScrolledState() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return
    document.documentElement.classList.toggle('is-scrolled', window.scrollY > 12)
  }

  function onScroll() {
    if (scrollRaf !== null) return
    scrollRaf = window.requestAnimationFrame(() => {
      scrollRaf = null
      syncScrolledState()
    })
  }

  function triggerStagger({ selector = '.blog-stagger-list' } = {}) {
    if (typeof document === 'undefined' || prefersReducedMotion()) return
    clearStaggerClasses()

    const threshold = window.innerHeight * 0.96
    document.querySelectorAll(selector).forEach((list) => {
      if (!(list instanceof HTMLElement)) return
      const rect = list.getBoundingClientRect()
      if (rect.top > threshold || rect.bottom < 0) return

      list.classList.add('is-stagger-active')
      const timer = window.setTimeout(() => {
        list.classList.remove('is-stagger-active')
      }, 480)
      staggerTimers.push(timer)
    })
  }

  function setupScrollReveal({ clearExisting = false } = {}) {
    if (typeof document === 'undefined') return
    disconnectObserver()

    const targets = Array.from(document.querySelectorAll(REVEAL_SELECTORS)).filter(
      (el) => el instanceof HTMLElement
    )

    if (clearExisting) {
      targets.forEach((el) => {
        if (el.dataset.reveal) {
          delete el.dataset.reveal
        }
      })
    }

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      targets.forEach((el) => {
        delete el.dataset.reveal
      })
      return
    }

    const foldLine = window.innerHeight * 0.94
    const pending = []

    for (const el of targets) {
      if (el.dataset.reveal === 'visible') continue
      const rect = el.getBoundingClientRect()
      // Never hide elements already in or above the viewport
      if (rect.top <= foldLine) {
        delete el.dataset.reveal
        continue
      }
      el.dataset.reveal = 'pending'
      pending.push(el)
    }

    if (!pending.length) return

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const target = entry.target
          if (target instanceof HTMLElement && target.dataset.reveal === 'pending') {
            target.dataset.reveal = 'visible'
          }
          observer?.unobserve(target)
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px -4% 0px'
      }
    )

    for (const el of pending) {
      observer.observe(el)
    }
  }

  async function refreshMotion({ mode = 'initial', usedVt = false } = {}) {
    await nextTick()
    syncScrolledState()

    if (mode === 'initial') {
      triggerStagger()
      setupScrollReveal()
      return
    }

    if (mode === 'tags') {
      // Tag switches stay anchored; refresh reveal for the updated results list
      if (!usedVt) {
        triggerStagger({ selector: '.tags-list' })
      }
      setupScrollReveal({ clearExisting: true })
      return
    }

    if (mode === 'route') {
      if (!usedVt) {
        triggerStagger()
      }
      setupScrollReveal({ clearExisting: true })
    }
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    syncScrolledState()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', syncScrolledState, { passive: true })
    refreshMotion({ mode: 'initial', usedVt: false })
  })

  onBeforeUnmount(() => {
    disconnectObserver()
    clearStaggerClasses()
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', syncScrolledState)
      if (scrollRaf !== null) {
        window.cancelAnimationFrame(scrollRaf)
        scrollRaf = null
      }
    }
  })

  return {
    refreshMotion,
    syncScrolledState
  }
}
