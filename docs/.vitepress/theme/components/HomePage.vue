<script setup>
import { computed } from 'vue'
import { data as posts } from '../posts.data.js'

const RECENT_LIMIT = 8

const recentPosts = computed(() => posts.slice(0, RECENT_LIMIT))
const techCount = computed(() => posts.filter((p) => p.category === 'tech').length)
const essayCount = computed(() => posts.filter((p) => p.category === 'essay').length)
const totalCount = computed(() => posts.length)
</script>

<template>
  <div class="blog-shell home-page">
    <!-- 可按需修改首页个人简介文案 -->
    <header class="home-intro">
      <p class="blog-kicker">QUJUN · 2017 — PRESENT</p>
      <h1 class="home-intro__title blog-serif">你好，我是 QuJun。</h1>
      <p class="home-intro__desc">
        一名前端开发者，也喜欢在文字里安放日常的片刻。这里收录了从 2017
        年起的技术笔记与生活随笔；隔了些年重新翻开，决定把这处安静的小院再收拾出来，继续慢慢写。
      </p>
      <nav class="home-intro__links" aria-label="个人入口">
        <a href="/about.html">关于我</a>
        <span class="home-intro__sep" aria-hidden="true">/</span>
        <a href="https://github.com/hello-qu" target="_blank" rel="noopener noreferrer">GitHub</a>
        <span class="home-intro__sep" aria-hidden="true">/</span>
        <a href="/feed.xml" target="_blank" rel="noopener">RSS 订阅</a>
      </nav>
    </header>

    <section class="home-recent" aria-labelledby="recent-heading">
      <div class="home-section-head">
        <h2 id="recent-heading" class="home-section-head__title blog-serif">近期写作</h2>
        <a href="/archive/" class="home-section-head__more">
          全部 {{ totalCount }} 篇 <span class="blog-arrow-right" aria-hidden="true">→</span>
        </a>
      </div>

      <ul class="home-list blog-stagger-list" role="list">
        <li v-for="post in recentPosts" :key="post.url" class="home-list__item">
          <a :href="post.url" class="home-list__link">
            <span class="home-list__title">{{ post.title }}</span>
            <span class="home-list__meta">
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
    </section>

    <nav class="home-explore" aria-label="按栏目浏览">
      <a href="/Javascript/" class="home-explore__link">
        <span>技术札记</span>
        <span class="blog-date">{{ techCount }}</span>
      </a>
      <a href="/others/" class="home-explore__link">
        <span>随笔杂记</span>
        <span class="blog-date">{{ essayCount }}</span>
      </a>
      <a href="/tags/" class="home-explore__link">
        <span>标签索引</span>
        <span class="blog-date blog-arrow-right" aria-hidden="true">→</span>
      </a>
    </nav>
  </div>
</template>

<style scoped>
.home-intro {
  padding-block-end: 2.5rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.home-intro__title {
  margin: 0;
  font-size: clamp(1.85rem, 1.45rem + 1.4vw, 2.45rem);
  font-weight: 700;
  line-height: 1.3;
  color: var(--vp-c-text-1);
}

.home-intro__desc {
  margin-block: 1.15rem 1.35rem;
  max-width: 38rem;
  font-size: 1rem;
  line-height: 1.9;
  color: var(--vp-c-text-2);
  text-wrap: pretty;
}

.home-intro__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  font-size: 0.9rem;
}

.home-intro__links a {
  color: var(--vp-c-text-1);
  text-decoration: underline;
  text-underline-offset: 0.28em;
  text-decoration-color: var(--vp-c-border);
  transition:
    color var(--blog-dur-fast) var(--blog-ease-out),
    text-decoration-color var(--blog-dur-fast) var(--blog-ease-out);
}

.home-intro__links a:hover {
  color: var(--vp-c-brand-1);
  text-decoration-color: var(--vp-c-brand-1);
}

.home-intro__sep {
  color: var(--vp-c-text-3);
  opacity: 0.65;
}

.home-recent {
  margin-block-start: 2.5rem;
}

.home-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 1.1rem;
}

.home-section-head__title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.home-section-head__more {
  font-size: 0.86rem;
  color: var(--vp-c-text-3);
  text-decoration: none;
  transition: color var(--blog-dur-fast) var(--blog-ease-out);
}

.home-section-head__more:hover {
  color: var(--vp-c-brand-1);
}

.home-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.home-list__item:not(:last-child) {
  border-bottom: 1px dashed var(--vp-c-divider);
}

.home-list__link {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.85rem;
  text-decoration: none;
  transition: transform var(--blog-dur-fast) var(--blog-ease-out);
}

.home-list__title {
  font-size: 0.98rem;
  font-weight: 500;
  color: var(--vp-c-text-1);
  line-height: 1.55;
  transition: color var(--blog-dur-fast) var(--blog-ease-out);
}

.home-list__link:hover .home-list__title {
  color: var(--vp-c-brand-1);
}

.home-list__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  flex-shrink: 0;
}

.home-explore {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.85rem;
  margin-block-start: 2.75rem;
  padding-block-start: 2rem;
  border-top: 1px solid var(--vp-c-divider);
}

.home-explore__link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 1rem;
  border-radius: var(--blog-radius-md);
  border: 1px solid var(--vp-c-divider);
  background-color: var(--blog-surface-card);
  color: var(--vp-c-text-1);
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    border-color var(--blog-dur-base) var(--blog-ease-out),
    background-color var(--blog-dur-base) var(--blog-ease-out),
    color var(--blog-dur-base) var(--blog-ease-out),
    box-shadow var(--blog-dur-base) var(--blog-ease-out),
    transform var(--blog-dur-base) var(--blog-ease-out);
}

.home-explore__link:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--blog-surface-hover);
  color: var(--vp-c-brand-1);
  box-shadow: var(--blog-shadow-soft);
}

@media (prefers-reduced-motion: no-preference) {
  .home-section-head__more:hover .blog-arrow-right,
  .home-explore__link:hover .blog-arrow-right {
    transform: translateX(3px);
  }

  .home-list__link:hover {
    transform: translateX(4px);
  }

  .home-list__link:active {
    transform: translateX(2px) scale(0.995);
  }

  .home-explore__link:hover {
    transform: translateY(-2px);
  }

  .home-explore__link:active {
    transform: translateY(0) scale(0.985);
  }
}

@media (max-width: 640px) {
  .home-list__link {
    flex-direction: column;
    gap: 0.35rem;
  }

  .home-explore {
    grid-template-columns: 1fr;
  }
}
</style>
