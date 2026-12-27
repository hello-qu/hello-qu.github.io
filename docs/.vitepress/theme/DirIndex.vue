<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'
import { data as posts } from './posts.data.js'
import { CATEGORIES } from '../utils/posts.js'

const { page } = useData()

const currentDir = computed(() => {
  const rel = page.value.relativePath || ''
  return rel.split('/')[0] || ''
})

const categoryInfo = computed(() => {
  return (
    CATEGORIES[currentDir.value] || {
      key: 'all',
      dir: currentDir.value,
      label: '文章',
      title: '文章列表',
      subtitle: ''
    }
  )
})

const kickerText = computed(() =>
  categoryInfo.value.key === 'tech' ? 'TECH NOTES' : 'ESSAYS & THOUGHTS'
)

const list = computed(() => {
  if (!currentDir.value) return posts
  return posts.filter((post) => post.categoryDir === currentDir.value)
})
</script>

<template>
  <div class="blog-shell">
    <header class="blog-page-header">
      <p class="blog-kicker">{{ kickerText }}</p>
      <h1 class="blog-page-title">
        {{ categoryInfo.title }}
        <span class="blog-count-badge">共 {{ list.length }} 篇</span>
      </h1>
      <p v-if="categoryInfo.subtitle" class="blog-page-subtitle">
        {{ categoryInfo.subtitle }}
      </p>
    </header>

    <ul v-if="list.length" class="dir-list blog-stagger-list" role="list">
      <li v-for="item in list" :key="item.url" class="dir-item">
        <article class="dir-article">
          <div class="dir-article__head">
            <h2 class="dir-article__title blog-serif">
              <a :href="item.url">{{ item.title }}</a>
            </h2>
            <div class="dir-article__meta">
              <time :datetime="item.date" class="blog-date">{{ item.dateText }}</time>
              <span class="dir-article__sep" aria-hidden="true">·</span>
              <span class="dir-article__read">{{ item.readingTime }} 分钟</span>
            </div>
          </div>

          <p v-if="item.excerpt" class="dir-article__excerpt">
            {{ item.excerpt }}
          </p>

          <div v-if="item.tags.length" class="dir-article__tags">
            <a
              v-for="tag in item.tags"
              :key="tag"
              :href="`/tags/${encodeURIComponent(tag)}.html`"
              class="blog-tag-pill"
            >
              # {{ tag }}
            </a>
          </div>
        </article>
      </li>
    </ul>

    <p v-else class="dir-empty">这个栏目暂时还没有文章。</p>
  </div>
</template>

<style scoped>
.dir-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.dir-item {
  padding-block: 1.45rem;
}

.dir-item:first-child {
  padding-block-start: 0.25rem;
}

.dir-item:not(:last-child) {
  border-bottom: 1px solid var(--vp-c-divider);
}

.dir-article__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}

.dir-article__title {
  margin: 0;
  font-size: 1.18rem;
  font-weight: 700;
  line-height: 1.45;
}

.dir-article__title a {
  display: inline-block;
  color: var(--vp-c-text-1);
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.26em;
  text-decoration-thickness: 1px;
  transition:
    color var(--blog-dur-fast) var(--blog-ease-out),
    text-decoration-color var(--blog-dur-fast) var(--blog-ease-out),
    transform var(--blog-dur-fast) var(--blog-ease-out);
}

.dir-article__title a:hover {
  color: var(--vp-c-brand-1);
  text-decoration-color: color-mix(in srgb, var(--vp-c-brand-1) 45%, transparent);
}

@media (prefers-reduced-motion: no-preference) {
  .dir-article__title a:active {
    transform: translateY(1px);
  }
}

.dir-article__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  flex-shrink: 0;
  font-size: 0.82rem;
  color: var(--vp-c-text-3);
}

.dir-article__sep {
  opacity: 0.5;
}

.dir-article__read {
  white-space: nowrap;
}

.dir-article__excerpt {
  margin-block: 0.6rem 0;
  font-size: 0.93rem;
  line-height: 1.75;
  color: var(--vp-c-text-2);
  text-wrap: pretty;
}

.dir-article__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-block-start: 0.85rem;
}

.dir-empty {
  color: var(--vp-c-text-3);
  font-size: 0.95rem;
}

@media (max-width: 640px) {
  .dir-article__head {
    flex-direction: column;
    gap: 0.3rem;
  }
}
</style>
