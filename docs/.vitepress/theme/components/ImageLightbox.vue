<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const dialogRef = ref(null)
const activeSrc = ref('')
const activeAlt = ref('')

let cleanupDocListeners = []
let cleanupFallbackListeners = []
let supportsDisplayTransition
let closeToken = 0

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

function supportsTopLayerExit() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  )
}

function openLightbox(img) {
  const dialog = dialogRef.value
  if (!img || !img.src || !dialog) return
  closeToken++
  dialog.removeAttribute('data-closing')
  activeSrc.value = img.currentSrc || img.src
  activeAlt.value = (img.alt || '').trim()
  if (!dialog.open) {
    dialog.showModal()
  }
}

async function closeLightbox({ instant = false } = {}) {
  const dialog = dialogRef.value
  if (!dialog?.open) return

  if (instant) {
    dialog.removeAttribute('data-closing')
    dialog.close()
    activeSrc.value = ''
    activeAlt.value = ''
    return
  }

  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return
    const token = ++closeToken
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 500))
      ])
    }
    if (token !== closeToken || !dialog.hasAttribute('data-closing')) return
    dialog.removeAttribute('data-closing')
  }

  if (dialog.open) {
    dialog.close()
  }
}

function onDialogCancel(e) {
  if (!supportsTopLayerExit()) {
    e.preventDefault()
    closeLightbox()
  }
}

async function onDialogClose() {
  const dialog = dialogRef.value
  if (!dialog) return
  dialog.returnValue = ''

  const token = ++closeToken
  if (supportsTopLayerExit()) {
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 500))
      ])
    }
  }

  if (token === closeToken && !dialog.open) {
    activeSrc.value = ''
    activeAlt.value = ''
  }
}

function bindArticleImages() {
  cleanupDocListeners.forEach((fn) => fn())
  cleanupDocListeners = []

  if (typeof document === 'undefined') return
  const images = document.querySelectorAll('.vp-doc img')

  images.forEach((img) => {
    if (img.closest('a')) return

    img.setAttribute('tabindex', '0')
    img.setAttribute('role', 'button')
    const label = img.alt ? `放大查看图片：${img.alt}` : '放大查看图片'
    img.setAttribute('aria-label', label)

    const onClick = () => openLightbox(img)
    const onKeyDown = (e) => {
      if (e.key === 'Enter') {
        openLightbox(img)
      } else if (e.key === ' ') {
        e.preventDefault()
      }
    }
    const onKeyUp = (e) => {
      if (e.key === ' ') {
        openLightbox(img)
      }
    }

    img.addEventListener('click', onClick)
    img.addEventListener('keydown', onKeyDown)
    img.addEventListener('keyup', onKeyUp)

    cleanupDocListeners.push(() => {
      img.removeEventListener('click', onClick)
      img.removeEventListener('keydown', onKeyDown)
      img.removeEventListener('keyup', onKeyUp)
    })
  })
}

function bindLightDismissFallback() {
  cleanupFallbackListeners.forEach((fn) => fn())
  cleanupFallbackListeners = []

  const dialog = dialogRef.value
  if (!dialog || typeof HTMLDialogElement === 'undefined') return

  // Fallback for browsers without native `closedby="any"` (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect()
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
    }

    let pressedOutside = false
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e)
    }
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        closeLightbox()
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)

    cleanupFallbackListeners.push(() => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    })
  }
}

onMounted(() => {
  bindArticleImages()
  bindLightDismissFallback()
})

watch(
  () => route.path,
  async () => {
    closeLightbox({ instant: true })
    await nextTick()
    bindArticleImages()
  }
)

onBeforeUnmount(() => {
  cleanupDocListeners.forEach((fn) => fn())
  cleanupFallbackListeners.forEach((fn) => fn())
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="blog-lightbox"
    closedby="any"
    aria-label="图片放大预览"
    @cancel="onDialogCancel"
    @close="onDialogClose"
  >
    <div class="blog-lightbox__frame">
      <button
        type="button"
        class="blog-lightbox__close"
        aria-label="关闭图片预览"
        autofocus
        @click="closeLightbox()"
      >
        <span aria-hidden="true">×</span>
      </button>

      <figure v-if="activeSrc" class="blog-lightbox__figure">
        <img :src="activeSrc" :alt="activeAlt" class="blog-lightbox__img" />
        <figcaption v-if="activeAlt" class="blog-lightbox__caption">
          {{ activeAlt }}
        </figcaption>
      </figure>
    </div>
  </dialog>
</template>

<style>
dialog.blog-lightbox {
  padding: 0;
  border: none;
  background: transparent;
  max-width: min(92vw, 1120px);
  max-height: 92dvh;
  margin: auto;
  overflow: visible;
  opacity: 0;
  transition-property: opacity, transform, display, overlay;
  transition-duration: var(--blog-dur-base);
  transition-timing-function: var(--blog-ease-out);
  transition-behavior: allow-discrete;
}

@media (prefers-reduced-motion: no-preference) {
  dialog.blog-lightbox {
    transform: scale(0.96) translateY(6px);
  }
}

dialog.blog-lightbox[open]:where(:not([data-closing])) {
  opacity: 1;
}

@starting-style {
  dialog.blog-lightbox[open]:where(:not([data-closing])) {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  dialog.blog-lightbox[open]:where(:not([data-closing])) {
    transform: scale(1) translateY(0);
  }

  @starting-style {
    dialog.blog-lightbox[open]:where(:not([data-closing])) {
      transform: scale(0.96) translateY(6px);
    }
  }
}

dialog.blog-lightbox:modal {
  overscroll-behavior: contain;
}

dialog.blog-lightbox::backdrop {
  background-color: rgba(20, 19, 17, 0);
  backdrop-filter: blur(0px);
  -webkit-backdrop-filter: blur(0px);
  overflow: hidden;
  overscroll-behavior: contain;
  transition-property: background-color, backdrop-filter, -webkit-backdrop-filter, display, overlay;
  transition-duration: var(--blog-dur-base);
  transition-timing-function: var(--blog-ease-out);
  transition-behavior: allow-discrete;
}

dialog.blog-lightbox[open]:where(:not([data-closing]))::backdrop {
  background-color: rgba(20, 19, 17, 0.78);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

@starting-style {
  dialog.blog-lightbox[open]:where(:not([data-closing]))::backdrop {
    background-color: rgba(20, 19, 17, 0);
    backdrop-filter: blur(0px);
    -webkit-backdrop-filter: blur(0px);
  }
}

@media (prefers-reduced-motion: reduce) {
  dialog.blog-lightbox,
  dialog.blog-lightbox::backdrop {
    transition-duration: 100ms;
  }
}

.blog-lightbox__frame {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.75rem;
  border-radius: 12px;
  background-color: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.42);
}

.blog-lightbox__close {
  position: absolute;
  inset-block-start: -0.75rem;
  inset-inline-end: -0.75rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 2.25rem;
  min-block-size: 2.25rem;
  border-radius: 999px;
  border: 1px solid var(--vp-c-border);
  background-color: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  transition:
    background-color var(--blog-dur-fast) var(--blog-ease-out),
    color var(--blog-dur-fast) var(--blog-ease-out),
    border-color var(--blog-dur-fast) var(--blog-ease-out),
    transform var(--blog-dur-fast) var(--blog-ease-out);
}

.blog-lightbox__close:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

@media (prefers-reduced-motion: no-preference) {
  .blog-lightbox__close:hover {
    transform: scale(1.06);
  }

  .blog-lightbox__close:active {
    transform: scale(0.94);
  }
}

.blog-lightbox__figure {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.65rem;
}

.blog-lightbox__img {
  display: block;
  max-width: min(86vw, 1060px);
  max-height: 80dvh;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 8px;
}

.blog-lightbox__caption {
  font-size: 0.86rem;
  color: var(--vp-c-text-2);
  text-align: center;
  max-width: 60ch;
}
</style>
