import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { parsePostDate } from './date.js'
import {
  AUTHOR_NAME,
  SITE_DESCRIPTION,
  SITE_TITLE,
  SITE_URL,
  encodeUrlPath,
  extractExcerpt,
  getCategoryByPath,
  normalizeTags
} from './posts.js'

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function collectArticleFiles(docsDir) {
  const dirs = ['Javascript', 'others']
  const files = []

  for (const dir of dirs) {
    const absDir = path.join(docsDir, dir)
    if (!fs.existsSync(absDir)) continue
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue
      if (/^(index|README)\.md$/i.test(entry.name)) continue
      files.push({
        dir,
        filename: entry.name,
        absPath: path.join(absDir, entry.name)
      })
    }
  }

  return files
}

export async function generateRss(siteConfig) {
  const docsDir = siteConfig.srcDir
  const outDir = siteConfig.outDir
  const files = collectArticleFiles(docsDir)

  const items = files
    .map(({ dir, filename, absPath }) => {
      const raw = fs.readFileSync(absPath, 'utf-8')
      const { data } = matter(raw)
      const slug = filename.replace(/\.md$/, '')
      const urlPath = `/${dir}/${slug}.html`
      const fullUrl = `${SITE_URL}${encodeUrlPath(urlPath)}`
      const dateInfo = parsePostDate(data.date)
      const category = getCategoryByPath(urlPath)
      const tags = normalizeTags(data.tags)
      const excerpt = extractExcerpt(raw, data.description, 180)

      return {
        title: data.title || slug,
        link: fullUrl,
        guid: fullUrl,
        pubDate: dateInfo.rfc822,
        timestamp: dateInfo.timestamp,
        description: excerpt,
        categories: [category.label, ...tags]
      }
    })
    .sort((a, b) => b.timestamp - a.timestamp)

  const lastBuildDate = items[0]?.pubDate || new Date().toUTCString()
  const feedUrl = `${SITE_URL}/feed.xml`

  const itemsXml = items
    .map((item) => {
      const categoryTags = item.categories
        .map((c) => `      <category>${escapeXml(c)}</category>`)
        .join('\n')

      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>
      <pubDate>${escapeXml(item.pubDate)}</pubDate>
      <description>${escapeXml(item.description)}</description>
${categoryTags}
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>zh-CN</language>
    <managingEditor>${escapeXml(AUTHOR_NAME)}</managingEditor>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`

  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'feed.xml'), xml, 'utf-8')
}
