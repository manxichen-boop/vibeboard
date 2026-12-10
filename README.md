# VibeBoard

给 vibecoder 的项目管理工具：一处管好你所有用 AI 写的项目。

**在线试用：** https://manxichen-boop.github.io/vibeboard/

## 装成桌面应用

用 Chrome 或 Edge 打开上面的网址，点地址栏右侧的「安装」图标，VibeBoard 就会变成一个独立窗口，可以从 Dock / 开始菜单打开，断网也能用。Mac 上的 Safari：文件 → 添加到程序坞。

## 功能

- **项目总览**：按类型（网页 / 游戏 / 插件 / App / 工具）和状态筛选，一眼看到每个项目的进度和下一步。
- **GitHub 自动跟进**：填上仓库名，自动读取最近推送、7 天提交数和未关 issue；14 天没推送的项目自动标为「暂停」。不用天天手动更新。
- **任务看板**：待办 / 进行中 / 让 AI 修 / 完成。
- **Prompt 与上下文**：保存项目规则（CLAUDE.md）、关键决策和常用 prompt，一键复制给 AI。
- **AI 会话日志**：记录每次让 AI 做了什么、用的哪个工具、结果如何、对应哪个 commit。
- **四套配色 + 像素风**：宝石蓝、暖橙、海盐、森林，每套都可以切换成像素风。

## 数据与隐私

所有数据只存在你自己的浏览器里（localStorage），没有服务器、不用注册。可以随时导出 / 导入 JSON 备份。
GitHub token 是可选的，只用来提高 API 访问次数，也只存在本机，导出备份时不会带上。

## 本地开发

```bash
npm install
npm run dev
```

## 路线图

- [ ] 读取 Claude Code 本地会话记录，自动生成会话日志
- [ ] 读取 Vercel / Netlify 部署状态，自动标为「已上线」
- [ ] 用 AI 根据最近提交和 issue 总结「下一步」
- [ ] 拖拽排序任务

## License

MIT
