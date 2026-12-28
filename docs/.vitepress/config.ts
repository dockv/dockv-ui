import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  lang: "zh-CN",
  title: "DockV UI",
  description: "A Web Component based UI library for React and Vue",
  head: [['link', { rel: 'icon', href: '/logo.png' }]],
  // 让 Vue 编译器把所有 `dv-` 开头的标签视为原生自定义元素（Web Component），
  // 而不是当作可注册的 Vue 组件去解析，从而消除 "Failed to resolve component: dv-*" 告警。
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag.startsWith('dv-'),
      },
    },
  },
  // 允许预览环境通过自定义域名访问文档开发服务器
  vite: {
    server: {
      allowedHosts: ["preview-ui.dockv.cc"],
    },
  },
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    logo: { src:'/logo.png',alt:'' },
    nav: [
      { text: 'Home', link: '/' },
      { text: '组件', link: '/components' }
    ],

    sidebar: [
      {
        text: 'Components 组件',
        items: [
          { text: 'Overview 组件总览', link: '/components' },
        ]
      },
      {
        text: 'Base 基础',
        items: [
          { text: 'Icon | 图标', link: '/components/icon' },
          { text: 'Button | 按钮', link: '/components/button' },
        ]
      },
      {
        text: 'Form 表单',
        items: [
          { text: 'Switch | 开关', link: '/components/switch' },
        ]
      },
      {
        text: 'Layout 布局',
        items: [
          { text: 'Divider | 分隔线', link: '/components/divider' },
        ]
      },
      {
        text: 'Display 展示',
        items: [
          { text: 'Tag | 标签', link: '/components/tag' },
        ]
      },
      {
        text: 'Feedback 反馈',
        items: [
          { text: 'Notification | 通知', link: '/components/notification' },
        ]
      },
      {
        text: 'Design Tokens 设计变量',
        link: '/tokens'
      },
      {
        text: 'Global Config 全局配置',
        link: '/global-config'
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/dockv/dockv-ui' }
    ],

    footer: {
      copyright: 'Copyright © 2026-present DockV'
    },

    search: {
      provider: 'local'
    },

    outline:{
      level: 'deep'
    }
  }
})
