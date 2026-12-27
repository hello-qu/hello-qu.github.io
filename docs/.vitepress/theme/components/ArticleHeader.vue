<script setup>
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import { data as posts } from '../posts.data.js'
import { decodeUriSafe, normalizePostUrl } from '../../utils/posts.js'

const route = useRoute()

const currentPost = computed(() => {
  const target = decodeUriSafe(normalizePostUrl(route.path))
  return posts.find((post) => decodeUriSafe(normalizePostUrl(post.url)) === target) || null
})
</script>

<template>
  <header v-if="currentPost" class="article-header">
    <div class="article-header__eyebrow">
      <a :href="currentPost.categoryLink" class="article-header__category">
        <span class="article-header__dot" aria-hidden="true"></span>
        {{ currentPost.categoryLabel }}
      </a>
    </div>

    <h1 class="article-header__title blog-serif">
      {{ currentPost.title }}
    </h1>

    <div class="article-header__meta">
      <time :datetime="currentPost.date" class="blog-date">
        {{ currentPost.dateText }}
      </time>
      <span class="article-header__sep" aria-hidden="true">·</span>
      <span>约 {{ currentPost.wordCount.toLocaleString('zh-CN') }} 字</span>
      <span class="article-header__sep" aria-hidden="true">·</span>
      <span>预计阅读 {{ currentPost.readingTime }} 分钟</span>
    </div>

    <div v-if="currentPost.tags.length" class="article-header__tags" aria-label="文章标签">
      <a
        v-for="tag in currentPost.tags"
        :key="tag"
        :href="`/tags/${encodeURIComponent(tag)}.html`"
        class="blog-tag-pill"
      >
        # {{ tag }}
      </a>
    </div>
  </header>
</template>

<style scoped>
.article-header {
  margin-block-end: 2.25rem;
  padding-block-end: 1.6rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.article-header__eyebrow {
  margin-block-end: 0.75rem;
}

.article-header__category {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  text-decoration: none;
  letter-spacing: 0.04em;
  transition:
    opacity var(--blog-dur-fast) var(--blog-ease-out),
    transform var(--blog-dur-fast) var(--blog-ease-out);
}

.article-header__category:hover {
  opacity: 0.82;
}

@media (prefers-reduced-motion: no-preference) {
  .article-header__category:hover .article-header__dot {
    transform: scale(1.3);
  }

  .article-header__category:active {
    transform: scale(0.97);
  }
}

.article-header__dot {
  inline-size: 6px;
  block-size: 6px;
  border-radius: 50%;
  background-color: var(--vp-c-brand-1);
  transition: transform var(--blog-dur-fast) var(--blog-ease-out);
}

.article-header__title {
  margin: 0;
  font-size: clamp(1.65rem, 1.35rem + 1.15vw, 2.2rem);
  font-weight: 700;
  line-height: 1.35;
  color: var(--vp-c-text-1);
}

.article-header__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-block-start: 0.9rem;
  font-size: 0.86rem;
  color: var(--vp-c-text-3);
}

.article-header__sep {
  opacity: 0.55;
}

.article-header__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-block-start: 1.05rem;
}
</style>
