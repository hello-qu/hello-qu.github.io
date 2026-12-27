export const SITE_URL = 'https://qujun.cn'
export const SITE_TITLE = 'QuJun'
export const SITE_DESCRIPTION = '写代码，也写生活。QuJun 的个人技术笔记与随笔空间。'
export const AUTHOR_NAME = 'QuJun'

export const CATEGORIES = {
  Javascript: {
    key: 'tech',
    dir: 'Javascript',
    label: '技术',
    title: '技术札记',
    subtitle: '前端工程、语言细节与踩坑复盘。',
    link: '/Javascript/'
  },
  others: {
    key: 'essay',
    dir: 'others',
    label: '随笔',
    title: '随笔杂记',
    subtitle: '生活片段、读书思考与时间留痕。',
    link: '/others/'
  }
}

export function normalizeTags(rawTags) {
  if (!rawTags) return []
  const list = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(/[,，]/)
      : []

  const seen = new Set()
  const result = []
  for (const item of list) {
    const tag = String(item ?? '').trim()
    if (tag && !seen.has(tag)) {
      seen.add(tag)
      result.push(tag)
    }
  }
  return result
}

export function getCategoryByPath(urlOrRelativePath) {
  const normalized = String(urlOrRelativePath || '').replace(/^\/+/, '')
  if (normalized.startsWith('Javascript/')) return CATEGORIES.Javascript
  if (normalized.startsWith('others/')) return CATEGORIES.others
  return {
    key: 'other',
    dir: '',
    label: '文章',
    title: '文章列表',
    subtitle: '',
    link: '/'
  }
}

export function isArticleUrl(url) {
  if (!url) return false
  const clean = decodeUriSafe(url)
  const inArticleDir = clean.startsWith('/Javascript/') || clean.startsWith('/others/')
  if (!inArticleDir) return false
  if (clean.endsWith('/')) return false
  if (/\/(index|README)(\.html)?$/i.test(clean)) return false
  return true
}

export function normalizePostUrl(url) {
  return String(url || '').replace(/\.html$/, '')
}

export function ensureHtmlUrl(url) {
  const str = String(url || '')
  if (!str || str.endsWith('/') || str.endsWith('.html')) return str
  return `${str}.html`
}

export function decodeUriSafe(str) {
  try {
    return decodeURI(str)
  } catch {
    return str
  }
}

export function decodeComponentSafe(str) {
  try {
    return decodeURIComponent(str)
  } catch {
    return str
  }
}

export function encodeUrlPath(urlPath) {
  const clean = decodeUriSafe(String(urlPath || ''))
  return clean
    .split('/')
    .map((segment) => (segment ? encodeURIComponent(segment) : ''))
    .join('/')
}

export function stripFrontmatter(src) {
  return String(src || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
}

export function stripMarkdown(markdown) {
  return String(markdown || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\uFFFC/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function computeReadingStats(src) {
  const body = stripFrontmatter(src).replace(/<!--[\s\S]*?-->/g, ' ')
  const plain = stripMarkdown(body)
  const cjkMatches = plain.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g) || []
  const latinMatches = plain
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g, ' ')
    .match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []

  const wordCount = cjkMatches.length + latinMatches.length
  const readingTime = Math.max(1, Math.ceil(wordCount / 300))

  return { wordCount, readingTime }
}

export function extractExcerpt(src, explicitDescription, maxLength = 115) {
  if (typeof explicitDescription === 'string' && explicitDescription.trim()) {
    return explicitDescription.trim()
  }

  const body = stripFrontmatter(src)
  const moreParts = body.split(/<!--\s*more\s*-->/i)
  const candidate = moreParts.length > 1 && moreParts[0].trim() ? moreParts[0] : body
  const plain = stripMarkdown(candidate)

  if (plain.length <= maxLength) return plain
  return `${plain.slice(0, maxLength).trim()}…`
}
