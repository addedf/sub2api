# 移动端设计系统 · design-system.md（轮 2）

> 方向：**莫兰迪为底、动森为魂** —— 低饱和灰绿/灰杏的安静底子，配上动森式的圆润、软影、铃钱金点睛。
> 配套实现：`design/tokens.css`（`--ac-` 前缀 CSS 变量，light/dark 双主题，可直接引用）。
> 与现状关系：与现有 `--c-*` / `--ui-radius` 并行，改版期互不干扰；本文件为设计规范，不改 `src/`。

---

## 1. 设计理念

- **莫兰迪为底**：所有大面积颜色（底、卡片、边框、文本）走低饱和灰绿 + 灰杏，去掉现有纯 neutral 灰的「后台感」。
- **动森为魂**：圆润（16–20px 圆角、pill 标签）、软影（无 glow、无重投影）、友好（active 按压反馈、sheet 回弹曲线）、铃钱金强调。
- **暗色一等公民**：暗色不是反转滤镜，是独立调校的暖灰绿炭底（#1B211D 系），主色取浅段配深字，形成「动森浅钮」质感。
- **强调色全场唯一**：金色（铃钱金）只给关键数字（余额、待领取、中奖），出现即焦点，禁止用作装饰。

### 四条硬规则
1. 金色 `--ac-accent` 全场只用于「钱相关的关键数字」，每屏至多一处。
2. info 一律复用主色，不引入新色相；语义色仅 success / warning / danger 三支。
3. 触屏不做 hover 设计：交互反馈只有 active（按压 scale 0.97 + 色变深）。
4. 间距、圆角、字号只允许取 token 值，不允许页面自造中间值。

---

## 2. 色彩系统（详见 tokens.css）

### 表面（light / dark）
| Token | Light | Dark | 用途 |
|---|---|---|---|
| `--ac-bg` | `#EEF1EC` 灰绿 | `#1B211D` 暖炭绿 | 页面底 |
| `--ac-bg-sunken` | `#E5EAE1` | `#161B18` | 分段底/下拉刷新区 |
| `--ac-surface` | `#FAFBF8` | `#242B26` | 卡片 |
| `--ac-surface-raised` | `#FFFFFF` | `#2B332D` | sheet/dialog/popover |
| `--ac-surface-warm` | `#F5EFE6` 灰杏 | `#2D2A22` 暗灰杏 | 提示条/空状态/引导 |
| `--ac-border` / `-strong` | `#DDE2D9` / `#C7CFC2` | `#3A423B` / `#4B554C` | 描边 |

### 文本
| Light | Dark | 用途 |
|---|---|---|
| `#2C332E` | `#E9EDE6` | 主文本 |
| `#5C665F` | `#B3BBB0` | 次文本（副标题、说明） |
| `#8B948D` | `#7E887E` | 三级（时间戳、占位） |
| `#B9C0B6` | `#59615A` | 禁用 |

### 主色（延续 cyan/teal，降饱和约 50%）
固定 50–950 色阶（`#F0F5F3 → #17211F`），语义别名按主题取段：
- light：`--ac-primary = 600 #456B66`（白字按钮），soft 底 `#E1EDE9`
- dark：`--ac-primary = 400 #7FA5A0`（配深字 `#14201D`，浅钮质感），soft 底 `#2B3B37`

### 强调色（全场唯一）
| 主题 | 值 | 用法 |
|---|---|---|
| light | `#A87E35`（hover-free，strong `#8F6A2A`） | 余额等关键数字，display 字号 |
| dark | `#E2BC72`（strong `#EDCB87`） | 同上 |

### 语义色（莫兰迪化）
success `#5E8F71`/`#9CC7A9` · warning `#C09752`/`#D9BC85` · danger `#A9645E`/`#DCA6A0`（light/dark），各配 `-soft` 浅底。品牌支付色（Stripe/支付宝/微信）仅作渠道小徽标，不作大面积底色。

---

## 3. 形状 / 间距 / 字号

- **圆角**：卡片 20（`--ac-radius-card`）、按钮与输入 16（`--ac-radius-control`）、卡内嵌套 12、标签 pill。Bottom Sheet 顶部 20。
- **间距**：4 / 8 / 12 / 16 / 24（`--ac-space-1..5`）。页面左右留白 16，卡片内边距 16，卡片间距 12，区块间距 24。
- **字号阶**（配 400/500/600 三档字重，移动用 600 代替 700）：
  - 12 caption（标签、时间戳）
  - 14 body（正文、表格替代行副文案）
  - 17 body-lg（列表主文案、输入）
  - 22 title（页面标题、卡片标题）
  - 28 display（统计数字、余额）

---

## 4. 触控与人体工学（内建 token，替代补丁）

- 最小可点目标 **44×44**（`--ac-touch-target`），紧凑控件视觉高 36 但点击区补足 44。
- 控件高标准高 44（`--ac-control-h`），输入框字号 16px（`--ac-input-font`）防 iOS 聚焦缩放。
- TabBar 高 56 + safe-bottom；Header 高 52 + safe-top；数据行最小高 64（`--ac-list-row-h`）。

---

## 5. 核心移动组件规范

1. **底部 TabBar（5 项）**：首页 / 密钥 / 用量 / 账单 / 我的。选中态：primary-soft 圆角 pill + 主色图标文字；未选中用 tertiary。`z-40`，浮于内容上，背景 `surface-raised` + 软影。
2. **移动 Header**：左标题（22/title）+ 右主题切换与头像（各 44 目标）。不放余额、不放文档/广场等入口（收进「我的」列表）。
3. **ListCard 数据行**（表格移动替身）：`[40px 图标位 | 主文案 17 + 副文案 14 | 右侧值 + chevron]`，最小高 64，分割线用 `--ac-border`，整行可点。桌面 ≥768 仍用表格，同一数据两种呈现。
4. **Bottom Sheet 体系**：标准档（高度 70dvh、drag handle 36×4 圆角 pill、顶部圆角 20）用于筛选/快捷操作；**全屏档（95dvh + 步进头）用于多步表单**（如创建 Key）；危险确认用居中 dialog。Sheet 背景 `surface-raised`，上滑用 `--ac-ease-sheet`。
5. **统计卡**：移动端固定 `grid-cols-2`、高约 88（数值 display + 标签 caption），单屏可见 4 张；余额数字金色。
6. **Toast**：顶部居中、`max-width = 视口 - 32`、圆角 16，杜绝现有 `min-w-320px` 小屏溢出。

---

## 6. 对 analysis.md 十项问题的解法映射

| # | 现状问题 | 设计系统解法 |
|---|---|---|
| M1 | 桌面优先、无底部导航 | 底部 TabBar 5 项信息架构（§5.1），高频入口 1 步直达；抽屉仅保留低频功能 |
| M2 | 顶栏功能阉割 | Header 规范化只留标题+主题+头像（§5.2）；余额走「账单 BalanceHero + 首页统计卡」金色展示 |
| M3 | 表格靠横滚 | ListCard 数据行规范（§5.3），移动卡片化 / 桌面表格双呈现 |
| M4 | 触控靠 CSS 补丁 | 44px / 16px 输入内建为 token（§4），从源头消除 customer-mobile.css 式覆盖 |
| M5 | modal 小屏局促 | Bottom Sheet 三档体系（§5.4），多步表单进全屏 sheet |
| M6 | 单列长滚动、密度低 | 统计卡固定 2 列 + 图表高度 token（`--ac-chart-h 200`，可折叠 120） |
| M7 | 支付动线散 | 支付专线：单 sheet 分步（金额→渠道 grid→QR 全屏→结果），禁 popup 链；品牌色只做徽标 |
| M8 | 导航层级深 | IA 收敛进 5 Tab + 「我的」二级列表；ChannelStatus 只保留 V3 入口 |
| M9 | 断点不统一 | 唯一移动断点 **768px**；token 本身无响应式差异，差异全部落在组件双层实现 |
| M10 | 桌面细节泄漏 | 无 hover 设计（active 按压反馈）、无 glow、blur 仅浮层 8px、Toast 居中宽度受控（§5.6） |

---

## 7. 动效 / 阴影 / 层级

- 动效：150ms（微反馈）/ 250ms（转场），`cubic-bezier(0.2,0,0,1)`；sheet 专用 `cubic-bezier(0.32,0.72,0,1)`；尊重 `prefers-reduced-motion`。
- 阴影：仅 4 档软影（card / card-hover / sheet / overlay），无 glow、无渐变投影。
- 层级：header 30 < tabbar 40 < sheet 50 < dialog 60 < toast 70。

## 8. 落地说明

- `tokens.css` 可直接 `<link>`/`@import` 引入原型或后续实现；变量命名 `--ac-*`，与现有体系零冲突。
- 后续视觉稿（HTML 原型）一律引用本 token 文件，禁止硬编码色值。
