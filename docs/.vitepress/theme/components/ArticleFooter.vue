<script setup>
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import { data as posts } from '../posts.data.js'
import { decodeUriSafe, normalizePostUrl } from '../../utils/posts.js'

const route = useRoute()

const currentIndex = computed(() => {
  const target = decodeUriSafe(normalizePostUrl(route.path))
  return posts.findIndex((post) => decodeUriSafe(normalizePostUrl(post.url)) === target)
})

const currentPost = computed(() =>
  currentIndex.value >= 0 ? posts[currentIndex.value] : null
)

// posts is sorted newest -> oldest
const newerPost = computed(() =>
  currentIndex.value > 0 ? posts[currentIndex.value - 1] : null
)

const olderPost = computed(() =>
  currentIndex.value >= 0 && currentIndex.value < posts.length - 1
    ? posts[currentIndex.value + 1]
    : null
)
</script>

<template>
  <footer v-if="currentPost" class="article-footer">
    <nav class="article-footer__nav" aria-label="相邻文章导航">
      <a v-if="newerPost" :href="newerPost.url" class="article-footer__card is-prev">
        <span class="article-footer__label">
          <span class="article-footer__arrow" aria-hidden="true">←</span> 较新一篇
        </span>
        <span class="article-footer__title blog-serif">{{ newerPost.title }}</span>
        <span class="blog-date">{{ newerPost.dateText }}</span>
      </a>
      <div v-else class="article-footer__placeholder" aria-hidden="true"></div>

      <a v-if="olderPost" :href="olderPost.url" class="article-footer__card is-right">
        <span class="article-footer__label">
          较早一篇 <span class="article-footer__arrow" aria-hidden="true">→</span>
        </span>
        <span class="article-footer__title blog-serif">{{ olderPost.title }}</span>
        <span class="blog-date">{{ olderPost.dateText }}</span>
      </a>
    </nav>

    <div class="article-footer__back">
      <a :href="currentPost.categoryLink">返回「{{ currentPost.categoryLabel }}」列表</a>
      <span aria-hidden="true">·</span>
      <a href="/archive/">查看全部归档</a>
    </div>
  </footer>
</template>

<style scoped>
.article-footer {
  margin-block-start: 3rem;
  padding-block-start: 2rem;
  border-top: 1px solid var(--vp-c-divider);
}

.article-footer__nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.article-footer__card {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1rem 1.15rem;
  border-radius: var(--blog-radius-md);
  border: 1px solid var(--vp-c-divider);
  background-color: var(--blog-surface-card);
  text-decoration: none;
  transition:
    border-color var(--blog-dur-base) var(--blog-ease-out),
    background-color var(--blog-dur-base) var(--blog-ease-out),
    box-shadow var(--blog-dur-base) var(--blog-ease-out),
    transform var(--blog-dur-base) var(--blog-ease-out);
}

.article-footer__card.is-right {
  text-align: end;
  align-items: flex-end;
}

.article-footer__card:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--blog-surface-hover);
  box-shadow: var(--blog-shadow-soft);
}

@media (prefers-reduced-motion: no-preference) {
  .article-footer__card:hover {
    transform: translateY(-2px);
  }

  .article-footer__card:active {
    transform: translateY(0) scale(0.985);
  }

  .article-footer__card.is-prev:hover .article-footer__arrow {
    transform: translateX(-3px);
  }

  .article-footer__card.is-right:hover .article-footer__arrow {
    transform: translateX(3px);
  }
}

.article-footer__label {
  font-size: 0.78rem;
  color: var(--vp-c-text-3);
}

.article-footer__arrow {
  display: inline-block;
  transition: transform var(--blog-dur-fast) var(--blog-ease-out);
}

.article-footer__title {
  font-size: 0.98rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  line-height: 1.45;
  transition: color var(--blog-dur-fast) var(--blog-ease-out);
}

.article-footer__card:hover .article-footer__title {
  color: var(--vp-c-brand-1);
}

.article-footer__back {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.65rem;
  margin-block-start: 1.75rem;
  font-size: 0.86rem;
  color: var(--vp-c-text-3);
}

.article-footer__back a {
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color var(--blog-dur-fast) var(--blog-ease-out);
}

.article-footer__back a:hover {
  color: var(--vp-c-brand-1);
}

@media (max-width: 640px) {
  .article-footer__nav {
    grid-template-columns: 1fr;
  }

  .article-footer__placeholder {
    display: none;
  }

  .article-footer__card.is-right {
    text-align: start;
    align-items: flex-start;
  }
}
</style>
