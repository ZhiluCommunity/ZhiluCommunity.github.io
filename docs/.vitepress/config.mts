import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: '智路OS 4.0',
  description: '“双智”城市数字化通用底座',
  base: '/',
  appearance: false,
  head: [['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }]],
  themeConfig: {
    siteTitle: '智路OS',
    externalLinkIcon: false,
    aside: 'left',
    nav: [
      { text: '首页', link: '/' },
      {
        text: '文档',
        items: [
          { text: '技术规范', link: '/guide/spec' },
          { text: '包管理工具', link: '/guide/package' },
          { text: '端侧管理模块', link: '/guide/manager' },
          { text: '项目迁移', link: '/guide/migration' }
        ]
      },
      { text: '快速开始', link: '/start' },
      { text: '开源', link: 'https://gitee.com/ZhiluCommunity' }
    ],
    outline: { level: [2, 3], label: '本页目录' },
    search: { provider: 'local' }
  }
})
