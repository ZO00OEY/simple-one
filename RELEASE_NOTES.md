# Simple One 1.0.46

## 简体中文

- 默认分享阅读器将库目录和文章大纲并排放在左侧，两栏可独立折叠。正文从笔记原有内容开始，当前文章名显示在顶栏。
- 搜索移入笔记库区。宽栏直接显示输入框，窄栏可通过放大镜展开，结果在目录下方显示。
- 优化段落换行、分组留白和列表续行对齐，支持折叠带子项的列表。新增「加粗字体」强调色开关，默认开启。
- 已发布的分享站可通过「重新推送 HTML 模板」应用新版阅读器。
- 更新 Mermaid 的间接依赖 es-toolkit。

## English

- The default share reader places the library and article outline side by side on the left. Each can collapse independently. The toolbar shows the current note name, and the reading area starts with the note content.
- Library search appears inline in wide sidebars or opens from a search button in narrower layouts. Results appear in the library list below.
- Preserve line breaks, improve paragraph and list spacing, and fold nested lists. A new preference controls whether bold text uses the accent color and is enabled by default.
- To update an existing share site, use **Re-push HTML template**.
- Update es-toolkit, a transitive Mermaid dependency.

# Simple One 1.0.45

## 简体中文

- 分享引导优先使用本地 HTML。缺少本地模板时，从 Simple One 获取默认阅读器，并将配套的 Mermaid 发布到当前分享库。读者打开含图表的笔记时才加载 Mermaid。
- 普通笔记推送保留已发布的网页。可在各分享库的详情中选择「重新推送 HTML 模板」，单独更新该库的网站。
- 默认阅读器优化了教程目录、文章大纲和正文排版。阅读器移出插件安装包，三个标准发布文件合计约为上一版的一半。
- 更新 DOMPurify，修复 HTML 清理依赖的安全告警。

## English

- The sharing guide uses local HTML when available and otherwise downloads the default reader from Simple One. Mermaid is copied to the sharing repository and loaded when a note contains a diagram.
- Normal note pushes preserve the deployed reader. Use **Re-push HTML template** in the sharing repository's settings to update its website independently.
- The default reader improves tutorial navigation, outlines, and article layout. The three standard plugin files are about half their previous combined size.
- Update DOMPurify to address HTML sanitization security advisories.

# Simple One 1.0.44

## 简体中文

- **优化强调格式即时渲染**。修正标点或中日韩文字紧贴结束标记时，粗体、斜体和粗斜体意外延伸到后文的问题。支持星号和下划线写法。
- 在「显示 → 渲染预览」中默认开启，切换即时生效，笔记的 Markdown 原文保留。

## English

- **Improve emphasis in Live Preview.** Keep bold, italic, and bold italic within their intended range when punctuation or adjacent CJK characters cause a closing marker to be missed. Supports asterisk and underscore markers.
- Enabled by default under Display → Rendering previews. Changes to the switch apply immediately and preserve the note's Markdown source.

# Simple One 1.0.43

轻量同步遇到文件版本冲突时，先选择「跟随本地」「跟随云端」或「自定义」。批量选择后可核对上传、下载和删除计划，自定义可逐个选择版本。

Lightweight sync offers three options when file versions conflict: follow local, follow cloud, or choose versions individually. Review uploads, downloads, and deletions before applying a bulk choice.

# Simple One 1.0.42

## 简体中文

- **桌面端 Callout 原位编辑**。在实时预览中编辑正文时保留卡片底色和原生 Markdown 样式。可折叠块的标题单击一次切换一次，右上角 `</>` 可进入整块源码。
- **Callout 表格直接编辑**。点击单元格时保留表格网格和卡片底色。按 Enter 或点到别处保存，按 Esc 取消。整个功能由「显示 → 渲染预览 → Callout 内编辑时保留渲染」控制，默认开启。
- **时间属性与同步状态**。改善已经打开的笔记在保存时更新“最后编辑时间”的行为。同步侧栏统一显示最近一次同步活动，包括云端检查无变更的情况。
- 更新中英文 README，补充维护者 GitHub 主页和项目链接。

## English

- **Edit inside Callouts on desktop.** Live Preview keeps the card background and native Markdown styling during editing. Click a foldable title once to toggle it, or use the top-right `</>` button to edit the whole block as Markdown.
- **Edit Callout table cells in place.** The grid and card background remain visible. Press Enter or click elsewhere to save, or press Esc to cancel. The feature is on by default under Display → Rendering previews (显示 → 渲染预览).
- **Timestamps and sync status.** Improve Last edited time updates when saving notes that were already open. The sync sidebar now reports the latest sync activity, including cloud checks that find no changes.
- Update both READMEs and add the maintainer’s GitHub profile and project links.

# Simple One 1.0.41

## 简体中文

- **修复首次加载慢**：启动扫描时曾把已有笔记当作新建笔记读取，拖慢工作区恢复。现在只在通过 Obsidian 新建入口创建空白笔记时，参考当前目录关联的 `.base` 文件补全属性。
- **新建时填入创建时间**：在「编辑 → 编辑优化」中单独开启。手动新建笔记时填写“创建时间”，已有值会保留。
- **保存时更新最后编辑时间**：在同一位置单独开启。正文或属性实际修改并保存后更新“最后编辑时间”。两个时间字段都使用设备的本地时间。
- 加强插件与 AI 界面启动失败后的清理，避免重试时重复注册视图。
- 改善流程图缩放、拖动与折叠，以及引用和 Callout 中的表格渲染。带交互嵌入内容的段落保留原样。

## English

- **Faster first load:** startup discovery used to trigger new-note processing for existing notes, delaying workspace restoration. Property completion now uses the folder's associated `.base` file only when you create a blank note through Obsidian's new-note action.
- **Fill creation time on new notes:** enable this separately under Editing → Editing optimization. Manual creation fills the Creation time property and preserves any existing value.
- **Update last edited time on save:** enable this separately in the same settings group. Saving an actual body or property edit updates the Last edited time property. Both timestamps use the device's local time.
- Clean up partial plugin and AI interface startup so retrying does not register views twice.
- Improve Mermaid zoom, panning and folding, and recover tables in quotes and callouts while preserving paragraphs with interactive embeds.

# Simple One 1.0.40

- 重写中英文 README：先概括同步、分享、日程、AI、拓展、编辑、显示与主题，再按实际使用场景介绍功能和平台要求。
- 桌面端正文空间不足时自动收起右侧栏；支持手动重新展开，不在移动端重复提供该选项。
- 自动附件清理启用后，删除笔记可清理附件目录内仅被该笔记引用的附件（含 EMF、PDF 等）；保留其他笔记及 Canvas 引用，保留缓冲检查与关闭取消机制。
- 同步侧栏错误日志默认最多显示 10 行，可展开和收起；分页信息使用与同步状态一致的小字号，分页控件保持单行。
- 本版未调整 Git 上传的 120 秒超时策略，也未取消同步失败通知。
- Release 仅包含 main.js、manifest.json、styles.css，不含个人设置、凭据、聊天、日志或同步状态。

English: rewrite both READMEs around everyday workflows; collapse the desktop right sidebar when writing space is limited; improve opt-in cleanup of deleted-note attachments while preserving other note and Canvas references; collapse long sync errors and compact the pager. The Git push timeout policy and failure notifications are unchanged. Release assets contain only the plugin program, manifest and styles.

# Simple One 1.0.39

- 修复彩色删除线等 HTML 行内格式前后意外换行。
- 纳入此前本地 AI 原子记忆、检索与能力建议调整，以及 AI 设置页导航改进。
- 改进同步阻塞提示及本地规则合并，保留私人配置跟踪约定。
- 发布附件仅含 main.js、manifest.json、styles.css；排除个人设置、聊天、凭据、日志和同步状态。

# 本地开发记录（未单独发布）

- 阶段 0：核对本地实现及基线。
- 阶段 1：可读原子记忆、逐条来源/编辑/忘掉/撤销；旧摘要与旧自动区域正文保留为待确认迁移来源，标记外的手写内容不改。
- 阶段 2：回合结束提出至多三条候选，记忆模型校验原话、去重与冲突；闲时分段摘要和断点保留为补漏路径。
- 阶段 3：考官能力档案独立保存，候选同时展示手写用途与实测附注；少于三个独立任务样本不切换模型，用户反馈优先，建议仍需点击并核对基线。
- 阶段 4：核心与任务检索两段注入，正文总预算 6000 字符并注明未注入数量；maxAgeDays 默认 30，过期条目标为待确认，不删除；用户证实恢复生效，否定则废弃。batch 默认 16，限制每次整理的会话数量。
- 阶段 5：补充检索、过期、并发编辑与验收配置变化回归，更新使用说明及模块存储文档。默认开关、现有控件和样式保持原约定。
- 升级注意：保留 SIMPLE_AI.md、原 summaries 与恢复备份；旧散文不会凭空升级为已确认偏好。记忆文件手改或标记损坏时拒绝覆盖，配置或会话变化时不采用晚到模型结果。Obsidian 实际对话、重启及主题手测需另行完成。

# Simple One 1.0.36

- 自动排版写回前核对正文和文件；等待网页标题期间继续编辑时，不覆盖新输入。自动排版粘贴先插入内容，再安全更新链接。
- 修复子 Agent 模型建议：加入当前候选列表并保留用途说明，支持基线校验和恢复；旧建议缺少可信基线时要求重新验收。
- 设置页与日记页共用周期提醒表单，保留各自的保存、删除、取消及 ID 行为。
- 移除废弃分享外观导出、AI 旧接口和失效样式，整理移动预览布局，保留必要的主题覆盖与兼容代码。
- 补充并通过编辑并发、辅助建议和周期提醒回归。手机及真实主题视觉验收尚未完成；社区审核结果以新版扫描为准。
- Release 仅包含 main.js、manifest.json、styles.css，不包含个人配置、聊天、密钥或日志。

English: preserve edits made during asynchronous formatting; apply and restore auxiliary model recommendations against the current candidate list; share recurring reminder forms while retaining each entry point's actions; remove obsolete code and CSS. Regression checks pass. Mobile/theme visual acceptance remains pending. Personal settings, chats, credentials and logs are excluded.

# Simple One 1.0.35

- 统一内置 AI 设置、模型列表与按钮的悬停和选中样式，整理重复覆盖并保留必要的主题兼容。
- 校验模型评价、配置建议与历史存储结构；损坏数据尝试备份恢复，避免错误地保存为空状态。
- 新增全库标签重命名入口，补齐标签字段类型检查，并保留菜单接管与卸载恢复行为。
- 本地 AI 检查剩余建议继续保留；社区新版审核结果待刷新确认。
- 公开发布仅包含 main.js、manifest.json、styles.css；不包含个人设置、聊天、凭据和日志。

English: unify AI controls and selection states, validate model output and persisted sessions with recovery support, and add vault tag renaming with guarded metadata updates. Personal settings, chats and credentials are excluded. Community review is pending.

# Simple One 1.0.34

- 校验 AI 流式事件的索引、块类型和增量字段，阻止畸形来源事件写入数组继承属性。
- 对 API/流式 JSON、工具提案和搜索目录补齐结构校验，保留合法来源响应与取消行为。
- 改善窗口计时器、跨窗口 DOM 检查、设置导航及旧版 Notice 兼容；保留 IME 和旧 WebView 回退。
- 保留流式 fetch，不自动重发付费请求；修正 CORS 错误中已退休设置的提示。
- 同一配置下本地 lint 警告从 421 降至 144；仍有未处理建议，未声称全部清零。最低 Obsidian 保持 1.7.2，AI 密钥存储仍要求 1.11.4+。

English: validate SSE indices and content blocks to prevent inherited-array property writes from malformed provider events; validate API JSON and tool proposals; improve window compatibility and settings navigation. Valid streaming, cancellation, IME and old-WebView fallbacks remain supported. No code-execution or data-exfiltration exploit was established. Local lint warnings decrease from 421 to 144 under unchanged rules; remaining warnings are documented. Community review for this release is not yet confirmed.

# Simple One 1.0.33

- 修复 AI 设置标题和消息编辑框样式的社区审核错误。
- 为 AI 密钥读写及删除补齐 Obsidian 1.11.4 版本守卫；其他功能最低仍支持 1.7.2。
- Reader 使用锁定的纯 JavaScript gzip 和固定时间戳，避免系统 zlib 的平台相关输出。
- 修复干净构建的生成文件顺序，固定 Node/npm 版本，并新增重复构建产物对比检查。

English: fix AI review errors while retaining Obsidian 1.7.2 compatibility; guard SecretStorage operations on 1.11.4+, make reader compression deterministic, and repair clean-build ordering. Community re-review is pending; this release does not claim approval.

# Simple One 1.0.32

- AI 翻译直接使用统一的 AI 模型列表，移除独立模型来源和翻译 API 设置；模型、语言和提示词仍可单独选择。
- 请求服务与 AI 界面分离。关闭 AI 后仍可手动翻译，不启动聊天界面、笔记监听或后台定时任务；共享密钥轮询与用量记录。
- 翻译预览和已保存卡片的重新翻译统一使用同一服务，保留取消与确认后才写入笔记的行为。
- AI 设置使用 Simple One 共享的按钮、原生复选框、分组和悬浮提示；普通下拉框使用原生 Obsidian 控件。
- 设置项说明移入原生悬浮提示，清理重复控件样式和自绘复选框；保留必要的多行文本编辑及特殊模型选择布局。
- 修正聊天菜单进入 AI 设置时的标签选择，移除旧翻译 API 界面的代码与样式。

English: translation shares the AI catalogue without separate provider/API settings and works while the AI interface is disabled. Reused host controls and native tooltips, compact setting rows, shared request/usage state, and unified card regeneration.

# Simple One 1.0.31

- 内置可选 AI 功能，在“拓展”中使用机器人图标的 AI 开关；启用后，AI 标签位于日程和拓展之间。
- 设置按模型管理、助手设置、模型协作、上下文压缩、缓存维护、用量统计排列，不再分基础／高级设置。
- AI 模块独立管理生命周期，关闭时停止任务、释放事件与关闭聊天视图；旧版 Obsidian 保持其他功能可用，AI 需要 1.11.4+。
- 模型来源随 Simple One 配置保存；聊天和本机偏好保存在插件私有目录，API 密钥使用独立的 SecretStorage 命名空间。无自动读取或迁移旧插件数据的逻辑。
- 选区翻译可直接使用内置 AI，保留独立自定义 API 和旧 Simple AI 的兼容入口。
- Release 只包含插件程序、清单与样式，不包含个人配置、聊天、图片或密钥。

English: optional built-in AI with a unified settings page, independent lifecycle and private storage, and direct selection-translation integration. AI requires Obsidian 1.11.4+; other features retain their existing minimum version. No automatic standalone-plugin data migration.

# Simple One 1.0.30

- 分享阅读页将文件列表和文章目录并列放在左侧，正文标题固定显示；提供简洁的目录折叠、日夜模式、强调色与本地偏好保存。
- 默认模板作为固定文件发布，按内容差异上传；插件升级时仅更新一次内置模板，备份手动修改过的默认文件，保留导入的自定义模板。
- AI 翻译支持自定义 OpenAI 兼容／Anthropic API，或引用 Simple AI 模型；密钥保存在 Obsidian SecretStorage（需 Obsidian 1.11.4+）。
- 请求地址与模型列表地址独立锁定；保存后显示完整地址，保留版本路径，模型拉取采用放大镜按钮与行内错误提示。
- 统一原生提示、精简工具栏说明，调整分享按钮与手机设置布局；优化字体别名、弹窗比例、主题颜色与标题字号兜底。
- 个人配置、API 密钥、聊天、同步／分享状态和自定义模板均不包含在公开源码或 Release 附件中。

English: refreshed left-hand navigation and sticky reading title; fixed-file sharing templates with upgrade recovery; independent translation API configuration; native tooltips, typography and responsive UI improvements. Private settings and chat files are excluded.

# Simple One 1.0.29

- 翻译预览采用临时装饰，确认后选择文本或标记卡片；卡片支持源码编辑、按原始输入重新翻译和转为普通文字。
- 分享侧栏采用原生单选下拉切库，提供刷新、日志、复制内容与多渠道网页入口；图标统一线宽、透明度及禁用斜杠，笔记行操作无边框。
- GitHub Pages 与关联 EdgeOne 并行检查，部署完成后延迟合并为一行摘要；状态按阶段着色，保留最近推送与检查时间，刷新检查正文变更。
- 最近分享日志复用同步日志弹窗；记录新增、更新、撤下和生成数量，分步耗时可独立开启；清空分享日志不影响同步记录。
- 默认分享阅读器增加猛男粉、蓝色、绿色、火龙果粉及紧凑排版设置；支持自定义格式颜色、翻译卡片、代码／引用／Callout 快捷复制；不嵌入字体。
- 更新桌面默认显示参数，保留现有偏好；完善附件引用与自动整理、段落链接、同步恢复、排除规则与性能记录。
- 中英文 README 更新功能介绍、安装更新方式和编辑／翻译／同步／分享入门步骤。

English: editable translation cards; compact sharing controls; dual-provider deployment checks; optional sharing performance logs; refreshed public reader with block-copy controls; display, attachment and sync improvements.

升级仅替换 `main.js`、`manifest.json`、`styles.css`，保留个人配置。已有网站请选择默认模板并重新推送。个人配置、凭据、同步状态、日志、分享清单及自定义模板不包含在公开插件仓库与 Release 安装附件中。

---
# Simple One 1.0.28

- 新增浮动编辑工具栏：主题预览、格式切换、自定义颜色、收藏与按钮显隐/排序。
- 新增选区搜索工具箱，以及可选 Simple AI 翻译联动；模型与凭据由 Simple AI 管理。
- 翻译按自然段编号校验，原文与译文交错预览后插入；支持自定义语言与提示词、撤销和原文变更保护。
- 修复重复改色时的实体二次转义、波浪号代码块保护，以及触屏拖动命中与卸载清理。
- 保留主库最新调色盘和侧栏背景设置。

English: floating editing tools, theme-aware colors, customizable controls, selection search, and optional paragraph-aligned translation via Simple AI. Local settings and notes are preserved.

翻译联动需要 Simple AI 0.0.2 或兼容接口；Simple One 仍可独立使用。升级替换 main.js、manifest.json、styles.css，保留个人配置。

---
# Simple One 1.0.27

- 新增前置复选框「长按笔记进入批量编辑模式」，默认开启；长按 0.6 秒进入，可多选拖动，点击面板外部或按 Esc 退出。
- 新建目录和文件/目录重命名采用原位输入，Enter 或失焦保存、Esc 取消；批量重命名自动补零编号。
- 新增浅红色垃圾桶拖放目标，拖入笔记直接标记待撤下，推送后生效；原笔记保留。支持右键重命名、删除及新建子目录。
- 修复待撤下笔记重命名受阻，以及保存失败后焦点锁定和重复报错。
- 分享齿轮直接打开当前分享标签页，避免进入旧的独立设置页面。
- 设置页首次打开默认第一个分类，此后记住上次分类；修复分享引导返回后标签与内容错位。
- 分享列表移除路径显示，缩小行尾按钮；顶部图标采用无边框样式，调整 EdgeOne Token 行对齐。
- 分享引导显示详细发布阶段与耗时；正文和附件检查最多四篇并行，共用附件只读取一次，发布清单保持稳定顺序。
- 中英文 README 补充多账号切换时的同步仓库权限建议。

English: remember settings tabs, fix sync/share return navigation, compact sharing controls, show detailed deployment progress, and check up to four shared notes concurrently while deduplicating attachment reads.

验证：分享回归测试、同步面板与导航测试、TypeScript 检查及构建通过。未验证 Obsidian 实际 UI 和真实仓库发布性能。

升级仅替换 `main.js`、`manifest.json`、`styles.css`，保留个人配置。发布附件不包含个人设置、凭据、日志或分享记录。

---
# Simple One 1.0.26

- 精简同步修复弹窗，统一设置页字体与间距，使用红色确认按钮提示清理风险。
- 清理索引锁前，仅中断当前插件实例为当前笔记库启动的 Git 操作；不扫描或终止其他仓库及外部工具的 Git 进程。
- 取消索引锁的时间与大小限制；中断失败时停止清理，并保留错误提示。
- 清锁成功后更新活动错误状态，保留历史日志；清理后仍需重新同步。
- 移除多余的平台检测说明及专用代码，保留按平台应用显示设置的逻辑。

English: clearer sync repair confirmation, scoped interruption of Git tasks started by this plugin for the current vault, corrected post-repair status, and removal of redundant platform hints.

升级仅替换 `main.js`、`manifest.json`、`styles.css`，保留个人配置。源码与发布附件不包含个人设置、凭据、日志或分享清单。

---

# Simple One 1.0.25

本版作为对外介绍的复核版本，沿用 1.0.24 的功能和界面，不新增功能或改变配置格式。

- 重新核查同步与分享凭据的读写、迁移失败保护、恢复副本及公开发布边界。
- 完善 Secret Storage 说明，区分当前配置、旧备份、其他设备与本机 GitHub CLI 授权。
- 更新中英文介绍、版本映射与发布核对记录。安装仍只需要三个标准程序文件，升级保留个人配置与自定义模板。

English: a verified release baseline for the 1.0.24 feature set. This release refreshes release metadata and documentation, and rechecks credentials, recovery and public-export boundaries. No new features or configuration-format changes are introduced.

详见[本版验证记录](docs/release-review-1.0.25.md)及[个人配置与凭据说明](docs/private-files.md)。

---

# Simple One 1.0.24

## 设置与维护

- 按同步、分享、日程、拓展、编辑、显示、主题整理使用说明，统一普通分组、按钮、复选框图标和行间距。
- 附件清理、归位与内嵌图片转换共用操作栏；图片与非图片附件共用归位流程，保留确认与失败提示。
- 清除失效设置字段、旧展开控件样式和多余包装；补充附件操作栏与流程图交互回归测试。

## 流程图与分享阅读器

- 插件和默认分享阅读器共用画布模式、拖动平移、鼠标位置缩放、适应宽度及全屏交互。
- 修复全屏可能被编辑区裁切、切换笔记或卸载后残留界面的问题。
- 保留离线阅读器、数学字体、图表类型和第三方许可证，不依赖额外 CDN。
- 已有网站需要使用更新后的默认阅读器并重新推送；自定义模板不会被自动替换。

## 凭据与升级

- Obsidian 1.11.4+ 将轻量同步 GitHub Token 保存到 Secret Storage；已有 Token 先保存并读回验证，再从当前 JSON 和恢复副本移除，保留基线与缓存。
- 补充迁移失败、部分文件写入失败、Token 清除和恢复测试。旧版 Obsidian 保留原本的本机 JSON 保存方式；建议升级以启用 Secret Storage。
- 分享 GitHub 与 EdgeOne Makers 授权继续使用 Secret Storage 或本机 GitHub CLI。旧插件文件、历史备份和 Git 历史不会自动擦除。
- 下载本 Release 的 `main.js`、`manifest.json`、`styles.css`，保留个人配置与自定义模板。公开源码与发布附件不包含个人配置、Token、日志或分享清单。

English: shared settings and attachment components; shared pan/zoom/fullscreen diagram controls in Obsidian and the default reader; lightweight GitHub Token migration to Secret Storage on Obsidian 1.11.4+; updated bilingual guides and privacy documentation. Settings remain primarily Chinese. Preserve configuration and custom templates when upgrading.

详见[个人配置与凭据](docs/private-files.md)和[本版验证记录](docs/release-review-1.0.24.md)。

---

# Simple One 1.0.23

## 更清晰的设置与日常工作流

- 合并“快捷键与编辑”，统一边框分组和小型图标按钮；自动排版、快速新建笔记和文本显示替换进入独立设置页。
- 日历与日记拆分标签，增加点击日期新建日记开关；事件、纪念日、国家与公司假期分别管理，支持年度查看和导入入口。
- 精简电脑端与轻量 Git 同步设置，引导页复用紧凑同步规则；插件同步范围在弹窗内勾选，明确图片同步和缓存、文件移动追踪的含义。
- 整理分享管理与分享库列表；HTML 模板通过弹窗导入、导出和恢复，库的详细管理保留独立页面。
- 改进网页模板与规则的导入合并、字段排序和规则测试，并完善正文排版、显示替换及同步进度相关检查。

## 修复与清理

- 防止日记异步补写覆盖等待期间的新编辑。
- 防止 HTML 剪贴在剪贴板等待后按过期位置删除笔记；复制失败时保留原文。
- 清理 7 个无调用的旧设置方法及 24 条废弃样式规则，统一标题组件和窗口计时器。
- 启用 TypeScript 未使用代码检查，补齐默认测试链；清除上一版的 lint 错误和警告。

## 安装、兼容性与隐私

下载本 Release 的 **main.js、manifest.json、styles.css**，替换笔记库配置目录下 plugins/simple-one/ 的同名文件并重载。请保留个人配置文件；默认分享阅读器已内置。

基础要求 Obsidian 1.7.2；Secret Storage 的 Token 分享授权与 EdgeOne 授权需要 1.11.4 或以上。电脑端原生同步需要 Git。首次同步与批量文件操作前请保留独立备份。

公开仓库及 Release 不包含个人配置、授权凭据、运行状态或分享清单。分享正文和附件本身是公开内容，普通正文及外部链接不会自动脱敏。

验证范围：生产依赖审计、零警告 ESLint/CSS、完整回归测试及生产构建；并行独立代码与隐私复核。真实移动端触控、多窗口、剪贴板权限和各主题视觉效果仍需实机确认，未对用户私人笔记库执行破坏性验证。

中英文 README 已更新，增加安装、同步方式选择、设置导航和隐私边界。详细审查见 [docs/release-review-1.0.23.md](docs/release-review-1.0.23.md)。大改前备份标签 backup/pre-bugfix-2026-10-27 继续保留。

---

# Simple One 1.0.22

- 将同步与笔记分享分成独立入口；分享侧栏支持目录批量选择、拖动笔记和更清晰的发布状态。
- 改进分享网站的目录管理、链接复制、附件复用与发布恢复，并更新默认阅读器。
- 新增电脑端正文排版设置；优化设置页分组和快速新建笔记的目录选择。
- 为晋江搜索加入 GB18030 关键词编码及翻页规则。
- 修复内嵌图片转换时笔记变化可能导致错误替换、未引用附件列表过期、内置纪念日设置被重置，以及双列内容保存失败未提示的问题。
- 清理网页搜索的旧渲染代码，并合并重复的页面等待逻辑。

发布附件仅包含 `main.js`、`manifest.json` 和 `styles.css`；个人配置、授权信息与本机同步状态不纳入公开仓库。
验证：生产依赖安全审计、ESLint/CSS 检查、完整测试与 TypeScript 构建通过；Obsidian 内视觉效果仍需实际确认。

# Simple One 1.0.17

- 轻量同步新增合并、以云端为准、以本地为准与自定义策略，执行前统一预览上传、下载与删除清单。
- 大批量首次下载支持持久化待办、固定版本 ZIP 或已解压目录导入，校验文件并保护本机设置与未完成进度。
- 分享改为直接通过 GitHub 文件哈希发布，支持手机与未安装 CLI 的电脑使用 Token 授权，减少克隆与重复上传。
- 默认分享阅读器使用独立 HTML，同时在插件内保留压缩副本；市场安装后自动生成缺失的阅读器与许可证，保留已有 HTML 和自定义模板。改进分享目录管理、复制内容选项及腾讯 EdgeOne 接入与部署核验。
- 改进同步与分享侧栏、快速新建笔记界面；移除无调用的旧链接格式化函数。
- 修正安装与审核说明，Release 只提供三个标准插件文件；默认 HTML 阅读器与许可证内置于插件，无需额外安装包或手动补充文件。

验证：生产依赖安全审计、ESLint/CSS 检查、同步/分享/阅读器回归测试与 TypeScript 构建。Obsidian 内视觉效果仍待用户确认。

# Simple One 1.0.16

- 将压缩依赖 fflate 升级至 0.8.3，修复官方审核提示的 ZIP64 安全公告。
- 将生产依赖安全检查加入发布检查流程，阻止带已知依赖漏洞的版本发布。
- 保留 1.0.15 的轻量同步恢复、整库下载及审核兼容性改进。

# Simple One 1.0.15

- 修复轻量同步中断后重新接入被旧任务阻塞的问题：清理临时状态，保留完整基线，并重新核对差异。
- 空笔记库首次下载、较大批次下载及保留两端文件时，优先按固定提交打包下载；按忽略规则过滤，校验失败自动回退逐文件下载。
- 将插件产物压缩至 5 MB 以下，并加入构建体积上限，保留分享网站的 Mermaid、公式与字体支持。
- 完善桌面 API 类型与浏览器兼容性，启用严格的类型安全检查；移除直接访问 localStorage 的代码。
- 简化分享阅读器 CSS，消除 :has、扩展系统字体与无必要的缩进规则。

分享网站使用标准浏览器 DOM 与 fetch API，其与 Obsidian 插件运行环境的区别见 docs/automated-review-notes.md。

# Simple One 1.0.14

- 新增笔记分享：在原笔记库中选择笔记，发布到独立公开仓库与 GitHub Pages，分享链接在笔记改名或移动后保持不变。
- 提供分享管理侧栏，支持目录布局、名称排序、公开分类与名称、链接复制及撤下笔记；通过「推送新分享」发布待办更改。
- 分享网站支持标题折叠、Callout、公式、Mermaid 和分列内容，支持导入、导出 HTML 模板与恢复默认模板。
- 统一电脑端同步、轻量同步与分享引导的界面，完善仓库重名提示、部署状态检查及当前同步模式提示。
- 改进轻量同步的差异预览与冲突处理，补充桌面自动备份及分享回归检查。
- 整理中英文项目介绍，将详细使用说明移至独立文档，并在主页提供语言与使用说明链接。
- 统一分享阅读器的压缩包格式，确保 Windows 与 Linux 构建产物一致。

笔记分享创建与发布目前需要电脑端；分享网站可在手机浏览。公开内容不提供访问密码，撤下不会清除 Git 历史或已保存的副本。

# Simple One 1.0.11

- 集成桌面 Git 与移动端轻量同步功能，提供仓库接入、差异预览、冲突处理与设备状态隔离。
- 整理忽略规则管理：自动检测内嵌仓库并排除 Git 元数据，将设备同步基准、凭据与恢复状态留在本机。
- 生成的 `.gitignore` 按分类排列并去重，推荐规则之外的自有规则集中展示。
- 忽略规则界面默认折叠，展开后分层缩进，每条路径独占一行，长路径横向滚动。
- 补充同步、迁移、移动端运行和仓库接入回归检查。

验证：完整 lint、CSS 检查、基础功能与同步测试、TypeScript 构建通过；界面效果待用户验收。

# Simple One 1.0.10

- 修复选中内容后按下右键，无法通过 Obsidian 原生菜单正常高亮的问题。双列功能此前误拦截了普通右键事件，导致原生菜单无法正常出现；现在仅在触发左右键同时按下的双列操作时拦截，普通右键恢复原生菜单，高亮等格式操作可正常使用。
- 保留左右键同时按下触发双列的功能。

验证：TypeScript 构建、现有 smoke 测试及右键事件回归检查通过；Obsidian 内实际高亮效果待确认。

# Simple One 1.0.9

- 修复附件删除接口，遵循 Obsidian 的回收站设置；兼容自定义配置目录。
- 将浏览器原生确认框改为 Obsidian 弹窗，并补齐异步回调的错误处理。
- 粘贴前检查是否已被其他插件处理，避免重复接管。
- 修复多窗口元素检查和计时器写法；保留旧版设置页，增加 Obsidian 1.13 的功能搜索入口。
- 调整 CSS 覆盖、双列区块状态和自定义标签样式，移除 `!important` 与 `:has()`。
- 取消双列命令的默认快捷键；已有用户自定义快捷键保留。
- 加入桌面窗口定位优化，将超出显示器可用区域的设置和插件市场弹窗移回可见范围。
- 主 README 使用英文，完整中文使用说明保留在 README.zh-CN.md；补充安装指南、数据访问说明及直接依赖声明。
- 根据官方复查结果，修复 ES2020 检查环境中的数组索引与类型声明兼容问题。
- 发布产物通过 GitHub Actions 构建并生成来源证明。

Validation: official recommended ESLint rules (zero errors/warnings), CSS checks,
TypeScript build, formatting/window/platform smoke checks, and dependency audit.

Vault enumeration, clipboard access, Notebook Navigator local-storage fallback,
and inline-image Base64 decoding remain intentional capabilities.
