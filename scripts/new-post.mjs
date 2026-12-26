#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const docsDir = path.join(rootDir, 'docs')

const CATEGORY_MAP = {
  tech: { dir: 'Javascript', label: '技术', defaultTag: '前端' },
  js: { dir: 'Javascript', label: '技术', defaultTag: '前端' },
  essay: { dir: 'others', label: '随笔', defaultTag: '随笔' },
  others: { dir: 'others', label: '随笔', defaultTag: '随笔' }
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatNow() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

function printUsage() {
  console.log(`用法：
  pnpm new "文章标题" [--cat tech|essay] [--tags "标签1,标签2"] [--dry-run]

示例：
  pnpm new "深入理解 CSS 层叠上下文" --cat tech --tags "前端,CSS"
  pnpm new "秋日散步随记" --cat essay --tags "随笔,生活"
`)
}

function parseArgs(argv) {
  const positional = []
  let cat = 'essay'
  let tagsRaw = ''
  let dryRun = false
  let help = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '-h' || arg === '--help') {
      help = true
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--cat' || arg === '-c') {
      cat = (argv[i + 1] || '').toLowerCase()
      i += 1
    } else if (arg.startsWith('--cat=')) {
      cat = arg.slice('--cat='.length).toLowerCase()
    } else if (arg === '--tags' || arg === '-t') {
      tagsRaw = argv[i + 1] || ''
      i += 1
    } else if (arg.startsWith('--tags=')) {
      tagsRaw = arg.slice('--tags='.length)
    } else if (!arg.startsWith('-')) {
      positional.push(arg)
    }
  }

  return { title: positional.join(' ').trim(), cat, tagsRaw, dryRun, help }
}

function sanitizeFilename(title) {
  return title
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function yamlEscape(value) {
  if (/[:#[\]{}&*!|>'"%@`]/.test(value) || value.trim() !== value) {
    return JSON.stringify(value)
  }
  return value
}

const { title, cat, tagsRaw, dryRun, help } = parseArgs(process.argv.slice(2))

if (help || !title) {
  printUsage()
  process.exit(help ? 0 : 1)
}

const targetCategory = CATEGORY_MAP[cat]
if (!targetCategory) {
  console.error(`不支持的分类 "${cat}"，可选值：tech / essay`)
  process.exit(1)
}

const parsedTags = tagsRaw
  .split(/[,，]/)
  .map((t) => t.trim())
  .filter(Boolean)

const tags = parsedTags.length > 0 ? parsedTags : [targetCategory.defaultTag]
const filename = `${sanitizeFilename(title)}.md`
const targetDir = path.join(docsDir, targetCategory.dir)
const targetPath = path.join(targetDir, filename)

if (!dryRun && fs.existsSync(targetPath)) {
  console.error(`文件已存在，已取消写入：${path.relative(rootDir, targetPath)}`)
  process.exit(1)
}

const content = `---
title: ${yamlEscape(title)}
date: ${formatNow()}
tags: [${tags.map(yamlEscape).join(', ')}]
description: ""
---

在这里开始写正文……
`

if (dryRun) {
  console.log(`[dry-run] 目标文件：${path.relative(rootDir, targetPath)}`)
  console.log(content)
  process.exit(0)
}

fs.mkdirSync(targetDir, { recursive: true })
fs.writeFileSync(targetPath, content, 'utf-8')
console.log(`已创建${targetCategory.label}文章：${path.relative(rootDir, targetPath)}`)
