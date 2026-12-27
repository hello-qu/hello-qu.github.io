import { createContentLoader } from 'vitepress'
import { parsePostDate } from '../utils/date.js'
import {
  computeReadingStats,
  decodeUriSafe,
  ensureHtmlUrl,
  extractExcerpt,
  getCategoryByPath,
  isArticleUrl,
  normalizePostUrl,
  normalizeTags
} from '../utils/posts.js'

export default createContentLoader(['Javascript/*.md', 'others/*.md'], {
  includeSrc: true,
  render: false,
  transform(raw) {
    return raw
      .filter((page) => isArticleUrl(page.url))
      .map((page) => {
        const postUrl = ensureHtmlUrl(page.url)
        const decodedUrl = decodeUriSafe(normalizePostUrl(postUrl))
        const fallbackTitle = decodedUrl.split('/').pop() || '未命名文章'
        const dateInfo = parsePostDate(page.frontmatter?.date)
        const category = getCategoryByPath(decodedUrl)
        const { wordCount, readingTime } = computeReadingStats(page.src)
        const excerpt = extractExcerpt(page.src, page.frontmatter?.description)

        return {
          title: page.frontmatter?.title || fallbackTitle,
          url: postUrl,
          date: dateInfo.iso,
          dateText: dateInfo.formatted,
          year: dateInfo.year,
          monthDay: dateInfo.monthDay,
          timestamp: dateInfo.timestamp,
          tags: normalizeTags(page.frontmatter?.tags),
          category: category.key,
          categoryDir: category.dir,
          categoryLabel: category.label,
          categoryLink: category.link,
          wordCount,
          readingTime,
          excerpt
        }
      })
      .sort((a, b) => b.timestamp - a.timestamp)
  }
})