import { stripFrontmatter } from './posts.js'

const QUESTIONS_BLOCK_RE = /<!--\s*questions:start\s*-->([\s\S]*?)<!--\s*questions:end\s*-->/i
const LIST_ITEM_RE = /^\s*(\d+)\.\s+(.+?)\s*$/
const YEAR_PATH_RE = /(?:^|\/)40-questions\/(\d{4})(?:\.(?:md|html))?$/
const INDEX_PATH_RE = /^\/40-questions\/(?:index\.html)?$/

/**
 * Parse the ordered question list from docs/40-questions/index.md.
 * Uses explicit HTML comment markers when present, falling back to top-level numbered items.
 */
export function parseQuestionsFromIndex(rawMarkdown) {
  const body = stripFrontmatter(rawMarkdown)
  const blockMatch = body.match(QUESTIONS_BLOCK_RE)
  const source = blockMatch ? blockMatch[1] : body

  const questions = []
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(LIST_ITEM_RE)
    if (!match) continue
    questions.push({
      number: Number(match[1]),
      text: match[2].trim()
    })
  }

  return questions
}

/**
 * Format a Date object as YYYY-MM-DD in local time.
 */
export function formatDateYmd(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Build a portable standard Markdown template for a specific year's answers.
 */
export function buildYearTemplate({
  year = new Date().getFullYear(),
  questions = [],
  dateStr = formatDateYmd(),
  draft = true
} = {}) {
  const y = String(year)
  const frontmatterLines = [
    '---',
    `title: ${y} 年度四十问`,
    `year: ${y}`,
    `date: ${dateStr}`
  ]

  if (draft) {
    frontmatterLines.push('draft: true')
  }

  frontmatterLines.push(
    `description: ${y} 年的四十个年度自省问题与回答。`,
    '---'
  )

  const sections = questions.map((item, idx) => {
    const num = Number.isFinite(item?.number) ? item.number : idx + 1
    const text = typeof item === 'string' ? item : item?.text || ''
    return `## ${num}. ${text}\n`
  })

  const hint = draft
    ? '<!-- 写完后将上方 frontmatter 中的 draft: true 删除（或改为 false），推送后即可上线展示 -->\n\n'
    : ''

  return `${frontmatterLines.join('\n')}\n\n# ${y} 年度四十问\n\n${hint}${sections.join('\n')}`
}

/**
 * Count how many H2 question sections have non-empty answer text underneath.
 */
export function countAnsweredQuestions(rawMarkdown, fallbackTotal = 40) {
  const body = stripFrontmatter(rawMarkdown).replace(/<!--[\s\S]*?-->/g, '')
  const lines = body.split(/\r?\n/)

  const sections = []
  let current = null

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+?)\s*$/)
    if (headingMatch) {
      if (current) sections.push(current)
      current = { heading: headingMatch[1], contentLines: [] }
      continue
    }
    if (current) {
      current.contentLines.push(line)
    }
  }
  if (current) sections.push(current)

  const numbered = sections.filter((s) => /^\d+[.、\s]/.test(s.heading))
  const target = numbered.length > 0 ? numbered : sections

  if (target.length === 0) {
    return { answered: 0, total: fallbackTotal }
  }

  const answered = target.filter((section) =>
    section.contentLines.some((l) => l.trim().length > 0)
  ).length

  return {
    answered,
    total: target.length
  }
}

export function isDraftFrontmatter(frontmatter) {
  if (!frontmatter) return false
  return frontmatter.draft === true || String(frontmatter.draft).trim().toLowerCase() === 'true'
}

export function extractYearFromPath(urlOrPath) {
  const match = String(urlOrPath || '').match(YEAR_PATH_RE)
  return match ? Number(match[1]) : null
}

export function isFortyQuestionsIndexPath(urlPath) {
  return INDEX_PATH_RE.test(String(urlPath || ''))
}

export function isFortyQuestionsRoute(urlPath) {
  const p = String(urlPath || '')
  return isFortyQuestionsIndexPath(p) || extractYearFromPath(p) !== null
}
