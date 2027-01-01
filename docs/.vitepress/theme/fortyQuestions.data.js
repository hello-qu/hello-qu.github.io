import { createContentLoader } from 'vitepress'
import { parsePostDate } from '../utils/date.js'
import { ensureHtmlUrl } from '../utils/posts.js'
import {
  countAnsweredQuestions,
  extractYearFromPath,
  isDraftFrontmatter,
  isFortyQuestionsIndexPath,
  parseQuestionsFromIndex
} from '../utils/forty-questions.js'

export default createContentLoader('40-questions/*.md', {
  includeSrc: true,
  render: false,
  transform(raw) {
    const indexPage = raw.find((page) => isFortyQuestionsIndexPath(page.url))
    const questions = indexPage ? parseQuestionsFromIndex(indexPage.src) : []
    const defaultTotal = questions.length || 40

    const entries = raw
      .map((page) => {
        const year = extractYearFromPath(page.url)
        if (!year) return null

        const url = ensureHtmlUrl(page.url)
        const draft = isDraftFrontmatter(page.frontmatter)
        const dateInfo = parsePostDate(page.frontmatter?.date)
        const { answered, total } = countAnsweredQuestions(page.src, defaultTotal)

        return {
          year,
          title: page.frontmatter?.title || `${year} 年度四十问`,
          url,
          date: dateInfo.valid ? dateInfo.iso : '',
          dateText: dateInfo.valid ? dateInfo.formatted : '',
          draft,
          answered,
          total
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.year - a.year)

    const publishedYears = entries.filter((item) => !item.draft)

    return {
      questions,
      publishedYears,
      entries
    }
  }
})
