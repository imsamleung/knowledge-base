# Sam’s Notes

[English](README.md) · [繁體中文](README.zh-Hant.md)

这是一个基于 Docusaurus 的三语笔记站。英文、香港繁体中文和简体中文使用相同的界面。即使还没有文章，首页、全部主题、我的收藏、浏览记录和 404 页面均可访问。发布第一篇笔记后，系统会根据文件路径生成主题、侧边栏和搜索索引。

## 预览简体中文版

准备好 Git 和 npm，使用 [.nvmrc](.nvmrc) 指定的 Node 22。在项目根目录运行以下命令。如果已选好 Node 版本，可以跳过 `nvm use`。

```sh
nvm use
npm ci --ignore-scripts --no-fund --no-audit
npm run start -- --locale zh-Hans --host 127.0.0.1 --port 4317 --no-open
```

打开 `http://127.0.0.1:4317/knowledge-base/zh-Hans/`。开发模式一次只加载一种语言。按 Ctrl+C 停止服务后，运行以下命令，即可在同一预览中切换三种语言。

```sh
npm run verify
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

英文首页是 `http://127.0.0.1:4317/knowledge-base/`，繁体中文版是 `http://127.0.0.1:4317/knowledge-base/zh-Hant/`。网址前缀取决于 [site.json](site.json) 和[部署配置](maintenance/development.md#site-address)。

## 日常修改

- **[修改文案](maintenance/DESIGN.md#更換站名和文案)**　在 [site.json](site.json) 设置站名、各语言的两段式首页标题、描述和搜索提示。已上线的站点请保留 `storage`，方便读者继续使用本地收藏和记录。
- **写笔记**　运行 `npm run note -- --preview concept` 只会显示大纲。开始写作时，按[写作指南](CONTRIBUTING.md#create-a-note)创建草稿。英文可以先发布，译文审核后再上线。
- **使用 Git**　先阅读 [.githooks](.githooks)，再运行一次 `npm run hooks` 启用本地检查。提交信息采用 Conventional Commits。本地验证不会发布网站。

## 维护入口

| 工作 | 文档 |
| --- | --- |
| 了解设计、定位代码 | [设计指南](maintenance/DESIGN.md) · [产品原则](maintenance/DESIGN.md#產品設計原則) · [架构](maintenance/DESIGN.md#程式架構) |
| 写笔记、添加主题、翻译 | [写作](CONTRIBUTING.md) · [内容模型](maintenance/content-model.md) · [翻译](maintenance/content-model.md#translate-and-check) |
| 检查搜索、收藏和浏览记录 | [搜索与筛选](maintenance/DESIGN.md#搜尋與排序) · [手动验收](maintenance/development.md#手動驗收) |
| 测试、提交、配置 GitHub Pages | [开发流程](maintenance/development.md) · [自动化和部署](maintenance/development.md#github-actions-and-pages) · [协作指引](AGENTS.md) |

搜索在浏览器中运行，收藏和浏览记录可以导出为 JSON。维护文档保留在仓库中，不会出现在笔记目录里。
