import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import DirIndex from './DirIndex.vue'
import TagList from './TagList.vue'
import HomePage from './components/HomePage.vue'
import ArchivePage from './components/ArchivePage.vue'
import './styles/custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app
      .component('HomePage', HomePage)
      .component('DirIndex', DirIndex)
      .component('TagList', TagList)
      .component('ArchivePage', ArchivePage)
  }
}