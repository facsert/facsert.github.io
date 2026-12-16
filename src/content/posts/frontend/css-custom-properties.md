---
title: "CSS 自定义属性：给设计系统留一条后路"
description: "从颜色变量到 @property，聊聊怎样让主题切换和组件样式更容易维护。"
pubDate: 2026-09-21T00:00:00+08:00
tags: ["CSS", "前端", "设计系统"]
---

在样式表里直接写死颜色，最初总是很快的。直到某个下午需要加一个深色主题，或者品牌主色从橙红换成墨绿，才发现要改的地方散落在十几个文件里。CSS 自定义属性（也就是常说的 CSS 变量）解决的正是这个问题。

## 从语义开始命名

比起 `--red-500`，更推荐按用途命名：

```css
:root {
  --bg: #f6f2ea;
  --bg-elevated: #fffdf8;
  --text: #221f1b;
  --text-secondary: #5d574e;
  --accent: #d0552f;
  --border: rgba(34, 31, 27, 0.1);
}

[data-theme='dark'] {
  --bg: #141310;
  --bg-elevated: #1d1b17;
  --text: #f0ede6;
  --text-secondary: #aaa397;
  --accent: #ff8f68;
  --border: rgba(240, 237, 230, 0.12);
}
```

组件只关心“背景”“正文”“强调色”，不关心它具体是哪个色值。切换主题时只需要在根元素上改一个属性：

```js
document.documentElement.dataset.theme = 'dark';
```

## 局部变量让组件更灵活

变量并不一定要定义在全局。在组件根元素上定义一组局部变量，子元素共享，调用方还可以覆盖它们：

```css
.callout {
  --callout-color: var(--accent);
  padding: 1rem 1.25rem;
  border-left: 3px solid var(--callout-color);
  background: color-mix(in srgb, var(--callout-color) 8%, transparent);
}

.callout--info {
  --callout-color: #2a8b83;
}

.callout--warn {
  --callout-color: #b67a18;
}
```

`color-mix()` 可以根据主题色自动生成浅色背景，不必为每种颜色手写一套 `-soft` 变量。

## 注意“未定义变量的失效”

如果把变量写错了名字，浏览器不会报错，只会让属性变成 `inherit` 或初始值，排查起来很烦。可以声明默认值：

```css
.card {
  background: var(--card-bg, var(--bg-elevated));
}
```

更现代的做法是用 `@property` 注册变量，明确它的类型和初始值：

```css
@property --progress {
  syntax: '<percentage>';
  inherits: false;
  initial-value: 0%;
}

.progress {
  --progress: 40%;
  background: conic-gradient(var(--accent) var(--progress), transparent 0);
  transition: --progress 0.6s ease;
}
```

注册之后的变量可以被动画过渡，行为比普通字符串更可预测。目前主流浏览器都已支持。

## 一个实用的检查

如果某个变量在深色和浅色主题下都保持同一个值，它很可能不需要放进主题配置里。反过来，凡是会在主题间变化的值，都应该以语义变量的形式出现在两套配置中。写新样式之前先问一句：“这个颜色在深色模式下应该是什么？”能省下不少返工。
