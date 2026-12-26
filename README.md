# dsh-git-commit-push

输入框工具栏里的一个 git 图标和「提交推送」标签。点一下，弹出一块面板，里面是三种提交流程：

| 动作 | 发送的消息 | 用在哪 |
|---|---|---|
| 提交 | `commit only the changes made in this session in one commit; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a` | 小任务，一次性提交本会话的全部改动 |
| 拆分提交 | `split only the changes made in this session into logical commits; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a` | 大任务，把本会话的改动拆成多个逻辑 commit |
| 推送 | `commit only the changes made in this session (if any), then push; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a` | 本会话有未提交的改动就先提交，再推送 |

小步提交方便 review 和回退，活儿干完了再 `push`。三个动作各占菜单里一行，点一下就走完。

推送不区分仓库状态：有未提交的改动时 agent 会先提交再推，没有就直接推。

## 安装

在 **插件 → 添加插件** 里搜索 `dsh-git-commit-push` 安装；或用 CLI：

```bash
dsh plugin --profile web add dsh-git-commit-push
```

装好后刷新页面。图标和「提交推送」标签出现在输入框工具栏左侧，权限 / Plan 芯片右边。

## 用起来

- 点「提交推送」打开面板；再点一次、点面板外或按 Esc 关闭。打开后焦点落在第一个动作上。
- 键盘聚焦这个入口后按 Enter 或空格打开；按 ↓ / ↑ 也能打开并聚焦首 / 末动作。面板里方向键在动作间切换，Enter 执行，Esc 关闭并把焦点还给入口。Tab 和原生菜单一样等同 Enter，Shift+Tab 关闭；焦点在入口上时 Tab 进入第一项。
- 动作直接把对应指令发进当前会话，不经过输入框：你在输入框里正在写的内容、@ 引用、引用块和附件都保持原样，发送中的那条消息也不受影响。
- 发送失败时面板保持打开并显示原因，可以直接重试。
- agent 正在跑的时候点，消息进队列，等这一轮结束再执行。
- 新开的空会话里不显示这个入口——那儿还没有可提交的东西。
- 输入框变窄时标签会收起，只保留图标。

## 想改指令原文

改 `src/client/actions.js` 里的 `ACTIONS`：

```js
export const ACTIONS = [
  { id: 'commit', prompt: 'commit only the changes made in this session in one commit; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
  { id: 'split', prompt: 'split only the changes made in this session into logical commits; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
  { id: 'push', prompt: 'commit only the changes made in this session (if any), then push; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
]
```

`id` 对应 `src/client/messages.js` 的 `zh` / `en` 字典里的标签和提示，别改；`prompt` 就是发给 agent 的原文。面板宽度在 `src/client/constants.js` 的 `PANEL_WIDTH`。

## 边界

- 每次执行动作都是一次真实的消息发送，会花一次模型轮次。插件不判断仓库里有没有未提交的改动，也不判断有没有未推送的提交。
- 插件自己不跑 git，提交信息、暂存范围、推哪个分支都由 agent 按当时的上下文决定。
- 需要 DSH 0.3.0-rc.2 及以上（仅 0.3.x）。
- 只在 Web 端的输入框工具栏里出现。

## 结构

```
index.js                Host 半边：空 apply，不注册任何服务
src/client/index.jsx    浏览器入口：注册 slot、语言包和样式
src/client/components/  CommitMenu、CommitMenuPanel 与图标
src/client/styles/      触发按钮和菜单的 CSS
src/client/actions.js   三个动作及其固定指令
src/client/constants.js 冷却时间与菜单尺寸
src/client/messages.js  zh / en 文案
src/client/hooks/       菜单定位 hook
src/client/lib/         定位与错误文案工具
client.js               由 scripts/build.mjs 生成的浏览器 bundle，不要手改
scripts/build.mjs       esbuild 打包脚本
test/                   node:test 测试
cordis.patch.yml        插入一行插件
locale/{zh,en}.json     插件管理器里的标题和说明
```

## 开发

DSH 的浏览器模块加载器只加载一个 `./client` 文件，所以源码拆在 `src/client`，由 esbuild 打包成 `client.js`。不要直接改 `client.js`。

```bash
npm install
npm run build     # 生成 client.js
npm run watch     # 监听 src/client，改动后重新生成
npm test
npm run check     # node --check index.js 与 client.js
```

本地目录安装是软链接，改完源码重新 `npm run build`，刷新页面即可看到效果。改 `package.json` 或新增文件需要在插件页重新安装。

## License

MIT
