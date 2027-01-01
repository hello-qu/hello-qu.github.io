<script setup>
import { nextTick, provide } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import ArticleHeader from './components/ArticleHeader.vue'
import ArticleFooter from './components/ArticleFooter.vue'
import FortyQuestionsHeader from './components/FortyQuestionsHeader.vue'
import ImageLightbox from './components/ImageLightbox.vue'
import ReadingProgress from './components/ReadingProgress.vue'
import BackToTop from './components/BackToTop.vue'
import { useRouteTransitions } from './composables/useRouteTransitions.js'
import { useScrollMotion } from './composables/useScrollMotion.js'

const { Layout } = DefaultTheme
const { isDark } = useData()

const { refreshMotion } = useScrollMotion()

useRouteTransitions({
  onTransitionSettled: ({ mode, usedVt }) => {
    refreshMotion({ mode, usedVt })
  }
})

let activeThemeTransition = null

function getToggleOrigin(event) {
  if (event && (event.clientX || event.clientY)) {
    return { x: event.clientX, y: event.clientY }
  }
  const btn = document.querySelector('.VPSwitchAppearance')
  if (btn instanceof HTMLElement) {
    const rect = btn.getBoundingClientRect()
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    }
  }
  return { x: window.innerWidth - 48, y: 32 }
}

provide('toggle-appearance', async (event) => {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    isDark.value = !isDark.value
    return
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (typeof document.startViewTransition !== 'function' || reducedMotion) {
    isDark.value = !isDark.value
    return
  }

  if (activeThemeTransition) {
    try {
      activeThemeTransition.skipTransition()
    } catch {
      // Ignore already finished transition
    }
    activeThemeTransition = null
  }

  const willBeDark = !isDark.value
  const { x, y } = getToggleOrigin(event)
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  const root = document.documentElement
  root.dataset.vtMode = 'theme'
  root.dataset.vtThemeDir = willBeDark ? 'to-dark' : 'to-light'

  try {
    const transition = document.startViewTransition(async () => {
      isDark.value = willBeDark
      await nextTick()
    })
    activeThemeTransition = transition

    await transition.ready

    const clipPath = [
      `circle(0px at ${x}px ${y}px)`,
      `circle(${endRadius}px at ${x}px ${y}px)`
    ]

    document.documentElement.animate(
      {
        clipPath: willBeDark ? clipPath : [...clipPath].reverse()
      },
      {
        duration: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
        pseudoElement: willBeDark
          ? '::view-transition-new(root)'
          : '::view-transition-old(root)'
      }
    )

    transition.finished.finally(() => {
      if (activeThemeTransition === transition) {
        activeThemeTransition = null
        delete root.dataset.vtMode
        delete root.dataset.vtThemeDir
      }
    })
  } catch {
    delete root.dataset.vtMode
    delete root.dataset.vtThemeDir
    isDark.value = willBeDark
  }
})
</script>

<template>
  <Layout>
    <template #doc-before>
      <ArticleHeader />
      <FortyQuestionsHeader />
    </template>
    <template #doc-after>
      <ArticleFooter />
    </template>
    <template #layout-bottom>
      <ReadingProgress />
      <BackToTop />
      <ImageLightbox />
    </template>
  </Layout>
</template>
