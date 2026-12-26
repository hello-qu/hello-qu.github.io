<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const dialogRef = ref(null)
const activeSrc = ref('')
const activeAlt = ref('')

let cleanupDocListeners = []
let cleanupFallbackListeners = []

function openLightbox(img) {
  if (!img || !img.src || !dialogRef.value) return
  activeSrc.value = img.currentSrc || img.src
  activeAlt.value = (img.alt || '').trim()
  if (!dialogRef.value.open) {
    dialogRef.value.showModal()
  }
}

function closeLightbox() {
  if (dialogRef.value?.open) {
    dialogRef.value.close()
  }
}

function onDialogClose() {
  if (dialogRef.value) {
    dialogRef.value.returnValue = ''
  }
  activeSrc.value = ''
  activeAlt.value = ''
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
    closeLightbox()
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
    @close="onDialogClose"
  >
    <div class="blog-lightbox__frame">
      <button
        type="button"
        class="blog-lightbox__close"
        aria-label="关闭图片预览"
        autofocus
        @click="closeLightbox"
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
}

dialog.blog-lightbox:modal {
  overscroll-behavior: contain;
}

dialog.blog-lightbox::backdrop {
  background-color: rgba(20, 19, 17, 0.78);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  overflow: hidden;
  overscroll-behavior: contain;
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
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.blog-lightbox__close:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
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
