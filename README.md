# ZhiluCommunity.github.io

智路OS 4.0 官网，部署在 GitHub Pages：`https://zhilucommunity.github.io`。

## 本地预览

```bash
npm install
npm run docs:dev      # 开发预览，改动实时刷新
npm run docs:build    # 构建静态文件到 docs/.vitepress/dist
npm run docs:preview  # 预览构建结果
```

需要 Node 18 及以上。

## 目录

```
docs/
├─ index.md          首页
├─ start.md          快速开始
├─ guide/            文档：技术规范、包管理工具、端侧管理模块、项目迁移
├─ public/           架构图、favicon
└─ .vitepress/       站点配置与主题样式
```

## 发布

推送到 `main` 后，GitHub Actions 自动构建并发布到 Pages。首次使用需在仓库 Settings → Pages 中把 Source 设为 GitHub Actions。

仓库需为公开仓库。
