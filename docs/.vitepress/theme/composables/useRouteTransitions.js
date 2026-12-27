import { nextTick, onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vitepress'

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function isTagPath(path) {
  return path === '/tags' || path === '/tags/' || path.startsWith('/tags/')
}

export function normalizeRoutePath(url) {
  if (!url) return '/'
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://qujun.cn'
  try {
    const parsed = new URL(url, origin)
    let pathname = parsed.pathname.replace(/\.html$/, '').replace(/(^|\/)index$/, '$1')
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1)
    }
    return pathname || '/'
  } catch {
    return String(url).split('#')[0].split('?')[0].replace(/\.html$/, '') || '/'
  }
}

function focusPageHeading() {
  if (typeof document === 'undefined') return
  const heading =
    document.querySelector('.blog-page-title, .home-intro__title, .article-header__title') ||
    document.querySelector('.vp-doc h1')
  if (!(heading instanceof HTMLElement)) return
  if (!heading.hasAttribute('tabindex')) {
    heading.setAttribute('tabindex', '-1')
  }
  heading.focus({ preventScroll: true })
}

export function useRouteTransitions({ onTransitionSettled } = {}) {
  const router = useRouter()

  let previousPath = ''
  let pendingNav = null
  let navId = 0
  let activeTransition = null
  let pendingDomResolve = null
  let failsafeTimer = null
  let fallbackTimer = null
  let fallbackAnimEl = null

  let prevBeforePageLoad = null
  let prevAfterPageLoad = null
  let prevAfterRouteChange = null

  function clearFailsafe() {
    if (failsafeTimer !== null) {
      clearTimeout(failsafeTimer)
      failsafeTimer = null
    }
  }

  function clearFallbackAnim() {
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer)
      fallbackTimer = null
    }
    if (fallbackAnimEl) {
      fallbackAnimEl.classList.remove('vp-route-enter')
      fallbackAnimEl = null
    }
  }

  function resolvePendingDom() {
    clearFailsafe()
    if (pendingDomResolve) {
      const resolve = pendingDomResolve
      pendingDomResolve = null
      resolve()
    }
  }

  function clearRootTransitionFlags() {
    const root = document.documentElement
    delete root.dataset.vtMode
    root.classList.remove('is-route-transitioning')
  }

  function abortActiveTransition() {
    resolvePendingDom()
    if (activeTransition) {
      try {
        activeTransition.skipTransition()
      } catch {
        // Ignore if transition already finished or aborted
      }
      activeTransition = null
    }
  }

  function playFallbackEnter() {
    clearFallbackAnim()
    const content = document.getElementById('VPContent')
    if (!content) return
    content.classList.remove('vp-route-enter')
    // Force reflow so rapid consecutive navigations restart the entrance cleanly
    void content.offsetWidth
    content.classList.add('vp-route-enter')
    fallbackAnimEl = content

    const onEnd = () => {
      if (fallbackAnimEl === content) {
        content.classList.remove('vp-route-enter')
        fallbackAnimEl = null
      }
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer)
        fallbackTimer = null
      }
    }

    content.addEventListener('animationend', onEnd, { once: true })
    fallbackTimer = window.setTimeout(onEnd, 360)
  }

  function setupHooks() {
    previousPath = normalizeRoutePath(router.route.path || window.location.pathname)

    prevBeforePageLoad = router.onBeforePageLoad
    prevAfterPageLoad = router.onAfterPageLoad
    prevAfterRouteChange = router.onAfterRouteChange ?? router.onAfterRouteChanged

    router.onBeforePageLoad = async (href) => {
      if (prevBeforePageLoad) {
        const res = await prevBeforePageLoad(href)
        if (res === false) return false
      }

      const fromPath = normalizeRoutePath(previousPath || router.route.path || window.location.pathname)
      const toPath = normalizeRoutePath(href)
      if (fromPath === toPath) {
        pendingNav = null
        return
      }

      const mode = isTagPath(fromPath) && isTagPath(toPath) ? 'tags' : 'route'
      document.documentElement.classList.add('is-route-transitioning')
      pendingNav = {
        id: ++navId,
        mode,
        savedScrollY: window.scrollY,
        toPath,
        usingVt: false
      }
    }

    router.onAfterPageLoad = async (href) => {
      if (prevAfterPageLoad) {
        await prevAfterPageLoad(href)
      }

      const toPath = normalizeRoutePath(href)
      if (!pendingNav || pendingNav.toPath !== toPath) return

      const currentNav = pendingNav
      if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
        return
      }

      abortActiveTransition()
      clearFallbackAnim()

      const root = document.documentElement
      root.dataset.vtMode = currentNav.mode

      try {
        await new Promise((resolveSnapshotReady) => {
          let settledSnapshot = false
          const finishSnapshot = () => {
            if (!settledSnapshot) {
              settledSnapshot = true
              resolveSnapshotReady()
            }
          }

          const transition = document.startViewTransition(() => {
            return new Promise((resolveDomUpdated) => {
              pendingDomResolve = resolveDomUpdated
              clearFailsafe()
              failsafeTimer = window.setTimeout(() => {
                if (pendingDomResolve === resolveDomUpdated) {
                  resolvePendingDom()
                }
              }, 600)
              finishSnapshot()
            })
          })

          currentNav.usingVt = true
          activeTransition = transition

          // Ensure we never block route update if browser skips transition early
          transition.updateCallbackDone?.catch(() => finishSnapshot())
          transition.finished.finally(() => {
            if (activeTransition === transition) {
              activeTransition = null
            }
            if (currentNav.id === navId) {
              clearRootTransitionFlags()
              if (currentNav.mode === 'route') {
                focusPageHeading()
              }
              onTransitionSettled?.({ mode: currentNav.mode, usedVt: true })
            }
          })
        })
      } catch {
        currentNav.usingVt = false
        delete root.dataset.vtMode
      }
    }

    router.onAfterRouteChange = async (href) => {
      if (prevAfterRouteChange) {
        await prevAfterRouteChange(href)
      }

      const toPath = normalizeRoutePath(href)
      const currentNav = pendingNav && pendingNav.toPath === toPath ? pendingNav : null
      previousPath = toPath

      if (!currentNav) {
        document.documentElement.classList.remove('is-route-transitioning')
        return
      }

      pendingNav = null

      // Wait until Vue flushes the new route DOM and VitePress runs its own nextTick scrollTo
      await nextTick()

      if (currentNav.mode === 'tags') {
        window.scrollTo({ top: currentNav.savedScrollY, behavior: 'instant' })
      }

      if (currentNav.usingVt) {
        resolvePendingDom()
        return
      }

      if (!prefersReducedMotion()) {
        if (currentNav.mode === 'route') {
          playFallbackEnter()
          focusPageHeading()
        }
      } else if (currentNav.mode === 'route') {
        focusPageHeading()
      }

      document.documentElement.classList.remove('is-route-transitioning')
      onTransitionSettled?.({ mode: currentNav.mode, usedVt: false })
    }
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    setupHooks()
  })

  onBeforeUnmount(() => {
    abortActiveTransition()
    clearFallbackAnim()
    if (typeof document !== 'undefined') {
      clearRootTransitionFlags()
    }
    if (router) {
      router.onBeforePageLoad = prevBeforePageLoad
      router.onAfterPageLoad = prevAfterPageLoad
      router.onAfterRouteChange = prevAfterRouteChange
    }
  })
}
