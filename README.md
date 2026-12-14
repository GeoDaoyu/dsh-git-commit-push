# dsh-git-commit-push

输入框工具栏里的一个 git 图标。鼠标悬停在它上面，弹出一块面板，里面是四种提交流程：

| 动作 | 发送的消息 | 用在哪 |
|---|---|---|
| 提交 | `commit (one commit)` | 小任务，一次性提交全部改动 |
| 拆分提交 | `commit (split into multiple commits)` | 大任务，拆成多个逻辑 commit |
| 推送 | `push` | 已经提交过，只推送 |
| 提交并推送 | `commit & push` | 还没提交，先提交再推送 |

小步提交方便 review 和回退，活儿干完了再 `commit & push`。四个动作各占菜单里一行，点一下就走完。

## 安装

```bash
# 如果 dsh 已经在 PATH 里
dsh plugin install-bundle /path/to/dsh-git-commit-push
```

或者用 DSH Web 的 **插件** > **添加插件**，选这个目录。安装后图标出现在输入框工具栏左侧，权限/Plan 芯片右边。

## 用起来

- 鼠标悬停 220ms 弹出面板，移出图标和面板 180ms 后收起；鼠标从图标移到面板的路上不会误关。
- 点击图标也能打开（触屏设备没有 hover），键盘聚焦后按 Enter 或方向键打开，方向键切换、Enter 执行、Esc 关闭并把焦点还给图标。
- 动作直接把短句发进当前会话，不经过输入框：你在输入框里正在写的内容、@ 引用、引用块和附件都保持原样，发送中的那条消息也不受影响。
- agent 正在跑的时候点，消息进队列，等这一轮结束再执行。
- 新开的空会话里不显示这个图标——那儿还没有可提交的东西。

## 想改指令原文

改 `client.js` 顶部的 `ACTIONS`：

```js
const ACTIONS = [
  { id: 'commit', prompt: 'commit (one commit)' },
  { id: 'split', prompt: 'commit (split into multiple commits)' },
  { id: 'push', prompt: 'push' },
  { id: 'commitPush', prompt: 'commit & push' },
]
```

`id` 对应 `zh` / `en` 字典里的标签和提示，别改；`prompt` 就是发给 agent 的原文。面板宽度在 `PANEL_WIDTH`。

## 边界

- 每次点击都是一次真实的消息发送，会花一次模型轮次。插件不判断仓库里有没有未提交的改动，也不判断有没有未推送的提交。
- 插件自己不跑 git，提交信息、暂存范围、推哪个分支都由 agent 按当时的上下文决定。
- 只在 Web 端的输入框工具栏里出现。

## 结构

```
index.js          Host 半边：空 apply，不注册任何服务
client.js         浏览器半边：注册 conversation.input.left 的图标和面板
cordis.patch.yml  插入一行插件
locale/{zh,en}.json  插件管理器里的标题和说明
```

## License

MIT
