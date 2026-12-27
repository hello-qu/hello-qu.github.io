<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const isVisible = ref(false)

let scrollRaf = null

function updateVisibility() {
  if (typeof window === 'undefined') return
  const threshold = Math.max(420, window.innerHeight * 0.9)
  isVisible.value = window.scrollY > threshold
}

function scheduleUpdate() {
  if (scrollRaf !== null) return
  scrollRaf = window.requestAnimationFrame(() => {
    scrollRaf = null
    updateVisibility()
  })
}

function scrollToTop() {
  if (typeof window === 'undefined') return
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({
    top: 0,
    behavior: reduced ? 'instant' : 'smooth'
  })
}

onMounted(() => {
  if (typeof window === 'undefined') return
  updateVisibility()
  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', scheduleUpdate, { passive: true })
})

watch(
  () => route.path,
  () => {
    updateVisibility()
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
})
</script>

<template>
  <Transition name="blog-fab">
    <button
      v-show="isVisible"
      type="button"
      class="blog-back-to-top"
      aria-label="回到顶部"
      title="回到顶部"
      @click="scrollToTop"
    >
      <svg
        class="blog-back-to-top__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m6 11 6-6 6 6" />
      </svg>
    </button>
  </Transition>
</template>

<style scoped>
.blog-back-to-top {
  position: fixed;
  inset-inline-end: clamp(1.1rem, 3vw, 2rem);
  inset-block-end: clamp(1.2rem, 3vw, 2rem);
  z-index: 28;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--blog-nav-glass);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--vp-c-text-2);
  box-shadow: var(--blog-shadow-soft);
  cursor: pointer;
  transition:
    color var(--blog-dur-fast) var(--blog-ease-out),
    border-color var(--blog-dur-fast) var(--blog-ease-out),
    background-color var(--blog-dur-fast) var(--blog-ease-out),
    transform var(--blog-dur-fast) var(--blog-ease-out);
}

.blog-back-to-top:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  background-color: var(--blog-surface-card);
}

.blog-back-to-top__icon {
  inline-size: 1.05rem;
  block-size: 1.05rem;
  transition: transform var(--blog-dur-fast) var(--blog-ease-out);
}

@media (prefers-reduced-motion: no-preference) {
  .blog-back-to-top:hover .blog-back-to-top__icon {
    transform: translateY(-2px);
  }

  .blog-back-to-top:active {
    transform: scale(0.94);
  }

  .blog-fab-enter-active {
    transition:
      opacity var(--blog-dur-base) var(--blog-ease-out),
      transform var(--blog-dur-base) var(--blog-ease-out);
  }

  .blog-fab-leave-active {
    transition:
      opacity var(--blog-dur-fast) var(--blog-ease-in),
      transform var(--blog-dur-fast) var(--blog-ease-in);
  }

  .blog-fab-enter-from,
  .blog-fab-leave-to {
    opacity: 0;
    transform: translateY(8px) scale(0.94);
  }
}

@media (prefers-reduced-motion: reduce) {
  .blog-fab-enter-active,
  .blog-fab-leave-active {
    transition: opacity 120ms ease-out;
  }

  .blog-fab-enter-from,
  .blog-fab-leave-to {
    opacity: 0;
  }
}

@media (pointer: coarse) {
  .blog-back-to-top {
    inline-size: 2.75rem;
    block-size: 2.75rem;
  }
}
</style>
