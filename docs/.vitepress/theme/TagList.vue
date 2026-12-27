<script setup>
import { computed, onMounted, ref } from 'vue'
import { useData, useRoute } from 'vitepress'
import { data as posts } from './posts.data.js'
import { decodeComponentSafe } from '../utils/posts.js'

const { params } = useData()
const route = useRoute()
const useListSwapTransition = ref(false)

onMounted(() => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return
  const hasVt = typeof document.startViewTransition === 'function'
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useListSwapTransition.value = !hasVt && !reduced
})

const currentTag = computed(() => {
  if (params?.value?.tag) {
    return params.value.tag
  }
  const path = route.path || ''
  if (!path.startsWith('/tags/')) return ''
  const raw = path.slice('/tags/'.length).replace(/\.html$/, '').replace(/\/$/, '')
  if (!raw || raw === 'index') return ''
  return decodeComponentSafe(raw)
})

const tagStats = computed(() => {
  const counts = new Map()
  for (const post of posts) {
    for (const tag of post.tags || []) {
      counts.set(tag, (counts.get(tag) || 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
})

const visiblePosts = computed(() => {
  if (!currentTag.value) return posts
  return posts.filter(
    (post) => Array.isArray(post.tags) && post.tags.includes(currentTag.value)
  )
})
</script>

<template>
  <div class="blog-shell tags-page">
    <header class="blog-page-header">
      <p class="blog-kicker">TAGS</p>
      <h1 class="blog-page-title">
        <template v-if="currentTag"># {{ currentTag }}</template>
        <template v-else>标签索引</template>
        <span class="blog-count-badge">
          {{ visiblePosts.length }} 篇文章
        </span>
      </h1>
      <p class="blog-page-subtitle">
        <template v-if="currentTag">
          当前正在查看「{{ currentTag }}」主题下的全部文章，点击上方任意标签可随时切换。
        </template>
        <template v-else>
          共整理 {{ tagStats.length }} 个主题标签，点击标签筛选对应文章。
        </template>
      </p>
    </header>

    <nav class="tags-cloud" aria-label="按标签筛选文章">
      <a
        href="/tags/"
        class="blog-tag-pill"
        :class="{ 'is-active': !currentTag }"
        :aria-current="!currentTag ? 'page' : undefined"
      >
        <span>全部</span>
        <span class="tags-cloud__count">{{ posts.length }}</span>
      </a>

      <a
        v-for="tag in tagStats"
        :key="tag.name"
        :href="`/tags/${encodeURIComponent(tag.name)}.html`"
        class="blog-tag-pill"
        :class="{ 'is-active': currentTag === tag.name }"
        :aria-current="currentTag === tag.name ? 'page' : undefined"
      >
        <span>{{ tag.name }}</span>
        <span class="tags-cloud__count">{{ tag.count }}</span>
      </a>
    </nav>

    <section class="tags-results" aria-label="标签文章列表">
      <Transition name="blog-list-swap" mode="out-in" :css="useListSwapTransition">
        <ul
          v-if="visiblePosts.length"
          :key="`list-${currentTag || '__all__'}`"
          class="tags-list blog-stagger-list"
          role="list"
        >
          <li v-for="post in visiblePosts" :key="post.url" class="tags-list__item">
            <a :href="post.url" class="tags-list__link">
              <span class="tags-list__title">{{ post.title }}</span>
              <span class="tags-list__meta">
                <span
                  class="blog-cat-chip"
                  :class="{ 'is-tech': post.category === 'tech' }"
                >
                  {{ post.categoryLabel }}
                </span>
                <time :datetime="post.date" class="blog-date">{{ post.dateText }}</time>
              </span>
            </a>
          </li>
        </ul>

        <p v-else :key="`empty-${currentTag || '__all__'}`" class="tags-empty">
          暂无匹配「{{ currentTag }}」的文章，
          <a href="/tags/">查看全部文章</a>。
        </p>
      </Transition>
    </section>
  </div>
</template>

<style scoped>
.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  margin-block-end: 2.25rem;
}

.tags-cloud__count {
  font-family: var(--blog-font-mono);
  font-size: 0.74rem;
  opacity: 0.75;
  font-variant-numeric: tabular-nums;
}

.tags-results {
  padding-block-start: 1.25rem;
  border-top: 1px solid var(--vp-c-divider);
}

.tags-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.tags-list__item:not(:last-child) {
  border-bottom: 1px dashed var(--vp-c-divider);
}

.tags-list__link {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.85rem;
  text-decoration: none;
  transition: transform var(--blog-dur-fast) var(--blog-ease-out);
}

@media (prefers-reduced-motion: no-preference) {
  .tags-list__link:hover {
    transform: translateX(4px);
  }

  .tags-list__link:active {
    transform: translateX(2px) scale(0.995);
  }
}

.tags-list__title {
  font-size: 0.98rem;
  font-weight: 500;
  color: var(--vp-c-text-1);
  line-height: 1.55;
  transition: color var(--blog-dur-fast) var(--blog-ease-out);
}

.tags-list__link:hover .tags-list__title {
  color: var(--vp-c-brand-1);
}

.tags-list__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  flex-shrink: 0;
}

.tags-empty {
  color: var(--vp-c-text-2);
  font-size: 0.95rem;
}

.tags-empty a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}

@media (max-width: 640px) {
  .tags-list__link {
    flex-direction: column;
    gap: 0.35rem;
  }
}
</style>
