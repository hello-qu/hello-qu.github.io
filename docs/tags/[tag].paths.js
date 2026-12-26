import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { normalizeTags } from '../.vitepress/utils/posts.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default {
  paths() {
    const docsDir = path.resolve(__dirname, '..')
    const articleDirs = ['Javascript', 'others']
    const tags = new Set()

    for (const dir of articleDirs) {
      const absDir = path.join(docsDir, dir)
      if (!fs.existsSync(absDir)) continue

      for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.md')) continue
        if (/^(index|README)\.md$/i.test(entry.name)) continue

        const content = fs.readFileSync(path.join(absDir, entry.name), 'utf-8')
        const { data } = matter(content)
        for (const tag of normalizeTags(data.tags)) {
          tags.add(tag)
        }
      }
    }

    return Array.from(tags).map((tag) => ({ params: { tag } }))
  }
}
