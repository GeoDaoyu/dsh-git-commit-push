# dsh-git-commit

输入框工具栏里的 **提交** / **提交并推送** 两个按钮。点一下，就把 `commit` 或 `commit & push` 作为一条普通消息发给 agent——和你手打这两个词再按回车走的是同一条发送路径，只是不用再切输入法。

小步提交，方便 review 和回退；活儿干完了再来一次 `commit & push`。这两个动词天天用，值得各占一个按钮。

## 安装

```bash
# 如果 dsh 已经在 PATH 里
dsh plugin install-bundle /path/to/dsh-git-commit
```

或者用 DSH Web 的 **插件** > **添加插件**，选这个目录。安装后按钮出现在输入框工具栏左侧，权限/Plan 芯片右边。

## 用起来

| 按钮 | 发送的消息 |
|---|---|
| 提交 | `commit` |
| 提交并推送 | `commit & push` |

- 输入框里有文字或附件时，两个按钮是禁用的：插件不会改写你正在写的草稿，也不会把你的附件顺手发出去。清空输入框后按钮恢复。
- agent 正在跑的时候点，消息进队列，等这一轮结束再执行。
- 新开的空会话里不显示这两个按钮——那儿还没有可提交的东西。

## 想改指令原文

改 `client.js` 顶部的两行：

```js
const COMMIT = 'commit'
const COMMIT_PUSH = 'commit & push'
```

按钮位置和文案在 `client.js` 的 `CommitActions` 和 `STYLES` 里；中英文案在同一个文件的 `zh` / `en` 字典里。

## 边界

- 每次点击都是一次真实的消息发送，会花一次模型轮次。插件不判断仓库里有没有未提交的改动，也不判断有没有未推送的提交。
- 插件自己不跑 git，提交信息、暂存范围、推哪个分支都由 agent 按当时的上下文决定。
- 只在 Web 端的输入框工具栏里出现。

## 结构

```
index.js          Host 半边：空 apply，不注册任何服务
client.js         浏览器半边：注册 conversation.input.left 的两个按钮
cordis.patch.yml  插入一行插件
locale/{zh,en}.json  插件管理器里的标题和说明
```

## License

MIT
