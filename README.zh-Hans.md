# Sam’s Notes

[English](README.md) · [繁體中文](README.zh-Hant.md)

这是一个基于 Docusaurus 的三语工程笔记站。读者可以直接打开章节、搜索命令，在浏览器中收藏笔记。作者可以从空站开始，先发布英文原文，再逐步添加繁体中文和简体中文译文。

## 在本地预览三种语言

首次预览只在本地构建网站，不会发布或添加文章。请准备 Git、npm 和 Node 22.14 或更高的 22.x 版本。如果已选好兼容的 Node 版本，可以跳过 `nvm use`。

1. 在刚下载的项目根目录中，按锁文件安装依赖并启动预览。`npm ci` 会重新创建本地依赖目录。

   ```sh
   nvm use
   npm ci --ignore-scripts --no-fund --no-audit
   npm run build
   npm run serve -- --host 127.0.0.1 --port 4317 --no-open
   ```

2. 打开简体中文首页 `http://127.0.0.1:4317/knowledge-base/zh-Hans/`，切换到英文和香港繁体中文。你应该仍在首页，界面控件会随所选语言变化。
3. 打开“所有主题”。空站会显示提示，没有示例文章。返回首页，按 `/`，确认焦点移到搜索框。
4. 按 Ctrl+C 停止服务器。运行 `npm run note -- --preview concept` 可以查看笔记大纲，不会创建文件。

如果网址不同，请检查[网站前缀](maintenance/development-and-deployment.md#site-address)。需要边改边看时，可以启动[单语言开发服务器](maintenance/development-and-deployment.md#prepare-a-checkout)。

## 按需查阅指南

维护指南使用英文编写。以下链接直达相关章节。

| 需求 | 从这里开始 |
| --- | --- |
| **入门教程** · 试用网站 | [在本地预览三种语言](#在本地预览三种语言) |
| **操作指南** · 编写和维护笔记 | [创建笔记](CONTRIBUTING.md#create-a-note) · [整理主题](maintenance/content-and-translation.md#organize-a-topic) · [翻译与审核](maintenance/content-and-translation.md#translate-and-check) |
| **操作指南** · 修改网站 | [修改文案](maintenance/design-and-architecture.md#change-the-site-copy) · [排查搜索问题](maintenance/design-and-architecture.md#troubleshoot-search) · [预览和排错](maintenance/development-and-deployment.md#preview-and-troubleshoot) |
| **操作指南** · 验证和发布 | [选择测试](maintenance/development-and-deployment.md#check-a-change) · [手动验收](maintenance/development-and-deployment.md#manual-acceptance) · [Git 流程](maintenance/development-and-deployment.md#git-workflow) · [GitHub Pages](maintenance/development-and-deployment.md#set-up-and-maintain-publication) |
| **技术参考** · 查阅规范 | [文章字段](maintenance/content-and-translation.md#front-matter) · [布局](maintenance/design-and-architecture.md#visual-design) · [模块分工](maintenance/design-and-architecture.md#module-map) · [CI 触发条件](maintenance/development-and-deployment.md#events-and-gates) |
| **设计说明** · 了解取舍 | [产品原则](maintenance/design-and-architecture.md#product-principles) · [系统架构](maintenance/design-and-architecture.md#architecture) · [搜索与排序](maintenance/design-and-architecture.md#search-and-ranking) · [数据保存与恢复](maintenance/design-and-architecture.md#storage-and-recovery) |

## 参与项目

如需报告问题或提出修改建议，请参阅[贡献指南](CONTRIBUTING.md)和 [PR 模板](.github/pull_request_template.md)。[AGENTS.md](AGENTS.md) 说明如何与编程助手协作。[维护文档](maintenance)保留在仓库中，不会作为笔记发布。
