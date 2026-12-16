---
title: "用 Conventional Commits 写出会说话的提交信息"
description: "一套轻量的提交信息约定，让变更日志、版本号与代码评审都变得更省力。"
pubDate: 2026-10-09T00:00:00+08:00
tags: ["Git", "规范", "协作"]
---

“fix bug”、“update”、“改一下”——这样的提交信息在半年后几乎提供不了任何线索。Conventional Commits 并不复杂，它只要求我们在提交信息的第一行里写清楚**这次变更的类型和目的**。

## 基本格式

```text
<type>(<scope>): <subject>

<body>

<footer>
```

- `type`：变更类型，如 `feat`、`fix`、`docs`、`refactor`。
- `scope`：可选，影响范围，比如 `auth`、`blog`、`parser`。
- `subject`：一句话说明做了什么，使用祈使语气，结尾不加句号。

几个真实例子：

```text
feat(blog): 支持按目录自动分组文章
fix(search): 修复中文关键词被拆成单字的问题
docs: 补充 GitHub Pages 自定义域名的配置说明
refactor(api)!: 移除已废弃的 v1 响应字段
```

注意最后一条中 `type` 后面的 `!`，它表示这是一次破坏性变更（breaking change）。

## 常见的类型

| 类型 | 含义 | 是否会出现在变更日志 |
| --- | --- | --- |
| `feat` | 新增功能 | 是 |
| `fix` | 修复缺陷 | 是 |
| `docs` | 只修改文档 | 否 |
| `style` | 不影响逻辑的格式调整 | 否 |
| `refactor` | 既不新增功能也不修复缺陷的重构 | 否 |
| `perf` | 性能优化 | 是 |
| `test` | 增加或修改测试 | 否 |
| `build` | 构建系统或依赖变更 | 否 |
| `chore` | 其他杂项 | 否 |

如果一次变更同时包含重构和功能，通常拆成两个提交会更清晰。提交粒度小一点，review 和回滚都会轻松很多。

## 正文与脚注

当第一行不足以说明问题时，在空行之后写正文，解释**为什么这样改**，而不是重复代码已经表达的“改了什么”。

```text
fix(date): 统一归档页与文章页的日期格式

此前归档页使用本地时区格式化，而文章页使用 UTC，
导致月初发布的文章在归档里显示为上个月。
现在两个页面都通过 formatDate 处理日期。

Closes #128
```

关联 Issue 可以放在脚注里：`Closes #128`、`Refs #96`。破坏性变更则用 `BREAKING CHANGE:` 开头单独说明迁移方式：

```text
feat(config)!: 配置文件改为 blog.config.ts

BREAKING CHANGE: 旧的 site.config.js 不再被读取，
请参考 docs/migration.md 完成迁移。
```

## 在项目里落地

约定只有被工具提醒，才不会在忙碌时被遗忘。比较轻量的组合是 commitlint + husky：

```bash
npm install -D @commitlint/cli @commitlint/config-conventional husky
npx husky init
```

`commitlint.config.js`：

```js
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-empty': [2, 'never'],
    'subject-max-length': [2, 'always', 72],
  },
};
```

然后在 `.husky/commit-msg` 中检查提交信息：

```bash
npx --no -- commitlint --edit "$1"
```

团队刚引入规范时，建议先把 `scope-empty` 这类规则设为警告（`1`），等大家形成习惯后再收紧，否则很容易让提交变成一场与工具的拉锯战。

## 它带来的两个额外好处

第一，版本号和变更日志可以自动生成：

```bash
npx standard-version
```

工具会读取 `feat`、`fix` 和 `BREAKING CHANGE`，决定下一个版本号并写入 `CHANGELOG.md`。

第二，提交历史本身就是一份项目叙事。当需要排查某个行为是哪次上线引入的，清晰的提交信息往往比翻看代码 diff 更快找到线索。

约定是为了减少沟通成本。如果某条规则在你们的项目里只会制造摩擦，删掉它比机械遵守更重要。
