#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildYearTemplate,
  formatDateYmd,
  parseQuestionsFromIndex
} from '../docs/.vitepress/utils/forty-questions.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const fqDir = path.join(rootDir, 'docs', '40-questions')
const indexPath = path.join(fqDir, 'index.md')

function printUsage() {
  console.log(`用法：
  pnpm new:40q [年份] [--published] [--dry-run]

说明：
  - 不传年份时默认使用当前年份（如 ${new Date().getFullYear()}）
  - 默认生成带 draft: true 的草稿文件，写完后删去 draft: true 即可在构建部署时上线
  - 传入 --published 可直接生成非草稿文件
  - 问题清单自动读取自 docs/40-questions/index.md

示例：
  pnpm new:40q
  pnpm new:40q 2026
  pnpm new:40q 2026 --dry-run
`)
}

function parseArgs(argv) {
  let year = null
  let dryRun = false
  let published = false
  let help = false

  for (const arg of argv) {
    if (arg === '-h' || arg === '--help') {
      help = true
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--published') {
      published = true
    } else if (!arg.startsWith('-') && !year) {
      year = arg.trim()
    }
  }

  return { year, dryRun, published, help }
}

const { year: rawYear, dryRun, published, help } = parseArgs(process.argv.slice(2))

if (help) {
  printUsage()
  process.exit(0)
}

const year = rawYear || String(new Date().getFullYear())
if (!/^\d{4}$/.test(year)) {
  console.error(`无效的年份 "${year}"，请传入 4 位数字年份（例如 2026）。`)
  process.exit(1)
}

if (!fs.existsSync(indexPath)) {
  console.error(`未找到问题清单源文件：${path.relative(rootDir, indexPath)}`)
  process.exit(1)
}

const indexRaw = fs.readFileSync(indexPath, 'utf-8')
const questions = parseQuestionsFromIndex(indexRaw)

if (questions.length === 0) {
  console.error(`未能从 ${path.relative(rootDir, indexPath)} 解析到问题列表。`)
  process.exit(1)
}

const targetPath = path.join(fqDir, `${year}.md`)

if (!dryRun && fs.existsSync(targetPath)) {
  console.error(`文件已存在，已取消写入：${path.relative(rootDir, targetPath)}`)
  process.exit(1)
}

const content = buildYearTemplate({
  year: Number(year),
  questions,
  dateStr: formatDateYmd(new Date()),
  draft: !published
})

if (dryRun) {
  console.log(`[dry-run] 目标文件：${path.relative(rootDir, targetPath)}（共 ${questions.length} 题）`)
  console.log(content)
  process.exit(0)
}

fs.mkdirSync(fqDir, { recursive: true })
fs.writeFileSync(targetPath, content, 'utf-8')
console.log(
  `已创建 ${year} 年度四十问${published ? '' : '（草稿）'}：${path.relative(rootDir, targetPath)}（共 ${questions.length} 题）`
)
