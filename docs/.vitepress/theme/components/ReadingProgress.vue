<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { decodeUriSafe, isArticleUrl } from '../../utils/posts.js'

const route = useRoute()
const barRef = ref(null)
const hasScrollableContent = ref(false)
const useJsFallback = ref(false)

let scrollRaf = null
let resizeObserver = null

const isArticle = computed(() => {
  const path = decodeUriSafe(route.path || '')
  return isArticleUrl(path)
})

function updateProgress() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const scrollable = document.documentElement.scrollHeight - window.innerHeight
  hasScrollableContent.value = scrollable > 24

  if (!useJsFallback.value || !barRef.value) return
  if (scrollable <= 0) {
    barRef.value.style.transform = 'scaleX(0)'
    return
  }
  const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable))
  barRef.value.style.transform = `scaleX(${ratio})`
}

function scheduleUpdate() {
  if (scrollRaf !== null) return
  scrollRaf = window.requestAnimationFrame(() => {
    scrollRaf = null
    updateProgress()
  })
}

function bindListeners() {
  if (typeof window === 'undefined') return
  const supportsScrollTimeline =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline', 'scroll(root)')
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useJsFallback.value = !supportsScrollTimeline && !reducedMotion

  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', scheduleUpdate, { passive: true })

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(() => scheduleUpdate())
    resizeObserver.observe(document.documentElement)
  }

  updateProgress()
}

onMounted(() => {
  bindListeners()
})

watch(
  () => route.path,
  async () => {
    if (typeof window === 'undefined') return
    if (barRef.value && useJsFallback.value) {
      barRef.value.style.transform = 'scaleX(0)'
    }
    await nextTick()
    updateProgress()
  }
)

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', scheduleUpdate)
    window.removeEventListener('resize', scheduleUpdate)
    if (scrollRaf !== null) {
      window.cancelAnimationFrame(scrollRaf)
      scrollRaf = null
    }
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<template>
  <div
    v-if="isArticle && hasScrollableContent"
    class="blog-reading-progress"
    aria-hidden="true"
  >
    <div
      ref="barRef"
      class="blog-reading-progress__bar"
      :class="{ 'is-js-driven': useJsFallback }"
    ></div>
  </div>
</template>

<style scoped>
.blog-reading-progress {
  position: fixed;
  inset-inline: 0;
  inset-block-start: 0;
  block-size: 2px;
  z-index: 31;
  pointer-events: none;
}

@media (min-width: 960px) {
  .blog-reading-progress {
    inset-block-start: var(--vp-nav-height, 64px);
  }
}

.blog-reading-progress__bar {
  inline-size: 100%;
  block-size: 100%;
  background-color: var(--vp-c-brand-1);
  transform-origin: 0 50%;
  transform: scaleX(0);
}

.blog-reading-progress__bar.is-js-driven {
  will-change: transform;
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll(root)) {
    @keyframes blog-reading-grow {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }

    .blog-reading-progress__bar:not(.is-js-driven) {
      animation: blog-reading-grow auto linear both;
      animation-timeline: scroll(root block);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .blog-reading-progress {
    display: none;
  }
}
</style>
