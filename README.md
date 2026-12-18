# S1renn 的技术日志

[阅读](https://s1renn.github.io/blog/) · [管理](https://s1renn.github.io/blog/admin/) · [留言板](https://s1renn.github.io/blog/#guestbook)

## 发一篇文章

用 S1renn 登录 GitHub，打开[新建日志](https://github.com/S1renn/blog/issues/new?labels=post&title=%5B%E9%9A%8F%E7%AC%94%5D%20)。标题可写成 `[FPGA] 看懂时序图`，正文支持 Markdown 和拖入图片。确认有 `post` 标签，点 **Create** 即公开发布。刷新首页即可看到新文章，无需重新部署。缺少标签时可以在 Issue 侧栏补上。

也可以用[站内编辑器](https://s1renn.github.io/blog/admin/)实时预览、发布和修改。登录时只需要对 `S1renn/blog` 的 Issues 有读写权限的 GitHub 细粒度令牌。编辑器仅在内存中使用令牌，刷新或离开页面会退出。请勿将令牌写入文件、评论或聊天。未保存的正文只在当前页保留。

- 关闭 Issue 会从首页下架，原文和评论在 GitHub 仍然公开。重新打开即可恢复。永久删除请在 GitHub 操作。
- 访客无需登录即可阅读。用 GitHub 账号回复[留言板](https://github.com/S1renn/blog/issues/1)或单篇文章，回复会出现在对应页面。留言管理请使用 GitHub 提供的删除、隐藏或锁定功能。
- 网站会筛选 GitHub 返回的作者 ID、仓库、作者身份、标签和状态。其他账号新建的 Issue、Pull Request 以及留言都不会成为日志。请只给可信的站点维护者仓库写入权限，能改网站代码的人也能改收录规则。

## 维护

GitHub Pages 直接发布 main 分支的根目录。内容来自 GitHub Issues，公开读取受 GitHub API 限流影响，出现错误时可打开 [GitHub 文章列表](https://github.com/S1renn/blog/issues?q=is%3Aissue+is%3Aopen+author%3AS1renn+label%3Apost)。

本地预览可用 `python -m http.server 3000`。在 Node.js 22.12+ 下运行 `node --test test/access.mjs` 检查收录规则。Markdown 处理使用随站点分发的 marked 18.4.2 和 DOMPurify 3.5.1，许可证见 assets/lib。
