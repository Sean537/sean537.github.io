# sean537.github.io

---

## 是啥

### 山地奥斯卡537（Sean537）的个人主页与「537的知识树」

- 纯静态站点，直接部署在 GitHub Pages，无需任何服务端程序
- 目前仍在更新，欢迎提出优化建议

> 本站曾经也是 **537工作室官方网站**
>
> 现已迁移至 <https://www.537studio.com>
>
> 联系电子邮箱：<hello@537studio.com>

线上地址：<https://www.ithink537.top>

---

## 特色

- **设计**：苹果式排版与留白 × Minecraft 像素细节，主题色为 Apple Blue
- **三态主题**：跟随系统 / 浅色 / 深色，默认跟随系统偏好，手动选择保存在本地，切换无闪烁
- **博客专栏**：文章可归入专栏，每个专栏有独立文章页与简介；专栏内自动生成上一篇 / 下一篇，并在文章顶部显示专栏导航
- **阅读体验**：文章页目录（宽屏左侧浮动、自动跟随滚动高亮 + 阅读进度；窄屏自动排到「专栏」下方、正文上方）、代码块一键复制、复制本文链接
- **537的知识树**：索引页展示文章数、专栏数、正文总字数、专题入口与置顶文章，再列出全部文章
- **友情链接**：首页底部「串门」区块，新增友链只需复制一个卡片
- **全站响应式**：桌面、平板、手机自适应
- **手机菜单**：仿 Apple 官网的实色面板，从顶栏下方滑出（不用半透明毛玻璃，避免内容透出）
- **丝滑动画**：滚动进场、数字滚动、卡片浮起、像素方块漂浮与视差，并遵循系统的“减少动态效果”设置
- **无障碍**：语义化标签、键盘可达、焦点样式、图片均有替代文本
- **性能**：字体子集化（Minecraft 字体 15.7MB → 3KB）、图片压缩，首页资源体积大幅缩减

## 本地预览

文章索引与首页预览会运行时 `fetch('blogs/articles.html')` 拉取轻量元数据；各文章页正文已直接写入自己的 `index.html`，无需等待脚本加载即可阅读。**直接双击打开 `index.html`（`file://` 协议）仍无法加载动态索引**，建议用任意静态服务器预览：

```bash
# 任选一种（端口可换）
python -m http.server 8000
npx serve -l 8000
php -S localhost:8000
```

然后访问 <http://localhost:8000/>。预览时的文章分享链接仍然是线上地址（`https://www.ithink537.top/...`），不会把 `localhost` 分享出去。

## 本地文章管理台

```bash
node tools/admin-server.js
```

启动后访问 <http://127.0.0.1:3000/admin/>。管理台支持新建、编辑、专栏与订阅管理，并会拦截编辑页中尚未保存的离开操作。

摘要可以使用本地文本提取，也可以接入兼容 OpenAI API 格式的服务。启动管理台时设置：

```bash
# PowerShell
$env:AI_API_URL="https://api.example.com/v1/chat/completions"
$env:AI_API_KEY="你的密钥"
$env:AI_MODEL="模型名"
node tools/admin-server.js
```

密钥只保存在本机进程环境中，不会写入管理台页面或仓库文件。

## 目录结构

```
.
├── index.html            # 首页（单页：关于 / 经历 / 爱好 / 项目 / 博客 / 联系）
├── css/
│   └── main.css          # 全站唯一样式表（设计系统：令牌、组件、深浅色主题）
├── js/
│   ├── theme.js          # 浅色/深色/跟随系统 三态主题切换
│   ├── main.js           # 导航、移动端菜单、进场动画、项目筛选
│   ├── articles.js       # 博客渲染总入口（列表 / 文章 / 专栏 / 目录 / 翻页 / 复制链接挂载）
│   ├── comments-config.js # 评论系统配置（Utterances / Giscus 切换）
│   ├── comments.js       # 评论系统加载、主题同步与失败降级
│   ├── code-highlight.js # 文章代码高亮（c/cpp/bash/python）+ 右上角复制按钮
│   ├── share.js          # 「复制本文链接」文字链接（文首 + 文末各一个）
│   └── image-preview.js  # 图片灯箱预览
├── tools/
│   ├── md2html.js        # Markdown → 文章正文 HTML 转换器（零依赖）
│   ├── html2md.js        # 文章正文 HTML → Markdown 转换器（md2html 的逆向）
│   ├── feeds.js          # 从索引元数据与静态文章页生成 rss.xml + sitemap.xml（零依赖）
│   ├── add-article.js    # 新增文章一键工具（生成静态文章页 + 插入元数据 + 同步订阅）
│   ├── manage.js         # 文章与专栏管理（删除 / 更新 / 进出专栏 / 专栏增删改名 / HTML 转 Markdown）
│   ├── admin-server.js   # 可视化管理台的本地服务（127.0.0.1 + 一次性 token）
│   └── admin/            # 管理台页面（index / post / columns / tools + admin.css + core.js）
├── 启动管理台.bat        # 双击即启动管理台并自动打开浏览器（可带端口参数）
├── blogs/
│   ├── index.html        # 博客列表页（含博客概览、专栏与文章索引）
│   ├── articles.html     # 轻量文章元数据（列表、统计与摘要）
│   ├── columns/          # 分类独立文章页（columns/essays/、columns/cpp/、columns/tools/）
│   ├── 1/index.html      # 第 1 篇文章（data-article-view="1"，正文 HTML 另存了同名 .md）
│   ├── 2/index.html      # 第 2 篇文章（data-article-view="2"，正文 HTML 另存了同名 .md）
│   ├── 3/                # 第 3 篇文章（Markdown 源文 + index.html）
│   ├── 4/
│   └── 5/
├── images/               # 头像、项目图、服务器截图
├── fonts/Minecraft.woff  # Minecraft 像素字体（已子集化，仅含 ASCII）
├── software/             # 历史版本安装包
├── rss.xml / sitemap.xml # 由 tools/feeds.js 生成，请勿手工编辑
└── CNAME                 # 自定义域名
```

## 如何写一篇新博客

文章元数据统一维护在 `blogs/articles.html` 的 `<template>` 中，文章正文静态保存在各自的 `blogs/<id>/index.html`。首页预览、博客索引与专栏页动态读取元数据；博客索引可按文章编号或发布日期排序，全文搜索只在输入关键词后按需读取文章页。每个专栏页只显示归入该专栏的文章，并提供搜索、排序、名称和简介。现有分类页为 `/blogs/columns/essays/`、`/blogs/columns/cpp/` 与 `/blogs/columns/tools/`。文章编号沿用 `blogs/<id>/` 目录编号（`1` 为最早），博客索引默认按编号倒序，专栏内部按日期正序（从最早的一篇开始读）。

### 一行命令：Markdown → 文章页面

先把文章写成 `blogs/<id>/文章名.md`，然后在项目根目录执行（需要 [Node.js](https://nodejs.org)，无任何第三方依赖）：

```bash
node tools/add-article.js <id> "<标题>" <YYYY-MM-DD> "<标签,逗号分隔>" "<摘要>" "blogs/<id>/文章名.md"
```

真实例子（就是博客 003 的写法，最后的 `cpp` 是专栏 key）：

```bash
node tools/add-article.js 3 "C++入门——你的第一个Windows控制台应用程序" 2025-06-21 "C++,入门,Windows" "从头文件、主函数到输入输出，用 Dev-C++ 写出第一个 Windows 控制台程序。" "blogs/3/C++入门——你的第一个Windows控制台应用程序.md" cpp
```

六个位置参数的含义：

| 位置 | 含义 | 规则 |
| --- | --- | --- |
| `<id>` | 文章编号 | 纯数字，与 `blogs/<id>/` 目录一致，1 为最早 |
| `<标题>` | 文章标题 | 需用引号包住，含空格或标点时必须加引号 |
| `<YYYY-MM-DD>` | 发布日期 | 决定列表排序（自新至旧） |
| `<标签>` | 标签 | 英文逗号分隔，显示为 `A / B / C` |
| `<摘要>` | 摘要 | 显示在首页预览、博客索引与 meta description |
| `<md 文件>` | Markdown 源文 | 建议就放在 `blogs/<id>/` 里一起留档 |
| `<专栏 key>` | 所属专栏（可选） | 留空即作为随笔发布；可写位置参数或 `--column=`，写错会报错 |

正文中连续放置的图片会自动组合为响应式图片拼贴；点击图片仍可打开预览。需要分开呈现时，在图片之间插入文字或标题即可。

命令会做四件事：

1. 复制文章页框架，生成 `blogs/<id>/index.html` 并静态写入完整正文与 SEO 标题、摘要；
2. 调用 `tools/md2html.js` 转换 Markdown，仅将索引元数据写入 `blogs/articles.html`；
3. 从元数据和静态文章页重建 `rss.xml`（新增 `<item>`，含分类、摘要与**全文** `content:encoded`）；
4. 重建 `sitemap.xml`（新增 `<url>`，并刷新所有 `<lastmod>`）。

其它用法：

```bash
# 列出所有可用专栏的 key 与标题
node tools/add-article.js --list-columns

# 只转换 Markdown → 正文 HTML，输出到控制台或文件（便于预览）
node tools/md2html.js "blogs/3/C++入门——你的第一个Windows控制台应用程序.md"
node tools/md2html.js "blogs/5/xxx.md" > preview.html

# 只更新索引元数据、不改已有静态正文（会替换同编号旧模板）
node tools/add-article.js 3 "标题" 2025-06-21 "标签" "摘要" "blogs/3/xxx.md" cpp --only-templates

# 手工改过文章页正文或索引元数据后，重新生成订阅文件
node tools/add-article.js --sync-feeds
```

可选参数：

| 参数 | 说明 |
| --- | --- |
| `--column=<key>` | 归入 js/articles.js 的 `COLUMNS` 中已定义的专栏，生成专栏导航与专栏内翻页 |
| 第 7 个位置参数 | 与 `--column=` 等价，写法更短：`… "blogs/3/x.md" cpp` |
| `--pinned` | 在模板上写 `data-pinned="1"`，该文会进入博客首页的「置顶文章」 |
| `--source=<url>` | 原始出处链接（例如首发在博客园），文章页作者卡片下方显示「本文首发于 …」；必须是 `http(s)` 完整链接 |
| `--only-templates` | 只重建 blogs/articles.html 里的模板，不生成文章页 |
| `--no-feeds` | 跳过 rss.xml / sitemap.xml 同步（事后用 `--sync-feeds` 补） |
| `--sync-feeds` | 独立模式：只按 blogs/articles.html 重建 rss.xml 与 sitemap.xml |
| `--list-columns` | 列出当前所有可用专栏的 key 与标题 |

> 专栏 key 写错时工具会直接报错并列出可用值 —— 因为写错的文章不会进入任何专栏，
> 页面也不会报错，很容易被忽略。

> 命令行里的 `--column` / `--source` 与模板里的 `data-column` / `data-source` 是同一个意思，
> 前者只是写模板时更省事。

### 转换规则

| Markdown | 生成的 HTML | 说明 |
| --- | --- | --- |
| `# 标题` ~ `##### 标题` | `<h2>` ~ `<h6>` | 页面标题已占用 `h1`，故整体下移一级 |
| ` ```cpp ` 围栏代码 | `<pre data-lang="cpp"><code class="language-cpp">` | **代码块的续行紧贴最左列，不加任何缩进** |
| ` ```html ` / ` ```css ` / ` ```js ` | `<pre data-lang="html"><code class="language-html">` | 代码块内容整体转义，`<div>`、`<style>`、`</script>`、`&&` 都按原文显示，绝不会当成真实标签执行 |
| ` ```js.6 `、` ```html lang=x ` | 同上 | 语言标注可带参数：只取首个词的前导字母段（`js.6` → `js`），别名归一（`c++`→`cpp`、`sh`→`bash`、`py`→`python`、`js`/`javascript`→`js`） |
| ` ```` ` 四反引号、`~~~` | 同上 | 围栏按「同字符、长度不短于开头」闭合，块里再写 ``` 或~~~ 也不会提前结束 |
| `> 引用` | `<blockquote>` | 引用内同样支持代码块、列表、标题 |
| 引用里以 `> —— ` 开头的那段 | `<cite>` | 出处行；`html2md` 也按这个写法还原 `<cite>` |
| 表格 | `<div class="table-wrap"><table>` | 宽表在窄屏内横向滚动，不会撑破布局 |
| `- 列表` / `1. 列表` | `<ul>` / `<ol>` | 支持缩进嵌套；跨代码块续编号用 `<ol start="n">` |
| 独占一行的 `![alt](url)` | `<figure class="article-figure">` | 点击可放大（`js/image-preview.js`） |
| `**粗体**`、`*斜体*`、`~~删除~~` | `<strong>`、`<em>`、`<del>` | |
| `[文字](链接)`、`<https://…>` | `<a target="_blank" rel="noopener noreferrer">` | 外链自动补安全属性 |
| `<!-- 注释 -->` | 丢弃 | |

代码高亮由 `js/code-highlight.js` 在浏览器端增强，支持 `c` / `cpp` / `bash` / `python`，配色为 `css/main.css` 中的 `--code-*` 变量（深浅色各一套，均满足 WCAG AA 对比度）。因此 **文章页里的 `class="language-xxx"` 必须保留**，它既是高亮依据，也标识代码语言；`data-lang` 则决定左上角显示的语言标签。

### 手动写法

不想用工具时：

1. 复制 `blogs/articles.html` 中任意一段 `<template>`（它只包含列表元数据）；
2. 设置唯一的 `data-article-id`（例如 `3`）、`data-title`、`data-date`（`YYYY-MM-DD`）、`data-excerpt`、`data-tags` 和 `data-word-count`；
3. 需要归入专栏时再加 `data-column="<专栏 key>"`（可选，key 见文件顶部的专栏定义）；
4. 新建 `blogs/3/index.html`（复制文章页框架即可），把 `data-article-view` 改为 `3`，并将文章标题、摘要和完整正文直接写进 HTML；引入 `js/code-highlight.js`、`js/share.js`；
5. 图片放入 `blogs/3/images/`，正文中以 `/blogs/3/images/…` 引用；
6. 执行 `node tools/feeds.js`（或 `node tools/add-article.js --sync-feeds`）重新生成 `rss.xml` 与 `sitemap.xml`。

模板属性一览：

| 属性 | 必填 | 说明 |
| --- | --- | --- |
| `data-article-id` | 是 | 纯数字，与 `blogs/<id>/` 目录一致，1 为最早 |
| `data-title` | 是 | 文章标题，同时用于 eyebrow 编号与面包屑 |
| `data-date` | 是 | 发布日期，决定列表排序（自新至旧） |
| `data-excerpt` | 是 | 摘要，显示在首页预览、博客索引与 meta description |
| `data-tags` | 是 | 标签，英文逗号分隔 |
| `data-word-count` | 是 | 正文总字数统计，建议由 `tools/add-article.js` 自动生成 |
| `data-column` | 否 | 所属专栏 key；填了才会生成专栏导航、专栏内翻页，并出现在对应的独立专栏页 |
| `data-pinned` | 否 | 填 `data-pinned="1"` 即在博客首页「置顶文章」中收录，最多取 3 篇 |
| `data-source` | 否 | 原始出处链接（如 cnblogs 地址），保留来源出处 |

> 写多行代码块时务必注意：`<pre>` 后的**每一行都要顶到最左列**，
> 否则页面 HTML 里的制表符会被浏览器当成代码内容显示出来。
>
> ```html
> <pre data-lang="cpp"><code class="language-cpp">#include &lt;iostream&gt;
> int main() {
>     return 0;
> }</code></pre>
> ```

## 文章与专栏管理

`tools/manage.js` 负责站点上线的日常维护：删文章、改文章、进出专栏、增删改专栏。所有命令都会在需要时自动重建 `rss.xml` 与 `sitemap.xml`。

```bash
node tools/manage.js list                          # 文章与专栏一览
node tools/manage.js delete 5 --yes                # 删除文章 5（编号空缺，不重排）
node tools/manage.js update 3 blogs/3/x.md         # 用 Markdown 重写正文
node tools/manage.js update 3 --title="新标题"     # 只改元信息，不动正文
node tools/manage.js sync                          # 重建 rss.xml 与 sitemap.xml
node tools/manage.js join 1 cpp                    # 文章 1 加入专栏 cpp
node tools/manage.js leave 1                       # 文章 1 移出专栏，变回随笔
node tools/manage.js column add notes --title "随手记" --desc "不成体系的小记。"
node tools/manage.js column rename notes misc      # 改专栏 key，文章归属自动跟进
node tools/manage.js column set misc --title "随手记录"
node tools/manage.js column rm misc --move-to=cpp  # 删专栏，文章转入 cpp
node tools/manage.js md list 3                     # 列出文章 3 的 Markdown 源文
node tools/manage.js md read 3 x.md                # 打印该源文
node tools/manage.js md from-html 1               # 由页面 HTML 反向生成 blogs/1/标题.md
```

> 记不住命令也没关系：下一节的[可视化管理台](#可视化管理台toolsadmin)把上面每一条都做成了按钮。

### 删除文章（编号不变）

```bash
node tools/manage.js delete <id> [--yes] [--keep-files] [--dry-run]
```

- 只删这一篇：移除 `blogs/articles.html` 里的模板 + 删除 `blogs/<id>/` 目录（`index.html`、`images/`、`.md` 源文）；
- **编号保持不变**，其余文章不重排 —— 例如删掉 `4` 后，`5` 仍是 `5`，`blogs/6/` 不会被占用；
- `--keep-files` 只下架文章、保留本地文件；`--dry-run` 只打印将删除的内容；
- 删除后 `rss.xml` / `sitemap.xml` 自动重建，不会留下失效链接。

### 用 Markdown 更新文章

```bash
node tools/manage.js update <id> [md 文件] [选项]
```

| 选项 | 作用 |
| --- | --- |
| `--title=` / `--date=` / `--tags=` / `--excerpt=` | 改元数据，并同步文章页的 `<h1>`、`<time datetime>`、`<title>` 与 `meta description` |
| `--column=<key>` / `--leave-column` | 加入专栏 / 移出专栏 |
| `--pin` / `--unpin` | 置顶 / 取消置顶（首页「置顶文章」） |
| `--source=<url>` / `--no-source` | 原始出处链接 / 清除出处 |

省略 `<md 文件>` 就只改元信息、不动正文。正文按 `md2html` 重新转换后**整段替换文章页**的 `.article-body`，其余结构（专栏导航、作者卡片、评论区）原样保留；只改正文时不必带任何选项。

### 由页面 HTML 反向生成 Markdown

早期手写 HTML 的文章（1、2 号）没有 `.md` 源文，改不了正文。用 `html2md`（`md2html` 的逆向）从文章页正文 HTML 生成一份，之后就能像其它文章一样在管理台里编辑：

```bash
node tools/manage.js md from-html <id> [--out=<文件名.md>] [--force] [--stdout]
node tools/html2md.js <id> --stdout            # 只打印，不落盘
```

- 正文取自 `blogs/<id>/index.html` 里的 `<div class="article-body">`，文章头部的标题、日期、作者卡片、评论区不写进 Markdown；
- 文件名默认与文章标题同名（与 3、4、5 号一致）；同名文件存在时必须加 `--force`；
- 生成后**不会**自动改页面。确认内容没问题再执行 `node tools/manage.js update <id> <文件名.md>` 写回文章页；
- 转换是保真的：段落、标题、列表（含嵌套）、引用、代码块、表格（含对齐）、图片、链接、加粗/斜体/删除线、行内代码往返一致。小图写成 `![alt](src "small")`；引用里的出处写成最后一段 `> —— 出处`，对应 `<cite>`。
- Markdown 表达不了的一处会降级：`<blockquote>` 里的裸文本会多包一层 `<p>`（两种写法渲染完全一样，`.article-body blockquote` 的样式作用在引用块本身）。

### 专栏增删改

```bash
node tools/manage.js column list
node tools/manage.js column add <key> --title "标题" [--desc "简介"]
node tools/manage.js column rename <旧 key> <新 key>
node tools/manage.js column set <key> [--title "标题"] [--desc "简介"]
node tools/manage.js column rm <key> [--move-to=<其它 key>]
```

- 专栏定义就写在 `js/articles.js` 顶部的 `COLUMNS`，工具改写后会用 `node --check` 校验语法，**不通过自动回滚**；
- key 只能是小写字母开头的字母数字或连字符（`cpp`、`web-dev`）；
- `rename` 会同步改所有文章的 `data-column`；`rm` 默认把文章放回随笔，`--move-to=` 则整体转到另一个专栏；
- 一篇文章同一时间只属于一个专栏（`data-column` 是单值），要换专栏直接 `join` 新的即可。

### 通用选项

| 选项 | 说明 |
| --- | --- |
| `--dry-run` | 只打印将要发生的改动，不写任何文件 |
| `--no-feeds` | 不重建 rss.xml / sitemap.xml（默认会自动重建） |
| `--yes` | 跳过删除类命令的交互确认（脚本 / CI 里必加） |
| `--option value` 与 `--option=value` | 两种写法都支持 |

## 可视化管理台（tools/admin）

不想记命令的话，启动本地管理台，浏览器里点点就行：

```bat
双击 启动管理台.bat            :: 自动起服务并打开浏览器；也可以带端口，如 启动管理台.bat 5000
```

```bash
node tools/admin-server.js            # 默认 http://127.0.0.1:4173/admin/
node tools/admin-server.js --port 5000
```

四个页面沿用博客后台的信息架构，视觉与博客主页一致：

| 页面 | 能做什么 |
| --- | --- |
| 文章（`index.html`） | 搜索、按专栏/置顶/随笔筛选（条件写进地址栏，可直接分享）、全选与批量加入专栏 / 移出 / 置顶 / 删除、逐篇编辑与删除 |
| 新建 / 编辑文章（`post.html`） | 编辑既有文章（`post.html?id=5`）或新建；改标题、日期、标签、摘要、出处、置顶与专栏；Markdown 源码与实时预览双栏；保存时可「保存并继续」或「保存并返回列表」 |
| 专栏（`columns.html`） | 专栏列表，新建 / 改名 / 改简介；删除时可选把文章转入别的专栏或放回随笔 |
| 订阅与站点（`tools.html`） | 查看 rss.xml / sitemap.xml 的条目数、大小与最后重建时间，一键重建；站点目录、线上地址、统计与对应命令 |

`post.html` 的「Markdown 源文」卡片里还有一个 **从页面 HTML 生成 Markdown** 按钮：早期手写 HTML 的文章（1、2 号）本来没有源文，点一下就按当前页面 HTML 生成一份并载入编辑器，确认后再点「保存」写回页面。等价命令是 `node tools/manage.js md from-html <id>`。

每次操作底部都会打印实际执行的命令和结果（例如 `$ node tools/manage.js update 5 --title=…`），方便照着学命令行。

直接双击 `index.html`（不经服务）时，页面会提示先启动服务并把控件置灰，只读不写。

安全上的取舍（本地工具，但按能写文件的服务来防）：

- 只监听 `127.0.0.1`，局域网与公网都访问不到；端口可用 `--port` / `ADMIN_PORT` 改；
- 启动时生成一次性 token 注入页面，所有写操作都要带 `X-Admin-Token`，token 随进程重启变化；
- 只接受同源请求、`Content-Type: application/json`，且**不返回任何 CORS 头** —— 别的网站无法用浏览器脚本调这个接口；
- Markdown 读写限定在 `blogs/<id>/` 目录内，`../`、绝对路径、非 `.md` 文件名一律拒绝；
- 管理台只写本地文件，不会自动发布到线上，改完仍需自行 git 提交推送。

## 博客功能说明

| 功能 | 实现位置 | 说明 |
| --- | --- | --- |
| 专栏 | `js/articles.js` 的 `COLUMNS` | 顶部定义 key / 标题 / 简介；文章用 `data-column` 关联，独立页放在 `blogs/columns/<key>/` |
| 专栏内翻页 | `js/articles.js` | 只在同专栏内按日期取相邻文章，随笔文章不显示翻页区 |
| 专栏排序 | `js/articles.js` | 专栏内文章按时间**正序**（自前到后，最早的在前，编号 01、02…）；专栏卡片本身按最早一篇的时间排列。博客索引和专栏页可切换按编号或日期倒序 |
| 左侧目录 | `js/articles.js` | 收集正文 h2–h6 生成锚点，滚动时高亮当前小节并显示阅读进度；桌面端 sticky，窄屏时自动挪到「专栏」下方、正文上方 |
| 无目录布局 | `js/articles.js` + `css/main.css` | 没有小标题的短文隐藏目录，布局同时收成单列并居中，正文不会挤进目录栏 |
| 代码复制 | `js/code-highlight.js` | 为每个 `pre` 注入左上语言标签与右上角复制按钮，文本从 `code` 元素读取，不含按钮本身 |
| 复制本文链接 | `js/share.js` | 文首（日期/作者同一行右侧）一个文字链接，文末一个带分享图标的按钮（位于作者信息之前、相对正文左右居中），点击均复制线上地址并就地提示「链接已复制」 |
| 博客概览 | `blogs/articles.html` 的轻量元数据 + `js/articles.js` | 动态渲染文章数 / 专栏数 / 正文总字数、专栏卡片与置顶文章 |
| 静态文章 | `blogs/<id>/index.html` | 每篇文章正文直接写在页面源 HTML 中，便于搜索引擎抓取；索引不会携带全文 |
| 置顶文章 | `blogs/articles.html` + `js/articles.js` | 模板上 `data-pinned="1"` 的文章，最多 3 篇，按日期从新到旧；一篇未置顶时整段隐藏 |
| RSS 订阅 | `rss.xml` + `tools/feeds.js` | 全文输出（`content:encoded`），每条带作者、分类（标签 + 所属专栏）与摘要；各页面 `<head>` 里有 `rel="alternate"` 自动发现，浏览器可直接订阅 |
| 站点地图 | `sitemap.xml` + `tools/feeds.js` | 首页 / 博客页 / 每个有内容的分类页 / 每篇文章各一条 `<url>`，均带 `<lastmod>` |

文章索引元数据保存在 `blogs/articles.html`，正文保存在各自的 `blogs/<id>/index.html`。新增文章建议使用 `tools/add-article.js`，它会生成静态文章页、索引元数据并同步 RSS / sitemap。

### RSS 与站点地图怎么维护

两个文件都由 `tools/feeds.js` 从 `blogs/articles.html` 的元数据和各文章页正文生成，**不要手工编辑**（文件头有注释提醒）：

```bash
node tools/feeds.js                     # 单独重建两个文件
node tools/add-article.js --sync-feeds  # 同上（add-article 的独立模式）
node tools/add-article.js 6 "标题" 2026-03-01 "标签" "摘要" "blogs/6/x.md" --column=cpp
#                                    ↑ 新增文章时自动调用，无需额外操作
node tools/add-article.js 6 ... --no-feeds   # 这次先不生成订阅文件
```

手工改过文章页正文（而不是只改元数据）之后，跑一次 `--sync-feeds` 即可让订阅里的全文跟着更新。频道固定信息（站点名、邮箱、Logo）写在 `tools/feeds.js` 顶部常量里。

### 为什么没有浏览量

站内曾做过浏览量统计，但纯静态站点拿不到全网真实 PV（`localStorage` 只统计本机，第三方统计又依赖外部服务），因此**已整体移除**，不做数字展示，避免误导读者。

### 为什么没有「一键分享到微博 / X」

试过一版多平台分享按钮，实际使用中很吵：手机上要点两三次才能用上，分享出去的还是链接，而微信内置浏览器又常常打不开这些平台。最终收敛为**一个复制链接的文字链接**——文首与文末各一个，覆盖「读完即转」和「想收藏」两种场景。

## GitHub Pages 与评论

本站是纯静态 HTML、CSS 和 JavaScript 网站，可直接部署到 GitHub Pages。联系按钮通过 `mailto:` 打开访客的邮件应用，不依赖服务器端程序。

博文评论使用 Utterances，并以当前文章路径关联到本仓库的 GitHub Issue。首次启用时，请在公开仓库 `Sean537/sean537.github.io` 安装并授权 [Utterances GitHub App](https://github.com/apps/utterances)，并确认仓库允许创建 Issues。访客需要 GitHub 账号才能发表评论；评论公开保存在对应 Issue 中。

若你的网络无法访问 `utteranc.es` → `api.github.com`（评论区会一片空白），有两种解决方式：

- **修网络**：在代理规则中放行 `api.github.com` 与 `utteranc.es`；
- **改用 Giscus**：在 <https://giscus.app> 登录后取得 `repo` / `repoId` / `category` / `categoryId`，填入 `js/comments-config.js` 的 `giscus` 字段并把 `provider` 改为 `'giscus'`（需要仓库开启 Discussions）。

两种评论系统的配置都集中在 `js/comments-config.js`，页面加载失败时评论区会自动显示“前往 GitHub 留言”的备用入口。

## 许可

代码与内容遵循 [LICENSE](LICENSE)。
