<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData, useRoute } from 'vitepress'
import { data as fqData } from '../fortyQuestions.data.js'
import {
  buildYearTemplate,
  extractYearFromPath,
  formatDateYmd,
  isDraftFrontmatter,
  isFortyQuestionsIndexPath,
  isFortyQuestionsRoute
} from '../../utils/forty-questions.js'

const route = useRoute()
const { frontmatter } = useData()

const isVisible = computed(() => isFortyQuestionsRoute(route.path))
const isIndexPage = computed(() => isFortyQuestionsIndexPath(route.path))
const currentYear = computed(() => extractYearFromPath(route.path))

const publishedYears = computed(() => fqData.publishedYears || [])
const questions = computed(() => fqData.questions || [])

const currentEntry = computed(() => {
  if (!currentYear.value) return null
  return (fqData.entries || []).find((item) => item.year === currentYear.value) || null
})

const isCurrentDraft = computed(() => {
  if (currentEntry.value) return currentEntry.value.draft
  return isDraftFrontmatter(frontmatter.value)
})

const showYearNav = computed(() => publishedYears.value.length > 0 || !isIndexPage.value)

const copyState = ref('idle') // 'idle' | 'copied' | 'failed'
const statusMessage = ref('')
let feedbackTimer = null
let lastAnnouncement = ''

function clearFeedbackTimer() {
  if (feedbackTimer !== null) {
    clearTimeout(feedbackTimer)
    feedbackTimer = null
  }
}

function announce(text, state) {
  clearFeedbackTimer()
  copyState.value = 'idle'
  statusMessage.value = ''

  let nextMessage = text
  if (nextMessage === lastAnnouncement) {
    nextMessage += '\u00A0'
  }
  lastAnnouncement = nextMessage

  const apply = () => {
    copyState.value = state
    statusMessage.value = nextMessage
  }

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(apply)
  } else {
    apply()
  }

  feedbackTimer = setTimeout(() => {
    copyState.value = 'idle'
    statusMessage.value = ''
    feedbackTimer = null
  }, 2200)
}

function legacyCopy(text) {
  if (typeof document === 'undefined') return false
  const previousFocus = document.activeElement
  const field = Object.assign(document.createElement('textarea'), { value: text })
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus({ preventScroll: true })
    }
  }
}

function createCurrentTemplate() {
  const now = new Date()
  const year = now.getFullYear()
  return {
    year,
    content: buildYearTemplate({
      year,
      questions: questions.value,
      dateStr: formatDateYmd(now),
      draft: true
    })
  }
}

async function handleCopyTemplate() {
  const { content } = createCurrentTemplate()
  if (!content) return

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content)
    } else if (!legacyCopy(content)) {
      throw new Error('Clipboard unavailable')
    }
    announce('已复制 Markdown 模板', 'copied')
  } catch {
    if (legacyCopy(content)) {
      announce('已复制 Markdown 模板', 'copied')
    } else {
      announce('复制失败，请重试或改用下载', 'failed')
    }
  }
}

function handleDownloadTemplate() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const { year, content } = createCurrentTemplate()
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${year}.md`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  announce(`已开始下载 ${year}.md`, 'copied')
}

onBeforeUnmount(() => {
  clearFeedbackTimer()
})
</script>

<template>
  <header v-if="isVisible" class="fq-header">
    <div class="fq-header__top">
      <p class="blog-kicker fq-header__kicker">ANNUAL RITUAL · 40 QUESTIONS</p>
      <span v-if="isCurrentDraft" class="fq-draft-badge">
        草稿预览 · 构建部署时将自动排除
      </span>
    </div>

    <nav v-if="showYearNav" class="fq-years" aria-label="年度四十问导航">
      <a
        href="/40-questions/"
        class="blog-tag-pill"
        :class="{ 'is-active': isIndexPage }"
        :aria-current="isIndexPage ? 'page' : undefined"
      >
        问题清单
      </a>
      <a
        v-for="item in publishedYears"
        :key="item.year"
        :href="item.url"
        class="blog-tag-pill fq-years__pill"
        :class="{ 'is-active': currentYear === item.year }"
        :aria-current="currentYear === item.year ? 'page' : undefined"
      >
        <span>{{ item.year }}</span>
      </a>
    </nav>

    <div v-if="isIndexPage" class="fq-toolbar">
      <div class="fq-actions">
        <button
          type="button"
          class="fq-action-btn"
          :data-copied="copyState === 'copied' ? '' : undefined"
          :data-failed="copyState === 'failed' ? '' : undefined"
          @click="handleCopyTemplate"
        >
          <svg
            v-if="copyState === 'copied'"
            class="fq-action-btn__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <svg
            v-else
            class="fq-action-btn__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>复制 Markdown 模板</span>
        </button>

        <button
          type="button"
          class="fq-action-btn"
          @click="handleDownloadTemplate"
        >
          <svg
            class="fq-action-btn__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>下载 .md 模板</span>
        </button>

        <span
          class="fq-status"
          :class="{
            'is-visible': Boolean(statusMessage),
            'is-failed': copyState === 'failed'
          }"
          role="status"
        >
          {{ statusMessage }}
        </span>
      </div>

      <p v-if="publishedYears.length === 0" class="fq-empty-hint">
        年度回答尚未发布，可在仓库运行 <code>pnpm new:40q</code> 生成当年草稿。
      </p>
    </div>

    <div v-else-if="currentEntry" class="fq-year-meta">
      <span class="fq-year-meta__stat">
        已答 {{ currentEntry.answered }} / {{ currentEntry.total }} 题
      </span>
      <template v-if="currentEntry.dateText">
        <span class="fq-year-meta__sep" aria-hidden="true">·</span>
        <time :datetime="currentEntry.date" class="blog-date">
          {{ currentEntry.dateText }}
        </time>
      </template>
    </div>
  </header>
</template>

<style scoped>
.fq-header {
  margin-block-end: 1.85rem;
  padding-block-end: 1.35rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.fq-header__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
}

.fq-header__kicker {
  margin-block: 0;
}

.fq-draft-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.16rem 0.6rem;
  border-radius: var(--blog-radius-pill);
  background-color: var(--blog-accent-warm-soft);
  color: var(--blog-accent-warm);
  font-size: 0.78rem;
  font-weight: 500;
}

.fq-years {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-block-start: 0.9rem;
}

.fq-years__pill {
  font-variant-numeric: tabular-nums;
}

.fq-toolbar {
  margin-block-start: 1rem;
}

.fq-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
}

.fq-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  min-inline-size: 2rem;
  min-block-size: 2.05rem;
  padding: 0.3rem 0.82rem;
  border-radius: var(--blog-radius-sm);
  border: 1px solid var(--vp-c-divider);
  background-color: var(--blog-surface-card);
  color: var(--vp-c-text-2);
  font-family: var(--blog-font-sans);
  font-size: 0.83rem;
  font-weight: 500;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color var(--blog-dur-fast) var(--blog-ease-out),
    background-color var(--blog-dur-fast) var(--blog-ease-out),
    color var(--blog-dur-fast) var(--blog-ease-out),
    transform var(--blog-dur-fast) var(--blog-ease-out);
}

.fq-action-btn:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.fq-action-btn[data-copied] {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.fq-action-btn[data-failed] {
  border-color: var(--blog-accent-warm);
  color: var(--blog-accent-warm);
}

@media (prefers-reduced-motion: no-preference) {
  .fq-action-btn:active {
    transform: scale(0.97);
  }
}

.fq-action-btn__icon {
  inline-size: 0.92rem;
  block-size: 0.92rem;
  flex-shrink: 0;
}

.fq-status {
  font-size: 0.82rem;
  color: var(--vp-c-brand-1);
  opacity: 0;
  transition: opacity var(--blog-dur-fast) var(--blog-ease-out);
}

.fq-status.is-visible {
  opacity: 1;
}

.fq-status.is-failed {
  color: var(--blog-accent-warm);
}

.fq-empty-hint {
  margin-block: 0.85rem 0;
  font-size: 0.84rem;
  color: var(--vp-c-text-3);
  line-height: 1.6;
}

.fq-empty-hint code {
  font-family: var(--blog-font-mono);
  font-size: 0.86em;
  padding: 0.1rem 0.36rem;
  border-radius: 4px;
  background-color: var(--vp-code-bg);
  color: var(--vp-code-color);
}

.fq-year-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-block-start: 0.9rem;
  font-size: 0.86rem;
  color: var(--vp-c-text-3);
}

.fq-year-meta__stat {
  font-variant-numeric: tabular-nums;
}

.fq-year-meta__sep {
  opacity: 0.55;
}
</style>
