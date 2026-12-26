<script setup>
import DefaultTheme from 'vitepress/theme'
import ArticleHeader from './components/ArticleHeader.vue'
import ArticleFooter from './components/ArticleFooter.vue'
import ImageLightbox from './components/ImageLightbox.vue'

const { Layout } = DefaultTheme
</script>

<template>
  <Layout>
    <template #doc-before>
      <ArticleHeader />
    </template>
    <template #doc-after>
      <ArticleFooter />
    </template>
    <template #layout-bottom>
      <ImageLightbox />
    </template>
  </Layout>
</template>
