<script setup>
import { computed } from 'vue'
import { data as posts } from '../posts.data.js'

const groupedByYear = computed(() => {
  const map = new Map()
  for (const post of posts) {
    const year = post.year || '未知'
    if (!map.has(year)) map.set(year, [])
    map.get(year).push(post)
  }
  return Array.from(map.entries()).map(([year, items]) => ({
    year,
    items
  }))
})

const yearSpan = computed(() => {
  if (!groupedByYear.value.length) return ''
  const newest = groupedByYear.value[0].year
  const oldest = groupedByYear.value[groupedByYear.value.length - 1].year
  return newest === oldest ? newest : `${oldest} — ${newest}`
})
</script>

<template>
  <div class="blog-shell">
    <header class="blog-page-header">
      <p class="blog-kicker">ARCHIVE · {{ yearSpan }}</p>
      <h1 class="blog-page-title">
        归档时间轴
        <span class="blog-count-badge">共 {{ posts.length }} 篇</span>
      </h1>
      <p class="blog-page-subtitle">
        按年份回望一路留下的代码笔记与零星感悟。
      </p>
    </header>

    <div class="archive-timeline blog-stagger-list">
      <section
        v-for="group in groupedByYear"
        :key="group.year"
        class="archive-year"
        :aria-labelledby="`year-${group.year}`"
      >
        <div class="archive-year__header">
          <h2 :id="`year-${group.year}`" class="archive-year__title blog-serif">
            {{ group.year }}
          </h2>
          <span class="archive-year__count">{{ group.items.length }} 篇</span>
        </div>

        <ul class="archive-list" role="list">
          <li v-for="post in group.items" :key="post.url" class="archive-item">
            <a :href="post.url" class="archive-item__link">
              <time :datetime="post.date" class="archive-item__date blog-date">
                {{ post.monthDay }}
              </time>
              <span class="archive-item__title">{{ post.title }}</span>
              <span
                class="blog-cat-chip archive-item__cat"
                :class="{ 'is-tech': post.category === 'tech' }"
              >
                {{ post.categoryLabel }}
              </span>
            </a>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.archive-timeline {
  display: flex;
  flex-direction: column;
  gap: 2.75rem;
}

.archive-year__header {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  margin-block-end: 0.9rem;
}

.archive-year__title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
}

.archive-year__count {
  font-size: 0.82rem;
  color: var(--vp-c-text-3);
  font-variant-numeric: tabular-nums;
}

.archive-list {
  list-style: none;
  margin: 0;
  padding: 0 0 0 1.25rem;
  border-inline-start: 1px solid var(--vp-c-divider);
}

.archive-item {
  position: relative;
}

.archive-item::before {
  content: '';
  position: absolute;
  inset-inline-start: calc(-1.25rem - 4px);
  inset-block-start: 1.15rem;
  inline-size: 7px;
  block-size: 7px;
  border-radius: 50%;
  background-color: var(--vp-c-bg);
  border: 1.5px solid var(--blog-accent-warm);
  transition:
    background-color var(--blog-dur-fast) var(--blog-ease-out),
    border-color var(--blog-dur-fast) var(--blog-ease-out),
    box-shadow var(--blog-dur-fast) var(--blog-ease-out),
    transform var(--blog-dur-fast) var(--blog-ease-out);
}

.archive-item:hover::before {
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

@media (prefers-reduced-motion: no-preference) {
  .archive-item:hover::before {
    transform: scale(1.35);
  }
}

.archive-item__link {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding-block: 0.65rem;
  text-decoration: none;
  transition: transform var(--blog-dur-fast) var(--blog-ease-out);
}

@media (prefers-reduced-motion: no-preference) {
  .archive-item__link:hover {
    transform: translateX(4px);
  }

  .archive-item__link:active {
    transform: translateX(2px) scale(0.995);
  }
}

.archive-item__date {
  min-inline-size: 3.1rem;
  flex-shrink: 0;
}

.archive-item__title {
  flex: 1;
  font-size: 0.98rem;
  color: var(--vp-c-text-1);
  line-height: 1.55;
  transition: color var(--blog-dur-fast) var(--blog-ease-out);
}

.archive-item__link:hover .archive-item__title {
  color: var(--vp-c-brand-1);
}

.archive-item__cat {
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .archive-item__link {
    flex-wrap: wrap;
    gap: 0.35rem 0.65rem;
  }

  .archive-item__title {
    flex-basis: 100%;
    order: 2;
  }

  .archive-item__cat {
    order: 1;
  }
}
</style>
