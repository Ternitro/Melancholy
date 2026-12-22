/**
 * 写作台「语法手册」数据：只收录本博客 Markdown 实际支持的写法。
 * 分类顺序即面板里的按钮顺序。
 */

export interface SyntaxEntry {
  id: string
  label: string
  category: string
  description: string
  source: string
  notes?: string[]
}

export const SYNTAX_CATEGORIES = [
  '基础排版',
  '链接与媒体',
  '代码与公式',
  'Shoka 扩展',
  '图表与卡片',
  '文章属性',
] as const

export const SYNTAX_ENTRIES: SyntaxEntry[] = [
  {
    id: 'paragraph',
    label: '段落与换行',
    category: '基础排版',
    description: '用空行分隔段落，行末反斜杠强制换行。',
    source: '第一段文字。\n\n第二段第一行。\\\n第二段第二行。',
    notes: ['空行分隔段落；行末一个反斜杠或两个空格可强制换行。需要原样显示 Markdown 标记时，在标记前加反斜杠。'],
  },
  {
    id: 'heading',
    label: '标题',
    category: '基础排版',
    description: '用标题组织文章层级。',
    source: '## 小节标题\n\n在这里开始写作。',
    notes: ['# 到 ###### 对应一到六级，井号后留一个空格。文章名称在「文章属性」里填写，正文通常从二级标题开始。'],
  },
  {
    id: 'bold',
    label: '粗体',
    category: '基础排版',
    description: '突出段落中的关键字句。',
    source: '**重点文字**',
    notes: ['标记紧贴文字，两侧不要留空格。'],
  },
  {
    id: 'italic',
    label: '斜体',
    category: '基础排版',
    description: '用较轻的强调区分术语、语气或作品名称。',
    source: '*轻声强调*',
    notes: ['三个星号（***文字***）同时使用粗体与斜体。'],
  },
  {
    id: 'strike',
    label: '删除线',
    category: '基础排版',
    description: '保留被修订的文字，展示变化。',
    source: '~~旧的说法~~ 新的说明',
  },
  {
    id: 'quote',
    label: '引用',
    category: '基础排版',
    description: '引用文字，内部支持段落、列表等其它 Markdown。',
    source: '> 引用的文字。\n>\n> ——出处',
    notes: ['每行以 > 开头；嵌套引用使用 >>。'],
  },
  {
    id: 'list',
    label: '列表',
    category: '基础排版',
    description: '用无序列表罗列内容，用有序列表表达步骤。',
    source: '- 第一项\n- 第二项\n  - 子项目\n\n1. 第一步\n2. 第二步',
    notes: ['子列表需要缩进，并与父项保持层级一致。'],
  },
  {
    id: 'task',
    label: '任务清单',
    category: '基础排版',
    description: '在源码中标记事项是否完成。',
    source: '- [ ] 尚未完成\n- [x] 已经完成',
    notes: ['[ ] 表示未完成，[x] 表示完成；预览里的复选框不可勾选。'],
  },
  {
    id: 'table',
    label: '表格',
    category: '基础排版',
    description: '使用 GFM 表格比较并列数据。',
    source: '| 项目 | 说明 | 数量 |\n| :--- | :---: | ---: |\n| 示例 | 居中内容 | 1 |',
    notes: ['分隔行中的冒号控制左对齐、居中或右对齐；单元格中的竖线写作 \\|。'],
  },
  {
    id: 'divider',
    label: '分隔线',
    category: '基础排版',
    description: '在两个内容段落之间插入分隔线。',
    source: '\n---\n',
    notes: ['与上下段落留出空行；文档开头的 --- 是 frontmatter 属性区，不是分隔线。'],
  },
  {
    id: 'link',
    label: '文字链接',
    category: '链接与媒体',
    description: '为文字添加链接。',
    source: '[链接文字](https://example.com "链接说明")',
    notes: ['圆括号内依次填写地址和可选的双引号说明；站内链接直接写 /blogs/ 等路径。'],
  },
  {
    id: 'image',
    label: '图片',
    category: '链接与媒体',
    description: '插入图片，并填写替代文字。',
    source: '![描述图片内容](/covers/default.svg "图片说明")',
    notes: ['路径可以是 public/ 下的地址（如 /covers/default.svg）或完整网址；写作台不上传本地图片。'],
  },
  {
    id: 'media',
    label: '音频与视频',
    category: '链接与媒体',
    description: '在正文里嵌入原生音频 / 视频播放器。',
    source:
      '{% media video %}\n- name: 示例视频\n  url: https://example.com/demo.mp4\n  poster: /covers/default.svg\n{% endmedia %}',
    notes: [
      'audio 与 video 写法相同：每条以 - 开头，name 为显示标题，url 为文件地址，video 可加 poster 封面。',
      '也可以单行简写：{% audio /media/demo.mp3 "标题" %}。地址支持 http(s) 链接与站内 / 开头的路径。',
    ],
  },
  {
    id: 'code',
    label: '行内代码',
    category: '代码与公式',
    description: '用反引号包围一小段代码或命令。',
    source: '`const answer = 42`',
  },
  {
    id: 'codeBlock',
    label: '代码块',
    category: '代码与公式',
    description: '多行代码用围栏并标明语言。',
    source: '```js\nconsole.log("你好，世界");\n```',
    notes: ['js 可替换为 ts、python、bash、json、css 等语言名；预览按 GitHub Dark 配色高亮。'],
  },
  {
    id: 'math',
    label: '行内公式',
    category: '代码与公式',
    description: '用单个 $ 包围行内公式，由 KaTeX 渲染。',
    source: '$E = mc^2$',
    notes: [
      '公式两侧紧贴 $，例如 $a^2 + b^2 = c^2$；中文与公式之间不需要空格。',
      '预览与文章页使用同一套 KaTeX 排版，颜色跟随正文与主题。',
    ],
  },
  {
    id: 'mathBlock',
    label: '独立公式',
    category: '代码与公式',
    description: '用 $$ 包围独占一行的公式块，居中显示。',
    source: '$$\n\\int_0^1 x^2\\,dx = \\frac{1}{3}\n$$',
    notes: [
      '$$ 各自独占一行时是独立公式；多行公式可在内部使用 aligned、cases、matrix 等环境。',
      '过宽的公式在正文和写作台预览里会自动横向滚动，不会撑破版心。',
    ],
  },
  {
    id: 'note',
    label: '提醒块',
    category: 'Shoka 扩展',
    description: '用 :::type 包住一段提示内容，支持嵌套其它 Markdown。',
    source: ':::info\n这里是提示内容，支持 **加粗**、列表与代码块。\n:::',
    notes: [
      '类型：default、primary、info、success、warning、danger；类型后加 no-icon 可隐藏图标。',
      '在 src/config.ts 的 MARKDOWN_FEATURES.note 可关闭此语法。',
    ],
  },
  {
    id: 'folding',
    label: '折叠块',
    category: 'Shoka 扩展',
    description: '用 +++ 包裹默认收起的内容，点击标题展开。',
    source: '+++primary 点击展开详细内容\n这里是折叠的正文，支持 **Markdown**。\n\n- 列表项\n+++',
    notes: [
      '标题前的风格名可省略（默认 default）：primary、info、success、warning、danger。',
      '关闭 MARKDOWN_FEATURES.folding 后按普通文本处理。',
    ],
  },
  {
    id: 'tabs',
    label: '标签卡',
    category: 'Shoka 扩展',
    description: '同一组 id 的 ;;; 块合并为可切换的标签页。',
    source: ';;;demo 代码\n```js\nconsole.log("A")\n```\n;;;\n\n;;;demo 说明\n这里是第二张标签卡。\n;;;',
    notes: [';;;组名 标签名 开始，单独一行 ;;; 结束；同一组名的多个块会合并成一张标签卡。'],
  },
  {
    id: 'textEffects',
    label: '下划线、高亮与上下标',
    category: 'Shoka 扩展',
    description: '用符号给文字加下划线、高亮与上下标。',
    source: '++下划线++、==高亮==、++波浪下划线++{.wavy}、H~2~O、E = mc^2^',
    notes: [
      '下划线附加 {.wavy} 变波浪线、{.dot} 变着重点；添加 .primary / .success / .warning / .danger 改变颜色。',
      '单波浪线是下标，双波浪线 ~~ 仍是删除线。由 MARKDOWN_FEATURES.textEffects 控制。',
    ],
  },
  {
    id: 'textStyle',
    label: '彩色文字、标签与按键',
    category: 'Shoka 扩展',
    description: '用 [文字]{.class} 给文字着色、做成标签或键盘键。',
    source: '[红色]{.red} [信息]{.label .info} [Ctrl]{.kbd} + [C]{.kbd} 复制',
    notes: [
      '颜色：red、pink、orange、yellow、green、aqua、blue、purple、grey、rainbow。',
      '标签：.label 搭配 .default / .primary / .info / .success / .warning / .danger；.kbd 渲染为按键。',
    ],
  },
  {
    id: 'hidden',
    label: '隐藏文字',
    category: 'Shoka 扩展',
    description: '默认隐藏内容，点击后才显示。',
    source: '这里有一段!!点击才显示的文字!!，还有!!鼠标悬停才清晰的文字!!{.blur}',
    notes: ['默认点击 / 键盘聚焦显示；结尾加 {.blur} 变为模糊悬停显示。由 MARKDOWN_FEATURES.hidden 控制。'],
  },
  {
    id: 'ruby',
    label: '注音',
    category: 'Shoka 扩展',
    description: '给汉字或日文标注读音。',
    source: '{漢字^かんじ}的注音示例，{取り返す^とりかえす}表示取回。',
    notes: ['写法为 {文字^注音}；{文字^*} 会渲染为着重点。由 MARKDOWN_FEATURES.ruby 控制。'],
  },
  {
    id: 'quiz',
    label: '练习题',
    category: 'Shoka 扩展',
    description: '用带 {.quiz} 的列表项出题，支持单选、多选、判断、填空。',
    source:
      '- 下列哪个是 JavaScript 的基本数据类型？{.quiz}\n  - Object{.options}\n  - Array{.options}\n  - Symbol{.correct}\n  - Function{.options}\n\n> 解析：Symbol 是 ES6 引入的基本数据类型。',
    notes: [
      '多选：题干加 {.multi}；判断：不写选项，题干加 {.true} 表示正确（默认错误）；填空：题干加 {.fill}，用 [答案]{.gap} 挖空。',
      '选项后缀 {.correct} 表示正确项，其余可写 {.options}；紧跟在后面的 > 引用会作为解析，按钮「核对答案」在读者端可用。',
    ],
  },
  {
    id: 'mermaid',
    label: 'Mermaid 图表',
    category: '图表与卡片',
    description: '用 mermaid 代码块绘制流程图、时序图、饼图等。',
    source: '```mermaid\nflowchart LR\n  A[写 Markdown] --> B[实时预览]\n  B --> C{满意吗}\n  C -->|是| D[发布]\n```',
    notes: ['构建时只输出源码占位，打开文章后按需动态加载 Mermaid 渲染，跟随亮暗主题；写作台预览同样可渲染。'],
  },
  {
    id: 'infographic',
    label: 'Infographic 信息图',
    category: '图表与卡片',
    description: '用 infographic 代码块声明模板与数据，生成信息图。',
    source:
      '```infographic\ninfographic list-row-simple-horizontal-arrow\ndata\n  title 发布流程\n  items\n    - label 写作\n      desc 在写作台编写\n    - label 预览\n      desc 实时查看排版\n    - label 发布\n      desc 构建静态站点\n```',
    notes: [
      '语法来自 AntV Infographic：第一行指定模板，随后用 data / items / label / desc 组织内容；同样在浏览器端按需渲染。',
    ],
  },
  {
    id: 'linkCard',
    label: '链接卡片',
    category: '图表与卡片',
    description: '把独占一段的链接渲染为带标题、摘要与封面的预览卡片。',
    source: 'https://astro.build',
    notes: [
      '构建时抓取 Open Graph 信息并缓存 7 天；抓取失败时降级为只显示域名与链接文字，不影响构建。',
      '写作台预览不联网，仍显示为普通链接；由 MARKDOWN_FEATURES.linkCard 控制。',
    ],
  },
  {
    id: 'showcase',
    label: '封面卡片墙',
    category: '图表与卡片',
    description: '用 {% showcase %} 块把专辑、游戏、电影、书籍排成带封面的卡片墙。',
    source:
      '{% showcase %}\n- name: Blue Hour\n  meta: 松弛的爵士三重奏\n  note: 傍晚散步\n  cover: /covers/default.svg\n  badge: 9.2\n- name: Night Train\n  meta: 合成器与鼓机\n  cover: /covers/markdown.svg\n  url: https://example.com\n{% endshowcase %}',
    notes: [
      '字段：name 名称（必填），meta 副标题（艺术家 / 导演 / 平台 / 作者），note 一行短评（强调色），cover 封面地址，badge 封面右上角角标（评分 / 年份 / 状态），url 可选链接。',
      '块标记可写 {% showcase square %}（默认方形封面）、{% showcase poster %}（2:3 海报）、{% showcase wide %}（16:9 横图）。',
    ],
  },
  {
    id: 'friendLinks',
    label: '友链卡片',
    category: '图表与卡片',
    description: '用 {% links %} 块一次展示多张站点卡片。',
    source:
      '{% links %}\n- site: Astro\n  url: https://astro.build\n  desc: 现代静态站点框架\n  owner: Astro\n  image: /covers/default.svg\n{% endlinks %}',
    notes: ['每条包含 site、url，可选 desc、owner、image；写入正文后直接渲染为卡片网格。'],
  },
  {
    id: 'frontmatter',
    label: '文章属性',
    category: '文章属性',
    description: '文章最开头的 YAML 区域保存标题、日期、分类、标签等元信息。',
    source:
      '---\ntitle: 我的新文章\ndescription: 一句话摘要\npubDate: 2026-12-21\ncategory: [技术, 前端]\ntags:\n  - Astro\n  - SolidJS\ncover: /covers/default.svg\ncoverAlt: 封面替代文本\ndraft: false\ntoc: true\npinned: false\n---',
    notes: [
      '在「文章属性」面板里修改最方便；也可以在源码里直接编辑，未知字段会被保留。',
      'category 支持 技术/前端 或 [技术, 前端] 多级分类；pinned: true 或数字权重可置顶。',
      'pubDate 使用 YYYY-MM-DD；draft: true 时文章不会进入构建、RSS 与搜索；toc: false 时文章页不显示目录。',
    ],
  },
]
