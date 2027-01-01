import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { defineConfig } from 'vitepress'
import { parsePostDate } from './utils/date.js'
import { isDraftFrontmatter } from './utils/forty-questions.js'
import {
  SITE_DESCRIPTION,
  SITE_TITLE,
  SITE_URL,
  encodeUrlPath,
  extractExcerpt
} from './utils/posts.js'
import { generateRss } from './utils/rss.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_DIR = path.resolve(__dirname, '..')

function getDraftFortyQuestionExcludes() {
  const dir = path.join(DOCS_DIR, '40-questions')
  if (!fs.existsSync(dir)) return []

  const excludes = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !/^\d{4}\.md$/.test(entry.name)) continue
    try {
      const raw = fs.readFileSync(path.join(dir, entry.name), 'utf-8')
      const { data } = matter(raw)
      if (isDraftFrontmatter(data)) {
        excludes.push(`40-questions/${entry.name}`)
      }
    } catch {
      // Ignore unreadable files
    }
  }
  return excludes
}

const isDevCommand = process.argv.some((arg) => arg === 'dev')
const isBuildCommand = !isDevCommand && process.argv.some((arg) => arg === 'build')
const draftExcludes = isBuildCommand ? getDraftFortyQuestionExcludes() : []

const RSS_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19 7.38 20 6.18 20C5 20 4 19 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27V4.44m0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93V10.1Z"/></svg>'

const NOTO_SERIF_URL =
  'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600;700&display=swap'

export default defineConfig({
  lang: 'zh-CN',
  title: SITE_TITLE,
  titleTemplate: ':title · QuJun',
  description: SITE_DESCRIPTION,
  base: '/',
  // Keep .html suffix so percent-encoded CJK/space URLs hit static files directly on GitHub Pages
  cleanUrls: false,
  lastUpdated: true,
  srcExclude: draftExcludes,

  sitemap: {
    hostname: SITE_URL
  },

  head: [
    ['meta', { name: 'color-scheme', content: 'light dark' }],
    ['meta', { name: 'theme-color', content: '#FAF8F4', media: '(prefers-color-scheme: light)' }],
    ['meta', { name: 'theme-color', content: '#181715', media: '(prefers-color-scheme: dark)' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    [
      'link',
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `${SITE_TITLE} RSS 订阅`,
        href: '/feed.xml'
      }
    ],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: NOTO_SERIF_URL,
        media: 'print',
        onload: "this.media='all'"
      }
    ],
    ['meta', { property: 'og:site_name', content: SITE_TITLE }],
    ['meta', { property: 'og:locale', content: 'zh_CN' }]
  ],

  transformPageData(pageData, { siteConfig }) {
    pageData.frontmatter.head ??= []

    // Dynamic tag route title
    if (pageData.params?.tag) {
      pageData.title = `标签：${pageData.params.tag}`
    }

    const relativePath = pageData.relativePath || ''
    const isArticle =
      (relativePath.startsWith('Javascript/') || relativePath.startsWith('others/')) &&
      !/\/(index|README)\.md$/i.test(relativePath)

    let pageDescription = pageData.frontmatter.description || pageData.description || SITE_DESCRIPTION
    if (isArticle && !pageData.frontmatter.description) {
      try {
        const absPath = path.join(siteConfig.srcDir, relativePath)
        const raw = fs.readFileSync(absPath, 'utf-8')
        const autoExcerpt = extractExcerpt(raw, '', 140)
        if (autoExcerpt) {
          pageDescription = autoExcerpt
          pageData.description = autoExcerpt
        }
      } catch {
        // Fallback to default site description
      }
    }

    const urlPath =
      '/' +
      relativePath
        .replace(/(^|\/)index\.md$/, '$1')
        .replace(/\.md$/, '.html')
    const canonicalUrl = `${SITE_URL}${encodeUrlPath(urlPath === '/' ? '' : urlPath)}`
    const pageTitle = pageData.title ? `${pageData.title} · ${SITE_TITLE}` : SITE_TITLE

    pageData.frontmatter.head.push(
      ['link', { rel: 'canonical', href: canonicalUrl }],
      ['meta', { property: 'og:type', content: isArticle ? 'article' : 'website' }],
      ['meta', { property: 'og:title', content: pageTitle }],
      ['meta', { property: 'og:description', content: pageDescription }],
      ['meta', { property: 'og:url', content: canonicalUrl }]
    )

    if (isArticle && pageData.frontmatter.date) {
      const dateInfo = parsePostDate(pageData.frontmatter.date)
      if (dateInfo.valid) {
        pageData.frontmatter.head.push([
          'meta',
          { property: 'article:published_time', content: dateInfo.iso }
        ])
      }
    }
  },

  async buildEnd(siteConfig) {
    await generateRss(siteConfig)
  },

  themeConfig: {
    siteTitle: SITE_TITLE,

    nav: [
      { text: '首页', link: '/' },
      { text: '技术', link: '/Javascript/', activeMatch: '^/Javascript/' },
      { text: '随笔', link: '/others/', activeMatch: '^/others/' },
      { text: '归档', link: '/archive/', activeMatch: '^/archive/' },
      { text: '标签', link: '/tags/', activeMatch: '^/tags/' },
      { text: '关于', link: '/about.html', activeMatch: '^/about' }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/hello-qu', ariaLabel: 'GitHub' },
      {
        icon: { svg: RSS_ICON_SVG },
        link: '/feed.xml',
        ariaLabel: 'RSS 订阅'
      }
    ],

    search: {
      provider: 'local',
      options: {
        _render(src, env, md) {
          const html = md.render(src, env)
          if (env.frontmatter?.search === false) return ''
          if (isDraftFrontmatter(env.frontmatter)) return ''
          if (env.frontmatter?.layout === 'page') return ''
          const tags = Array.isArray(env.frontmatter?.tags)
            ? env.frontmatter.tags.join(' ')
            : typeof env.frontmatter?.tags === 'string'
              ? env.frontmatter.tags
              : ''
          const rawTitle = String(env.frontmatter?.title || '')
          const titleKeywords = rawTitle
            .replace(/[｜|，,。：:；;、\-—()（）《》【】]/g, ' ')
            .replace(/([\u4e00-\u9fff])([A-Za-z0-9])/g, '$1 $2')
            .replace(/([A-Za-z0-9])([\u4e00-\u9fff])/g, '$1 $2')
            .trim()
          const extraText = [tags, titleKeywords].filter(Boolean).join(' ')
          const extraHtml = extraText ? `\n<p>${extraText}</p>` : ''
          if (rawTitle && !/^<h1[\s>]/i.test(html.trim())) {
            const safeTitle = rawTitle
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
            return `<h1>${safeTitle}<a class="header-anchor" href="#"></a></h1>\n${html}${extraHtml}`
          }
          return `${html}${extraHtml}`
        },
        translations: {
          button: {
            buttonText: '搜索文章',
            buttonAriaLabel: '搜索文章'
          },
          modal: {
            displayDetails: '显示详细列表',
            resetButtonTitle: '清除搜索条件',
            backButtonTitle: '关闭搜索',
            noResultsText: '没有找到相关文章',
            footer: {
              selectText: '选择',
              selectKeyAriaLabel: '回车选择',
              navigateText: '切换',
              navigateUpKeyAriaLabel: '向上移动',
              navigateDownKeyAriaLabel: '向下移动',
              closeText: '关闭',
              closeKeyAriaLabel: '按 Esc 关闭'
            }
          }
        }
      }
    },

    outline: {
      level: [2, 3],
      label: '本页目录'
    },

    docFooter: {
      prev: false,
      next: false
    },

    lastUpdated: {
      text: '最后更新于',
      formatOptions: {
        dateStyle: 'short'
      }
    },

    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换至浅色模式',
    darkModeSwitchTitle: '切换至深色模式',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    langMenuLabel: '多语言',
    externalLinkIcon: false,

    footer: {
      message: '慢下来，认真记录 · <a href="/feed.xml">RSS 订阅</a>',
      copyright: '© 2017–Present QuJun'
    }
  }
})